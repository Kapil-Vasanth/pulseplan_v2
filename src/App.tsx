import { useEffect, useMemo, useState } from "react";
import { LoaderCircle } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { AuthCard } from "./components/auth-card";
import { DashboardShell } from "./components/dashboard-shell";
import {
  createSimulationTransactions,
  detectInsights,
  getForecastSummary,
  getLowestBalancePoint,
  getNegativeBalancePoints,
} from "./lib/forecast";
import { isSupabaseConfigured, supabase, type TransactionRow } from "./lib/supabase";
import type { ScenarioChange, TransactionInput } from "./lib/types";

const sampleTransactions = (userId: string): Omit<TransactionRow, "id" | "created_at">[] => [
  {
    user_id: userId,
    type: "income",
    title: "Salary",
    amount: 62000,
    frequency: "monthly",
    start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
    end_date: null,
  },
  {
    user_id: userId,
    type: "expense",
    title: "Rent",
    amount: 18000,
    frequency: "monthly",
    start_date: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString(),
    end_date: null,
  },
  {
    user_id: userId,
    type: "expense",
    title: "Groceries",
    amount: 2500,
    frequency: "weekly",
    start_date: new Date().toISOString(),
    end_date: null,
  },
  {
    user_id: userId,
    type: "expense",
    title: "Insurance Premium",
    amount: 45000,
    frequency: "one-time",
    start_date: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString(),
    end_date: null,
  },
];

function mapRowToTransaction(row: TransactionRow): TransactionInput {
  return {
    _id: row.id,
    userId: row.user_id,
    type: row.type,
    title: row.title,
    amount: Number(row.amount),
    frequency: row.frequency,
    start_date: new Date(row.start_date).getTime(),
    end_date: row.end_date ? new Date(row.end_date).getTime() : undefined,
    created_at: new Date(row.created_at).getTime(),
  };
}

function toRowInput(userId: string, values: {
  title: string;
  type: "income" | "expense";
  amount: number;
  frequency: "one-time" | "weekly" | "monthly";
  start_date: number;
  end_date?: number;
}) {
  return {
    user_id: userId,
    title: values.title,
    type: values.type,
    amount: values.amount,
    frequency: values.frequency,
    start_date: new Date(values.start_date).toISOString(),
    end_date: values.end_date ? new Date(values.end_date).toISOString() : null,
  };
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [transactions, setTransactions] = useState<TransactionInput[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [forecastMonths, setForecastMonths] = useState(36);
  const [scenarioChanges, setScenarioChanges] = useState<ScenarioChange[]>([]);

  const user = session?.user ?? null;

  const displayTransactions = useMemo(
    () => createSimulationTransactions(transactions, scenarioChanges),
    [transactions, scenarioChanges],
  );

  const forecastSummary = useMemo(
    () => getForecastSummary(displayTransactions, 0, forecastMonths),
    [displayTransactions, forecastMonths],
  );
  const lowestPoint = getLowestBalancePoint(forecastSummary.forecast);
  const negativePoints = getNegativeBalancePoints(forecastSummary.forecast);
  const insights = detectInsights(
    forecastSummary.forecast,
    forecastSummary.monthlyIncome,
    forecastSummary.monthlyExpenses,
  );

  useEffect(() => {
    if (!supabase) {
      setSessionLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session ?? null);
        setSessionLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setScenarioChanges([]);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase || !user) {
      setTransactions([]);
      return;
    }

    const client = supabase;

    const fetchTransactions = async () => {
      setTransactionsLoading(true);
      const { data, error } = await client
        .from("transactions")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        toast.error(error.message);
      } else {
        setTransactions((data ?? []).map((row) => mapRowToTransaction(row as TransactionRow)));
      }
      setTransactionsLoading(false);
    };

    fetchTransactions();

    const channel = client
      .channel(`transactions-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transactions",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchTransactions();
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [user]);

  useEffect(() => {
    if (negativePoints.length > 0) {
      toast.warning("Your projected balance drops below zero in the current forecast.");
    }
  }, [negativePoints.length]);

  if (!isSupabaseConfigured) {
    return <AuthCard />;
  }

  if (sessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoaderCircle className="size-10 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <AuthCard />;
  }

  if (transactionsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoaderCircle className="size-10 animate-spin text-primary" />
      </div>
    );
  }

  const userDetails = {
    name: (user.user_metadata?.name as string | undefined) ?? null,
    email: user.email ?? null,
  };

  return (
    <>
      <DashboardShell
        user={userDetails}
        transactions={transactions}
        simulatedTransactions={displayTransactions}
        forecastSummary={forecastSummary}
        lowestPoint={lowestPoint}
        insights={insights}
        onSeed={async () => {
          if (!supabase) {
            return;
          }
          const { count } = await supabase
            .from("transactions")
            .select("*", { count: "exact", head: true })
            .eq("user_id", user.id);
          if ((count ?? 0) > 0) {
            toast.info("Sample data was skipped because this account already has transactions.");
            return;
          }
          const { error } = await supabase.from("transactions").insert(sampleTransactions(user.id));
          if (error) {
            toast.error(error.message);
            return;
          }
          toast.success("Sample data loaded successfully.");
        }}
        onSignOut={async () => {
          if (!supabase) {
            return;
          }
          await supabase.auth.signOut();
        }}
        onAddTransaction={async (values) => {
          if (!supabase) {
            return;
          }
          const { data, error } = await supabase
            .from("transactions")
            .insert(toRowInput(user.id, values))
            .select("*")
            .single();
          if (error) {
            toast.error(error.message);
            return;
          }
          setTransactions((current) => [mapRowToTransaction(data as TransactionRow), ...current]);
          toast.success("Transaction added.");
        }}
        onUpdateTransaction={async (id, values) => {
          if (!supabase) {
            return;
          }
          const { data, error } = await supabase
            .from("transactions")
            .update(toRowInput(user.id, values))
            .eq("id", id)
            .eq("user_id", user.id)
            .select("*")
            .single();
          if (error) {
            toast.error(error.message);
            return;
          }
          setTransactions((current) =>
            current.map((transaction) =>
              transaction._id === id ? mapRowToTransaction(data as TransactionRow) : transaction,
            ),
          );
          toast.success("Transaction updated.");
        }}
        onDeleteTransaction={async (id) => {
          if (!supabase) {
            return;
          }
          const { data, error } = await supabase
            .from("transactions")
            .delete()
            .eq("id", id)
            .eq("user_id", user.id)
            .select("id");
          if (error) {
            toast.error(error.message);
            return;
          }
          if (!data || data.length === 0) {
            toast.info("No transaction was deleted. Check that the row belongs to your account.");
            return;
          }
          setTransactions((current) => current.filter((transaction) => transaction._id !== id));
          setScenarioChanges((current) => current.filter((change) => change.targetId !== id));
          toast.success("Transaction deleted.");
        }}
        scenarioChanges={scenarioChanges}
        onScenarioChanges={setScenarioChanges}
        forecastMonths={forecastMonths}
        onForecastMonthsChange={setForecastMonths}
      />
    </>
  );
}
