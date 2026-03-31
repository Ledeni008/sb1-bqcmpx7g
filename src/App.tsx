import React, { useEffect, useState } from 'react';
import { supabase, JournalSettings, TradingTransaction, DailySummary, TradingRules } from './lib/supabase';
import { CandleChart } from './components/CandleChart';
import { EquityCurve } from './components/EquityCurve';
import { TransactionsList } from './components/TransactionsList';
import { TradingRulesPanel } from './components/TradingRulesPanel';
import { StrategyPerformance } from './components/StrategyPerformance';
import { MistakeAnalytics } from './components/MistakeAnalytics';
import { RuleOverrideModal } from './components/RuleOverrideModal';
import { TrendingUp, TrendingDown, Target, DollarSign, AlertTriangle, RefreshCw, Trash2, Filter } from 'lucide-react';

const MARKET_LOGIC = {
  Cripto: {
    strategies: [
      "Breakout (Proboj nivoa)",
      "Fakeout / Reversal (Lažni proboj)",
      "Scalping (Brzi tradeovi)",
      "Trend Following (U trendu)",
      "Futures / Leverage (Poluga)"
    ],
    getTradeTypes: (strat: string) =>
      strat.includes("Futures") ? ["LONG", "SHORT", "NEUTRAL"] : ["LONG", "SHORT"]
  },
  Stock: {
    strategies: [
      "Dividend Growth",
      "Earnings Play",
      "Gap Trading",
      "Value Investing",
      "Blue Chip Accumulation"
    ],
    getTradeTypes: () => ["LONG", "SHORT"]
  }
};

function App() {
  const [settings, setSettings] = useState<JournalSettings | null>(null);
  const [dailySummaries, setDailySummaries] = useState<DailySummary[]>([]);
  const [allTransactions, setAllTransactions] = useState<TradingTransaction[]>([]);
  const [todaysTransactions, setTodaysTransactions] = useState<TradingTransaction[]>([]);
  const [rules, setRules] = useState<TradingRules | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [startingBalance, setStartingBalance] = useState('');
  const [targetGoal, setTargetGoal] = useState('');
  const [market, setMarket] = useState<'Cripto' | 'Stock'>('Cripto');
  const [rulesMode, setRulesMode] = useState<'None' | 'Custom'>('None');

  const [profit, setProfit] = useState('');
  const [loss, setLoss] = useState('');
  const [strategy, setStrategy] = useState(MARKET_LOGIC.Cripto.strategies[0]);
  const [tradeType, setTradeType] = useState('LONG');
  const [notes, setNotes] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);

  const [strategyFilter, setStrategyFilter] = useState('All');
  const [timeFilter, setTimeFilter] = useState('all');
  const [isRulesEditing, setIsRulesEditing] = useState(false);
  const [overrideModal, setOverrideModal] = useState<{ open: boolean; violation: string }>({ open: false, violation: '' });
  const [pendingTransaction, setPendingTransaction] = useState<any>(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    setStrategy(MARKET_LOGIC[market].strategies[0]);
  }, [market]);

  useEffect(() => {
    const availableTypes = MARKET_LOGIC[market].getTradeTypes(strategy);
    if (!availableTypes.includes(tradeType)) {
      setTradeType(availableTypes[0]);
    }
  }, [strategy, market]);

  async function loadData() {
    setRefreshing(true);

    const { data: settingsData } = await supabase
      .from('journal_settings')
      .select('*')
      .maybeSingle();

    if (settingsData) {
      setSettings(settingsData);
    }

    const { data: rulesData } = await supabase
      .from('trading_rules')
      .select('*')
      .maybeSingle();

    if (rulesData) {
      setRules(rulesData);
    }

    const { data: summariesData } = await supabase
      .from('daily_summary')
      .select('*')
      .order('summary_date', { ascending: true });

    if (summariesData) {
      setDailySummaries(summariesData);
    }

    const { data: transactionsData } = await supabase
      .from('trading_transactions')
      .select('*')
      .order('entry_date', { ascending: false })
      .order('transaction_time', { ascending: false });

    if (transactionsData) {
      setAllTransactions(transactionsData);

      const today = new Date().toISOString().split('T')[0];
      setTodaysTransactions(transactionsData.filter(t => t.entry_date === today));
    }

    setLoading(false);
    setRefreshing(false);
  }

  async function handleSaveSettings() {
    const balance = parseFloat(startingBalance);
    const goal = parseFloat(targetGoal);

    if (isNaN(balance) || isNaN(goal)) {
      alert('Please enter valid numbers');
      return;
    }

    if (settings) {
      await supabase
        .from('journal_settings')
        .update({
          starting_balance: balance,
          target_goal: goal,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settings.id);

      await loadData();
      alert('Settings updated successfully!');
    } else {
      await supabase
        .from('journal_settings')
        .insert({
          starting_balance: balance,
          target_goal: goal,
        });

      await loadData();
      setStartingBalance('');
      setTargetGoal('');
      alert('Settings saved successfully!');
    }
  }

  async function handleSaveRules(newRules: Partial<TradingRules>) {
    if (rules) {
      await supabase
        .from('trading_rules')
        .update(newRules)
        .eq('id', rules.id);
    } else {
      await supabase
        .from('trading_rules')
        .insert(newRules);
    }
    await loadData();
  } 

  async function checkRulesAndAdd(transactionData: any) {
    const today = new Date().toISOString().split('T')[0];
    const todaysSummary = dailySummaries.find(s => s.summary_date === today);
    const currentDayTotal = todaysSummary?.total_profit_loss || 0;
    const newTotal = currentDayTotal + (parseFloat(profit) - parseFloat(loss));
    const tradesToday = todaysTransactions.length + 1;

    const violations: string[] = [];

    if (market === 'Cripto' && rulesMode === 'Custom' && rules?.daily_loss_limit && newTotal < -rules.daily_loss_limit) {
      violations.push(`Daily loss limit: $${rules.daily_loss_limit}`);
    }

    if (rules?.max_trades_per_day && tradesToday > rules.max_trades_per_day) {
      violations.push(`Max trades per day: ${rules.max_trades_per_day}`);
    }

    if (violations.length > 0) {
      setPendingTransaction(transactionData);
      setOverrideModal({ open: true, violation: violations[0] });
      return;
    }

    await addTransaction(transactionData, false);
  }

  async function addTransaction(transactionData: any, isOverride: boolean) {
    const netAmount = parseFloat(profit) - parseFloat(loss);
    const now = new Date();
    const timeString = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const { error: transError } = await supabase
      .from('trading_transactions')
      .insert({
        entry_date: entryDate,
        transaction_time: timeString,
        amount: netAmount,
        transaction_type: netAmount >= 0 ? 'profit' : 'loss',
        strategy,
        trade_type: tradeType,
        emotion: 'Calm',
        mistakes: [],
        notes,
      });

    if (transError) {
      alert('Error adding transaction: ' + transError.message);
      return;
    }

    if (isOverride && rules?.daily_loss_limit) {
      await supabase
        .from('rule_violations')
        .insert({
          violation_date: entryDate,
          violation_type: 'override',
          override_applied: true,
        });
    }

    const todaySummary = dailySummaries.find(s => s.summary_date === entryDate);
    const newTotal = (todaySummary?.total_profit_loss || 0) + netAmount;
    const previousBalance = todaySummary?.balance_after || settings?.starting_balance || 0;
    const newBalance = previousBalance + (netAmount - (todaySummary?.total_profit_loss || 0));

    if (todaySummary) {
      await supabase
        .from('daily_summary')
        .update({
          total_profit_loss: newTotal,
          balance_after: newBalance,
          transaction_count: (todaySummary.transaction_count || 0) + 1,
          updated_at: new Date().toISOString(),
        })
        .eq('id', todaySummary.id);
    } else {
      const previousDay = dailySummaries.length > 0
        ? dailySummaries[dailySummaries.length - 1]
        : null;
      const balanceAfter = (previousDay?.balance_after || settings?.starting_balance || 0) + netAmount;

      await supabase
        .from('daily_summary')
        .insert({
          summary_date: entryDate,
          total_profit_loss: netAmount,
          balance_after: balanceAfter,
          transaction_count: 1,
        });
    }

    await loadData();
    setProfit('');
    setLoss('');
    setNotes('');
    setPendingTransaction(null);
    setOverrideModal({ open: false, violation: '' });
  }

  async function handleDeleteTransaction(transactionId: string) {
    const transaction = allTransactions.find(t => t.id === transactionId);
    if (!transaction) return;

    await supabase.from('trading_transactions').delete().eq('id', transactionId);

    const todaySummary = dailySummaries.find(s => s.summary_date === entryDate);
    if (todaySummary) {
      const newTotal = todaySummary.total_profit_loss - transaction.amount;

      if (newTotal === 0 && todaySummary.transaction_count === 1) {
        await supabase.from('daily_summary').delete().eq('id', todaySummary.id);
      } else {
        const idx = dailySummaries.indexOf(todaySummary);
        const previousDay = idx > 0 ? dailySummaries[idx - 1] : null;
        const balanceAfter = (previousDay?.balance_after || settings?.starting_balance || 0) + newTotal;

        await supabase
          .from('daily_summary')
          .update({
            total_profit_loss: newTotal,
            balance_after: balanceAfter,
            transaction_count: todaySummary.transaction_count - 1,
            updated_at: new Date().toISOString(),
          })
          .eq('id', todaySummary.id);
      }
    }

    await loadData();
  }

  async function handleResetData() {
    const confirmReset = window.confirm('Are you sure you want to delete ALL data? This will clear settings and all transactions.');

    if (!confirmReset) return;

    setRefreshing(true);
    try {
      await supabase.from('trading_transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('daily_summary').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('journal_settings').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('trading_rules').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('rule_violations').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      setSettings(null);
      setDailySummaries([]);
      setAllTransactions([]);
      setTodaysTransactions([]);
      setRules(null);
      setStartingBalance('');
      setTargetGoal('');

      alert('Database reset successfully!');
      await loadData();
    } catch (error) {
      alert('Error resetting data.');
      console.error(error);
    } finally {
      setRefreshing(false);
    }
  }

  const filteredTransactions = allTransactions.filter((tx) => {
    if (strategyFilter !== 'All' && tx.strategy !== strategyFilter) return false;

    if (timeFilter !== 'all') {
      const txDate = new Date(tx.entry_date);
      const now = new Date();
      const daysAgo = Math.floor((now.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24));

      if (timeFilter === '7' && daysAgo > 7) return false;
      if (timeFilter === '30' && daysAgo > 30) return false;
    }

    return true;
  });

  const currentBalance = dailySummaries.length > 0
    ? dailySummaries[dailySummaries.length - 1].balance_after
    : settings?.starting_balance || 0;

  const totalProfitLoss = currentBalance - (settings?.starting_balance || 0);
  const totalProfitLossPercent = settings?.starting_balance
    ? (totalProfitLoss / settings.starting_balance) * 100
    : 0;

  const remainingToGoal = (settings?.target_goal || 0) - currentBalance;
  const todaySummary = dailySummaries.find(s => s.summary_date === entryDate);
  const todayTotal = todaySummary?.total_profit_loss || 0;

  const winningDays = dailySummaries.filter(s => s.total_profit_loss > 0).length;
  const losingDays = dailySummaries.filter(s => s.total_profit_loss < 0).length;
  const winRate = dailySummaries.length > 0 ? (winningDays / dailySummaries.length) * 100 : 0;

  const bestDay = dailySummaries.length > 0
    ? dailySummaries.reduce((max, s) => s.total_profit_loss > max.total_profit_loss ? s : max)
    : null;

  const worstDay = dailySummaries.length > 0
    ? dailySummaries.reduce((min, s) => s.total_profit_loss < min.total_profit_loss ? s : min)
    : null;

  const violations: Array<{ type: string; message: string }> = [];

  if (market === 'Cripto' && rulesMode === 'Custom' && rules?.daily_loss_limit && todayTotal < -rules.daily_loss_limit) {
    violations.push({
      type: 'loss',
      message: `Daily loss limit of $${rules.daily_loss_limit} exceeded`,
    });
  }

  if (rules?.daily_profit_goal && todayTotal >= rules.daily_profit_goal) {
    violations.push({
      type: 'goal',
      message: `Daily profit goal of $${rules.daily_profit_goal} reached`,
    });
  }

  if (rules?.max_trades_per_day && todaysTransactions.length >= rules.max_trades_per_day) {
    violations.push({
      type: 'trades',
      message: `Max trades per day (${rules.max_trades_per_day}) reached`,
    });
  }

  const canTrade = !violations.some(v => v.type === 'loss' || v.type === 'trades');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="w-full">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-green-400 to-blue-500 bg-clip-text text-transparent">
              Trading Journal Pro
            </h1>
            <p className="text-gray-400">Advanced analytics & discipline tool</p>
          </div>
          <button
            onClick={loadData}
            disabled={refreshing}
            className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 text-white font-semibold py-2 px-4 rounded transition"
          >
            <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </header>

        {violations.map((v, idx) => (
          <div
            key={idx}
            className={`rounded-lg p-4 mb-6 flex items-center gap-3 ${
              v.type === 'loss'
                ? 'bg-red-900/30 border border-red-500'
                : v.type === 'goal'
                ? 'bg-green-900/30 border border-green-500'
                : 'bg-yellow-900/30 border border-yellow-500'
            }`}
          >
            <AlertTriangle
              className={
                v.type === 'loss'
                  ? 'text-red-500'
                  : v.type === 'goal'
                  ? 'text-green-500'
                  : 'text-yellow-500'
              }
              size={24}
            />
            <p
              className={
                v.type === 'loss'
                  ? 'font-semibold text-red-400'
                  : v.type === 'goal'
                  ? 'font-semibold text-green-400'
                  : 'font-semibold text-yellow-400'
              }
            >
              {v.message}
            </p>
          </div>
        ))}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8 items-start">
          <div className="lg:col-span-2 bg-gray-800 rounded-lg p-6">
            <h2 className="text-xl font-semibold mb-6">Trade Input</h2>

            {!settings && (
              <div className="mb-6 bg-blue-900/30 border border-blue-500 rounded p-4">
                <p className="text-sm text-blue-300">Set up your starting balance and target goal to begin tracking</p>
              </div>
            )}

            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Header Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">Select Market</label>
                    <select
                      value={market}
                      onChange={(e) => setMarket(e.target.value as 'Cripto' | 'Stock')}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                    >
                      <option value="Cripto">Cripto</option>
                      <option value="Stock">Stock</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">Strategy</label>
                    <select
                      value={strategy}
                      onChange={(e) => setStrategy(e.target.value)}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                    >
                      {MARKET_LOGIC[market].strategies.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">Trade Type</label>
                    <select
                      value={tradeType}
                      onChange={(e) => setTradeType(e.target.value)}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                    >
                      {MARKET_LOGIC[market].getTradeTypes(strategy).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <hr className="border-gray-700" />

              <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3">Account Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">Starting Balance ($)</label>
                    <input
                      type="number"
                      value={startingBalance}
                      onChange={(e) => setStartingBalance(e.target.value)}
                      placeholder={settings ? `${settings.starting_balance}` : '0'}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">Target Goal ($)</label>
                    <input
                      type="number"
                      value={targetGoal}
                      onChange={(e) => setTargetGoal(e.target.value)}
                      placeholder={settings ? `${settings.target_goal}` : '0'}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                    />
                  </div>

                  {market === 'Cripto' && (
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-2">Trading Rules</label>
                      <select
                        value={rulesMode}
                        onChange={(e) => setRulesMode(e.target.value as 'None' | 'Custom')}
                        className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                      >
                        <option value="None">None</option>
                        <option value="Custom">Custom</option>
                      </select>
                    </div>
                  )}

                  <div className="flex items-end">
                    <button
                      onClick={handleSaveSettings}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition text-sm"
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>

              {market === 'Cripto' && rulesMode === 'Custom' && settings && (
                <>
                  <hr className="border-gray-700" />
                  <TradingRulesPanel
                    rules={rules}
                    onSaveRules={handleSaveRules}
                    isEditing={isRulesEditing}
                    onToggleEdit={() => setIsRulesEditing(!isRulesEditing)}
                    ruleBreaksCount={0}
                    lossAfterBreak={0}
                    canTrade={canTrade}
                    violations={violations}
                    market={market}
                  />
                </>
              )}

              {settings && (
                <>
                  <hr className="border-gray-700" />
                  <div>
                    <h3 className="text-sm font-semibold text-gray-300 mb-3">Add Trade</h3>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-2">Date</label>
                        <input
                          type="date"
                          value={entryDate}
                          onChange={(e) => setEntryDate(e.target.value)}
                          className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-2">Profit ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={profit}
                          onChange={(e) => setProfit(e.target.value)}
                          placeholder="0"
                          className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-2">Loss ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={loss}
                          onChange={(e) => setLoss(e.target.value)}
                          placeholder="0"
                          className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                        />
                      </div>

                      <div className="flex items-end">
                        <button
                          onClick={() => checkRulesAndAdd({})}
                          disabled={!canTrade}
                          className={`w-full font-semibold py-2 px-4 rounded transition text-sm ${
                            canTrade
                              ? 'bg-green-600 hover:bg-green-700 text-white'
                              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="block text-xs font-medium text-gray-400 mb-2">Notes (Optional)</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Trade notes..."
                        className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white text-sm"
                        rows={2}
                      />
                    </div>

                    {todaysTransactions.length > 0 && (
                      <div className="bg-gray-700 rounded p-4">
                        <p className="text-xs font-semibold text-gray-300 mb-3">Today's Trades ({todaysTransactions.length})</p>
                        <TransactionsList
                          transactions={todaysTransactions}
                          onDeleteTransaction={handleDeleteTransaction}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {settings && (
                <button
                  onClick={handleResetData}
                  className="w-full mt-6 flex items-center justify-center gap-2 bg-transparent border border-red-500 text-red-500 hover:bg-red-500 hover:text-white font-medium py-1 px-4 rounded transition text-sm"
                >
                  <Trash2 size={14} />
                  Reset Database & Start Over
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-1 space-y-4">
            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Current Balance</span>
                <DollarSign className="text-blue-400" size={20} />
              </div>
              <p className="text-3xl font-bold">${currentBalance.toFixed(2)}</p>
            </div>

            <div className={`bg-gray-800 rounded-lg p-6 ${totalProfitLoss >= 0 ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Total P/L</span>
                {totalProfitLoss >= 0 ? (
                  <TrendingUp className="text-green-400" size={20} />
                ) : (
                  <TrendingDown className="text-red-400" size={20} />
                )}
              </div>
              <p className={`text-3xl font-bold ${totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {totalProfitLoss >= 0 ? '+' : ''}${totalProfitLoss.toFixed(2)}
              </p>
              <p className={`text-sm mt-1 ${totalProfitLoss >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {totalProfitLossPercent >= 0 ? '+' : ''}{totalProfitLossPercent.toFixed(2)}%
              </p>
            </div>

            <div className={`bg-gray-800 rounded-lg p-6 ${todayTotal >= 0 ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">Today's Total</span>
              </div>
              <p className={`text-3xl font-bold ${todayTotal >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {todayTotal >= 0 ? '+' : ''}${todayTotal.toFixed(2)}
              </p>
            </div>

            <div className="bg-gray-800 rounded-lg p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-sm">To Reach Goal</span>
                <Target className="text-yellow-400" size={20} />
              </div>
              <p className={`text-2xl font-bold ${remainingToGoal <= 0 ? 'text-green-400' : 'text-yellow-400'}`}>
                {remainingToGoal <= 0 ? 'Goal Reached!' : `$${remainingToGoal.toFixed(2)}`}
              </p>
            </div>
            
          </div>
          <div className="lg:col-span-1 space-y-6">

  {/* Daily Performance */}

           

  {/* Equity Curve */}
  <div className="bg-gray-800 rounded-lg p-1">
              <CandleChart dailySummaries={dailySummaries} />
    <EquityCurve 
      dailySummaries={dailySummaries} 
      startingBalance={settings?.starting_balance || 0} 
    />
  </div>

</div>
        </div>

        <div className="bg-gray-800 rounded-lg p-4 mb-6 flex items-center gap-4">
          <Filter size={20} className="text-gray-400" />
          <div className="flex gap-4 flex-wrap">
            <div>
              <label className="text-sm text-gray-400 mr-2">Strategy:</label>
              <select
                value={strategyFilter}
                onChange={(e) => setStrategyFilter(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded px-3 py-1 text-white text-sm"
              >
                <option>All</option>
                {Object.values(MARKET_LOGIC).flatMap(m => m.strategies).filter((v, i, a) => a.indexOf(v) === i).map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-400 mr-2">Time:</label>
              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value)}
                className="bg-gray-700 border border-gray-600 rounded px-3 py-1 text-white text-sm"
              >
                <option value="all">All time</option>
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <StrategyPerformance transactions={filteredTransactions} />
          <MistakeAnalytics transactions={filteredTransactions} />
        </div>

        {dailySummaries.length > 0 && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              
              
            </div>

            <div className="bg-gray-800 rounded-lg p-6 mb-8">
              <h2 className="text-xl font-semibold mb-6">Summary Statistics</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gray-700 rounded p-4">
                  <p className="text-gray-400 text-sm mb-1">Winning Days</p>
                  <p className="text-2xl font-bold text-green-400">{winningDays}</p>
                </div>
                <div className="bg-gray-700 rounded p-4">
                  <p className="text-gray-400 text-sm mb-1">Losing Days</p>
                  <p className="text-2xl font-bold text-red-400">{losingDays}</p>
                </div>
                <div className="bg-gray-700 rounded p-4">
                  <p className="text-gray-400 text-sm mb-1">Win Rate</p>
                  <p className="text-2xl font-bold text-blue-400">{winRate.toFixed(2)}%</p>
                </div>
                <div className="bg-gray-700 rounded p-4">
                  <p className="text-gray-400 text-sm mb-1">Total Days</p>
                  <p className="text-2xl font-bold text-white">{dailySummaries.length}</p>
                </div>
              </div>
            </div>

            {bestDay && worstDay && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="bg-gradient-to-br from-green-900/40 to-gray-800 rounded-lg p-6 border border-green-500/30">
                  <h3 className="text-lg font-semibold mb-3 text-green-400">Best Day</h3>
                  <p className="text-3xl font-bold text-green-400">+${bestDay.total_profit_loss.toFixed(2)}</p>
                  <p className="text-sm text-gray-400 mt-2">{new Date(bestDay.summary_date).toLocaleDateString()}</p>
                </div>

                <div className="bg-gradient-to-br from-red-900/40 to-gray-800 rounded-lg p-6 border border-red-500/30">
                  <h3 className="text-lg font-semibold mb-3 text-red-400">Worst Day</h3>
                  <p className="text-3xl font-bold text-red-400">${worstDay.total_profit_loss.toFixed(2)}</p>
                  <p className="text-sm text-gray-400 mt-2">{new Date(worstDay.summary_date).toLocaleDateString()}</p>
                </div>
              </div>
            )}

            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Daily Records</h2>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left py-3 px-4 text-gray-400 font-medium">Date</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-medium">Trades</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-medium">Total ($)</th>
                      <th className="text-right py-3 px-4 text-gray-400 font-medium">Balance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySummaries.slice().reverse().map((summary) => (
                      <tr key={summary.id} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                        <td className="py-3 px-4">
                          {new Date(summary.summary_date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="py-3 px-4 text-right text-gray-300">
                          {summary.transaction_count}
                        </td>
                        <td className={`py-3 px-4 text-right font-semibold ${
                          summary.total_profit_loss >= 0 ? 'text-green-400' : 'text-red-400'
                        }`}>
                          {summary.total_profit_loss >= 0 ? '+' : ''}${summary.total_profit_loss.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium">
                          ${summary.balance_after.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      <RuleOverrideModal
        isOpen={overrideModal.open}
        violation={overrideModal.violation}
        onConfirm={() => addTransaction(pendingTransaction, true)}
        onCancel={() => {
          setOverrideModal({ open: false, violation: '' });
          setPendingTransaction(null);
        }}
      />
    </div>
  );
}

export default App;
