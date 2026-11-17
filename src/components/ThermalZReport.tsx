import React from 'react';
import type { ShiftZReportData } from '../types/index';
import { formatCurrency } from '../utils/currency';

interface ThermalZReportProps {
  data: ShiftZReportData;
  className?: string;
  onPrint?: () => void;
}

export const ThermalZReport: React.FC<ThermalZReportProps> = ({ data, className = '' }) => {
  const sym = data.currencySymbol || 'Rs';
  const openTime = new Date(data.openedAt).toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const closeTime = new Date(data.closedAt).toLocaleString('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const totalInflow = data.openingFloat + data.cashSalesAmount + data.khataCollectedAmount + data.floatInAmount;

  return (
    <div
      className={`bg-white text-black p-4 font-mono text-xs max-w-[80mm] mx-auto border border-dashed border-slate-300 shadow-sm print:border-none print:shadow-none print:p-0 print:m-0 print:w-[80mm] print:max-w-none ${className}`}
      id="thermal-z-report"
    >
      {/* Header Section */}
      <div className="text-center pb-2 border-b-2 border-black">
        <h1 className="text-base font-black tracking-tight uppercase leading-tight">{data.storeName}</h1>
        {data.storeAddress && <p className="text-[10px] text-gray-700 leading-tight">{data.storeAddress}</p>}
        {data.storePhone && <p className="text-[10px] text-gray-700 leading-tight">Tel: {data.storePhone}</p>}
        {(data.storeNtn || data.storeStrn) && (
          <p className="text-[9px] text-gray-600 mt-0.5">
            {data.storeNtn ? `NTN: ${data.storeNtn} ` : ''}
            {data.storeStrn ? `STRN: ${data.storeStrn}` : ''}
          </p>
        )}
        <div className="mt-2 py-1 bg-black text-white font-bold text-[11px] tracking-wider uppercase">
          روزانہ شفٹ رپورٹ / DAILY Z-REPORT
        </div>
      </div>

      {/* Shift Metadata */}
      <div className="py-2 border-b border-black flex flex-col gap-1 text-[10px]">
        <div className="flex justify-between">
          <span className="font-bold">Shift Number:</span>
          <span className="font-bold">#{data.shiftNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Cashier / کیشیئر:</span>
          <span className="font-semibold">{data.cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span>Opened / آغاز:</span>
          <span>{openTime}</span>
        </div>
        <div className="flex justify-between">
          <span>Closed / اختتام:</span>
          <span>{closeTime}</span>
        </div>
        <div className="flex justify-between">
          <span>Completed Orders:</span>
          <span>{data.totalOrdersCount}</span>
        </div>
      </div>

      {/* Section 1: Inflows */}
      <div className="py-2 border-b border-black">
        <p className="font-bold uppercase tracking-wider text-[10px] mb-1.5 border-b border-gray-300 pb-0.5">
          1. CASH INFLOWS / کیش آمد
        </p>
        <div className="flex flex-col gap-1 text-[11px]">
          <div className="flex justify-between">
            <span>Opening Float / ابتدائی رقم:</span>
            <span className="font-semibold">{formatCurrency(data.openingFloat, sym)}</span>
          </div>
          <div className="flex justify-between">
            <span>Cash Sales / نقد فروخت:</span>
            <span className="font-semibold">{formatCurrency(data.cashSalesAmount, sym)}</span>
          </div>
          {data.khataCollectedAmount > 0 && (
            <div className="flex justify-between">
              <span>Khata Collected / کھاتہ وصولی:</span>
              <span className="font-semibold">{formatCurrency(data.khataCollectedAmount, sym)}</span>
            </div>
          )}
          {data.floatInAmount > 0 && (
            <div className="flex justify-between">
              <span>Float Added / اضافی کیش:</span>
              <span className="font-semibold">{formatCurrency(data.floatInAmount, sym)}</span>
            </div>
          )}
          <div className="flex justify-between font-bold pt-1 border-t border-dotted border-gray-400">
            <span>Total Inflow / کل آمد:</span>
            <span>{formatCurrency(totalInflow, sym)}</span>
          </div>
        </div>
      </div>

      {/* Section 2: Non-Cash Transactions */}
      {(data.creditSalesAmount > 0 || data.bankSalesAmount > 0) && (
        <div className="py-2 border-b border-black">
          <p className="font-bold uppercase tracking-wider text-[10px] mb-1.5 border-b border-gray-300 pb-0.5">
            2. NON-CASH SALES / غیر نقد سیل
          </p>
          <div className="flex flex-col gap-1 text-[11px]">
            {data.creditSalesAmount > 0 && (
              <div className="flex justify-between">
                <span>Credit Sales (Khata) / ادھار:</span>
                <span>{formatCurrency(data.creditSalesAmount, sym)}</span>
              </div>
            )}
            {data.bankSalesAmount > 0 && (
              <div className="flex justify-between">
                <span>Bank / Online / آن لائن:</span>
                <span>{formatCurrency(data.bankSalesAmount, sym)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Section 3: Petty Expenses Outflows */}
      <div className="py-2 border-b border-black">
        <p className="font-bold uppercase tracking-wider text-[10px] mb-1.5 border-b border-gray-300 pb-0.5">
          {data.creditSalesAmount > 0 || data.bankSalesAmount > 0 ? '3.' : '2.'} PETTY CASH EXPENSES / اخراجات
        </p>
        {data.expensesBreakdown.length === 0 ? (
          <p className="text-[10px] text-gray-500 italic">No expense vouchers recorded</p>
        ) : (
          <div className="flex flex-col gap-1 text-[11px]">
            {data.expensesBreakdown.map((exp) => (
              <div key={exp.category} className="flex justify-between">
                <span className="truncate max-w-[150px]">{exp.category}:</span>
                <span className="font-semibold text-red-700">-{formatCurrency(exp.amount, sym)}</span>
              </div>
            ))}
            <div className="flex justify-between font-bold pt-1 border-t border-dotted border-gray-400">
              <span>Total Expenses / کل خرچہ:</span>
              <span className="text-red-700">-{formatCurrency(data.expensesTotal, sym)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Section 4: Final Till Reconciliation */}
      <div className="py-2.5 border-b-2 border-black flex flex-col gap-1.5 text-xs">
        <div className="flex justify-between font-bold">
          <span>Expected Cash in Till:</span>
          <span>{formatCurrency(data.expectedCashInDrawer, sym)}</span>
        </div>
        <div className="flex justify-between font-bold">
          <span>Physical Cash Counted:</span>
          <span>{formatCurrency(data.countedCash, sym)}</span>
        </div>

        {/* Variance Display */}
        <div
          className={`flex justify-between font-black p-1.5 text-xs uppercase tracking-wide border ${
            data.variance === 0
              ? 'bg-gray-100 border-black'
              : data.variance > 0
              ? 'bg-blue-50 border-blue-600'
              : 'bg-red-50 border-red-600 text-red-900'
          }`}
        >
          <span>
            {data.variance === 0
              ? 'VARIANCE / کیش برابر:'
              : data.variance > 0
              ? 'SURPLUS / زائد کیش:'
              : 'SHORTAGE / کیش کمی:'}
          </span>
          <span>
            {data.variance > 0 ? '+' : ''}
            {formatCurrency(data.variance, sym)}
          </span>
        </div>

        {data.managerNotes && (
          <p className="text-[10px] italic text-gray-600 mt-1">
            Note: {data.managerNotes}
          </p>
        )}
      </div>

      {/* Dual Signature Lines */}
      <div className="pt-4 pb-2 flex justify-between items-end gap-3 text-[10px]">
        <div className="flex-1 text-center border-t border-black pt-1">
          <p className="font-bold">دستخط کیشیئر</p>
          <p className="text-[9px] text-gray-600">Cashier Signature</p>
        </div>
        <div className="flex-1 text-center border-t border-black pt-1">
          <p className="font-bold">دستخط منیجر / مالک</p>
          <p className="text-[9px] text-gray-600">Manager Signature</p>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="text-center pt-2 border-t border-dashed border-gray-300 text-[9px] text-gray-500">
        <p>End of Daily Register Report • Audit Trail Saved</p>
        <p className="mt-0.5">
          Powered by{' '}
          <a
            href="https://precisionqualityservices.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window) {
                e.preventDefault();
                import('@tauri-apps/plugin-shell')
                  .then((m) => m.open('https://precisionqualityservices.vercel.app'))
                  .catch(console.error);
              }
            }}
            className="underline font-bold text-black hover:text-blue-600"
          >
            Precision Quality Services
          </a>
        </p>
      </div>
    </div>
  );
};

export default ThermalZReport;
