import { DailySummary } from '../lib/supabase';

interface EquityCurveProps {
  dailySummaries: DailySummary[];
  startingBalance: number;
}

export function EquityCurve({ dailySummaries, startingBalance }: EquityCurveProps) {
  if (dailySummaries.length === 0) {
    return null;
  }

  const chartHeight = 200;
  const chartWidth = 100;

  const balances = [startingBalance, ...dailySummaries.map(s => s.balance_after)];
  const minBalance = Math.min(...balances);
  const maxBalance = Math.max(...balances);
  const range = maxBalance - minBalance || 1;

  const points = balances.map((balance, index) => {
    const x = (index / (balances.length - 1)) * chartWidth;
    const y = chartHeight - ((balance - minBalance) / range) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  const isProfit = balances[balances.length - 1] >= startingBalance;

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Equity Curve</h2>
      <div className="relative bg-gray-900 rounded p-4" style={{ height: `${chartHeight + 40}px` }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isProfit ? '#10b981' : '#ef4444'} stopOpacity="0.3" />
              <stop offset="100%" stopColor={isProfit ? '#10b981' : '#ef4444'} stopOpacity="0" />
            </linearGradient>
          </defs>

          <polyline
            points={`0,${chartHeight} ${points} ${chartWidth},${chartHeight}`}
            fill="url(#areaGradient)"
          />

          <polyline
            points={points}
            fill="none"
            stroke={isProfit ? '#10b981' : '#ef4444'}
            strokeWidth="2"
          />

          {balances.map((balance, index) => {
            const x = (index / (balances.length - 1)) * chartWidth;
            const y = chartHeight - ((balance - minBalance) / range) * chartHeight;
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="1.5"
                fill={isProfit ? '#10b981' : '#ef4444'}
              />
            );
          })}
        </svg>

        <div className="absolute top-2 left-4 text-xs text-gray-400">
          ${maxBalance.toFixed(2)}
        </div>
        <div className="absolute bottom-2 left-4 text-xs text-gray-400">
          ${minBalance.toFixed(2)}
        </div>
      </div>
    </div>
  );
}
