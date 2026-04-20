import { addMonths, addWeeks, isSameMonth } from "date-fns";
import type {
  ForecastPoint,
  ForecastSummary,
  Insight,
  ScenarioChange,
  TransactionInput,
} from "./types";

const toDateKey = (value: number) => new Date(value).toISOString().slice(0, 10);

function nextOccurrence(value: number, frequency: TransactionInput["frequency"]) {
  if (frequency === "weekly") {
    return addWeeks(value, 1).getTime();
  }
  if (frequency === "monthly") {
    return addMonths(value, 1).getTime();
  }
  return Number.POSITIVE_INFINITY;
}

export function expandTransactions(
  transactions: TransactionInput[],
  startingBalance = 0,
  monthsAhead = 12,
) {
  const horizon = addMonths(new Date(), monthsAhead).getTime();
  const totals = new Map<string, { income: number; expenses: number }>();

  for (const transaction of transactions) {
    let cursor = transaction.start_date;
    const endTime = transaction.end_date ?? horizon;

    while (cursor <= horizon && cursor <= endTime) {
      const key = toDateKey(cursor);
      const bucket = totals.get(key) ?? { income: 0, expenses: 0 };
      if (transaction.type === "income") {
        bucket.income += transaction.amount;
      } else {
        bucket.expenses += transaction.amount;
      }
      totals.set(key, bucket);
      if (transaction.frequency === "one-time") {
        break;
      }
      cursor = nextOccurrence(cursor, transaction.frequency);
    }
  }

  let runningBalance = startingBalance;
  return Array.from(totals.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, totalsForDate]) => {
      runningBalance += totalsForDate.income - totalsForDate.expenses;
      return {
        date,
        balance: runningBalance,
        income: totalsForDate.income,
        expenses: totalsForDate.expenses,
      };
    }) satisfies ForecastPoint[];
}

export function getForecastSummary(
  transactions: TransactionInput[],
  startingBalance = 0,
  monthsAhead = 12,
): ForecastSummary {
  const forecast = expandTransactions(transactions, startingBalance, monthsAhead);
  const now = new Date();
  const monthlyIncome = transactions
    .filter(
      (transaction) =>
        transaction.type === "income" &&
        (transaction.frequency !== "one-time" ||
          isSameMonth(new Date(transaction.start_date), now)),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  const monthlyExpenses = transactions
    .filter(
      (transaction) =>
        transaction.type === "expense" &&
        (transaction.frequency !== "one-time" ||
          isSameMonth(new Date(transaction.start_date), now)),
    )
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return {
    currentBalance: forecast.at(-1)?.balance ?? startingBalance,
    monthlyIncome,
    monthlyExpenses,
    forecast,
  };
}

export function getLowestBalancePoint(forecast: ForecastPoint[]) {
  return forecast.reduce<ForecastPoint | null>(
    (lowest, point) => (!lowest || point.balance < lowest.balance ? point : lowest),
    null,
  );
}

export function getNegativeBalancePoints(forecast: ForecastPoint[]) {
  return forecast.filter((point) => point.balance < 0);
}

export function detectInsights(
  forecast: ForecastPoint[],
  monthlyIncome: number,
  monthlyExpenses: number,
): Insight[] {
  const insights: Insight[] = [];
  const firstNegative = forecast.find((point) => point.balance < 0);

  if (firstNegative) {
    const monthsUntil = Math.max(
      0,
      Math.round(
        (new Date(firstNegative.date).getTime() - Date.now()) /
          (30 * 24 * 60 * 60 * 1000),
      ),
    );
    insights.push({
      title: `You may run out of money in about ${monthsUntil} month${monthsUntil === 1 ? "" : "s"}.`,
      tone: "warning",
    });
  } else if (monthlyIncome > monthlyExpenses) {
    insights.push({
      title: "Your recurring income is currently outpacing recurring expenses.",
      tone: "positive",
    });
  }

  if (monthlyExpenses > monthlyIncome) {
    insights.push({
      title: "Your monthly expense load is higher than your recurring income.",
      tone: "warning",
    });
  }

  if (insights.length === 0) {
    insights.push({
      title: "Your forecast is stable, but scenario testing can reveal future pressure points.",
      tone: "neutral",
    });
  }

  return insights;
}

export function createSimulationTransactions(
  transactions: TransactionInput[],
  scenarioChanges: ScenarioChange[],
) {
  const working = new Map(transactions.map((transaction) => [transaction._id!, transaction]));

  for (const change of scenarioChanges) {
    if (change.mode === "delete" && change.targetId) {
      working.delete(change.targetId);
      continue;
    }

    if (!change.transaction) {
      continue;
    }

    const id = change.transaction._id ?? change.id;
    working.set(id, change.transaction);
  }

  return Array.from(working.values());
}

export function exportTransactionsCsv(transactions: TransactionInput[]) {
  const rows = [
    ["Title", "Type", "Amount", "Frequency", "Start Date", "End Date"],
    ...transactions.map((transaction) => [
      transaction.title,
      transaction.type,
      transaction.amount.toString(),
      transaction.frequency,
      new Date(transaction.start_date).toISOString(),
      transaction.end_date ? new Date(transaction.end_date).toISOString() : "",
    ]),
  ];

  return rows.map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
}
