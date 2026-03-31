import { TradingTransaction } from '../lib/supabase';
import { BarChart3 } from 'lucide-react';

interface StrategyStats {
  strategy: string;
  trades: number;
  totalPL: number;
  winRate: number;
}

interface StrategyPerformanceProps {
  transactions: TradingTransaction[];
}

export function StrategyPerformance({ transactions }: StrategyPerformanceProps) {
  const strategyMap = new Map<string, { wins: number; trades: number; pl: number }>();

  transactions.forEach((tx) => {
    if (!strategyMap.has(tx.strategy)) {
      strategyMap.set(tx.strategy, { wins: 0, trades: 0, pl: 0 });
    }
    const stats = strategyMap.get(tx.strategy)!;
    stats.trades += 1;
    stats.pl += tx.amount;
    if (tx.amount > 0) stats.wins += 1;
  });

  const strategies: StrategyStats[] = Array.from(strategyMap.entries()).map(
    ([strategy, stats]) => ({
      strategy,
      trades: stats.trades,
      totalPL: stats.pl,
      winRate: stats.trades > 0 ? (stats.wins / stats.trades) * 100 : 0,
    })
  );

  if (strategies.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BarChart3 size={20} className="text-blue-400" />
          Strategy Performance
        </h2>
        <p className="text-gray-400">No data yet. Add trades to see strategy performance.</p>
      </div>
    );
  }

  const maxPL = Math.max(...strategies.map((s) => Math.abs(s.totalPL)), 1);

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <BarChart3 size={20} className="text-blue-400" />
        Strategy Performance
      </h2>

      <div className="space-y-4 mb-6">
        {strategies.map((s) => (
          <div key={s.strategy} className="bg-gray-700 rounded p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="font-semibold text-white">{s.strategy}</p>
                <p className="text-sm text-gray-400">{s.trades} trades</p>
              </div>
              <div className="text-right">
                <p className={`text-lg font-bold ${s.totalPL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {s.totalPL >= 0 ? '+' : ''}${s.totalPL.toFixed(2)}
                </p>
                <p className="text-sm text-gray-400">Win rate: {s.winRate.toFixed(1)}%</p>
              </div>
            </div>

            <div className="w-full bg-gray-600 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  s.totalPL >= 0 ? 'bg-green-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.min((Math.abs(s.totalPL) / maxPL) * 100, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gray-700 rounded p-4">
        <p className="text-sm text-gray-400 mb-2">Best Strategy by P/L</p>
        {strategies.length > 0 && (
          <p className="text-lg font-bold text-green-400">
            {strategies.reduce((max, s) => (s.totalPL > max.totalPL ? s : max)).strategy}
          </p>
        )}
      </div>
    </div>
  );
}
