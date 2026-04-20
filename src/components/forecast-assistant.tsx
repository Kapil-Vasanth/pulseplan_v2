import { useMemo, useState } from "react";
import { Bot, MessageCircle, Minimize2, SendHorizonal, Sparkles, User2, X } from "lucide-react";
import type { ForecastPoint, ForecastSummary, Insight, TransactionInput } from "../lib/types";
import { formatCurrency } from "../lib/utils";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";

type AssistantMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

type ForecastAssistantProps = {
  transactions: TransactionInput[];
  forecastSummary: ForecastSummary;
  lowestPoint: ForecastPoint | null;
  insights: Insight[];
  forecastMonths: number;
};

function buildAssistantReply(
  question: string,
  transactions: TransactionInput[],
  forecastSummary: ForecastSummary,
  lowestPoint: ForecastPoint | null,
  insights: Insight[],
  forecastMonths: number,
) {
  const normalized = question.toLowerCase();
  const topExpense = [...transactions.filter((item) => item.type === "expense")].sort(
    (left, right) => right.amount - left.amount,
  )[0];
  const topIncome = [...transactions.filter((item) => item.type === "income")].sort(
    (left, right) => right.amount - left.amount,
  )[0];
  const negativePoint = forecastSummary.forecast.find((point) => point.balance < 0);

  if (normalized.includes("income")) {
    return `Your recurring income is ${formatCurrency(forecastSummary.monthlyIncome)} per month. ${
      topIncome ? `Your largest income item is ${topIncome.title} at ${formatCurrency(topIncome.amount)}.` : ""
    }`;
  }

  if (normalized.includes("expense") || normalized.includes("spend")) {
    return `Your recurring expenses are ${formatCurrency(forecastSummary.monthlyExpenses)} per month. ${
      topExpense ? `The biggest expense right now is ${topExpense.title} at ${formatCurrency(topExpense.amount)}.` : ""
    }`;
  }

  if (normalized.includes("risk") || normalized.includes("safe") || normalized.includes("deficit")) {
    if (negativePoint) {
      return `You hit a projected deficit around ${negativePoint.date}. I would first review large recurring expenses and delay any new simulations that start before then.`;
    }
    return `Your plan stays positive across the next ${forecastMonths} months. The lowest point is ${
      lowestPoint ? `${formatCurrency(lowestPoint.balance)} on ${lowestPoint.date}.` : "not available yet."
    }`;
  }

  if (normalized.includes("transaction") || normalized.includes("edit")) {
    return "Use the Transactions table to edit saved records. Use Scenario Builder when you want to test a temporary change without writing it to the database.";
  }

  if (normalized.includes("simulation") || normalized.includes("scenario")) {
    return "Pick a base transaction in Scenario Builder, change the amount, type, start month, or duration, and apply the simulation. The forecast updates instantly without touching saved data.";
  }

  return insights[0]?.title
    ? `${insights[0].title} Over the next ${forecastMonths} months, your projected ending balance is ${formatCurrency(forecastSummary.currentBalance)}.`
    : `Across the next ${forecastMonths} months, your projected ending balance is ${formatCurrency(forecastSummary.currentBalance)}.`;
}

const quickPrompts = [
  "Am I safe?",
  "What is my biggest expense?",
  "How does simulation work?",
];

export function ForecastAssistant({
  transactions,
  forecastSummary,
  lowestPoint,
  insights,
  forecastMonths,
}: ForecastAssistantProps) {
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: "intro",
      role: "assistant",
      content: `I can help you review your plan, explain the forecast, and suggest what to change. Your current projected ending balance is ${formatCurrency(
        forecastSummary.currentBalance,
      )}.`,
    },
  ]);

  const placeholder = useMemo(
    () => `Ask about risk, expenses, income, or your ${forecastMonths}-month forecast`,
    [forecastMonths],
  );

  const sendMessage = (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) {
      return;
    }

    const reply = buildAssistantReply(
      trimmed,
      transactions,
      forecastSummary,
      lowestPoint,
      insights,
      forecastMonths,
    );

    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: trimmed },
      { id: crypto.randomUUID(), role: "assistant", content: reply },
    ]);
    setInput("");
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3">
      {isOpen ? (
        <Card className="w-[360px] max-w-[calc(100vw-2rem)] border-slate-200/80 bg-[linear-gradient(180deg,rgba(255,255,255,0.97),rgba(247,250,253,0.98))] shadow-[0_24px_70px_rgba(66,93,122,0.18)] dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(65,74,107,0.92),rgba(35,41,63,0.96))]">
          <CardHeader className="border-b border-slate-200/80 pb-4 dark:border-white/10">
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="flex items-center gap-2 text-base text-slate-900 dark:text-white">
                <Sparkles className="size-4 text-cyan-600 dark:text-cyan-300" />
                Forecast Assistant
              </CardTitle>
              <div className="flex items-center gap-2">
                <Button size="icon" variant="ghost" className="size-8" onClick={() => setIsOpen(false)}>
                  <Minimize2 className="size-4" />
                </Button>
                <Button size="icon" variant="ghost" className="size-8" onClick={() => setIsOpen(false)}>
                  <X className="size-4" />
                </Button>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ask about risks, cash flow, or how a scenario changes your plan.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <Button
                  key={prompt}
                  type="button"
                  variant="outline"
                  className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:hover:bg-white/10"
                  onClick={() => sendMessage(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>

            <div className="max-h-[280px] space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-white/80 p-3 dark:border-white/10 dark:bg-slate-950/20">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "assistant" ? (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-100">
                      <Bot className="size-4" />
                    </div>
                  ) : null}
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-3 text-sm ${
                      message.role === "assistant"
                        ? "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-100"
                        : "bg-cyan-600 text-white"
                    }`}
                  >
                    {message.content}
                  </div>
                  {message.role === "user" ? (
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700 dark:bg-white/10 dark:text-slate-100">
                      <User2 className="size-4" />
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={placeholder}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    sendMessage(input);
                  }
                }}
              />
              <Button onClick={() => sendMessage(input)} className="shrink-0">
                <SendHorizonal className="size-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Button
        onClick={() => setIsOpen((value) => !value)}
        className="rounded-full bg-[linear-gradient(180deg,#67b49e,#3f7f72)] px-5 text-white shadow-[0_16px_35px_rgba(63,127,114,0.28)] hover:opacity-95"
      >
        <MessageCircle className="mr-2 size-4" />
        Forecast Assistant
      </Button>
    </div>
  );
}
