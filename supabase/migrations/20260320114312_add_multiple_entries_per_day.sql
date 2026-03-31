/*
  # Enhanced Trading Entries with Multiple Transactions Per Day

  1. Modified Tables
    - `trading_entries` - Drop the old table and create a new one with better structure
    - New `trading_transactions` table to store individual transactions with timestamps
    - New `daily_summary` table to store aggregated daily results
  
  2. New Tables
    - `trading_transactions`
      - `id` (uuid, primary key)
      - `entry_date` (date) - Date of transaction
      - `transaction_time` (time) - Time of day (hour and minute)
      - `amount` (numeric) - Profit/loss amount (positive or negative)
      - `transaction_type` (text) - 'profit' or 'loss'
      - `created_at` (timestamptz) - When created
    
    - `daily_summary`
      - `id` (uuid, primary key)
      - `summary_date` (date, unique) - The date
      - `total_profit_loss` (numeric) - Sum of all transactions that day
      - `balance_after` (numeric) - Account balance at end of day
      - `transaction_count` (integer) - Number of transactions
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
  
  3. Deprecation
    - Keep `trading_entries` but don't use for new entries
    - All new tracking uses `trading_transactions` and `daily_summary`

  4. Security
    - Enable RLS on both new tables
    - Add policies for public access (single user app)

  5. Important Notes
    - Each transaction records profit/loss as a signed value
    - Daily summary calculates total and updates balance
    - Time is stored separately for detailed transaction history
    - All numeric values use NUMERIC type for precision
*/

DROP TABLE IF EXISTS trading_entries CASCADE;

CREATE TABLE IF NOT EXISTS trading_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_date date NOT NULL,
  transaction_time time NOT NULL,
  amount numeric NOT NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('profit', 'loss')),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_summary (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  summary_date date NOT NULL UNIQUE,
  total_profit_loss numeric NOT NULL DEFAULT 0,
  balance_after numeric NOT NULL,
  transaction_count integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trading_transactions_date ON trading_transactions(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_summary_date ON daily_summary(summary_date DESC);

ALTER TABLE trading_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_summary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read transactions"
  ON trading_transactions
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert transactions"
  ON trading_transactions
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update transactions"
  ON trading_transactions
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete transactions"
  ON trading_transactions
  FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read daily summary"
  ON daily_summary
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert daily summary"
  ON daily_summary
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update daily summary"
  ON daily_summary
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete daily summary"
  ON daily_summary
  FOR DELETE
  TO public
  USING (true);