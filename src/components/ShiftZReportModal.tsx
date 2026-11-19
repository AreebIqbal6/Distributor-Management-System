import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Printer, 
  X, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { calculateShiftZReport, closeShiftAndArchive, getActiveShift } from '../utils/shiftManager';
import { formatCurrency, getCurrencySymbol } from '../utils/currency';
import { ThermalZReport } from './ThermalZReport';
import type { Order, LedgerPayment, ShiftZReportData } from '../types/index';

interface ShiftZReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  ledgerPayments?: LedgerPayment[];
  onShiftClosed?: () => void;
}

export const ShiftZReportModal: React.FC<ShiftZReportModalProps> = ({
  isOpen,
  onClose,
  orders,
  ledgerPayments = [],
  onShiftClosed,
}) => {
  const sym = getCurrencySymbol();
  const [countedCash, setCountedCash] = useState<string>('');
  const [managerNotes, setManagerNotes] = useState<string>('');
  const [isFinalized, setIsFinalized] = useState(false);
  const [finalReport, setFinalReport] = useState<ShiftZReportData | null>(null);

  const activeShift = useMemo(() => getActiveShift(), []);

  const rawStore = localStorage.getItem('shaheen_store_name');
  const storeName = (!rawStore || rawStore.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : rawStore;
  const storeAddress = localStorage.getItem('shaheen_address') || 'Main Wholesale Market';
  const storePhone = localStorage.getItem('shaheen_contact_number') || '+92 300 0000000';
  const storeNtn = localStorage.getItem('shaheen_ntn') || undefined;
  const storeStrn = localStorage.getItem('shaheen_strn') || undefined;

  // Live draft report calculation
  const draftReport = useMemo(() => {
    const counted = countedCash.trim() !== '' ? parseFloat(countedCash) : undefined;
    return calculateShiftZReport({
      shift: activeShift,
      orders,
      ledgerPayments,
      countedCash: counted,
      storeName,
      storeAddress,
      storePhone,
      storeNtn,
      storeStrn,
      currencySymbol: sym,
      managerNotes,
    });
  }, [activeShift, orders, ledgerPayments, countedCash, storeName, storeAddress, storePhone, storeNtn, storeStrn, sym, managerNotes]);

  if (!isOpen) return null;

  const currentReport = finalReport || draftReport;

  const handlePrint = () => {
    window.print();
  };

  const handleFinalizeAndClose = () => {
    const counted = parseFloat(countedCash);
    if (isNaN(counted) || counted < 0) {
      toast.error('Please enter the physical cash counted in the drawer');
      return;
    }

    const { zReport } = closeShiftAndArchive({
      countedCash: counted,
      orders,
      ledgerPayments,
      managerNotes: managerNotes.trim(),
      storeDetails: {
        name: storeName,
        address: storeAddress,
        phone: storePhone,
        ntn: storeNtn,
        strn: storeStrn,
      },
    });

    setFinalReport(zReport);
    setIsFinalized(true);
    toast.success(`Shift #${zReport.shiftNumber} reconciled and closed successfully!`);
    if (onShiftClosed) {
      onShiftClosed();
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg max-w-4xl w-full p-6 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-zinc-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Receipt size={18} />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                End-of-Shift Reconciliation & Z-Report
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Shift #{currentReport.shiftNumber} • {currentReport.cashierName} • Precision Quality Services
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body: Left Controls & Right Thermal Preview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-4 overflow-y-auto">
          
          {/* Left Column: Blind Count & Breakdown Input */}
          <div className="flex flex-col gap-4">
            
            {/* Status Indicator */}
            {isFinalized ? (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 text-xs">
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                <div>
                  <p className="font-bold">Shift Closed & Archived</p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    A new shift session has been initialized. You can print the 80mm Z-Report below.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-300 flex items-center gap-2.5 text-xs">
                <AlertCircle size={18} className="shrink-0 text-blue-600" />
                <p>
                  Count the physical banknotes and coins in your till drawer and enter the total below.
                </p>
              </div>
            )}

            {/* Blind Count Form */}
            {!isFinalized && (
              <div className="bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-slate-200 dark:border-zinc-700 flex flex-col gap-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-200">
                  Physical Cash Counted in Drawer ({sym})
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold text-sm">{sym}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Enter physical cash count..."
                    autoFocus
                    value={countedCash}
                    onChange={(e) => setCountedCash(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-600 rounded-xl py-2 pl-12 pr-4 text-base font-bold focus:outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-zinc-400 block mb-1">
                    Manager / Shift Close Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Change counted by Ali, shift handover clean"
                    value={managerNotes}
                    onChange={(e) => setManagerNotes(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-600 rounded-xl p-2.5 text-xs focus:outline-none focus:border-indigo-500 transition resize-none"
                  />
                </div>
              </div>
            )}

            {/* Reconciliation Snapshot */}
            <div className="flex flex-col gap-2 text-xs divide-y divide-slate-100 dark:divide-zinc-800 p-4 rounded-xl bg-white dark:bg-zinc-800/30 border border-slate-200 dark:border-zinc-800">
              <div className="flex justify-between py-1 text-slate-600 dark:text-zinc-400">
                <span>Opening Cash Float</span>
                <span className="font-semibold">{formatCurrency(currentReport.openingFloat, sym)}</span>
              </div>
              <div className="flex justify-between py-1 text-slate-600 dark:text-zinc-400">
                <span>Cash Sales ({currentReport.totalOrdersCount} orders)</span>
                <span className="font-semibold text-emerald-600">+{formatCurrency(currentReport.cashSalesAmount, sym)}</span>
              </div>
              {currentReport.khataCollectedAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600 dark:text-zinc-400">
                  <span>Khata Cash Recovery</span>
                  <span className="font-semibold text-emerald-600">+{formatCurrency(currentReport.khataCollectedAmount, sym)}</span>
                </div>
              )}
              {currentReport.floatInAmount > 0 && (
                <div className="flex justify-between py-1 text-slate-600 dark:text-zinc-400">
                  <span>Float Added (Cash In)</span>
                  <span className="font-semibold text-emerald-600">+{formatCurrency(currentReport.floatInAmount, sym)}</span>
                </div>
              )}
              <div className="flex justify-between py-1 text-slate-600 dark:text-zinc-400">
                <span>Petty Cash Expenses</span>
                <span className="font-semibold text-rose-600">-{formatCurrency(currentReport.expensesTotal, sym)}</span>
              </div>
              <div className="flex justify-between py-2 text-sm font-bold text-slate-900 dark:text-zinc-100">
                <span>Expected Drawer Total</span>
                <span>{formatCurrency(currentReport.expectedCashInDrawer, sym)}</span>
              </div>

              {countedCash.trim() !== '' && (
                <div
                  className={`flex justify-between py-2.5 px-3 rounded-lg font-bold text-sm ${
                    currentReport.variance === 0
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : currentReport.variance > 0
                      ? 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  <span>Variance (Over / Short)</span>
                  <span>
                    {currentReport.variance > 0 ? '+' : ''}
                    {formatCurrency(currentReport.variance, sym)}
                  </span>
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Live 80mm Continuous Thermal Receipt Preview */}
          <div className="flex flex-col items-center bg-slate-100 dark:bg-zinc-950 p-4 rounded-xl border border-slate-200 dark:border-zinc-800 overflow-y-auto max-h-[580px]">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">
              80mm Continuous Thermal Receipt Preview
            </span>
            <ThermalZReport data={currentReport} onPrint={handlePrint} />
          </div>

        </div>

        {/* Modal Bottom Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-zinc-800 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 transition flex items-center gap-2 shadow-xs"
          >
            <Printer size={15} /> Print 80mm Z-Report
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
            >
              {isFinalized ? 'Done' : 'Cancel'}
            </button>
            {!isFinalized && (
              <button
                type="button"
                onClick={handleFinalizeAndClose}
                className="px-5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
              >
                Confirm & Close Shift
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ShiftZReportModal;
