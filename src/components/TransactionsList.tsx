import { TradingTransaction } from '../lib/supabase';
import { Trash2 } from 'lucide-react';

interface TransactionsListProps {
  transactions: TradingTransaction[];
  onDeleteTransaction: (id: string) => void;
}

export function TransactionsList({ transactions, onDeleteTransaction }: TransactionsListProps) {
  if (transactions.length === 0) {
    return (
      <div className="text-center text-gray-400 py-4">
        No transactions yet for today
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-40 overflow-y-auto">
      {transactions.map((transaction) => (
        <div
          key={transaction.id}
          className="flex items-center justify-between bg-gray-700 rounded p-3 text-sm"
        >
          <div className="flex-1">
            <span className={`font-semibold ${
              transaction.amount > 0 ? 'text-green-400' : 'text-red-400'
            }`}>
              {transaction.amount > 0 ? '+' : ''}${transaction.amount.toFixed(2)}
            </span>
            <span className="text-gray-400 ml-3">
              {transaction.transaction_time}
            </span>
          </div>
          <button
            onClick={() => onDeleteTransaction(transaction.id)}
            className="ml-2 p-1 hover:bg-red-600/30 rounded transition text-red-400"
            title="Delete transaction"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
