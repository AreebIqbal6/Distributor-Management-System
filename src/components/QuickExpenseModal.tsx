import React, { useState } from 'react';
import { 
  Minus, 
  Plus, 
  Coffee, 
  Truck, 
  Wrench, 
  Wallet, 
  ArrowUpRight, 
  X, 
  AlertTriangle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { recordShiftCashMovement, STANDARD_EXPENSE_CATEGORIES } from '../utils/shiftManager';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';

interface QuickExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDrawerBalance: number;
  cashierName?: string;
  defaultMode?: 'EXPENSE' | 'FLOAT_IN';
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  'Staff Tea / Refreshment': Coffee,
  'Delivery Fuel & Transport': Truck,
  'Shop Supplies & Maintenance': Wrench,
  'Supplier Spot Cash Advance': Wallet,
  'Owner Withdrawal / Cash Drop': ArrowUpRight,
  'Other Operational Expense': Minus,
};

export const QuickExpenseModal: React.FC<QuickExpenseModalProps> = ({
  isOpen,
  onClose,
  currentDrawerBalance,
  cashierName = 'Cashier',
  defaultMode = 'EXPENSE',
}) => {
  const sym = getCurrencySymbol();
  const [mode, setMode] = useState<'EXPENSE' | 'FLOAT_IN'>(defaultMode);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(STANDARD_EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  const parsedAmount = parseFloat(amount) || 0;
  const isOverDrawer = mode === 'EXPENSE' && parsedAmount > currentDrawerBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedAmount <= 0) {
      toast.error('Please enter a valid amount greater than 0');
      return;
    }

    if (isOverDrawer) {
      toast('Warning: Expense exceeds current drawer balance', {
        icon: '⚠️',
      });
    }

    const type = mode === 'EXPENSE' ? 'EXPENSE_OUT' : 'FLOAT_IN';
    const finalCategory = mode === 'EXPENSE' ? category : 'Float In / Additional Cash';

    recordShiftCashMovement({
      type,
      category: finalCategory,
      amount: parsedAmount,
      note: note.trim() || finalCategory,
      cashier: cashierName,
    });

    toast.success(
      `${mode === 'EXPENSE' ? 'Expense voucher' : 'Float addition'} of ${formatCurrency(parsedAmount, sym)} recorded`
    );

    setAmount('');
    setNote('');
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg max-w-md w-full p-5 shadow-2xl flex flex-col gap-4 animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-zinc-100">
              {mode === 'EXPENSE' ? (
                <>
                  <span className="p-1 rounded bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                    <Minus size={16} />
                  </span>
                  Quick Petty Cash Voucher (Cash Out)
                </>
              ) : (
                <>
                  <span className="p-1 rounded bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <Plus size={16} />
                  </span>
                  Add Till Change (Cash In)
                </>
              )}
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Live Drawer: <span className="font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(currentDrawerBalance, sym)}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Toggle (Expense Out vs Cash In) */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-zinc-800/80 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('EXPENSE')}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'EXPENSE'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            <Minus size={14} /> Cash Out (Expense)
          </button>
          <button
            type="button"
            onClick={() => setMode('FLOAT_IN')}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              mode === 'FLOAT_IN'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
            }`}
          >
            <Plus size={14} /> Cash In (Float)
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {/* Amount Input */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-1">
              Amount ({sym})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">{sym}</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                autoFocus
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-blue-500 transition"
              />
            </div>
          </div>

          {/* Over-Drawer Warning Banner */}
          {isOverDrawer && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs">
              <AlertTriangle size={16} className="shrink-0" />
              <span>
                Amount ({formatCurrency(parsedAmount, sym)}) exceeds current drawer cash ({formatCurrency(currentDrawerBalance, sym)}).
              </span>
            </div>
          )}

          {/* Expense Category Selector */}
          {mode === 'EXPENSE' && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-1">
                Category
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {STANDARD_EXPENSE_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat] || Minus;
                  const isSelected = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-2.5 py-2 text-left rounded-lg text-xs font-medium border flex items-center gap-2 transition ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300 font-semibold shadow-xs'
                          : 'bg-white dark:bg-zinc-800/40 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <Icon size={14} className={isSelected ? 'text-blue-500' : 'text-slate-400'} />
                      <span className="truncate">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Note Input */}
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block mb-1">
              Note / Reference (Optional)
            </label>
            <input
              type="text"
              placeholder={mode === 'EXPENSE' ? 'e.g. Chai for delivery drivers' : 'e.g. Added small 100s change'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 transition"
            />
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-xs font-semibold rounded-lg text-white shadow-sm transition ${
                mode === 'EXPENSE'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {mode === 'EXPENSE' ? 'Record Expense' : 'Confirm Cash In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickExpenseModal;
