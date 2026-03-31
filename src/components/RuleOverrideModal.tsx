interface RuleOverrideModalProps {
  isOpen: boolean;
  violation: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function RuleOverrideModal({
  isOpen,
  violation,
  onConfirm,
  onCancel,
}: RuleOverrideModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border border-red-500">
        <h3 className="text-xl font-bold text-red-400 mb-3">Override Trading Rule?</h3>
        <p className="text-gray-300 mb-4">
          You are breaking your trading rule: <span className="font-semibold text-yellow-400">{violation}</span>
        </p>
        <p className="text-gray-400 text-sm mb-6">
          Most traders lose more money after breaking their rules. Research shows that continuing to trade after rule violations increases losses by 40-60%.
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded transition"
          >
            Stop Trading
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded transition"
          >
            Override & Continue
          </button>
        </div>
      </div>
    </div>
  );
}
