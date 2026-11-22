import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listForHousehold = query({
  args: {
    householdId: v.id("households"),
  },
  handler: async (ctx, { householdId }) => {
    const items = await ctx.db
      .query("obligations")
      .withIndex("by_household", (q) => q.eq("householdId", householdId))
      .collect();
    return items.sort((a, b) => {
      if (a.settled !== b.settled) return a.settled ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  },
});

export const createObligation = mutation({
  args: {
    householdId: v.id("households"),
    kind: v.union(v.literal("debt"), v.literal("receivable")),
    title: v.string(),
    amount: v.number(),
    dueDate: v.optional(v.string()),
    note: v.optional(v.string()),
    createdByName: v.string(),
  },
  handler: async (
    ctx,
    { householdId, kind, title, amount, dueDate, note, createdByName }
  ) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) throw new Error("Escribe un concepto");
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("El monto debe ser mayor a 0 Bs");
    }

    const id = await ctx.db.insert("obligations", {
      householdId,
      kind,
      title: cleanTitle,
      amount: Math.round(amount * 100) / 100,
      dueDate: dueDate?.trim() || undefined,
      note: note?.trim() || undefined,
      settled: false,
      createdByName,
      createdAt: Date.now(),
    });
    return { id };
  },
});

export const settleObligation = mutation({
  args: {
    obligationId: v.id("obligations"),
    applyToSafe: v.boolean(),
    actorId: v.id("members"),
  },
  handler: async (ctx, { obligationId, applyToSafe, actorId }) => {
    const item = await ctx.db.get(obligationId);
    if (!item || item.settled) return { ok: true };

    const household = await ctx.db.get(item.householdId);
    const actor = await ctx.db.get(actorId);
    if (!household || !actor) throw new Error("Datos no encontrados");

    if (applyToSafe) {
      if (item.kind === "debt") {
        if (household.safeBalance < item.amount) {
          throw new Error("Saldo insuficiente en la Caja Fuerte");
        }
        await ctx.db.patch(item.householdId, {
          safeBalance: household.safeBalance - item.amount,
        });
        await ctx.db.insert("movements", {
          householdId: item.householdId,
          type: "withdraw_safe",
          actorId,
          actorName: actor.name,
          amount: item.amount,
          note: `Pago: ${item.title}`,
          createdAt: Date.now(),
        });
      } else {
        await ctx.db.patch(item.householdId, {
          safeBalance: household.safeBalance + item.amount,
        });
        await ctx.db.insert("movements", {
          householdId: item.householdId,
          type: "deposit_safe",
          actorId,
          actorName: actor.name,
          amount: item.amount,
          note: `Cobro: ${item.title}`,
          createdAt: Date.now(),
        });
      }
    }

    await ctx.db.patch(obligationId, { settled: true });
    return { ok: true };
  },
});

export const removeObligation = mutation({
  args: {
    obligationId: v.id("obligations"),
  },
  handler: async (ctx, { obligationId }) => {
    await ctx.db.delete(obligationId);
    return { ok: true };
  },
});
