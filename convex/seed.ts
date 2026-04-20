import { mutation } from "./_generated/server.js";

async function requireUserId(ctx: {
  auth: { getUserIdentity: () => Promise<{ subject: string } | null> };
}) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Unauthorized");
  }
  return identity.subject;
}

export const seedSampleData = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    const existing = await ctx.db
      .query("transactions")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    if (existing.length > 0) {
      return { inserted: 0, skipped: true };
    }

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const createdAt = Date.now();

    const seed = [
      {
        userId,
        type: "income" as const,
        title: "Salary",
        amount: 50000,
        frequency: "monthly" as const,
        start_date: monthStart,
        created_at: createdAt,
      },
      {
        userId,
        type: "expense" as const,
        title: "Rent",
        amount: 18000,
        frequency: "monthly" as const,
        start_date: monthStart,
        created_at: createdAt,
      },
      {
        userId,
        type: "expense" as const,
        title: "Groceries",
        amount: 2500,
        frequency: "weekly" as const,
        start_date: now.getTime(),
        created_at: createdAt,
      },
      {
        userId,
        type: "expense" as const,
        title: "Insurance",
        amount: 3200,
        frequency: "monthly" as const,
        start_date: monthStart,
        created_at: createdAt,
      },
      {
        userId,
        type: "income" as const,
        title: "Freelance Project",
        amount: 12000,
        frequency: "one-time" as const,
        start_date: now.getTime() + 10 * 24 * 60 * 60 * 1000,
        created_at: createdAt,
      },
    ];

    for (const transaction of seed) {
      await ctx.db.insert("transactions", transaction);
    }

    return { inserted: seed.length, skipped: false };
  },
});
