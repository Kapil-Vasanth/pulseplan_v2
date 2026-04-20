import { AlertTriangle, ShieldAlert, Sparkles } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import type { ForecastPoint, Insight } from "../lib/types";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

type AlertsPanelProps = {
  forecast: ForecastPoint[];
  lowestPoint: ForecastPoint | null;
  insights: Insight[];
};

export function AlertsPanel({ forecast, lowestPoint, insights }: AlertsPanelProps) {
  const negative = forecast.some((point) => point.balance < 0);
  const threshold = forecast.find((point) => point.balance < 10000);

  return (
    <Card className="border-white/60 bg-white/80 shadow-lg backdrop-blur dark:border-white/10 dark:bg-slate-950/65">
      <CardHeader>
        <CardTitle>Alerts and insights</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-background/70 p-4">
            {negative ? (
              <ShieldAlert className="mt-0.5 size-5 text-destructive" />
            ) : (
              <Sparkles className="mt-0.5 size-5 text-primary" />
            )}
            <div className="space-y-1">
              <p className="font-medium">{negative ? "Negative balance detected" : "Forecast looks healthy"}</p>
              <p className="text-sm text-muted-foreground">
                {negative
                  ? "At least one projected date drops below zero. Consider adjusting expenses or adding income."
                  : "Your projected balance stays above zero across the current 12-month timeline."}
              </p>
            </div>
          </div>
          {threshold ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/80 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
              <AlertTriangle className="mt-0.5 size-5 text-amber-600" />
              <div className="space-y-1">
                <p className="font-medium">Low-balance threshold alert</p>
                <p className="text-sm text-muted-foreground">
                  Balance dips below {formatCurrency(10000)} on {threshold.date}.
                </p>
              </div>
            </div>
          ) : null}
          {lowestPoint ? (
            <div className="rounded-2xl border border-border/60 bg-background/70 p-4">
              <p className="text-sm text-muted-foreground">Lowest point</p>
              <p className="mt-1 text-lg font-semibold">
                {formatCurrency(lowestPoint.balance)} on {lowestPoint.date}
              </p>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {insights.map((insight) => (
            <Badge
              key={insight.title}
              variant={insight.tone === "warning" ? "destructive" : "secondary"}
              className="rounded-full px-3 py-1"
            >
              {insight.title}
            </Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
