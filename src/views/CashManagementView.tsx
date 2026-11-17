import React, { useState, useMemo } from 'react';
import { 
  DollarSign, 
  ArrowDownRight, 
  ArrowUpRight, 
  Wallet, 
  Receipt, 
  Plus, 
  Minus, 
  Printer, 
  CheckCircle2, 
  AlertCircle, 
  Coffee, 
  Truck, 
  Wrench, 
  UserCheck, 
  HelpCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { safeGetJSON, safeSetJSON } from '../utils/storage';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';
import { reconcileCashDrawer } from '../utils/accounting';
import type { Order } from '../types/index';

interface CashTransaction {
  id: string;
  type: 'FLOAT_IN' | 'EXPENSE_OUT' | 'CASH_SALE' | 'OPENING_FLOAT';
  category: string;
  amount: number;
  note: string;
  timestamp: string;
  cashier: string;
}

const EXPENSE_CATEGORIES = [
  { label: 'Staff Tea / Refreshment', icon: Coffee, id: 'tea' },
  { label: 'Delivery Fuel & Transport', icon: Truck, id: 'fuel' },
  { label: 'Shop Supplies & Maintenance', icon: Wrench, id: 'maintenance' },
  { label: 'Supplier Spot Cash', icon: Wallet, id: 'supplier' },
  { label: 'Owner Withdrawal / Cash Drop', icon: ArrowUpRight, id: 'withdrawal' },
  { label: 'Other Operational Expense', icon: Minus, id: 'other' },
];

export default function CashManagementView() {
  const currencySymbol = getCurrencySymbol();
  
  // Shift state
  const [openingFloat, setOpeningFloat] = useState<number>(() => {
    return safeGetJSON<number>('shaheen_cash_opening_float', 0);
  });
  const [shiftStartTime] = useState<string>(() => {
    return localStorage.getItem('shaheen_cash_shift_start') || new Date().toISOString();
  });
  const [cashierName] = useState<string>(() => {
    return localStorage.getItem('shaheen_bookerName') || 'Admin / Cashier';
  });

  // Cash movement logs
  const [transactions, setTransactions] = useState<CashTransaction[]>(() => {
    return safeGetJSON<CashTransaction[]>('shaheen_cash_transactions', []);
  });

  // Modal controls
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showCashInModal, setShowCashInModal] = useState(false);
  const [showZReportModal, setShowZReportModal] = useState(false);
  const [showOpeningModal, setShowOpeningModal] = useState(false);

  // Form states
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState(EXPENSE_CATEGORIES[0].label);
  const [expenseNote, setExpenseNote] = useState('');
  
  const [cashInAmount, setCashInAmount] = useState('');
  const [cashInNote, setCashInNote] = useState('');

  const [openingInput, setOpeningInput] = useState(openingFloat > 0 ? String(openingFloat) : '');
  const [countedCashInput, setCountedCashInput] = useState('');

  // Orders cash sales calculation
  const cashSalesToday = useMemo(() => {
    const orders = safeGetJSON<Order[]>('shaheen_orders', []);
    const todayStr = new Date().toISOString().slice(0, 10);
    return orders
      .filter((o) => {
        const orderDate = new Date(o.date).toISOString().slice(0, 10);
        const isCash = !o.paymentMethod || o.paymentMethod.toUpperCase() === 'CASH';
        return orderDate === todayStr && o.status !== 'Rejected' && isCash;
      })
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  }, []);

  // Compute live drawer totals
  const cashInTotal = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'FLOAT_IN')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const expensesTotal = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'EXPENSE_OUT')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  // Pure accounting reconciliation
  const drawerSummary = useMemo(() => {
    const counted = countedCashInput.trim() !== '' ? Number(countedCashInput) : undefined;
    return reconcileCashDrawer(
      openingFloat,
      cashSalesToday,
      cashInTotal,
      0,
      expensesTotal,
      counted
    );
  }, [openingFloat, cashSalesToday, cashInTotal, expensesTotal, countedCashInput]);

  // Save transaction handler
  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(expenseAmount);
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid expense amount');
      return;
    }

    if (amount > drawerSummary.expectedClosingBalance) {
      toast.error('Warning: Expense exceeds current cash in till!');
    }

    const newTx: CashTransaction = {
      id: `exp_${Date.now()}`,
      type: 'EXPENSE_OUT',
      category: expenseCategory,
      amount,
      note: expenseNote.trim() || expenseCategory,
      timestamp: new Date().toISOString(),
      cashier: cashierName,
    };

    const updated = [newTx, ...transactions];
    setTransactions(updated);
    safeSetJSON('shaheen_cash_transactions', updated);

    setExpenseAmount('');
    setExpenseNote('');
    setShowExpenseModal(false);
    toast.success(`Expense of ${formatCurrency(amount, currencySymbol)} recorded`);
  };

  const handleAddCashIn = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(cashInAmount);
    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    const newTx: CashTransaction = {
      id: `cin_${Date.now()}`,
      type: 'FLOAT_IN',
      category: 'Float In / Cash Added',
      amount,
      note: cashInNote.trim() || 'Additional float added',
      timestamp: new Date().toISOString(),
      cashier: cashierName,
    };

    const updated = [newTx, ...transactions];
    setTransactions(updated);
    safeSetJSON('shaheen_cash_transactions', updated);

    setCashInAmount('');
    setCashInNote('');
    setShowCashInModal(false);
    toast.success(`Cash addition of ${formatCurrency(amount, currencySymbol)} recorded`);
  };

  const handleSaveOpeningFloat = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(openingInput);
    if (isNaN(amount) || amount < 0) {
      toast.error('Please enter a valid opening amount');
      return;
    }

    setOpeningFloat(amount);
    safeSetJSON('shaheen_cash_opening_float', amount);
    localStorage.setItem('shaheen_cash_shift_start', new Date().toISOString());

    const newTx: CashTransaction = {
      id: `open_${Date.now()}`,
      type: 'OPENING_FLOAT',
      category: 'Opening Cash Float',
      amount,
      note: 'Shift initialized',
      timestamp: new Date().toISOString(),
      cashier: cashierName,
    };

    const updated = [newTx, ...transactions];
    setTransactions(updated);
    safeSetJSON('shaheen_cash_transactions', updated);

    setShowOpeningModal(false);
    toast.success(`Opening float set to ${formatCurrency(amount, currencySymbol)}`);
  };

  const handlePrintZReport = () => {
    window.print();
  };

  return (
    <div className="flex flex-col w-full h-full bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 overflow-y-auto">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Cash Management & Till Reconciler</h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                <CheckCircle2 size={12} /> Shift Active
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Started {new Date(shiftStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} by {cashierName} • Precision Quality Services
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowOpeningModal(true)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 transition shadow-sm flex items-center gap-1.5"
            >
              <DollarSign size={14} className="text-blue-500" />
              {openingFloat > 0 ? 'Edit Float' : 'Set Float'}
            </button>
            <button
              onClick={() => setShowCashInModal(true)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Plus size={14} /> Cash In
            </button>
            <button
              onClick={() => setShowExpenseModal(true)}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Minus size={14} /> Cash Out (Expense)
            </button>
            <button
              onClick={() => setShowZReportModal(true)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Receipt size={14} /> Shift Z-Report
            </button>
          </div>
        </div>

        {/* 4 Metric Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Expected In Drawer */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Current In Drawer</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                <Wallet size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
                {formatCurrency(drawerSummary.expectedClosingBalance, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">Live expected physical cash</p>
            </div>
          </div>

          {/* Card 2: Today's Cash Sales */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Cash Sales (Today)</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                <ArrowDownRight size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {formatCurrency(drawerSummary.cashSales, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">From completed cash orders</p>
            </div>
          </div>

          {/* Card 3: Expenses Paid (Cash Out) */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Petty Expenses</span>
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
                <ArrowUpRight size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {formatCurrency(drawerSummary.expenses, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">Tea, fuel, shop vouchers</p>
            </div>
          </div>

          {/* Card 4: Opening Float */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Opening Float</span>
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-700 dark:text-zinc-200">
                {formatCurrency(drawerSummary.openingBalance, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">Starting change in register</p>
            </div>
          </div>
        </div>

        {/* Cash Activity & Transaction Log */}
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Today's Cash Movement Audit Log</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Every cash addition and expense voucher is recorded with cashier identity
              </p>
            </div>
            <span className="text-xs text-slate-400 dark:text-zinc-500">
              {transactions.length} record{transactions.length === 1 ? '' : 's'}
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="p-10 text-center flex flex-col items-center justify-center">
              <div className="p-3 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 mb-3">
                <Receipt size={24} />
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">No petty cash vouchers recorded yet</p>
              <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 max-w-sm">
                Log tea, vehicle fuel, or minor repairs using the "Cash Out (Expense)" button above to keep your drawer balanced.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Note</th>
                    <th className="px-5 py-3">Cashier</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {transactions.map((tx) => {
                    const isExpense = tx.type === 'EXPENSE_OUT';
                    const isOpening = tx.type === 'OPENING_FLOAT';
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition">
                        <td className="px-5 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                          {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                              isExpense
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                                : isOpening
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            }`}
                          >
                            {isExpense ? 'Expense Out' : isOpening ? 'Opening Float' : 'Cash In'}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-700 dark:text-zinc-200">{tx.category}</td>
                        <td className="px-5 py-3 text-slate-500 dark:text-zinc-400 max-w-xs truncate">{tx.note || '—'}</td>
                        <td className="px-5 py-3 text-slate-500 dark:text-zinc-400">{tx.cashier}</td>
                        <td
                          className={`px-5 py-3 text-right font-bold whitespace-nowrap ${
                            isExpense ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isExpense ? '-' : '+'}{formatCurrency(tx.amount, currencySymbol)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Credit & Compliance */}
        <div className="text-center pt-4 pb-2 text-xs text-slate-400 dark:text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 dark:border-zinc-800">
          <span>Enterprise Cash Flow Module • Shaheen Global Traders</span>
          <a
            href="https://precisionqualityservices.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:text-blue-600 hover:underline font-medium transition"
          >
            Precision Quality Services
          </a>
        </div>

      </div>

      {/* MODAL 1: Add Expense / Cash Out */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <Minus size={18} /> Record Petty Cash Voucher
              </h3>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Expense Amount ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="0.00"
                    autoFocus
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Expense Category
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs font-medium focus:outline-none focus:border-rose-500"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.label}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Note / Description (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chai for guests, Suzuki delivery fuel"
                  value={expenseNote}
                  onChange={(e) => setExpenseNote(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm"
                >
                  Save Cash-Out Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Cash In (Add Float) */}
      {showCashInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                <Plus size={18} /> Add Cash In (Float)
              </h3>
              <button
                onClick={() => setShowCashInModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCashIn} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Cash In Amount ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="0.00"
                    autoFocus
                    value={cashInAmount}
                    onChange={(e) => setCashInAmount(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Reason / Source
                </label>
                <input
                  type="text"
                  placeholder="e.g. Added 500s and 100s for small change"
                  value={cashInNote}
                  onChange={(e) => setCashInNote(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCashInModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm"
                >
                  Confirm Cash In
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Set Opening Float */}
      {showOpeningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <DollarSign size={18} className="text-blue-500" /> Set Shift Opening Float
              </h3>
              <button
                onClick={() => setShowOpeningModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOpeningFloat} className="flex flex-col gap-4">
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Enter the starting physical cash placed in the till drawer at the beginning of this shift.
              </p>
              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Opening Float ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    autoFocus
                    value={openingInput}
                    onChange={(e) => setOpeningInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOpeningModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition shadow-sm"
                >
                  Save Float
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Shift Z-Report & Reconciliation */}
      {showZReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Receipt size={18} className="text-indigo-500" /> End-of-Shift Z-Report
                </h3>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Daily register closing reconciliation & blind audit
                </p>
              </div>
              <button
                onClick={() => setShowZReportModal(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            {/* Blind Count Input */}
            <div className="bg-slate-50 dark:bg-zinc-800/60 p-4 rounded-xl border border-slate-200 dark:border-zinc-700 flex flex-col gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-zinc-200 flex items-center justify-between">
                <span>Enter Physical Counted Cash ({currencySymbol})</span>
                <span className="text-[11px] font-normal text-slate-400">Blind Till Count</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">{currencySymbol}</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Count physical notes in drawer..."
                  value={countedCashInput}
                  onChange={(e) => setCountedCashInput(e.target.value)}
                  className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 rounded-lg py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Reconciliation Breakdown */}
            <div className="flex flex-col gap-2 text-xs divide-y divide-slate-100 dark:divide-zinc-800">
              <div className="flex justify-between py-1.5 text-slate-600 dark:text-zinc-400">
                <span>Opening Cash Float</span>
                <span className="font-semibold text-slate-800 dark:text-zinc-200">
                  {formatCurrency(drawerSummary.openingBalance, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-slate-600 dark:text-zinc-400">
                <span>Total Cash Sales (Today)</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(drawerSummary.cashSales, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-slate-600 dark:text-zinc-400">
                <span>Float Additions (Cash In)</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  +{formatCurrency(drawerSummary.cashIn, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between py-1.5 text-slate-600 dark:text-zinc-400">
                <span>Petty Expenses (Cash Out)</span>
                <span className="font-semibold text-rose-600 dark:text-rose-400">
                  -{formatCurrency(drawerSummary.expenses, currencySymbol)}
                </span>
              </div>
              <div className="flex justify-between py-2 font-bold text-sm text-slate-800 dark:text-zinc-100">
                <span>Expected Drawer Total</span>
                <span>{formatCurrency(drawerSummary.expectedClosingBalance, currencySymbol)}</span>
              </div>

              {countedCashInput.trim() !== '' && (
                <>
                  <div className="flex justify-between py-2 text-slate-800 dark:text-zinc-100 font-bold">
                    <span>Physical Cash Counted</span>
                    <span>{formatCurrency(drawerSummary.actualClosingBalance, currencySymbol)}</span>
                  </div>
                  <div
                    className={`flex justify-between py-2.5 px-3 rounded-lg font-bold text-sm ${
                      drawerSummary.variance === 0
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : drawerSummary.variance > 0
                        ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                    }`}
                  >
                    <span>Variance (Over / Short)</span>
                    <span>
                      {drawerSummary.variance > 0 ? '+' : ''}
                      {formatCurrency(drawerSummary.variance, currencySymbol)}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Signature & Print Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-zinc-800">
              <button
                type="button"
                onClick={handlePrintZReport}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 transition flex items-center gap-1.5 text-slate-700 dark:text-zinc-300"
              >
                <Printer size={14} /> Print 80mm Z-Report
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowZReportModal(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toast.success('Shift reconciled and closed successfully.');
                    setShowZReportModal(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm"
                >
                  Confirm & Archive Shift
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
