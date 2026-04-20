import {
  CartesianGrid,
  Line,
  LineChart,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCurrency } from "../lib/utils";
import type { ForecastPoint } from "../lib/types";

type ForecastChartProps = {
  data: ForecastPoint[];
  comparisonData?: ForecastPoint[];
  compact?: boolean;
};

function mergeForecastData(data: ForecastPoint[], comparisonData?: ForecastPoint[]) {
  const points = new Map<string, { date: string; current?: number; simulated?: number }>();

  for (const point of data) {
    const entry = points.get(point.date) ?? { date: point.date };
    entry.simulated = point.balance;
    points.set(point.date, entry);
  }

  for (const point of comparisonData ?? []) {
    const entry = points.get(point.date) ?? { date: point.date };
    entry.current = point.balance;
    points.set(point.date, entry);
  }

  return Array.from(points.values()).sort((left, right) => left.date.localeCompare(right.date));
}

export function ForecastChart({
  data,
  comparisonData,
  compact = false,
}: ForecastChartProps) {
  const chartData = mergeForecastData(data, comparisonData);

  return (
    <div className={compact ? "h-[180px] w-full" : "h-[340px] w-full"}>
      <ResponsiveContainer>
        <LineChart data={chartData}>
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 3"
            stroke="rgba(148,163,184,0.28)"
            className="dark:stroke-[rgba(255,255,255,0.14)]"
          />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            tick={{ fill: "rgba(71,85,105,0.8)", fontSize: 12 }}
          />
          <YAxis
            tickFormatter={(value) => `${Math.round(value / 1000)}k`}
            tickLine={false}
            axisLine={false}
            width={72}
            tick={{ fill: "rgba(71,85,105,0.8)", fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [formatCurrency(Number(value ?? 0)), "Balance"]}
            contentStyle={{
              borderRadius: 16,
              border: "1px solid rgba(226,232,240,0.95)",
              background: "rgba(255,255,255,0.98)",
              color: "#0f172a",
              boxShadow: "0 20px 40px rgba(15,23,42,0.12)",
            }}
          />
          <ReferenceLine y={0} stroke="rgba(148,163,184,0.5)" strokeDasharray="6 6" />
          {comparisonData ? (
            <Legend
              verticalAlign="bottom"
              iconType="circle"
              wrapperStyle={{ paddingTop: compact ? 8 : 18, color: "rgba(71,85,105,0.82)" }}
            />
          ) : null}
          {comparisonData ? (
            <Line
              type="monotone"
              dataKey="current"
              name="Current Plan"
              stroke="#5b8def"
              strokeWidth={2.5}
              dot={{ r: compact ? 2 : 3, fill: "#5b8def" }}
              activeDot={{ r: 5 }}
            />
          ) : null}
          <Line
            type="monotone"
            dataKey="simulated"
            name={comparisonData ? "Simulated" : "Balance"}
            stroke="#2f9d74"
            strokeWidth={3}
            dot={{ r: compact ? 2 : 4, fill: "#86efac" }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
