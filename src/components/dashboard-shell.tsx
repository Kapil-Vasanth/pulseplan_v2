import { useMemo, useState } from "react";
import { ChevronDown, Download, Plus, Sparkles } from "lucide-react";
import { ForecastAssistant } from "./forecast-assistant";
import { MetricsGrid } from "./metrics-grid";
import { ScenarioStudio } from "./scenario-studio";
import { ThemeToggle } from "./theme-toggle";
import { TransactionFormDialog } from "./transaction-form-dialog";
import { TransactionsTable } from "./transactions-table";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { exportTransactionsCsv, getForecastSummary } from "../lib/forecast";
import { formatCurrency } from "../lib/utils";
import type {
  ForecastPoint,
  ForecastSummary,
  Insight,
  ScenarioChange,
  TransactionInput,
} from "../lib/types";

type DashboardShellProps = {
  user: { name?: string | null; email?: string | null };
  transactions: TransactionInput[];
  simulatedTransactions: TransactionInput[];
  forecastSummary: ForecastSummary;
  lowestPoint: ForecastPoint | null;
  insights: Insight[];
  onSeed: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddTransaction: (values: {
    title: string;
    type: "income" | "expense";
    amount: number;
    frequency: "one-time" | "weekly" | "monthly";
    start_date: number;
    end_date?: number;
  }) => Promise<void>;
  onUpdateTransaction: (
    id: string,
    values: {
      title: string;
      type: "income" | "expense";
      amount: number;
      frequency: "one-time" | "weekly" | "monthly";
      start_date: number;
      end_date?: number;
    },
  ) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
  scenarioChanges: ScenarioChange[];
  onScenarioChanges: (changes: ScenarioChange[]) => void;
  forecastMonths: number;
  onForecastMonthsChange: (months: number) => void;
};

export function DashboardShell({
  user,
  transactions,
  simulatedTransactions,
  forecastSummary,
  lowestPoint,
  insights,
  onSeed,
  onSignOut,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
  scenarioChanges,
  onScenarioChanges,
  forecastMonths,
  onForecastMonthsChange,
}: DashboardShellProps) {
  const [activeSection, setActiveSection] = useState<"dashboard" | "transactions" | "simulate">(
    "dashboard",
  );
  const [filter, setFilter] = useState<"all" | "income" | "expense">("all");
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionInput | null>(null);

  const filteredTransactions = useMemo(() => {
    if (filter === "all") {
      return transactions;
    }
    return transactions.filter((transaction) => transaction.type === filter);
  }, [filter, transactions]);

  const currentSummary = useMemo(
    () => getForecastSummary(transactions, 0, forecastMonths),
    [forecastMonths, transactions],
  );

  const exportCsv = () => {
    const csv = exportTransactionsCsv(simulatedTransactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pulseplan-transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(95,170,216,0.16),_transparent_22%),linear-gradient(180deg,_#f8fbff,_#f3f7fb_40%,_#eef4f8)] px-4 py-5 text-slate-900 dark:bg-[radial-gradient(circle_at_top,_rgba(98,114,176,0.26),_transparent_22%),linear-gradient(180deg,_#23283c,_#1d2233_36%,_#171c2b)] dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-5">
        <section className="overflow-hidden rounded-[30px] border border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(247,250,253,0.98))] shadow-[0_20px_60px_rgba(66,93,122,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(71,79,116,0.78),rgba(39,45,69,0.82))] dark:shadow-[0_30px_80px_rgba(8,12,24,0.45)]">
          <div className="grid gap-5 border-b border-slate-200/80 px-6 py-5 dark:border-white/10 xl:grid-cols-[auto_auto_1fr] xl:items-center">
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(180deg,rgba(207,242,247,0.9),rgba(219,234,254,0.9))] text-cyan-700 shadow-inner shadow-cyan-200/40 dark:bg-cyan-400/12 dark:text-cyan-200">
                <div className="h-5 w-5 rounded-full bg-[linear-gradient(135deg,#77d4f2,#7c8df6)] opacity-95" />
              </div>
              <div>
                <p className="text-[1.65rem] font-semibold tracking-tight text-slate-900 dark:text-white">Finance Forecaster</p>
                <p className="text-xs uppercase tracking-[0.32em] text-slate-500 dark:text-slate-400">
                  Simulation Forecasting Studio
                </p>
              </div>
            </div>

            <div className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white/85 p-1 shadow-sm dark:border-white/10 dark:bg-white/5">
              {[
                ["dashboard", "Dashboard"],
                ["transactions", "Transactions"],
                ["simulate", "Simulate"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveSection(key as typeof activeSection)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    activeSection === key
                      ? "bg-[linear-gradient(180deg,#67b49e,#4a8c7d)] text-white shadow-[0_8px_18px_rgba(63,127,114,0.25)]"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-start gap-3 xl:justify-end">
              <ThemeToggle />
              <Select
                value={String(forecastMonths)}
                onValueChange={(value) => onForecastMonthsChange(Number(value))}
              >
                <SelectTrigger className="w-[132px] border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="12">12 months</SelectItem>
                  <SelectItem value="24">24 months</SelectItem>
                  <SelectItem value="36">36 months</SelectItem>
                  <SelectItem value="60">5 years</SelectItem>
                  <SelectItem value="120">10 years</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={exportCsv}
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
              >
                <Download className="mr-2 size-4" />
                Export CSV
              </Button>
              <Button
                variant="outline"
                onClick={onSeed}
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
              >
                <Sparkles className="mr-2 size-4" />
                Load sample data
              </Button>
              <Button
                variant="outline"
                onClick={onSignOut}
                className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
              >
                Sign out
              </Button>
              <TransactionFormDialog
                trigger={
                  <Button className="rounded-full bg-[linear-gradient(180deg,#67b49e,#3f7f72)] text-white hover:opacity-95">
                    <Plus className="mr-2 size-4" />
                    Add transaction
                  </Button>
                }
                onSubmit={onAddTransaction}
              />
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 shadow-sm dark:border-white/10 dark:bg-white/5">
                <div className="text-right leading-tight">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Welcome</p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{user.name ?? user.email ?? "there"}</p>
                </div>
                <div className="flex size-9 items-center justify-center rounded-full bg-[linear-gradient(180deg,#b8c4dc,#7987aa)] text-sm font-semibold text-slate-900">
                  {(user.name ?? user.email ?? "U").charAt(0).toUpperCase()}
                </div>
                <ChevronDown className="size-4 text-slate-500 dark:text-slate-400" />
              </div>
            </div>
          </div>

          <div className="grid gap-4 px-6 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="space-y-3">
              <p className="text-sm uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Current Forecast Session</p>
              <h1 className="max-w-4xl font-serif text-[2rem] leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[2.35rem]">
                Compare your current plan against simulated what-if scenarios before making the move.
              </h1>
              <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                Track longer horizons, test temporary changes, and keep your real transactions separate from experiments.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[440px]">
              <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Current</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(forecastSummary.currentBalance)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Income</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(forecastSummary.monthlyIncome)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm dark:border-white/10 dark:bg-white/5">
                <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Expenses</p>
                <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
                  {formatCurrency(forecastSummary.monthlyExpenses)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {activeSection === "dashboard" ? (
          <>
            <MetricsGrid
              currentBalance={forecastSummary.currentBalance}
              monthlyIncome={forecastSummary.monthlyIncome}
              monthlyExpenses={forecastSummary.monthlyExpenses}
              lowestPoint={lowestPoint}
            />

            <Card className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(247,250,253,0.94))] shadow-[0_25px_60px_rgba(66,93,122,0.16)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(65,74,107,0.72),rgba(35,41,63,0.86))] dark:shadow-[0_25px_60px_rgba(10,14,28,0.35)]">
              <CardHeader>
                <CardTitle className="text-slate-900 dark:text-white">Forecast snapshot</CardTitle>
                <CardDescription className="text-slate-500 dark:text-slate-400">
                  A quick view of your current path. Switch to Simulate Scenario to test what-if changes.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScenarioStudio
                  currentForecast={currentSummary.forecast}
                  simulatedForecast={forecastSummary.forecast}
                  transactions={transactions}
                  scenarioChanges={scenarioChanges}
                  onScenarioChanges={onScenarioChanges}
                  insights={insights}
                />
              </CardContent>
            </Card>
          </>
        ) : null}

        {activeSection === "simulate" ? (
          <ScenarioStudio
            currentForecast={currentSummary.forecast}
            simulatedForecast={forecastSummary.forecast}
            transactions={transactions}
            scenarioChanges={scenarioChanges}
            onScenarioChanges={onScenarioChanges}
            insights={insights}
          />
        ) : null}

        {activeSection === "transactions" ? (
          <Card className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(247,250,253,0.94))] shadow-[0_25px_60px_rgba(66,93,122,0.16)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(65,74,107,0.72),rgba(35,41,63,0.86))] dark:shadow-[0_25px_60px_rgba(10,14,28,0.35)]">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-slate-900 dark:text-white">Transactions</CardTitle>
                <CardDescription className="text-slate-500 dark:text-slate-400">
                  Manage saved income and expenses with type filters and quick edits.
                </CardDescription>
              </div>
              <Tabs value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
                <TabsList className="bg-slate-100 dark:bg-white/5">
                  <TabsTrigger value="all">All</TabsTrigger>
                  <TabsTrigger value="income">Income</TabsTrigger>
                  <TabsTrigger value="expense">Expenses</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            <CardContent>
              <TransactionsTable
                transactions={filteredTransactions}
                onEdit={(transaction) => {
                  setSelectedTransaction(transaction);
                }}
                onDelete={onDeleteTransaction}
              />
            </CardContent>
          </Card>
        ) : null}
      </div>

      <ForecastAssistant
        transactions={simulatedTransactions}
        forecastSummary={forecastSummary}
        lowestPoint={lowestPoint}
        insights={insights}
        forecastMonths={forecastMonths}
      />

      <TransactionFormDialog
        open={!!selectedTransaction}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTransaction(null);
          }
        }}
        transaction={selectedTransaction}
        onSubmit={async (values) => {
          if (!selectedTransaction?._id) {
            return;
          }
          await onUpdateTransaction(selectedTransaction._id, values);
          setSelectedTransaction(null);
        }}
      />
    </main>
  );
}
