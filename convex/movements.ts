import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listForHousehold = query({
  args: {
    householdId: v.id("households"),
    viewerMemberId: v.id("members"),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { householdId, viewerMemberId, limit }) => {
    const maxItems = Math.min(limit ?? 40, 100);
    const members = await ctx.db
      .query("members")
      .withIndex("by_household", (q) => q.eq("householdId", householdId))
      .collect();

    const privacyById = new Map(members.map((m) => [m._id, m.isPrivate]));

    const raw = await ctx.db
      .query("movements")
      .withIndex("by_household_createdAt", (q) =>
        q.eq("householdId", householdId)
      )
      .order("desc")
      .take(maxItems * 2);

    const visible = raw.filter((m) => {
      if (m.type === "spend_member" && m.actorId !== viewerMemberId) {
        return !(privacyById.get(m.actorId) ?? true);
      }
      return true;
    });

    return visible.slice(0, maxItems);
  },
});

export const undoMovement = mutation({
  args: {
    movementId: v.id("movements"),
    viewerMemberId: v.id("members"),
  },
  handler: async (ctx, { movementId, viewerMemberId }) => {
    const mv = await ctx.db.get(movementId);
    if (!mv) throw new Error("Movimiento no encontrado");

    if (mv.type === "spend_member" && mv.actorId !== viewerMemberId) {
      throw new Error("Solo el dueño puede anular su gasto personal");
    }

    const household = await ctx.db.get(mv.householdId);
    const actor = await ctx.db.get(mv.actorId);
    if (!household || !actor) throw new Error("Datos no encontrados");

    const amt = mv.amount;

    if (mv.type === "deposit_safe") {
      await ctx.db.patch(mv.householdId, {
        safeBalance: Math.max(0, household.safeBalance - amt),
      });
    } else if (mv.type === "withdraw_safe") {
      await ctx.db.patch(mv.householdId, {
        safeBalance: household.safeBalance + amt,
      });
      await ctx.db.patch(mv.actorId, {
        balance: Math.max(0, actor.balance - amt),
      });
    } else if (mv.type === "return_safe") {
      await ctx.db.patch(mv.householdId, {
        safeBalance: Math.max(0, household.safeBalance - amt),
      });
      await ctx.db.patch(mv.actorId, {
        balance: actor.balance + amt,
      });
    } else if (mv.type === "spend_member") {
      await ctx.db.patch(mv.actorId, {
        balance: actor.balance + amt,
      });
    } else if (mv.type === "deposit_child" && mv.targetMemberId) {
      const child = await ctx.db.get(mv.targetMemberId);
      if (child) {
        await ctx.db.patch(mv.targetMemberId, {
          balance: Math.max(0, child.balance - amt),
        });
      }
    } else if (mv.type === "spend_child" && mv.targetMemberId) {
      const child = await ctx.db.get(mv.targetMemberId);
      if (child) {
        await ctx.db.patch(mv.targetMemberId, {
          balance: child.balance + amt,
        });
      }
    } else if (mv.type === "to_reserve") {
      await ctx.db.patch(mv.householdId, {
        safeBalance: household.safeBalance + amt,
        reserveBalance: Math.max(0, household.reserveBalance - amt),
      });
    } else if (mv.type === "from_reserve") {
      await ctx.db.patch(mv.householdId, {
        safeBalance: Math.max(0, household.safeBalance - amt),
        reserveBalance: household.reserveBalance + amt,
      });
    }

    await ctx.db.delete(movementId);
    return { ok: true };
  },
});
