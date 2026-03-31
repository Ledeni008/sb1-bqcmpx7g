import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface JournalSettings {
  id: string;
  starting_balance: number;
  target_goal: number;
  created_at: string;
  updated_at: string;
}

export interface TradingTransaction {
  id: string;
  entry_date: string;
  transaction_time: string;
  amount: number;
  transaction_type: 'profit' | 'loss';
  strategy: string;
  trade_type: 'LONG' | 'SHORT';
  emotion: string;
  mistakes: string[];
  screenshot_url?: string;
  notes?: string;
  created_at: string;
}

export interface DailySummary {
  id: string;
  summary_date: string;
  total_profit_loss: number;
  balance_after: number;
  transaction_count: number;
  created_at: string;
  updated_at: string;
}

export interface TradingRules {
  id: string;
  daily_loss_limit: number;
  daily_profit_goal: number;
  max_trades_per_day: number;
  max_consecutive_losses: number;
  created_at: string;
  updated_at: string;
}

export interface RuleViolation {
  id: string;
  violation_date: string;
  violation_type: string;
  override_applied: boolean;
  created_at: string;
}
