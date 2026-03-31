import { TradingRules } from '../lib/supabase';
import { AlertTriangle, CheckCircle, Lock } from 'lucide-react';

interface TradingRulesPanelProps {
  rules: TradingRules | null;
  onSaveRules: (rules: Partial<TradingRules>) => void;
  isEditing: boolean;
  onToggleEdit: () => void;
  ruleBreaksCount: number;
  lossAfterBreak: number;
  canTrade: boolean;
  violations: Array<{ type: string; message: string }>;
}

export function TradingRulesPanel({
  rules,
  onSaveRules,
  isEditing,
  onToggleEdit,
  ruleBreaksCount,
  lossAfterBreak,
  canTrade,
  violations,
}: TradingRulesPanelProps) {
  const [tempRules, setTempRules] = React.useState<Partial<TradingRules>>(
    rules || {}
  );

  React.useEffect(() => {
    if (rules) setTempRules(rules);
  }, [rules]);

  const handleSave = () => {
    onSaveRules(tempRules);
    onToggleEdit();
  };

  if (isEditing) {
    return (
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <Lock size={20} className="text-blue-400" />
          Trading Rules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Daily Loss Limit ($)
            </label>
            <input
              type="number"
              value={tempRules.daily_loss_limit || 0}
              onChange={(e) =>
                setTempRules({
                  ...tempRules,
                  daily_loss_limit: parseFloat(e.target.value),
                })
              }
              className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Daily Profit Goal ($)
            </label>
            <input
              type="number"
              value={tempRules.daily_profit_goal || 0}
              onChange={(e) =>
                setTempRules({
                  ...tempRules,
                  daily_profit_goal: parseFloat(e.target.value),
                })
              }
              className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Max Trades per Day
            </label>
            <input
              type="number"
              value={tempRules.max_trades_per_day || 0}
              onChange={(e) =>
                setTempRules({
                  ...tempRules,
                  max_trades_per_day: parseInt(e.target.value),
                })
              }
              className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Max Consecutive Losses
            </label>
            <input
              type="number"
              value={tempRules.max_consecutive_losses || 0}
              onChange={(e) =>
                setTempRules({
                  ...tempRules,
                  max_consecutive_losses: parseInt(e.target.value),
                })
              }
              className="w-full bg-gray-700 border border-gray-600 rounded px-4 py-2 text-white"
            />
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded transition"
          >
            Save Rules
          </button>
          <button
            onClick={onToggleEdit}
            className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded transition"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Lock size={20} className="text-blue-400" />
          Trading Rules
        </h2>
        <button
          onClick={onToggleEdit}
          className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
        >
          Edit
        </button>
      </div>

      {rules ? (
        <div className="space-y-3 mb-6">
          <div className="bg-gray-700 rounded p-3">
            <p className="text-gray-300 text-sm">Daily Loss Limit</p>
            <p className="text-xl font-bold text-white">
              ${rules.daily_loss_limit.toFixed(2)}
            </p>
          </div>
          <div className="bg-gray-700 rounded p-3">
            <p className="text-gray-300 text-sm">Daily Profit Goal</p>
            <p className="text-xl font-bold text-green-400">
              ${rules.daily_profit_goal.toFixed(2)}
            </p>
          </div>
          <div className="bg-gray-700 rounded p-3">
            <p className="text-gray-300 text-sm">Max Trades per Day</p>
            <p className="text-xl font-bold text-white">
              {rules.max_trades_per_day}
            </p>
          </div>
          <div className="bg-gray-700 rounded p-3">
            <p className="text-gray-300 text-sm">Max Consecutive Losses</p>
            <p className="text-xl font-bold text-white">
              {rules.max_consecutive_losses}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-gray-400 mb-4">No rules set. Click Edit to create rules.</p>
      )}

      {violations.length > 0 && (
        <div className="border-t border-gray-700 pt-4 mt-4">
          <p className="font-semibold text-yellow-400 mb-3">Active Violations</p>
          {violations.map((v, idx) => (
            <div key={idx} className="flex items-start gap-2 mb-2">
              <AlertTriangle size={16} className="text-yellow-400 mt-0.5" />
              <span className="text-sm text-yellow-300">{v.message}</span>
            </div>
          ))}
        </div>
      )}

      {ruleBreaksCount > 0 && (
        <div className="border-t border-gray-700 pt-4 mt-4 bg-red-900/20 rounded p-3">
          <p className="text-sm text-red-300">
            Rule breaks today: <span className="font-bold text-red-400">{ruleBreaksCount}</span>
          </p>
          <p className="text-sm text-red-300 mt-1">
            Loss after rule break: <span className="font-bold text-red-400">${Math.abs(lossAfterBreak).toFixed(2)}</span>
          </p>
        </div>
      )}

      {!canTrade && (
        <div className="border-t border-gray-700 pt-4 mt-4">
          <div className="bg-red-900/30 border border-red-500 rounded p-3 flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-400" />
            <p className="text-sm text-red-300">Trading disabled due to rule violations</p>
          </div>
        </div>
      )}
    </div>
  );
}

import React from 'react';
