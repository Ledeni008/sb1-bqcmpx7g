import { TradingTransaction } from '../lib/supabase';
import { AlertCircle } from 'lucide-react';

interface MistakeStats {
  mistake: string;
  count: number;
  totalLoss: number;
}

interface MistakeAnalyticsProps {
  transactions: TradingTransaction[];
}

export function MistakeAnalytics({ transactions }: MistakeAnalyticsProps) {
  const mistakeMap = new Map<string, { count: number; loss: number }>();

  transactions.forEach((tx) => {
    tx.mistakes.forEach((mistake) => {
      if (!mistakeMap.has(mistake)) {
        mistakeMap.set(mistake, { count: 0, loss: 0 });
      }
      const stats = mistakeMap.get(mistake)!;
      stats.count += 1;
      if (tx.amount < 0) stats.loss += Math.abs(tx.amount);
    });
  });

  const mistakes: MistakeStats[] = Array.from(mistakeMap.entries())
    .map(([mistake, stats]) => ({
      mistake,
      count: stats.count,
      totalLoss: stats.loss,
    }))
    .sort((a, b) => b.totalLoss - a.totalLoss);

  if (mistakes.length === 0) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <AlertCircle size={20} className="text-red-400" />
          Your Weak Points
        </h2>
        <p className="text-gray-400">No mistakes recorded yet. Keep trading with discipline!</p>
      </div>
    );
  }

  const biggestIssue = mistakes[0];
  const totalLoss = mistakes.reduce((sum, m) => sum + m.totalLoss, 0);
  const percentageOfLoss = totalLoss > 0 ? (biggestIssue.totalLoss / totalLoss) * 100 : 0;

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <AlertCircle size={20} className="text-red-400" />
        Your Weak Points
      </h2>

      {biggestIssue && (
        <div className="bg-gradient-to-br from-red-900/40 to-gray-800 border border-red-500/30 rounded-lg p-4 mb-6">
          <p className="text-sm text-gray-400 mb-1">Biggest Issue</p>
          <p className="text-2xl font-bold text-red-400">{biggestIssue.mistake}</p>
          <p className="text-sm text-red-300 mt-2">
            Causing {percentageOfLoss.toFixed(1)}% of your losses (${biggestIssue.totalLoss.toFixed(2)})
          </p>
        </div>
      )}

      <div className="space-y-3">
        {mistakes.map((m) => (
          <div key={m.mistake} className="bg-gray-700 rounded p-3">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="font-semibold text-white text-sm">{m.mistake}</p>
                <p className="text-xs text-gray-400">{m.count} occurrences</p>
              </div>
              <p className="text-lg font-bold text-red-400">-${m.totalLoss.toFixed(2)}</p>
            </div>
            <div className="w-full bg-gray-600 rounded-full h-2">
              <div
                className="h-2 rounded-full bg-red-500"
                style={{ width: `${Math.min((m.totalLoss / Math.max(...mistakes.map(x => x.totalLoss))) * 100, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-700 mt-6 pt-4">
        <p className="text-xs text-gray-400 mb-2">ACTION ITEMS</p>
        {mistakes.slice(0, 3).map((m) => (
          <div key={m.mistake} className="text-xs text-yellow-400 mb-2">
            • Focus on reducing {m.mistake.toLowerCase()}
          </div>
        ))}
      </div>
    </div>
  );
}
