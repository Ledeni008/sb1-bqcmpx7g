/*
  # Trading Journal Database Schema

  1. New Tables
    - `journal_settings`
      - `id` (uuid, primary key)
      - `starting_balance` (numeric) - Initial trading balance
      - `target_goal` (numeric) - Target profit goal
      - `created_at` (timestamptz) - When settings were created
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `trading_entries`
      - `id` (uuid, primary key)
      - `entry_date` (date) - Date of the trade
      - `profit_loss` (numeric) - Profit or loss amount for the day
      - `balance_after` (numeric) - Balance after this entry
      - `profit_loss_percent` (numeric) - Percentage gain/loss for the day
      - `created_at` (timestamptz) - When entry was created

  2. Security
    - Enable RLS on both tables
    - Add policies for public access (single user app, no auth required)
    
  3. Important Notes
    - Single user app, so we'll use permissive policies
    - Entries are ordered by date for chart display
    - All numeric values use NUMERIC type for precision
*/

-- Create journal settings table
CREATE TABLE IF NOT EXISTS journal_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  starting_balance numeric NOT NULL DEFAULT 0,
  target_goal numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create trading entries table
CREATE TABLE IF NOT EXISTS trading_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_date date NOT NULL UNIQUE,
  profit_loss numeric NOT NULL,
  balance_after numeric NOT NULL,
  profit_loss_percent numeric NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create index on entry_date for faster queries
CREATE INDEX IF NOT EXISTS idx_trading_entries_date ON trading_entries(entry_date DESC);

-- Enable RLS
ALTER TABLE journal_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE trading_entries ENABLE ROW LEVEL SECURITY;

-- Create policies for journal_settings (allow all operations for single user app)
CREATE POLICY "Allow public read access to settings"
  ON journal_settings
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to settings"
  ON journal_settings
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to settings"
  ON journal_settings
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

-- Create policies for trading_entries (allow all operations for single user app)
CREATE POLICY "Allow public read access to entries"
  ON trading_entries
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to entries"
  ON trading_entries
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to entries"
  ON trading_entries
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete to entries"
  ON trading_entries
  FOR DELETE
  TO public
  USING (true);