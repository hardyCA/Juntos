import { query } from "./_generated/server";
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
