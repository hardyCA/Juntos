import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { miradorAvatarValidator } from "./schema";

const STALE_AFTER_MS = 35_000;

function generateRoomCode(): string {
  const num = Math.floor(100 + Math.random() * 900);
  return `AZO-${num}`;
}

export const listPublicRooms = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("miradorRooms"),
      code: v.string(),
      title: v.string(),
      maxPeople: v.number(),
      occupantCount: v.number(),
    })
  ),
  handler: async (ctx) => {
    const rooms = await ctx.db
      .query("miradorRooms")
      .withIndex("by_isPublic", (q) => q.eq("isPublic", true))
      .order("desc")
      .take(12);

    const cutoff = Date.now() - STALE_AFTER_MS;
    const result = [];
    for (const room of rooms) {
      const presences = await ctx.db
        .query("miradorPresence")
        .withIndex("by_room", (q) => q.eq("roomId", room._id))
        .collect();
      const activeCount = presences.filter((p) => p.lastSeenAt >= cutoff).length;
      result.push({
        _id: room._id,
        code: room.code,
        title: room.title,
        maxPeople: room.maxPeople,
        occupantCount: activeCount,
      });
    }
    return result;
  },
});

export const getRoomByCode = query({
  args: { code: v.string() },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("miradorRooms"),
      code: v.string(),
      title: v.string(),
      isPublic: v.boolean(),
      maxPeople: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const cleanCode = args.code.trim().toUpperCase();
    if (!cleanCode) return null;
    const room = await ctx.db
      .query("miradorRooms")
      .withIndex("by_code", (q) => q.eq("code", cleanCode))
      .unique();
    if (!room) return null;
    return {
      _id: room._id,
      code: room.code,
      title: room.title,
      isPublic: room.isPublic,
      maxPeople: room.maxPeople,
    };
  },
});

export const getRoomState = query({
  args: { roomId: v.id("miradorRooms") },
  returns: v.union(
    v.null(),
    v.object({
      room: v.object({
        _id: v.id("miradorRooms"),
        code: v.string(),
        title: v.string(),
        isPublic: v.boolean(),
        maxPeople: v.number(),
        lastStarSignalAt: v.number(),
      }),
      occupants: v.array(
        v.object({
          _id: v.id("miradorPresence"),
          visitorId: v.string(),
          x: v.number(),
          y: v.number(),
          isSitting: v.boolean(),
          facing: v.number(),
          avatar: miradorAvatarValidator,
          lastSeenAt: v.number(),
        })
      ),
    })
  ),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) return null;

    const cutoff = Date.now() - STALE_AFTER_MS;
    const presences = await ctx.db
      .query("miradorPresence")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();

    const occupants = presences
      .filter((p) => p.lastSeenAt >= cutoff)
      .map((p) => ({
        _id: p._id,
        visitorId: p.visitorId,
        x: p.x,
        y: p.y,
        isSitting: p.isSitting,
        facing: p.facing,
        avatar: p.avatar,
        lastSeenAt: p.lastSeenAt,
      }));

    return {
      room: {
        _id: room._id,
        code: room.code,
        title: room.title,
        isPublic: room.isPublic,
        maxPeople: room.maxPeople,
        lastStarSignalAt: room.lastStarSignalAt,
      },
      occupants,
    };
  },
});

export const createRoom = mutation({
  args: {
    title: v.string(),
    isPublic: v.boolean(),
    maxPeople: v.number(),
  },
  returns: v.object({
    roomId: v.id("miradorRooms"),
    code: v.string(),
  }),
  handler: async (ctx, args) => {
    let code = generateRoomCode();
    for (let i = 0; i < 6; i++) {
      const existing = await ctx.db
        .query("miradorRooms")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique();
      if (!existing) break;
      code = generateRoomCode();
    }

    const title = args.title.trim().slice(0, 36) || "Azotea Nocturna";
    const maxPeople = Math.max(2, Math.min(10, Math.round(args.maxPeople)));

    const roomId = await ctx.db.insert("miradorRooms", {
      code,
      title,
      isPublic: args.isPublic,
      maxPeople,
      lastStarSignalAt: 0,
      createdAt: Date.now(),
    });

    return { roomId, code };
  },
});

export const joinOrSyncPresence = mutation({
  args: {
    roomId: v.id("miradorRooms"),
    visitorId: v.string(),
    x: v.number(),
    y: v.number(),
    isSitting: v.boolean(),
    facing: v.number(),
    avatar: miradorAvatarValidator,
  },
  returns: v.object({
    ok: v.boolean(),
    reason: v.optional(v.string()),
  }),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) {
      return { ok: false, reason: "Sala no encontrada" };
    }

    const existing = await ctx.db
      .query("miradorPresence")
      .withIndex("by_room_visitor", (q) =>
        q.eq("roomId", args.roomId).eq("visitorId", args.visitorId)
      )
      .unique();

    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, {
        x: args.x,
        y: args.y,
        isSitting: args.isSitting,
        facing: args.facing,
        avatar: args.avatar,
        lastSeenAt: now,
      });
      return { ok: true };
    }

    const cutoff = now - STALE_AFTER_MS;
    const allInRoom = await ctx.db
      .query("miradorPresence")
      .withIndex("by_room", (q) => q.eq("roomId", args.roomId))
      .collect();
    const activeCount = allInRoom.filter((p) => p.lastSeenAt >= cutoff).length;

    if (activeCount >= room.maxPeople) {
      return {
        ok: false,
        reason: `Sala llena (${activeCount}/${room.maxPeople})`,
      };
    }

    await ctx.db.insert("miradorPresence", {
      roomId: args.roomId,
      visitorId: args.visitorId,
      x: args.x,
      y: args.y,
      isSitting: args.isSitting,
      facing: args.facing,
      avatar: args.avatar,
      lastSeenAt: now,
    });

    return { ok: true };
  },
});

export const triggerShootingStar = mutation({
  args: { roomId: v.id("miradorRooms") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const room = await ctx.db.get(args.roomId);
    if (!room) return null;
    await ctx.db.patch(args.roomId, {
      lastStarSignalAt: Date.now(),
    });
    return null;
  },
});

export const leaveRoom = mutation({
  args: {
    roomId: v.id("miradorRooms"),
    visitorId: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("miradorPresence")
      .withIndex("by_room_visitor", (q) =>
        q.eq("roomId", args.roomId).eq("visitorId", args.visitorId)
      )
      .unique();
    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return null;
  },
});

export const sendSignal = mutation({
  args: {
    roomId: v.id("miradorRooms"),
    fromVisitorId: v.string(),
    toVisitorId: v.string(),
    kind: v.union(v.literal("offer"), v.literal("answer"), v.literal("ice")),
    payload: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now();
    await ctx.db.insert("miradorSignals", {
      roomId: args.roomId,
      fromVisitorId: args.fromVisitorId,
      toVisitorId: args.toVisitorId,
      kind: args.kind,
      payload: args.payload,
      createdAt: now,
    });
    return null;
  },
});

export const pollSignals = query({
  args: {
    roomId: v.id("miradorRooms"),
    toVisitorId: v.string(),
  },
  returns: v.array(
    v.object({
      _id: v.id("miradorSignals"),
      fromVisitorId: v.string(),
      kind: v.union(v.literal("offer"), v.literal("answer"), v.literal("ice")),
      payload: v.string(),
    })
  ),
  handler: async (ctx, args) => {
    const cutoff = Date.now() - 60_000;
    const rows = await ctx.db
      .query("miradorSignals")
      .withIndex("by_room_to", (q) =>
        q.eq("roomId", args.roomId).eq("toVisitorId", args.toVisitorId)
      )
      .collect();
    return rows
      .filter((r) => r.createdAt >= cutoff)
      .map((r) => ({
        _id: r._id,
        fromVisitorId: r.fromVisitorId,
        kind: r.kind,
        payload: r.payload,
      }));
  },
});

export const ackSignals = mutation({
  args: {
    signalIds: v.array(v.id("miradorSignals")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    for (const id of args.signalIds) {
      const row = await ctx.db.get(id);
      if (row) {
        await ctx.db.delete(id);
      }
    }
    return null;
  },
});

export const getProfile = query({
  args: { visitorId: v.string() },
  returns: v.union(v.null(), miradorAvatarValidator),
  handler: async (ctx, args) => {
    const profile = await ctx.db
      .query("miradorProfiles")
      .withIndex("by_visitorId", (q) => q.eq("visitorId", args.visitorId))
      .unique();
    return profile ? profile.avatar : null;
  },
});

export const saveProfile = mutation({
  args: {
    visitorId: v.string(),
    avatar: miradorAvatarValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("miradorProfiles")
      .withIndex("by_visitorId", (q) => q.eq("visitorId", args.visitorId))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, {
        avatar: args.avatar,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("miradorProfiles", {
        visitorId: args.visitorId,
        avatar: args.avatar,
        updatedAt: Date.now(),
      });
    }
    return null;
  },
});
