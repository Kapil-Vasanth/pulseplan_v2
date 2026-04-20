import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  transactions: defineTable({
    userId: v.string(),
    type: v.union(v.literal("income"), v.literal("expense")),
    title: v.string(),
    amount: v.number(),
    frequency: v.union(
      v.literal("one-time"),
      v.literal("weekly"),
      v.literal("monthly"),
    ),
    start_date: v.number(),
    end_date: v.optional(v.number()),
    created_at: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_type", ["userId", "type"])
    .index("by_user_and_start_date", ["userId", "start_date"]),
});
