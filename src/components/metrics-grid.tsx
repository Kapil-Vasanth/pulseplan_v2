import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import type { ForecastPoint } from "../lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type MetricsGridProps = {
  currentBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  lowestPoint: ForecastPoint | null;
};

export function MetricsGrid({
  currentBalance,
  monthlyIncome,
  monthlyExpenses,
  lowestPoint,
}: MetricsGridProps) {
  const cards = [
    {
      title: "Projected balance",
      value: formatCurrency(currentBalance),
      icon: Wallet,
    },
    {
      title: "Monthly income",
      value: formatCurrency(monthlyIncome),
      icon: ArrowUpRight,
    },
    {
      title: "Monthly expenses",
      value: formatCurrency(monthlyExpenses),
      icon: ArrowDownRight,
    },
    {
      title: "Lowest balance point",
      value: lowestPoint ? `${formatCurrency(lowestPoint.balance)} on ${lowestPoint.date}` : "No data yet",
      icon: Wallet,
    },
  ];

  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <Card
          key={card.title}
          className="border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.92),rgba(247,250,253,0.94))] shadow-[0_20px_40px_rgba(66,93,122,0.12)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(65,74,107,0.65),rgba(34,40,61,0.82))] dark:shadow-[0_20px_40px_rgba(10,14,28,0.28)]"
        >
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.title}</CardTitle>
            <card.icon className="size-4 text-cyan-700 dark:text-cyan-200" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{card.value}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
