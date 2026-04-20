import { useState } from "react";
import { FlaskConical, RefreshCcw } from "lucide-react";
import { addMonths } from "date-fns";
import type { ScenarioChange, TransactionInput } from "../lib/types";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

type ScenarioPanelProps = {
  transactions: TransactionInput[];
  scenarioChanges: ScenarioChange[];
  onScenarioChanges: (changes: ScenarioChange[]) => void;
};

export function ScenarioPanel({
  transactions,
  scenarioChanges,
  onScenarioChanges,
}: ScenarioPanelProps) {
  const [amount, setAmount] = useState("6000");
  const [title, setTitle] = useState("Planned vacation");

  const addSimulationExpense = () => {
    const numericAmount = Number(amount);
    if (!numericAmount || !title.trim()) {
      return;
    }
    const futureDate = addMonths(new Date(), 2).getTime();
    onScenarioChanges([
      ...scenarioChanges,
      {
        id: crypto.randomUUID(),
        mode: "add",
        transaction: {
          _id: `scenario-${crypto.randomUUID()}`,
          userId: transactions[0]?.userId ?? "scenario",
          title,
          amount: numericAmount,
          type: "expense",
          frequency: "one-time",
          start_date: futureDate,
          created_at: Date.now(),
        },
      },
    ]);
  };

  return (
    <Card className="border-white/60 bg-white/80 shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-950/65">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Scenario simulator</CardTitle>
        <FlaskConical className="size-5 text-primary" />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Add temporary what-if expenses or income and watch the forecast update instantly without saving to Convex.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="scenario-title">Scenario title</Label>
            <Input
              id="scenario-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="scenario-amount">Amount</Label>
            <Input
              id="scenario-amount"
              type="number"
              min="0"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={addSimulationExpense}>Add temporary scenario</Button>
          <Button variant="outline" onClick={() => onScenarioChanges([])}>
            <RefreshCcw className="mr-2 size-4" />
            Reset simulation
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Active temporary changes: {scenarioChanges.length}
        </p>
      </CardContent>
    </Card>
  );
}
