import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
  cityValidator,
  memberRoleValidator,
  movementTypeValidator,
} from "./schema";

const DEFAULT_CITIES = [
  { name: "La Paz", lat: -16.4897, lon: -68.1193 },
  { name: "El Alto", lat: -16.5048, lon: -68.1633 },
];

function generateCode(): string {
  const num = Math.floor(100 + Math.random() * 900);
  return `JUNTOS-${num}`;
}

export const createHousehold = mutation({
  args: {
    householdName: v.optional(v.string()),
    members: v.array(
      v.object({
        name: v.string(),
        role: memberRoleValidator,
        avatarId: v.string(),
      })
    ),
  },
  handler: async (ctx, { householdName, members }) => {
    if (members.length === 0) {
      throw new Error("Agrega al menos un miembro");
    }

    let inviteCode = generateCode();
    for (let i = 0; i < 6; i++) {
      const existing = await ctx.db
        .query("households")
        .withIndex("by_inviteCode", (q) => q.eq("inviteCode", inviteCode))
        .unique();
      if (!existing) break;
      inviteCode = generateCode();
    }

    const now = Date.now();
    const householdId = await ctx.db.insert("households", {
      inviteCode,
      name: householdName?.trim() || "Nuestro Hogar",
      safeBalance: 0,
      reserveBalance: 0,
      cities: DEFAULT_CITIES,
      createdAt: now,
    });

    const createdMembers = [];
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      const memberId = await ctx.db.insert("members", {
        householdId,
        name: m.name.trim(),
        role: m.role,
        avatarId: m.avatarId,
        balance: 0,
        isPrivate: m.role === "adult",
        createdAt: now + i,
      });
      createdMembers.push({
        _id: memberId,
        name: m.name.trim(),
        role: m.role,
        avatarId: m.avatarId,
      });
    }

    return {
      householdId,
      inviteCode,
      creatorMemberId: createdMembers[0]._id,
      members: createdMembers,
    };
  },
});

export const getByInviteCode = query({
  args: {
    inviteCode: v.string(),
  },
  handler: async (ctx, { inviteCode }) => {
    const cleanCode = inviteCode.trim().toUpperCase();
    if (!cleanCode) return null;

    const household = await ctx.db
      .query("households")
      .withIndex("by_inviteCode", (q) => q.eq("inviteCode", cleanCode))
      .unique();

    if (!household) return null;

    const members = await ctx.db
      .query("members")
      .withIndex("by_household", (q) => q.eq("householdId", household._id))
      .collect();

    return { household, members };
  },
});

export const getState = query({
  args: {
    householdId: v.id("households"),
    viewerMemberId: v.id("members"),
  },
  handler: async (ctx, { householdId, viewerMemberId }) => {
    const household = await ctx.db.get(householdId);
    if (!household) return null;

    const members = await ctx.db
      .query("members")
      .withIndex("by_household", (q) => q.eq("householdId", householdId))
      .collect();

    const movements = await ctx.db
      .query("movements")
      .withIndex("by_household_createdAt", (q) =>
        q.eq("householdId", householdId)
      )
      .order("desc")
      .take(100);

    let totalIn = 0;
    let totalOut = 0;
    let monthIn = 0;
    let monthOut = 0;
    let prevMonthIn = 0;
    let prevMonthOut = 0;

    // Approximate calendar months from most recent movement or household
    const refDate = new Date(
      movements[0]?.createdAt ?? household.createdAt ?? 0
    );
    const curStart = new Date(
      refDate.getFullYear(),
      refDate.getMonth(),
      1
    ).getTime();
    const prevStart = new Date(
      refDate.getFullYear(),
      refDate.getMonth() - 1,
      1
    ).getTime();

    for (const mv of movements) {
      const isIn = mv.type === "deposit_safe" || mv.type === "return_safe";
      const isOut = mv.type === "withdraw_safe" || mv.type === "to_reserve";
      if (isIn) {
        totalIn += mv.amount;
        if (mv.createdAt >= curStart) monthIn += mv.amount;
        else if (mv.createdAt >= prevStart) prevMonthIn += mv.amount;
      } else if (isOut) {
        totalOut += mv.amount;
        if (mv.createdAt >= curStart) monthOut += mv.amount;
        else if (mv.createdAt >= prevStart) prevMonthOut += mv.amount;
      }
    }

    const sanitizedMembers = members.map((m) => {
      const isMe = m._id === viewerMemberId;
      const isHidden = m.role === "adult" && m.isPrivate && !isMe;
      return {
        _id: m._id,
        householdId: m.householdId,
        name: m.name,
        role: m.role,
        avatarId: m.avatarId,
        balance: isHidden ? null : m.balance,
        isPrivate: m.isPrivate,
        isHidden,
        isMe,
        craving: m.craving,
      };
    });

    return {
      household: {
        ...household,
        cities: household.cities?.length ? household.cities : DEFAULT_CITIES,
      },
      members: sanitizedMembers,
      safeSummary: {
        totalIn,
        totalOut,
        monthIn,
        monthOut,
        prevMonthIn,
        prevMonthOut,
      },
    };
  },
});

export const addCity = mutation({
  args: {
    householdId: v.id("households"),
    city: cityValidator,
  },
  handler: async (ctx, { householdId, city }) => {
    const household = await ctx.db.get(householdId);
    if (!household) throw new Error("Hogar no encontrado");
    const current = household.cities?.length ? household.cities : DEFAULT_CITIES;
    if (current.some((c) => c.name.toLowerCase() === city.name.toLowerCase())) {
      return { ok: true };
    }
    await ctx.db.patch(householdId, {
      cities: [...current, city],
    });
    return { ok: true };
  },
});

export const addMember = mutation({
  args: {
    householdId: v.id("households"),
    name: v.string(),
    role: memberRoleValidator,
    avatarId: v.string(),
  },
  handler: async (ctx, { householdId, name, role, avatarId }) => {
    const cleanName = name.trim();
    if (!cleanName) throw new Error("Escribe un nombre");
    const memberId = await ctx.db.insert("members", {
      householdId,
      name: cleanName,
      role,
      avatarId,
      balance: 0,
      isPrivate: role === "adult",
      createdAt: Date.now(),
    });
    return { memberId };
  },
});

export const toggleMemberPrivacy = mutation({
  args: {
    memberId: v.id("members"),
  },
  handler: async (ctx, { memberId }) => {
    const member = await ctx.db.get(memberId);
    if (!member) throw new Error("Miembro no encontrado");
    const nextPrivate = !member.isPrivate;
    await ctx.db.patch(memberId, { isPrivate: nextPrivate });
    return { isPrivate: nextPrivate };
  },
});

export const setCraving = mutation({
  args: {
    memberId: v.id("members"),
    text: v.string(),
    icon: v.string(),
  },
  handler: async (ctx, { memberId, text, icon }) => {
    const clean = text.trim();
    if (!clean) {
      await ctx.db.patch(memberId, { craving: undefined });
      return { ok: true };
    }
    await ctx.db.patch(memberId, {
      craving: {
        text: clean.slice(0, 28),
        icon,
        createdAt: Date.now(),
      },
    });
    return { ok: true };
  },
});

export const fulfillCraving = mutation({
  args: {
    memberId: v.id("members"),
  },
  handler: async (ctx, { memberId }) => {
    await ctx.db.patch(memberId, { craving: undefined });
    return { ok: true };
  },
});

export const executeAction = mutation({
  args: {
    householdId: v.id("households"),
    actorId: v.id("members"),
    targetMemberId: v.optional(v.id("members")),
    action: movementTypeValidator,
    amount: v.number(),
    note: v.optional(v.string()),
  },
  handler: async (
    ctx,
    { householdId, actorId, targetMemberId, action, amount, note }
  ) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("El monto debe ser mayor a 0 Bs");
    }

    const cleanAmount = Math.round(amount * 100) / 100;
    const cleanNote = note?.trim() ? note.trim() : undefined;
    const now = Date.now();

    const household = await ctx.db.get(householdId);
    if (!household) throw new Error("Hogar no encontrado");

    const actor = await ctx.db.get(actorId);
    if (!actor || actor.householdId !== householdId) {
      throw new Error("Miembro no válido");
    }

    let targetName: string | undefined;

    if (action === "deposit_safe") {
      await ctx.db.patch(householdId, {
        safeBalance: household.safeBalance + cleanAmount,
      });
    } else if (action === "withdraw_safe") {
      if (household.safeBalance < cleanAmount) {
        throw new Error("Saldo insuficiente en la Caja Fuerte");
      }
      await ctx.db.patch(householdId, {
        safeBalance: household.safeBalance - cleanAmount,
      });
      await ctx.db.patch(actorId, {
        balance: actor.balance + cleanAmount,
      });
    } else if (action === "return_safe") {
      if (actor.balance < cleanAmount) {
        throw new Error("Saldo insuficiente en tu bolsillo");
      }
      await ctx.db.patch(actorId, {
        balance: actor.balance - cleanAmount,
      });
      await ctx.db.patch(householdId, {
        safeBalance: household.safeBalance + cleanAmount,
      });
    } else if (action === "spend_member") {
      if (actor.balance < cleanAmount) {
        throw new Error("Saldo insuficiente en tu bolsillo");
      }
      await ctx.db.patch(actorId, {
        balance: actor.balance - cleanAmount,
      });
    } else if (action === "deposit_child" || action === "spend_child") {
      if (!targetMemberId) throw new Error("Falta elegir al peque");
      const child = await ctx.db.get(targetMemberId);
      if (!child || child.householdId !== householdId) {
        throw new Error("Miembro no encontrado");
      }
      targetName = child.name;
      if (action === "deposit_child") {
        await ctx.db.patch(targetMemberId, {
          balance: child.balance + cleanAmount,
        });
      } else {
        if (child.balance < cleanAmount) {
          throw new Error(`Saldo insuficiente en ${child.name}`);
        }
        await ctx.db.patch(targetMemberId, {
          balance: child.balance - cleanAmount,
        });
      }
    } else if (action === "to_reserve") {
      if (household.safeBalance < cleanAmount) {
        throw new Error("Saldo insuficiente en la Caja Fuerte");
      }
      await ctx.db.patch(householdId, {
        safeBalance: household.safeBalance - cleanAmount,
        reserveBalance: household.reserveBalance + cleanAmount,
      });
    } else if (action === "from_reserve") {
      if (household.reserveBalance < cleanAmount) {
        throw new Error("Saldo insuficiente en Reserva");
      }
      await ctx.db.patch(householdId, {
        reserveBalance: household.reserveBalance - cleanAmount,
        safeBalance: household.safeBalance + cleanAmount,
      });
    }

    await ctx.db.insert("movements", {
      householdId,
      type: action,
      actorId,
      actorName: actor.name,
      targetMemberId,
      targetMemberName: targetName,
      amount: cleanAmount,
      note: cleanNote,
      createdAt: now,
    });

    return { ok: true };
  },
});
