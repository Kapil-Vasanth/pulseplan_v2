export type TransactionKind = "income" | "expense";
export type TransactionFrequency = "one-time" | "weekly" | "monthly";

export type TransactionInput = {
  _id?: string;
  userId: string;
  type: TransactionKind;
  title: string;
  amount: number;
  frequency: TransactionFrequency;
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

export type ForecastSummary = {
  currentBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  forecast: ForecastPoint[];
};

export type ScenarioChange = {
  id: string;
  mode: "add" | "edit" | "delete";
  transaction?: TransactionInput;
  targetId?: string;
};

export type Insight = {
  title: string;
  tone: "neutral" | "warning" | "positive";
};
