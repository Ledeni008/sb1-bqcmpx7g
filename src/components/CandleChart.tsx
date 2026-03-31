import { DailySummary } from '../lib/supabase';

interface CandleChartProps {
  dailySummaries: DailySummary[];
}

export function CandleChart({ dailySummaries }: CandleChartProps) {
  if (dailySummaries.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-8 text-center text-gray-400">
        No trading data yet. Add your first entry to see the chart.
      </div>
    );
  }

  const maxAbsValue = Math.max(...dailySummaries.map(e => Math.abs(e.total_profit_loss)));
  const chartHeight = 200;

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-semibold text-white mb-6">Daily Performance</h2>
      <div className="relative" style={{ height: `${chartHeight}px` }}>
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-600"></div>
        </div>

        <div className="absolute inset-0 flex items-end justify-around gap-1 px-2">
          {dailySummaries.map((summary) => {
            const isProfit = summary.total_profit_loss >= 0;
            const height = maxAbsValue > 0
              ? (Math.abs(summary.total_profit_loss) / maxAbsValue) * (chartHeight / 2)
              : 20;

            return (
              <div
                key={summary.id}
                className="flex flex-col items-center flex-1 max-w-[60px]"
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    isProfit ? 'bg-green-500' : 'bg-red-500'
                  } relative group cursor-pointer hover:opacity-80`}
                  style={{
                    height: `${Math.max(height, 20)}px`,
                    marginBottom: isProfit ? '0' : 'auto',
                    marginTop: isProfit ? 'auto' : '0',
                  }}
                >
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block bg-gray-900 text-white text-xs rounded py-1 px-2 whitespace-nowrap z-10">
                    {new Date(summary.summary_date).toLocaleDateString()}
                    <br />
                    ${summary.total_profit_loss.toFixed(2)}
                  </div>
                </div>
                <div className={`text-xs mt-2 font-semibold ${
                  isProfit ? 'text-green-400' : 'text-red-400'
                }`}>
                  {isProfit ? '+' : ''}${summary.total_profit_loss.toFixed(2)}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  {new Date(summary.summary_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
