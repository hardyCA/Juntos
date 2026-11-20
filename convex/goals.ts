import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listForHousehold = query({
  args: {
    householdId: v.id("households"),
  },
  handler: async (ctx, { householdId }) => {
    const goals = await ctx.db
      .query("goals")
      .withIndex("by_household", (q) => q.eq("householdId", householdId))
      .collect();
    return goals.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  },
});

export const createGoal = mutation({
  args: {
    householdId: v.id("households"),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    targetAmount: v.optional(v.number()),
    imageDataUrl: v.optional(v.string()),
    suggestedById: v.id("members"),
    suggestedByName: v.string(),
  },
  handler: async (
    ctx,
    {
      householdId,
      title,
      description,
      dueDate,
      targetAmount,
      imageDataUrl,
      suggestedById,
      suggestedByName,
    }
  ) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) throw new Error("Escribe un objetivo o deseo");

    const cleanTarget =
      targetAmount && Number.isFinite(targetAmount) && targetAmount > 0
        ? Math.round(targetAmount * 100) / 100
        : undefined;

    const goalId = await ctx.db.insert("goals", {
      householdId,
      title: cleanTitle,
      description: description?.trim() || undefined,
      dueDate: dueDate?.trim() || undefined,
      targetAmount: cleanTarget,
      savedAmount: 0,
      imageDataUrl,
      suggestedById,
      suggestedByName,
      completed: false,
      createdAt: Date.now(),
    });
    return { goalId };
  },
});

export const fulfillGoal = mutation({
  args: {
    goalId: v.id("goals"),
    fulfilledById: v.id("members"),
    fulfilledByName: v.string(),
  },
  handler: async (ctx, { goalId, fulfilledById, fulfilledByName }) => {
    const goal = await ctx.db.get(goalId);
    if (!goal) throw new Error("Objetivo no encontrado");
    await ctx.db.patch(goalId, {
      completed: true,
      fulfilledById,
      fulfilledByName,
    });
    return { ok: true };
  },
});

export const removeGoal = mutation({
  args: {
    goalId: v.id("goals"),
  },
  handler: async (ctx, { goalId }) => {
    await ctx.db.delete(goalId);
    return { ok: true };
  },
});
