/*
  # Extended Trading Data with Strategy, Emotions, and Mistakes

  1. Modified Tables
    - `trading_transactions` - Add new columns for strategy, emotions, mistakes, trade type
    - New `trading_rules` table - Store user-defined trading rules
    - New `rule_violations` table - Track when rules are broken

  2. New Columns in trading_transactions
    - `strategy` (text) - Scalping, Grid Bot, Breakout, Custom
    - `trade_type` (text) - LONG, SHORT
    - `emotion` (text) - Calm, Confident, FOMO, Revenge, Fear
    - `mistakes` (jsonb) - Array of mistakes: Overtrading, Revenge Trading, FOMO, Early Exit, No Stop Loss
    - `screenshot_url` (text) - Optional screenshot file path
    - `notes` (text) - Optional trade notes

  3. New Tables
    - `trading_rules`
      - `id` (uuid, primary key)
      - `daily_loss_limit` (numeric)
      - `daily_profit_goal` (numeric)
      - `max_trades_per_day` (integer)
      - `max_consecutive_losses` (integer)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `rule_violations`
      - `id` (uuid, primary key)
      - `violation_date` (date)
      - `violation_type` (text) - loss_limit, profit_goal, max_trades, consecutive_losses, override
      - `override_applied` (boolean)
      - `created_at` (timestamptz)

  4. Security
    - Enable RLS on all new tables
    - Add policies for public access

  5. Important Notes
    - Mistakes stored as JSONB array for flexible querying
    - Rules are global settings (one entry per rule set)
    - Violations tracked for analytics
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'trading_transactions' AND column_name = 'strategy'
  ) THEN
    ALTER TABLE trading_transactions ADD COLUMN strategy text DEFAULT 'Custom';
    ALTER TABLE trading_transactions ADD COLUMN trade_type text DEFAULT 'LONG' CHECK (trade_type IN ('LONG', 'SHORT'));
    ALTER TABLE trading_transactions ADD COLUMN emotion text DEFAULT 'Calm' CHECK (emotion IN ('Calm', 'Confident', 'FOMO', 'Revenge', 'Fear'));
    ALTER TABLE trading_transactions ADD COLUMN mistakes jsonb DEFAULT '[]';
    ALTER TABLE trading_transactions ADD COLUMN screenshot_url text;
    ALTER TABLE trading_transactions ADD COLUMN notes text;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS trading_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_loss_limit numeric DEFAULT 0,
  daily_profit_goal numeric DEFAULT 0,
  max_trades_per_day integer DEFAULT 0,
  max_consecutive_losses integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rule_violations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  violation_date date NOT NULL,
  violation_type text NOT NULL,
  override_applied boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE trading_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE rule_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read trading_rules"
  ON trading_rules
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert trading_rules"
  ON trading_rules
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update trading_rules"
  ON trading_rules
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read rule_violations"
  ON rule_violations
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert rule_violations"
  ON rule_violations
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public delete rule_violations"
  ON rule_violations
  FOR DELETE
  TO public
  USING (true);