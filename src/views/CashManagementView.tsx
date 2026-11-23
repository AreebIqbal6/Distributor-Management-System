import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  AlertTriangle,
  Coffee, 
  Truck, 
  Wrench, 
  History, 
  Calendar, 
  User, 
  X, 
  Search, 
  FileSpreadsheet,
  Clock,
  RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';
import { safeGetJSON } from '../utils/storage';
import { 
  getActiveShift, 
  setShiftOpeningFloat, 
  calculateShiftZReport, 
  getShiftHistory, 
  SHIFT_EVENT,
  STANDARD_EXPENSE_CATEGORIES 
} from '../utils/shiftManager';
import { ThermalZReport } from '../components/ThermalZReport';
import { QuickExpenseModal } from '../components/QuickExpenseModal';
import { ShiftZReportModal } from '../components/ShiftZReportModal';
import type { Order, LedgerPayment, ShiftSession, ShiftZReportData, CashMovement } from '../types/index';

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  'Staff Tea / Refreshment': Coffee,
  'Delivery Fuel & Transport': Truck,
  'Shop Supplies & Maintenance': Wrench,
  'Supplier Spot Cash Advance': Wallet,
  'Owner Withdrawal / Cash Drop': ArrowUpRight,
  'Other Operational Expense': Minus,
  'Opening Cash Float': DollarSign,
};

interface CashManagementViewProps {
  orders?: Order[];
  ledgerPayments?: LedgerPayment[];
}

export default function CashManagementView({
  orders: propOrders,
  ledgerPayments: propLedgerPayments,
}: CashManagementViewProps) {
  const currencySymbol = getCurrencySymbol();
  const [shiftTick, setShiftTick] = useState(0);

  // Active tab: Current Active Shift vs. Historical Closed Shifts Archive
  const [activeTab, setActiveTab] = useState<'ACTIVE_SHIFT' | 'HISTORY'>('ACTIVE_SHIFT');

  // Modals
  const [isQuickExpenseOpen, setIsQuickExpenseOpen] = useState(false);
  const [quickExpenseMode, setQuickExpenseMode] = useState<'EXPENSE' | 'FLOAT_IN'>('EXPENSE');
  const [isShiftZReportOpen, setIsShiftZReportOpen] = useState(false);
  const [isOpeningFloatModalOpen, setIsOpeningFloatModalOpen] = useState(false);
  const [reprintZReportData, setReprintZReportData] = useState<ShiftZReportData | null>(null);

  // Opening float form state
  const [openingFloatInput, setOpeningFloatInput] = useState('');
  const [openingNotesInput, setOpeningNotesInput] = useState('');

  // Search & filter
  const [movementSearch, setMovementSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // Fallback data if props are omitted
  const currentOrders = useMemo(() => {
    return propOrders || safeGetJSON<Order[]>('shaheen_orders', []);
  }, [propOrders, shiftTick]);

  const currentLedgerPayments = useMemo(() => {
    return propLedgerPayments || safeGetJSON<LedgerPayment[]>('shaheen_ledger_payments', []);
  }, [propLedgerPayments, shiftTick]);

  // Subscribe to real-time shift events across tabs and modals
  useEffect(() => {
    const handleShiftEvent = () => setShiftTick((t) => t + 1);
    window.addEventListener(SHIFT_EVENT, handleShiftEvent);
    return () => window.removeEventListener(SHIFT_EVENT, handleShiftEvent);
  }, []);

  const activeShift: ShiftSession = useMemo(() => {
    return getActiveShift();
  }, [shiftTick]);

  const shiftHistory: ShiftSession[] = useMemo(() => {
    return getShiftHistory();
  }, [shiftTick]);

  // Compute live active shift reconciliation report
  const activeZReport: ShiftZReportData = useMemo(() => {
    return calculateShiftZReport({
      shift: activeShift,
      orders: currentOrders,
      ledgerPayments: currentLedgerPayments,
      currencySymbol,
    });
  }, [activeShift, currentOrders, currentLedgerPayments, currencySymbol]);

  // Open the opening float setup modal
  const handleOpenFloatModal = useCallback(() => {
    setOpeningFloatInput(activeShift.openingFloat > 0 ? String(activeShift.openingFloat) : '');
    setOpeningNotesInput(activeShift.openingNotes || '');
    setIsOpeningFloatModalOpen(true);
  }, [activeShift]);

  // Save updated opening float
  const handleSaveOpeningFloat = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(openingFloatInput);
    if (isNaN(amount) || amount < 0) {
      toast.error('Please enter a valid opening float amount');
      return;
    }

    const cashier = localStorage.getItem('shaheen_bookerName') || 'Admin / Cashier';
    setShiftOpeningFloat(amount, cashier, openingNotesInput.trim());
    setIsOpeningFloatModalOpen(false);
    toast.success(`Opening float set to ${formatCurrency(amount, currencySymbol)}`);
  };

  // Open historical shift Z-report modal
  const handleViewHistoricalReport = useCallback((archivedShift: ShiftSession) => {
    const report = calculateShiftZReport({
      shift: archivedShift,
      orders: currentOrders,
      ledgerPayments: currentLedgerPayments,
      countedCash: archivedShift.countedCash,
      currencySymbol,
      managerNotes: archivedShift.managerNotes,
    });
    setReprintZReportData(report);
  }, [currentOrders, currentLedgerPayments, currencySymbol]);

  // Filtered movements for active shift
  const filteredMovements = useMemo(() => {
    const movements = activeShift.movements || [];
    if (!movementSearch.trim()) return movements;
    const query = movementSearch.toLowerCase();
    return movements.filter(
      (m) =>
        m.category.toLowerCase().includes(query) ||
        (m.note && m.note.toLowerCase().includes(query)) ||
        m.cashier.toLowerCase().includes(query) ||
        String(m.amount).includes(query)
    );
  }, [activeShift.movements, movementSearch]);

  // Filtered shift history
  const filteredHistory = useMemo(() => {
    if (!historySearch.trim()) return shiftHistory;
    const query = historySearch.toLowerCase();
    return shiftHistory.filter(
      (s) =>
        String(s.shiftNumber).includes(query) ||
        s.cashierName.toLowerCase().includes(query) ||
        (s.managerNotes && s.managerNotes.toLowerCase().includes(query)) ||
        s.openedAt.toLowerCase().includes(query)
    );
  }, [shiftHistory, historySearch]);

  // Export current shift movements as CSV
  const handleExportMovementsCSV = () => {
    const movements = activeShift.movements || [];
    if (movements.length === 0) {
      toast.error('No cash movements to export');
      return;
    }

    const headers = ['Time', 'Type', 'Category', 'Note', 'Cashier', 'Amount'];
    const rows = movements.map((m) => [
      new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      m.type,
      `"${m.category}"`,
      `"${m.note.replace(/"/g, '""')}"`,
      `"${m.cashier}"`,
      m.type === 'EXPENSE_OUT' ? -m.amount : m.amount,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `DMS_Shift_${activeShift.shiftNumber}_Movements.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Shift cash movements exported to CSV');
  };

  return (
    <div className="flex flex-col w-full h-full bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 overflow-y-auto overflow-x-hidden max-w-full">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
        
        {/* Top Header & Status Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Cash Management & Till Reconciler</h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800">
                <CheckCircle2 size={13} /> Shift #{activeShift.shiftNumber} Active
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1">
                <Clock size={12} />
                Started {new Date(activeShift.openedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <User size={12} />
                {activeShift.cashierName}
              </span>
              <span>•</span>
              <a
                href="https://precisionqualityservices.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 hover:text-blue-600 dark:text-blue-400 hover:underline"
              >
                Precision Quality Services
              </a>
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleOpenFloatModal}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 transition shadow-sm flex items-center gap-1.5"
            >
              <DollarSign size={14} className="text-blue-500" />
              {activeShift.openingFloat > 0 ? 'Edit Float' : 'Set Float'}
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickExpenseMode('FLOAT_IN');
                setIsQuickExpenseOpen(true);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Plus size={14} /> Cash In (Float)
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickExpenseMode('EXPENSE');
                setIsQuickExpenseOpen(true);
              }}
              className="px-3 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Minus size={14} /> Cash Out (Expense)
            </button>
            <button
              type="button"
              onClick={() => setIsShiftZReportOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-sm flex items-center gap-1.5"
            >
              <Receipt size={14} /> Shift Z-Report
            </button>
          </div>
        </div>

        {/* 4 Core Financial Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Live Cash In Till */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Current In Drawer</span>
              <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
                <Wallet size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-blue-600 dark:text-blue-400">
                {formatCurrency(activeZReport.expectedCashInDrawer, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">Live expected physical cash</p>
            </div>
          </div>

          {/* Card 2: Cash Inflow Today */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Cash Sales & Khata</span>
              <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
                <ArrowDownRight size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                {formatCurrency(activeZReport.cashSalesAmount + activeZReport.khataCollectedAmount, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                Sales: {formatCurrency(activeZReport.cashSalesAmount, currencySymbol)} • Khata: {formatCurrency(activeZReport.khataCollectedAmount, currencySymbol)}
              </p>
            </div>
          </div>

          {/* Card 3: Petty Expenses */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Petty Expenses</span>
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400">
                <ArrowUpRight size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
                {formatCurrency(activeZReport.expensesTotal, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
                {activeZReport.expensesBreakdown.length} expense categories logged
              </p>
            </div>
          </div>

          {/* Card 4: Opening Change Float */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 dark:text-zinc-400">
              <span className="text-xs font-medium uppercase tracking-wider">Opening Float</span>
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="mt-3">
              <span className="text-2xl font-bold tracking-tight text-slate-700 dark:text-zinc-200">
                {formatCurrency(activeZReport.openingFloat, currencySymbol)}
              </span>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">Starting till change</p>
            </div>
          </div>
        </div>

        {/* Secondary Non-Cash Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 flex items-center justify-between">
            <span className="text-slate-500 dark:text-zinc-400">Shift Credit Sales (Khata Booked):</span>
            <span className="font-semibold text-amber-600 dark:text-amber-400">
              {formatCurrency(activeZReport.creditSalesAmount, currencySymbol)}
            </span>
          </div>
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-3 flex items-center justify-between">
            <span className="text-slate-500 dark:text-zinc-400">Shift Bank / Digital Transfers:</span>
            <span className="font-semibold text-sky-600 dark:text-sky-400">
              {formatCurrency(activeZReport.bankSalesAmount, currencySymbol)}
            </span>
          </div>
        </div>

        {/* Tab Navigation: Active Shift vs. Historical Shift Archive */}
        <div className="flex items-center gap-2 border-b border-slate-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setActiveTab('ACTIVE_SHIFT')}
            className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
              activeTab === 'ACTIVE_SHIFT'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
            }`}
          >
            <Clock size={15} />
            Active Shift Cash Movements
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
              {activeShift.movements?.length || 0}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('HISTORY')}
            className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center gap-2 ${
              activeTab === 'HISTORY'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 dark:text-zinc-400 hover:text-slate-700 dark:hover:text-zinc-200'
            }`}
          >
            <History size={15} />
            Shift Z-Report Archive
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
              {shiftHistory.length}
            </span>
          </button>
        </div>

        {/* TAB 1: Active Shift Cash Movements */}
        {activeTab === 'ACTIVE_SHIFT' && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Current Shift Cash Movements</h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Audit log of opening float, cash additions, and petty expense disbursements
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search movements..."
                    value={movementSearch}
                    onChange={(e) => setMovementSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-indigo-500 w-44 sm:w-56"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleExportMovementsCSV}
                  title="Export to CSV"
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 transition text-slate-600 dark:text-zinc-300 flex items-center gap-1"
                >
                  <FileSpreadsheet size={14} />
                  <span className="hidden sm:inline">Export</span>
                </button>
              </div>
            </div>

            {filteredMovements.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center justify-center">
                <div className="p-3 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 mb-3">
                  <Receipt size={24} />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">
                  {movementSearch ? 'No matching cash movements found' : 'No cash movements recorded in this shift yet'}
                </p>
                <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 max-w-sm">
                  Log staff tea, vehicle fuel, or store maintenance using "+ Cash In" or "- Cash Out" to maintain a balanced drawer.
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
                    {filteredMovements.map((tx: CashMovement) => {
                      const isExpense = tx.type === 'EXPENSE_OUT';
                      const isOpening = tx.type === 'OPENING_FLOAT';
                      const IconComp = CATEGORY_ICONS[tx.category] || Minus;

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
                          <td className="px-5 py-3 font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                            <IconComp size={13} className="text-slate-400 shrink-0" />
                            <span>{tx.category}</span>
                          </td>
                          <td className="px-5 py-3 text-slate-500 dark:text-zinc-400 max-w-xs truncate">
                            {tx.note || '—'}
                          </td>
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
        )}

        {/* TAB 2: Shift History & Z-Report Archive */}
        {activeTab === 'HISTORY' && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl overflow-hidden shadow-sm flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">Closed Shifts & Z-Report History</h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Permanent audit record of previously closed shifts, blind count audits, and variance reports
                </p>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search shift history..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg focus:outline-none focus:border-indigo-500 w-44 sm:w-60"
                />
              </div>
            </div>

            {filteredHistory.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center justify-center">
                <div className="p-3 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-400 mb-3">
                  <History size={24} />
                </div>
                <p className="text-sm font-medium text-slate-600 dark:text-zinc-300">
                  {historySearch ? 'No matching closed shifts found' : 'No shifts have been closed yet'}
                </p>
                <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 max-w-sm">
                  When you complete a day or shift, click "Shift Z-Report" above to reconcile cash and generate a permanent archive record.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-zinc-800">
                    <tr>
                      <th className="px-5 py-3">Shift #</th>
                      <th className="px-5 py-3">Date & Time Closed</th>
                      <th className="px-5 py-3">Cashier</th>
                      <th className="px-5 py-3 text-right">Opening Float</th>
                      <th className="px-5 py-3 text-right">Counted Cash</th>
                      <th className="px-5 py-3 text-center">Variance Audit</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {filteredHistory.map((s: ShiftSession) => {
                      const variance = s.variance ?? 0;
                      const isExact = Math.abs(variance) < 0.01;
                      const isSurplus = variance > 0;

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition">
                          <td className="px-5 py-3 font-bold text-slate-800 dark:text-zinc-200 whitespace-nowrap">
                            Shift #{s.shiftNumber}
                          </td>
                          <td className="px-5 py-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {s.closedAt
                              ? new Date(s.closedAt).toLocaleString('en-PK', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })
                              : 'In Progress'}
                          </td>
                          <td className="px-5 py-3 font-medium text-slate-700 dark:text-zinc-300">
                            {s.cashierName}
                          </td>
                          <td className="px-5 py-3 text-right text-slate-600 dark:text-zinc-400">
                            {formatCurrency(s.openingFloat, currencySymbol)}
                          </td>
                          <td className="px-5 py-3 text-right font-bold text-slate-800 dark:text-zinc-100">
                            {formatCurrency(s.countedCash ?? 0, currencySymbol)}
                          </td>
                          <td className="px-5 py-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold ${
                                isExact
                                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                  : isSurplus
                                  ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                                  : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                              }`}
                            >
                              {isExact ? (
                                <>
                                  <CheckCircle2 size={11} /> Exact Match
                                </>
                              ) : isSurplus ? (
                                <>
                                  <ArrowUpRight size={11} /> +{formatCurrency(variance, currencySymbol)} Surplus
                                </>
                              ) : (
                                <>
                                  <AlertTriangle size={11} /> -{formatCurrency(Math.abs(variance), currencySymbol)} Short
                                </>
                              )}
                            </span>
                          </td>
                          <td className="px-5 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleViewHistoricalReport(s)}
                              className="px-3 py-1 text-xs font-semibold rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition inline-flex items-center gap-1"
                            >
                              <Printer size={12} /> Reprint Z-Report
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Footer Credit & Commercial Assurance */}
        <div className="text-center pt-4 pb-2 text-xs text-slate-400 dark:text-zinc-500 flex flex-col sm:flex-row items-center justify-between gap-2 border-t border-slate-200 dark:border-zinc-800">
          <span>Enterprise Cash Flow & Shift Reconciler • Distributor Management System</span>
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

      {/* MODAL 1: Opening Float Configuration Modal */}
      {isOpeningFloatModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsOpeningFloatModalOpen(false)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-zinc-800">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <DollarSign size={18} className="text-blue-500" />
                {activeShift.openingFloat > 0 ? 'Edit Shift Opening Float' : 'Set Shift Opening Float'}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpeningFloatModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveOpeningFloat} className="flex flex-col gap-4">
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Specify the physical banknote change amount placed in the cash drawer at the start of Shift #{activeShift.shiftNumber}.
              </p>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Opening Float Amount ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 font-semibold text-sm">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    autoFocus
                    value={openingFloatInput}
                    onChange={(e) => setOpeningFloatInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-slate-500 dark:text-zinc-400 block mb-1">
                  Notes / Handover Reference (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Received from morning shift manager"
                  value={openingNotesInput}
                  onChange={(e) => setOpeningNotesInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsOpeningFloatModalOpen(false)}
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

      {/* MODAL 2: Quick Petty Cash / Float Modal */}
      {isQuickExpenseOpen && (
        <QuickExpenseModal
          isOpen={isQuickExpenseOpen}
          onClose={() => setIsQuickExpenseOpen(false)}
          currentDrawerBalance={activeZReport.expectedCashInDrawer}
          cashierName={activeShift.cashierName}
          defaultMode={quickExpenseMode}
        />
      )}

      {/* MODAL 3: Shift Close & Z-Report Modal */}
      {isShiftZReportOpen && (
        <ShiftZReportModal
          isOpen={isShiftZReportOpen}
          onClose={() => setIsShiftZReportOpen(false)}
          orders={currentOrders}
          ledgerPayments={currentLedgerPayments}
          onShiftClosed={() => {
            setIsShiftZReportOpen(false);
            setActiveTab('HISTORY');
          }}
        />
      )}

      {/* MODAL 4: Historical Shift Z-Report Reprint Preview Modal */}
      {reprintZReportData && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm print:p-0 print:bg-white"
          onClick={() => setReprintZReportData(null)}
        >
          <div 
            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl flex flex-col max-h-[92vh] overflow-hidden print:max-h-none print:border-none print:shadow-none print:w-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2">
                <Receipt size={16} className="text-indigo-600" />
                <span className="text-sm font-bold">Shift #{reprintZReportData.shiftNumber} Z-Report</span>
              </div>
              <button
                type="button"
                onClick={() => setReprintZReportData(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 text-sm font-bold p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex justify-center bg-slate-100 dark:bg-zinc-950 print:p-0 print:bg-white">
              <ThermalZReport data={reprintZReportData} onPrint={() => window.print()} />
            </div>

            <div className="px-5 py-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between print:hidden bg-white dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setReprintZReportData(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center gap-1.5 shadow-sm"
              >
                <Printer size={14} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
