export type TransactionRecord = {
  _id?: string;
  userId: string;
  type: "income" | "expense";
  title: string;
  amount: number;
  frequency: "one-time" | "weekly" | "monthly";
  start_date: number;
  end_date?: number;
  created_at: number;
};

export type ForecastPoint = {
  date: string;
  balance: number;
  income: number;
  expenses: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const toDateKey = (value: number) => new Date(value).toISOString().slice(0, 10);

const addInterval = (timestamp: number, frequency: TransactionRecord["frequency"]) => {
  const date = new Date(timestamp);
  if (frequency === "weekly") {
    return timestamp + 7 * DAY_MS;
  }
  if (frequency === "monthly") {
    date.setMonth(date.getMonth() + 1);
    return date.getTime();
  }
  return Number.POSITIVE_INFINITY;
};

export function expandTransactions(
  transactions: TransactionRecord[],
  monthsAhead = 12,
  startingBalance = 0,
) {
  const horizon = new Date();
  horizon.setHours(0, 0, 0, 0);
  horizon.setMonth(horizon.getMonth() + monthsAhead);
  const horizonTime = horizon.getTime();

  const totals = new Map<string, { income: number; expenses: number }>();

  for (const transaction of transactions) {
    let cursor = transaction.start_date;
    const endTime = transaction.end_date ?? horizonTime;
    while (cursor <= horizonTime && cursor <= endTime) {
      const key = toDateKey(cursor);
      const day = totals.get(key) ?? { income: 0, expenses: 0 };
      if (transaction.type === "income") {
        day.income += transaction.amount;
      } else {
        day.expenses += transaction.amount;
      }
      totals.set(key, day);
      if (transaction.frequency === "one-time") {
        break;
      }
      cursor = addInterval(cursor, transaction.frequency);
    }
  }

  let runningBalance = startingBalance;

  return Array.from(totals.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, total]) => {
      runningBalance += total.income - total.expenses;
      return {
        date,
        balance: runningBalance,
        income: total.income,
        expenses: total.expenses,
      };
    }) satisfies ForecastPoint[];
}

export function computeMonthlySnapshot(transactions: TransactionRecord[]) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  return transactions.reduce(
    (accumulator, transaction) => {
      const date = new Date(transaction.start_date);
      const sameMonth =
        transaction.frequency !== "one-time" ||
        (date.getMonth() === currentMonth && date.getFullYear() === currentYear);

      if (!sameMonth) {
        return accumulator;
      }

      const bucket =
        transaction.type === "income" ? "monthlyIncome" : "monthlyExpenses";
      accumulator[bucket] += transaction.amount;
      return accumulator;
    },
    { monthlyIncome: 0, monthlyExpenses: 0 },
  );
}
