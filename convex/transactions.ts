import { v } from "convex/values";
import { mutation, query } from "./_generated/server.js";
import { computeMonthlySnapshot, expandTransactions } from "./forecast";

const transactionArgs = {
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
};

async function requireUserId(ctx: {
  auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
}) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Unauthorized");
  }
  return identity.subject;
}

export const addTransaction = mutation({
  args: transactionArgs,
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    return ctx.db.insert("transactions", {
      userId,
      ...args,
      created_at: Date.now(),
    });
  },
});

export const updateTransaction = mutation({
  args: {
    id: v.id("transactions"),
    ...transactionArgs,
  },
  handler: async (ctx, { id, ...updates }) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db.get(id);
    if (!existing || existing.userId !== userId) {
      throw new Error("Transaction not found");
    }
    await ctx.db.patch(id, updates);
  },
});

export const deleteTransaction = mutation({
  args: {
    id: v.id("transactions"),
  },
  handler: async (ctx, { id }) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db.get(id);
    if (!existing || existing.userId !== userId) {
      throw new Error("Transaction not found");
    }
    await ctx.db.delete(id);
  },
});

export const getTransactions = query({
  args: {
    filter: v.optional(v.union(v.literal("income"), v.literal("expense"))),
  },
  handler: async (ctx, { filter }) => {
    const userId = await requireUserId(ctx);
    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return filter
      ? transactions.filter((transaction) => transaction.type === filter)
      : transactions;
  },
});

export const getForecastData = query({
  args: {
    monthsAhead: v.optional(v.number()),
    startingBalance: v.optional(v.number()),
  },
  handler: async (ctx, { monthsAhead, startingBalance }) => {
    const userId = await requireUserId(ctx);
    const transactions = await ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const summary = computeMonthlySnapshot(transactions);
    const forecast = expandTransactions(
      transactions,
      monthsAhead ?? 12,
      startingBalance ?? 0,
    );

    return {
      currentBalance: forecast.at(-1)?.balance ?? startingBalance ?? 0,
      monthlyIncome: summary.monthlyIncome,
      monthlyExpenses: summary.monthlyExpenses,
      forecast,
    };
  },
});
