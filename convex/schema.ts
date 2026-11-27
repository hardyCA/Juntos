import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const memberRoleValidator = v.union(
  v.literal("adult"),
  v.literal("child")
);

export const movementTypeValidator = v.union(
  v.literal("deposit_safe"),
  v.literal("withdraw_safe"),
  v.literal("return_safe"),
  v.literal("spend_member"),
  v.literal("deposit_child"),
  v.literal("spend_child"),
  v.literal("to_reserve"),
  v.literal("from_reserve")
);

export const cityValidator = v.object({
  name: v.string(),
  lat: v.number(),
  lon: v.number(),
});

export const cravingValidator = v.object({
  text: v.string(),
  icon: v.string(),
  createdAt: v.number(),
});

export const miradorAvatarValidator = v.object({
  name: v.string(),
  genderStyle: v.union(v.literal("boy"), v.literal("girl")),
  hairStyle: v.union(
    v.literal("short"),
    v.literal("messy"),
    v.literal("long"),
    v.literal("bob"),
    v.literal("ponytail")
  ),
  hairColor: v.string(),
  outfit: v.union(
    v.literal("hoodie"),
    v.literal("coat"),
    v.literal("jacket"),
    v.literal("shirt"),
    v.literal("dress"),
    v.literal("shorts")
  ),
  outfitColor: v.string(),
  accessory: v.union(
    v.literal("none"),
    v.literal("headphones"),
    v.literal("scarf"),
    v.literal("cat")
  ),
});

export default defineSchema({
  households: defineTable({
    inviteCode: v.string(),
    name: v.string(),
    safeBalance: v.number(),
    reserveBalance: v.number(),
    cities: v.optional(v.array(cityValidator)),
    createdAt: v.number(),
  }).index("by_inviteCode", ["inviteCode"]),

  members: defineTable({
    householdId: v.id("households"),
    name: v.string(),
    role: memberRoleValidator,
    avatarId: v.string(),
    balance: v.number(),
    isPrivate: v.boolean(),
    craving: v.optional(cravingValidator),
    createdAt: v.number(),
  }).index("by_household", ["householdId"]),

  movements: defineTable({
    householdId: v.id("households"),
    type: movementTypeValidator,
    actorId: v.id("members"),
    actorName: v.string(),
    targetMemberId: v.optional(v.id("members")),
    targetMemberName: v.optional(v.string()),
    amount: v.number(),
    note: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_household_createdAt", ["householdId", "createdAt"]),

  goals: defineTable({
    householdId: v.id("households"),
    title: v.string(),
    description: v.optional(v.string()),
    dueDate: v.optional(v.string()),
    targetAmount: v.optional(v.number()),
    savedAmount: v.number(),
    imageDataUrl: v.optional(v.string()),
    suggestedById: v.optional(v.id("members")),
    suggestedByName: v.optional(v.string()),
    fulfilledById: v.optional(v.id("members")),
    fulfilledByName: v.optional(v.string()),
    completed: v.boolean(),
    createdAt: v.number(),
  }).index("by_household", ["householdId"]),

  obligations: defineTable({
    householdId: v.id("households"),
    kind: v.union(v.literal("debt"), v.literal("receivable")),
    title: v.string(),
    amount: v.number(),
    dueDate: v.optional(v.string()),
    note: v.optional(v.string()),
    settled: v.boolean(),
    createdByName: v.string(),
    createdAt: v.number(),
  }).index("by_household", ["householdId"]),

  miradorRooms: defineTable({
    code: v.string(),
    title: v.string(),
    isPublic: v.boolean(),
    maxPeople: v.number(),
    lastStarSignalAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_code", ["code"])
    .index("by_isPublic", ["isPublic"]),

  miradorPresence: defineTable({
    roomId: v.id("miradorRooms"),
    visitorId: v.string(),
    x: v.number(),
    y: v.number(),
    isSitting: v.boolean(),
    facing: v.number(),
    avatar: miradorAvatarValidator,
    lastSeenAt: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_visitor", ["roomId", "visitorId"]),

  miradorSignals: defineTable({
    roomId: v.id("miradorRooms"),
    fromVisitorId: v.string(),
    toVisitorId: v.string(),
    kind: v.union(v.literal("offer"), v.literal("answer"), v.literal("ice")),
    payload: v.string(),
    createdAt: v.number(),
  }).index("by_room_to", ["roomId", "toVisitorId"]),

  miradorProfiles: defineTable({
    visitorId: v.string(),
    avatar: miradorAvatarValidator,
    updatedAt: v.number(),
  }).index("by_visitorId", ["visitorId"]),

  weddingWishes: defineTable({
    guestName: v.string(),
    attending: v.boolean(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),
});
