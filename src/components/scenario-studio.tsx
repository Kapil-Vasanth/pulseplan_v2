import { useMemo, useState } from "react";
import { addMonths, format } from "date-fns";
import {
  BanknoteArrowUp,
  BriefcaseBusiness,
  CreditCard,
  PencilLine,
  Lightbulb,
  PlusCircle,
  RefreshCcw,
  ShieldCheck,
  TriangleAlert,
  Trash2,
} from "lucide-react";
import { ForecastChart } from "./forecast-chart";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { formatCurrency } from "../lib/utils";
import type {
  ForecastPoint,
  Insight,
  ScenarioChange,
  TransactionFrequency,
  TransactionInput,
  TransactionKind,
} from "../lib/types";

type ScenarioStudioProps = {
  currentForecast: ForecastPoint[];
  simulatedForecast: ForecastPoint[];
  transactions: TransactionInput[];
  scenarioChanges: ScenarioChange[];
  onScenarioChanges: (changes: ScenarioChange[]) => void;
  insights: Insight[];
};

type ScenarioTemplate = {
  id: "emi" | "income" | "expense";
  title: string;
  subtitle: string;
  icon: typeof CreditCard;
  values: {
    label: string;
    type: TransactionKind;
    amount: string;
    frequency: TransactionFrequency;
    durationMonths: string;
  };
};

const scenarioTemplates: ScenarioTemplate[] = [
  {
    id: "emi",
    title: "Add EMI",
    subtitle: "Create a new recurring payment",
    icon: CreditCard,
    values: {
      label: "Car EMI",
      type: "expense",
      amount: "20000",
      frequency: "monthly",
      durationMonths: "24",
    },
  },
  {
    id: "income",
    title: "Increase Income",
    subtitle: "Model a raise or side income",
    icon: BanknoteArrowUp,
    values: {
      label: "Income Boost",
      type: "income",
      amount: "15000",
      frequency: "monthly",
      durationMonths: "12",
    },
  },
  {
    id: "expense",
    title: "One-Time Expense",
    subtitle: "Plan for a large future purchase",
    icon: BriefcaseBusiness,
    values: {
      label: "Emergency Expense",
      type: "expense",
      amount: "45000",
      frequency: "one-time",
      durationMonths: "1",
    },
  },
];

const defaultTemplate = scenarioTemplates[0];

function getDurationMonths(transaction: TransactionInput) {
  if (transaction.frequency === "one-time") {
    return "1";
  }

  if (!transaction.end_date) {
    return "12";
  }

  return String(
    Math.max(
      1,
      Math.round(
        (transaction.end_date - transaction.start_date) / (30 * 24 * 60 * 60 * 1000),
      ) + 1,
    ),
  );
}

function toMonthValue(value: number) {
  return format(new Date(value), "yyyy-MM");
}

export function ScenarioStudio({
  currentForecast,
  simulatedForecast,
  transactions,
  scenarioChanges,
  onScenarioChanges,
  insights,
}: ScenarioStudioProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<ScenarioTemplate>(defaultTemplate);
  const [sourceId, setSourceId] = useState<string>("new");
  const [transactionType, setTransactionType] = useState<TransactionKind>(defaultTemplate.values.type);
  const [label, setLabel] = useState(defaultTemplate.values.label);
  const [amount, setAmount] = useState(defaultTemplate.values.amount);
  const [frequency, setFrequency] = useState<TransactionFrequency>(defaultTemplate.values.frequency);
  const [durationMonths, setDurationMonths] = useState(defaultTemplate.values.durationMonths);
  const [startMonth, setStartMonth] = useState(format(addMonths(new Date(), 1), "yyyy-MM"));
  const [editingScenarioId, setEditingScenarioId] = useState<string | null>(null);
  const [comparisonView, setComparisonView] = useState<"chart" | "table">("chart");

  const activeScenarioEntries = scenarioChanges.filter(
    (change): change is ScenarioChange & { transaction: TransactionInput } =>
      !!change.transaction && change.mode !== "delete",
  );

  const selectableTransactions = useMemo(
    () =>
      [...transactions].sort((left, right) => {
        if (left.type !== right.type) {
          return left.type === "income" ? -1 : 1;
        }
        return left.title.localeCompare(right.title);
      }),
    [transactions],
  );

  const negativePoint = simulatedForecast.find((point) => point.balance < 0) ?? null;
  const lowestPoint = simulatedForecast.reduce<ForecastPoint | null>(
    (lowest, point) => (!lowest || point.balance < lowest.balance ? point : lowest),
    null,
  );
  const simulatedEnd = simulatedForecast.at(-1)?.balance ?? 0;
  const currentEnd = currentForecast.at(-1)?.balance ?? 0;
  const delta = simulatedEnd - currentEnd;

  const simulationSummary = useMemo(() => {
    if (!negativePoint) {
      return {
        headline: "This simulation stays cash-positive over the next 12 months.",
        suggestion: "You can use this as a safe baseline and keep refining only the biggest items.",
      };
    }

    const monthsUntil = Math.max(
      1,
      Math.round((new Date(negativePoint.date).getTime() - Date.now()) / (30 * 24 * 60 * 60 * 1000)),
    );

    return {
      headline: `This scenario creates a deficit in about ${monthsUntil} month${monthsUntil === 1 ? "" : "s"}.`,
      suggestion: "Try reducing the expense, delaying the start month, or increasing income to recover the balance.",
    };
  }, [negativePoint]);

  const comparisonRows = useMemo(() => {
    const currentMap = new Map(currentForecast.map((point) => [point.date, point.balance]));
    const simulatedMap = new Map(simulatedForecast.map((point) => [point.date, point.balance]));

    return Array.from(new Set([...currentMap.keys(), ...simulatedMap.keys()]))
      .sort((left, right) => left.localeCompare(right))
      .slice(0, 12)
      .map((date) => {
        const currentBalance = currentMap.get(date) ?? 0;
        const simulatedBalance = simulatedMap.get(date) ?? 0;
        return {
          date,
          currentBalance,
          simulatedBalance,
          delta: simulatedBalance - currentBalance,
        };
      });
  }, [currentForecast, simulatedForecast]);

  const applyTemplate = (template: ScenarioTemplate) => {
    setSelectedTemplate(template);
    setSourceId("new");
    setTransactionType(template.values.type);
    setLabel(template.values.label);
    setAmount(template.values.amount);
    setFrequency(template.values.frequency);
    setDurationMonths(template.values.durationMonths);
    setStartMonth(format(addMonths(new Date(), 1), "yyyy-MM"));
    setEditingScenarioId(null);
  };

  const resetDraft = () => {
    setSelectedTemplate(defaultTemplate);
    setSourceId("new");
    setTransactionType(defaultTemplate.values.type);
    setLabel(defaultTemplate.values.label);
    setAmount(defaultTemplate.values.amount);
    setFrequency(defaultTemplate.values.frequency);
    setDurationMonths(defaultTemplate.values.durationMonths);
    setStartMonth(format(addMonths(new Date(), 1), "yyyy-MM"));
    setEditingScenarioId(null);
  };

  const applySource = (nextSourceId: string) => {
    setSourceId(nextSourceId);
    setEditingScenarioId(null);

    if (nextSourceId === "new") {
      applyTemplate(selectedTemplate);
      return;
    }

    const baseTransaction = transactions.find((transaction) => transaction._id === nextSourceId);
    if (!baseTransaction) {
      return;
    }

    const matchingTemplate =
      scenarioTemplates.find((template) => template.values.type === baseTransaction.type) ??
      defaultTemplate;

    setSelectedTemplate(matchingTemplate);
    setTransactionType(baseTransaction.type);
    setLabel(baseTransaction.title);
    setAmount(baseTransaction.amount.toString());
    setFrequency(baseTransaction.frequency);
    setDurationMonths(getDurationMonths(baseTransaction));
    setStartMonth(toMonthValue(baseTransaction.start_date));
  };

  const loadScenarioForEditing = (change: ScenarioChange & { transaction: TransactionInput }) => {
    const matchingTemplate =
      scenarioTemplates.find((template) => template.values.type === change.transaction.type) ??
      defaultTemplate;

    setSelectedTemplate(matchingTemplate);
    setSourceId(change.targetId ?? (change.mode === "edit" ? change.transaction._id ?? "new" : "new"));
    setEditingScenarioId(change.id);
    setTransactionType(change.transaction.type);
    setLabel(change.transaction.title);
    setAmount(change.transaction.amount.toString());
    setFrequency(change.transaction.frequency);
    setDurationMonths(getDurationMonths(change.transaction));
    setStartMonth(toMonthValue(change.transaction.start_date));
  };

  const removeScenario = (id: string) => {
    onScenarioChanges(scenarioChanges.filter((scenario) => scenario.id !== id));
    if (editingScenarioId === id) {
      resetDraft();
    }
  };

  const runSimulation = () => {
    const numericAmount = Number(amount);
    const months = Math.max(1, Number(durationMonths) || 1);
    const trimmedLabel = label.trim();
    if (!numericAmount || !trimmedLabel) {
      return;
    }

    const startDate = new Date(`${startMonth}-01T00:00:00`).getTime();
    const endDate =
      frequency === "one-time" ? undefined : addMonths(startDate, Math.max(months - 1, 0)).getTime();
    const baseTransaction =
      sourceId !== "new"
        ? transactions.find((transaction) => transaction._id === sourceId)
        : undefined;
    const scenarioId = editingScenarioId ?? crypto.randomUUID();
    const transactionId = sourceId !== "new" ? sourceId : `scenario-${scenarioId}`;

    const nextChange: ScenarioChange = {
      id: scenarioId,
      mode: sourceId === "new" ? "add" : "edit",
      targetId: sourceId !== "new" ? sourceId : undefined,
      transaction: {
        _id: transactionId,
        userId: baseTransaction?.userId ?? transactions[0]?.userId ?? "scenario",
        title: trimmedLabel,
        amount: numericAmount,
        type: transactionType,
        frequency,
        start_date: startDate,
        end_date: endDate,
        created_at: baseTransaction?.created_at ?? Date.now(),
      },
    };

    const withoutCurrentEdit = editingScenarioId
      ? scenarioChanges.filter((change) => change.id !== editingScenarioId)
      : scenarioChanges.filter((change) => change.targetId !== nextChange.targetId || !nextChange.targetId);

    onScenarioChanges([...withoutCurrentEdit, nextChange]);
    resetDraft();
  };

  return (
    <section className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)_320px]">
      <Card className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,250,253,0.98))] shadow-[0_20px_50px_rgba(66,93,122,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(63,70,101,0.72),rgba(34,40,61,0.88))] dark:shadow-[0_25px_60px_rgba(10,14,28,0.35)]">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-white/10">
          <CardTitle className="text-slate-900 dark:text-white">Scenario Builder</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Simulate change</p>
            {scenarioTemplates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => applyTemplate(template)}
                className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left transition hover:border-cyan-300/60 hover:bg-cyan-50/40 dark:border-white/10 dark:bg-white/5 dark:hover:border-cyan-300/30 dark:hover:bg-white/10"
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-100">
                  <template.icon className="size-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-900 dark:text-white">{template.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{template.subtitle}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label>Base transaction</Label>
            <Select value={sourceId} onValueChange={applySource}>
              <SelectTrigger>
                <SelectValue placeholder="Pick a saved transaction or create a new one" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">New temporary transaction</SelectItem>
                {selectableTransactions.map((transaction) => (
                  <SelectItem key={transaction._id} value={transaction._id!}>
                    {transaction.title} · {transaction.type} · {formatCurrency(transaction.amount)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick an existing item to test edits without changing the saved record.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {sourceId === "new" ? "Selected plan" : "Editing temporary override"}
                </p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white">
                  {label || selectedTemplate.values.label}: {formatCurrency(Number(amount || 0))}
                </p>
              </div>
              <Badge className="rounded-full border border-emerald-300/40 bg-emerald-50 px-3 py-1 capitalize text-emerald-700 hover:bg-emerald-50 dark:border-emerald-300/20 dark:bg-emerald-400/10 dark:text-emerald-100 dark:hover:bg-emerald-400/10">
                {frequency}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              <div className="space-y-2">
                <Label htmlFor="sim-label">Title</Label>
                <Input
                  id="sim-label"
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={transactionType}
                    onValueChange={(value) => setTransactionType(value as "income" | "expense")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sim-amount">Amount</Label>
                  <Input
                    id="sim-amount"
                    type="number"
                    min="0"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Frequency</Label>
                  <Select
                    value={frequency}
                    onValueChange={(value) =>
                      setFrequency(value as "one-time" | "weekly" | "monthly")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one-time">One-time</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="sim-start-month">Start month</Label>
                  <Input
                    id="sim-start-month"
                    type="month"
                    value={startMonth}
                    onChange={(event) => setStartMonth(event.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Duration</Label>
                  <Select
                    value={frequency === "one-time" ? "1" : durationMonths}
                    onValueChange={setDurationMonths}
                    disabled={frequency === "one-time"}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 month</SelectItem>
                      <SelectItem value="3">3 months</SelectItem>
                      <SelectItem value="6">6 months</SelectItem>
                      <SelectItem value="12">1 year</SelectItem>
                      <SelectItem value="24">2 years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          {activeScenarioEntries.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  Active simulations
                </p>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {activeScenarioEntries.length} item{activeScenarioEntries.length === 1 ? "" : "s"}
                </p>
              </div>
              <div className="space-y-2">
                {activeScenarioEntries.map((change) => (
                  <div
                    key={change.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-white/10 dark:bg-white/5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-white">
                          {change.transaction.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {change.transaction.type} • {formatCurrency(change.transaction.amount)} •{" "}
                          {change.transaction.frequency}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="outline"
                          className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
                          onClick={() => loadScenarioForEditing(change)}
                        >
                          <PencilLine className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="outline"
                          className="border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/20"
                          onClick={() => removeScenario(change.id)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            <Button
              className="h-11 rounded-2xl bg-[linear-gradient(180deg,#67b49e,#3f7f72)] text-white hover:opacity-95"
              onClick={runSimulation}
            >
              <PlusCircle className="mr-2 size-4" />
              {editingScenarioId ? "Save Simulation" : "Run Simulation"}
            </Button>
            <Button
              variant="outline"
              className="h-11 rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
              onClick={() => {
                if (editingScenarioId) {
                  resetDraft();
                  return;
                }
                onScenarioChanges([]);
              }}
            >
              <RefreshCcw className="mr-2 size-4" />
              {editingScenarioId ? "Cancel Edit" : "Reset Simulation"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,250,253,0.98))] shadow-[0_20px_50px_rgba(66,93,122,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(63,70,101,0.72),rgba(34,40,61,0.88))] dark:shadow-[0_25px_60px_rgba(10,14,28,0.35)]">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-slate-900 dark:text-white">Current Plan vs Simulated Plan</CardTitle>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setComparisonView("chart")}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  comparisonView === "chart"
                    ? "border-cyan-300/40 bg-cyan-50 text-cyan-700 dark:border-cyan-300/20 dark:bg-cyan-400/10 dark:text-cyan-100"
                    : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                }`}
              >
                Comparison Chart
              </button>
              <button
                type="button"
                onClick={() => setComparisonView("table")}
                className={`rounded-full border px-3 py-1 text-sm transition ${
                  comparisonView === "table"
                    ? "border-cyan-300/40 bg-cyan-50 text-cyan-700 dark:border-cyan-300/20 dark:bg-cyan-400/10 dark:text-cyan-100"
                    : "border-slate-200 bg-white text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
                }`}
              >
                Comparison Table
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-5">
          {comparisonView === "chart" ? (
            <>
              <ForecastChart data={simulatedForecast} comparisonData={currentForecast} />

              <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
                <ForecastChart
                  data={simulatedForecast.slice(0, 8)}
                  comparisonData={currentForecast.slice(0, 8)}
                  compact
                />
              </div>
            </>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-white/10 dark:bg-white/5">
              <div className="grid grid-cols-[140px_1fr_1fr_1fr] gap-3 border-b border-slate-200 px-4 py-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:border-white/10 dark:text-slate-400">
                <span>Date</span>
                <span>Current</span>
                <span>Simulated</span>
                <span>Delta</span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-white/10">
                {comparisonRows.map((row) => (
                  <div
                    key={row.date}
                    className="grid grid-cols-[140px_1fr_1fr_1fr] gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <span>{format(new Date(row.date), "MMM yyyy")}</span>
                    <span>{formatCurrency(row.currentBalance)}</span>
                    <span>{formatCurrency(row.simulatedBalance)}</span>
                    <span className={row.delta >= 0 ? "text-emerald-600 dark:text-emerald-300" : "text-rose-600 dark:text-rose-300"}>
                      {row.delta >= 0 ? "+" : ""}
                      {formatCurrency(row.delta)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-amber-200/60 bg-amber-50/70 p-4 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-100">
            <div className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 size-5 text-amber-500" />
              <div className="space-y-2">
                <p className="font-semibold">{simulationSummary.headline}</p>
                <p className="text-sm text-amber-800/90 dark:text-amber-100/80">
                  Suggestion: {simulationSummary.suggestion}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,250,253,0.98))] shadow-[0_20px_50px_rgba(66,93,122,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(63,70,101,0.72),rgba(34,40,61,0.88))] dark:shadow-[0_25px_60px_rgba(10,14,28,0.35)]">
        <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-white/10">
          <CardTitle className="text-slate-900 dark:text-white">Simulation Insights</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <div className="space-y-4">
            {insights.map((insight) => (
              <div
                key={insight.title}
                className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5"
              >
                <div className="flex items-start gap-3">
                  {insight.tone === "warning" ? (
                    <TriangleAlert className="mt-0.5 size-5 text-amber-500" />
                  ) : (
                    <ShieldCheck className="mt-0.5 size-5 text-emerald-500" />
                  )}
                  <p className="text-sm text-slate-600 dark:text-slate-300">{insight.title}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
            <div className="rounded-3xl border border-emerald-200/70 bg-emerald-50/80 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/10">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-emerald-500" />
                <p className="font-semibold text-emerald-900 dark:text-emerald-100">Safe</p>
              </div>
              <p className="mt-2 text-sm text-emerald-800/90 dark:text-emerald-100/80">
                {negativePoint
                  ? "Your current assumptions are under pressure."
                  : "You can afford this simulated plan with the current balance path."}
              </p>
            </div>
            <div className="rounded-3xl border border-rose-200/70 bg-rose-50/80 p-4 dark:border-rose-500/20 dark:bg-rose-500/10">
              <div className="flex items-center gap-2">
                <TriangleAlert className="size-5 text-rose-500" />
                <p className="font-semibold text-rose-900 dark:text-rose-100">Deficit Risk</p>
              </div>
              <p className="mt-2 text-sm text-rose-800/90 dark:text-rose-100/80">
                {negativePoint
                  ? `Expected around ${format(new Date(negativePoint.date), "MMM yyyy")} at ${formatCurrency(negativePoint.balance)}.`
                  : `No deficit in the next 12 months. Delta vs current plan: ${formatCurrency(delta)}.`}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-white/5">
            <p className="text-sm text-slate-500 dark:text-slate-400">Lowest simulated point</p>
            <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">
              {lowestPoint
                ? `${formatCurrency(lowestPoint.balance)} in ${format(new Date(lowestPoint.date), "MMM yyyy")}`
                : "No forecast available"}
            </p>
          </div>

          <div className="space-y-3">
            <Button className="h-11 w-full rounded-2xl bg-[linear-gradient(180deg,#67b49e,#3f7f72)] text-white hover:opacity-95">
              Adjust Further
            </Button>
            <Button
              variant="outline"
              className="h-11 w-full rounded-2xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
              onClick={() => onScenarioChanges([])}
            >
              Reset Simulation
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
