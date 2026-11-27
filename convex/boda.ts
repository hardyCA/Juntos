import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listWishes = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("weddingWishes"),
      guestName: v.string(),
      attending: v.boolean(),
      message: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("weddingWishes")
      .withIndex("by_createdAt")
      .order("desc")
      .take(40);
    return rows.map((r) => ({
      _id: r._id,
      guestName: r.guestName,
      attending: r.attending,
      message: r.message,
      createdAt: r.createdAt,
    }));
  },
});

export const addWish = mutation({
  args: {
    guestName: v.string(),
    attending: v.boolean(),
    message: v.string(),
  },
  returns: v.id("weddingWishes"),
  handler: async (ctx, args) => {
    const guestName = args.guestName.trim().slice(0, 80) || "Invitado";
    const message = args.message.trim().slice(0, 280);
    return await ctx.db.insert("weddingWishes", {
      guestName,
      attending: args.attending,
      message,
      createdAt: Date.now(),
    });
  },
});
