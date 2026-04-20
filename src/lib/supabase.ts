import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export type TransactionRow = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  title: string;
  amount: number;
  frequency: "one-time" | "weekly" | "monthly";
  start_date: string;
  end_date: string | null;
  created_at: string;
};
