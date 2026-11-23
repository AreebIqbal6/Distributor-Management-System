import type { Product } from '../types/index';
import React from 'react';
import Barcode from 'react-barcode';
import { QRCodeSVG } from 'qrcode.react';
import { toWords } from 'number-to-words';
import { FileText } from 'lucide-react';
import { getCurrencySymbol, getCurrencyWord } from '../utils/currency';

export interface ReceiptData {
  id: string;
  clientName: string;
  area: string;
  contactNumber: string;
  bookerName: string;
  createdAt: string; // ISO date or formatted
  items: {
    id: string;
    barcode?: string;
    sku?: string;
    name: string;
    quantity: number;
    price: number;
    uom?: string;
  }[];
  subTotal?: number;
  taxAmount?: number;
  taxRate?: number;
  taxName?: string;
  previousBalance?: number;
  netTotalDue?: number;
  paymentTerms?: string;
  total: number;
}

interface ReceiptProps {
  data: ReceiptData;
  className?: string;
  isPrintable?: boolean;
}

// 35 items fit cleanly on one A4 page with header, details grid, grand total, amount in words, and signature
const ITEMS_FIRST_PAGE = 35;
const ITEMS_CONTINUATION_PAGE = 45; // Continuation pages have no header/details grid, so more room

export default function Receipt({ data, className = '', isPrintable = true }: ReceiptProps) {
  const isDesktop = typeof window !== 'undefined' && ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);
  const baseUrl = isDesktop ? 'https://distributormanagementsystem.vercel.app' : window.location.origin;
  const receiptUrl = `${baseUrl}/receipt/${data.id}`;
  // Use the order ID directly — it's already formatted as ORD-XXXXXX or B2B-XXXX
  const displayId = data.id;
  // For barcode, ensure the value isn't too long (UUIDs crash the barcode renderer)
  const barcodeValue = data.id.length > 15 ? 'ORD-' + data.id.substring(0, 6).toUpperCase() : data.id;
  const storeAddress = localStorage.getItem('shaheen_address') || 'Gulberg';
  const rawStore = localStorage.getItem('shaheen_store_name');
  const storeName = (!rawStore || rawStore.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : rawStore;
  const outletLocation = localStorage.getItem('shaheen_outlet_location') || 'Main Outlet';
  const rawLogo = localStorage.getItem('shaheen_logo');
  const logo = (!rawLogo || rawLogo.toLowerCase().includes('shaheen') || rawLogo === '/logo_old.png') ? '/logo_transparent.png' : rawLogo;
  const ntn = localStorage.getItem('shaheen_ntn') || '';
  const strn = localStorage.getItem('shaheen_strn') || '';
  const isBilingual = localStorage.getItem('shaheen_bilingual_receipt') === 'true';
  const sym = getCurrencySymbol();
  const currencyWord = getCurrencyWord();
  
  // Guard: Never render or print an empty receipt
  if (!data.items || data.items.length === 0) {
    return (
      <div className={`receipt-container bg-transparent print:hidden flex flex-col items-center justify-center p-8 ${className}`}>
        <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-8 max-w-md w-full text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <FileText size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">Receipt Unavailable</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Order #{displayId} contains no recorded line items. Empty receipts cannot be displayed or printed.
          </p>
        </div>
      </div>
    );
  }

  // Smart chunking: first page gets fewer items (has header), continuation pages get more
  const chunks: typeof data.items[] = [];
  if (data.items.length <= ITEMS_FIRST_PAGE) {
    chunks.push(data.items);
  } else {
    chunks.push(data.items.slice(0, ITEMS_FIRST_PAGE));
    let remaining = data.items.slice(ITEMS_FIRST_PAGE);
    while (remaining.length > 0) {
      chunks.push(remaining.slice(0, ITEMS_CONTINUATION_PAGE));
      remaining = remaining.slice(ITEMS_CONTINUATION_PAGE);
    }
  }
  if (chunks.length === 0) chunks.push([]); // Ensure at least 1 page renders

  // Calculate running serial number offset for each chunk
  const getSerialOffset = (pageIndex: number) => {
    if (pageIndex === 0) return 0;
    let offset = ITEMS_FIRST_PAGE;
    for (let i = 1; i < pageIndex; i++) {
      offset += chunks[i].length;
    }
    return offset;
  };

  return (
    <div className={`receipt-container bg-transparent print:bg-white flex flex-col items-center ${isPrintable ? '' : 'py-8'} h-auto ${className}`}>
      {chunks.map((chunk, pageIndex) => {
        const isLastPage = pageIndex === chunks.length - 1;
        const pageNumber = pageIndex + 1;
        const totalPages = chunks.length;
        const serialOffset = getSerialOffset(pageIndex);

        return (
          <div 
            key={pageIndex}
            className="receipt-page bg-white shadow-xl print:shadow-none w-[210mm] min-h-[297mm] flex flex-col mb-8 print:mb-0 relative"
            style={{ padding: '8mm' }}
          >
            {/* Watermark Logo */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none overflow-hidden z-0">
               <img src="/logo_transparent.png" alt="Watermark" className="w-[150mm] h-[150mm] object-contain rotate-[-15deg] grayscale mix-blend-multiply" />
            </div>

            <div className="flex-1 flex flex-col z-10">
            {/* ONLY RENDER HEADER ON FIRST PAGE */}
            {pageIndex === 0 && (
              <>
                {/* 1. Top Bar */}
                <div className="flex justify-between items-center mb-1 border-b-2 border-slate-900 pb-1 print:border-b-2 shrink-0">
                  <div className="flex flex-col items-start w-1/3 pt-1">
                    <Barcode 
                      value={barcodeValue} 
                      width={1.2} 
                      height={24} 
                      fontSize={12} 
                      margin={0}
                      displayValue={false}
                    />
                    <span className="text-[10px] text-slate-500 font-mono mt-0.5 font-bold tracking-widest">{displayId}</span>
                  </div>
                  <div className="flex flex-col items-center justify-center w-1/3">
                    {logo ? (
                      <img src={logo} alt="Store Logo" className="w-[120px] h-[85px] object-contain mix-blend-multiply" />
                    ) : (
                      <img src="/logo_transparent.png" alt="Distributor Management System Logo" className="w-[140px] h-[85px] object-contain mix-blend-multiply" />
                    )}
                  </div>
                  <div className="flex flex-col items-end w-1/3 pt-1">
                    <span className="text-[6.5px] font-bold tracking-[0.2em] text-slate-800 mb-0.5 mr-0.5 uppercase">Scan to Verify</span>
                    <QRCodeSVG value={receiptUrl} size={45} />
                  </div>
                </div>

                {/* 2. Title */}
                <div className="text-center mb-1 shrink-0">
                  <h1 className="text-2xl font-black text-[#1a202c] tracking-wider uppercase">{storeName}</h1>
                  <div className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest flex items-center justify-center gap-4">
                     <span>Ammar: 0335 1243494</span>
                     <span>&bull;</span>
                     <span>Irfan: 0318 2345703</span>
                  </div>
                  {(ntn || strn) && (
                    <div className="text-[9px] font-bold text-slate-600 mt-0.5 tracking-wider flex items-center justify-center gap-3">
                      {ntn && <span>NTN: {ntn}</span>}
                      {ntn && strn && <span>&bull;</span>}
                      {strn && <span>STRN: {strn}</span>}
                    </div>
                  )}
                </div>

                {/* 3. Grid Details */}
                <div className="border-t-2 border-b-2 border-slate-800 py-1 mb-1 print:border-t-2 print:border-b-2 shrink-0">
                   <div className="grid grid-cols-2 gap-x-8 gap-y-0.5 text-[11px]">
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'SHOP NAME / دکان:' : 'SHOP NAME:'}
                         </span>
                         <span className="text-slate-700">{data.clientName || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'AREA / علاقہ:' : 'AREA:'}
                         </span>
                         <span className="text-slate-700">{data.area || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'DATE / تاریخ:' : 'DATE OF DELIVERY:'}
                         </span>
                         <span className="text-slate-700">{new Date(data.createdAt).toLocaleDateString('en-GB')}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'BOOKER / بک کرنے والا:' : 'BOOKER NAME:'}
                         </span>
                         <span className="text-slate-700">{data.bookerName || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'ORDER ID / آرڈر نمبر:' : 'ORDER ID:'}
                         </span>
                         <span className="text-slate-700 font-mono font-bold text-xs self-center">{displayId}</span>
                      </div>
                      {data.paymentTerms && (
                        <div className="flex gap-2">
                           <span className="font-bold text-slate-900 uppercase">
                             {isBilingual ? 'PAYMENT / ادائیگی:' : 'PAYMENT:'}
                           </span>
                           <span className="text-slate-700 font-semibold">{data.paymentTerms}</span>
                        </div>
                      )}
                   </div>
                </div>
              </>
            )}

            {/* Continuation page header — shows order ID and page info */}
            {pageIndex !== 0 && (
              <div className="flex items-start justify-between mb-1 border-b border-slate-200 pb-1 print:border-b shrink-0">
                 <div className="flex flex-col items-start w-1/3 pt-0">
                   <Barcode 
                     value={barcodeValue} 
                     width={1.2} 
                     height={24} 
                     fontSize={12} 
                     margin={0}
                     displayValue={false}
                   />
                   <span className="text-[10px] text-slate-500 font-mono mt-0.5 font-bold tracking-widest">{displayId}</span>
                 </div>
                 <div className="flex flex-col items-center justify-center w-1/3">
                   <img src="/logo_transparent.png" alt="Distributor Management System Logo" className="w-16 h-16 object-contain mix-blend-multiply" />
                 </div>
                 <div className="flex flex-col items-end w-1/3 pt-0">
                   <span className="text-[6.5px] font-bold tracking-[0.2em] text-slate-800 mb-0.5 mr-0.5">SCAN TO VERIFY</span>
                   <QRCodeSVG value={receiptUrl} size={45} />
                 </div>
              </div>
            )}

            {pageIndex !== 0 && (
              <>
                {/* 2. Title */}
                <div className="text-center mb-1 border-b border-slate-200 pb-1 print:border-b shrink-0">
                  <h1 className="text-2xl font-black text-[#1a202c] tracking-wider uppercase">{storeName}</h1>
                  <div className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-widest flex items-center justify-center gap-4">
                     <span>Ammar: 0335 1243494</span>
                     <span>&bull;</span>
                     <span>Irfan: 0318 2345703</span>
                    </div>
                </div>

                <div className="border-t-2 border-b-2 border-slate-800 py-1 mb-1 print:border-t-2 print:border-b-2 shrink-0">
                   <div className="grid grid-cols-2 gap-x-8 gap-y-0.5 text-[11px]">
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'SHOP NAME / دکان:' : 'SHOP NAME:'}
                         </span>
                         <span className="text-slate-700">{data.clientName || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'AREA / علاقہ:' : 'AREA:'}
                         </span>
                         <span className="text-slate-700">{data.area || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'DATE / تاریخ:' : 'DATE OF DELIVERY:'}
                         </span>
                         <span className="text-slate-700">{new Date(data.createdAt).toLocaleDateString('en-GB')}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'BOOKER / بک کرنے والا:' : 'BOOKER NAME:'}
                         </span>
                         <span className="text-slate-700">{data.bookerName || '-'}</span>
                      </div>
                      <div className="flex gap-2">
                         <span className="font-bold text-slate-900 uppercase">
                           {isBilingual ? 'ORDER ID / آرڈر نمبر:' : 'ORDER ID:'}
                         </span>
                         <span className="text-slate-700 font-mono font-bold text-xs self-center">{displayId}</span>
                      </div>
                      <div></div>
                   </div>
                </div>
              </>
            )}

            {/* 4. Items Table — grows to fill available space */}
            <div className="flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-200 border-b-2 border-t-2 border-slate-800 text-[11px]">
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-8">
                      {isBilingual ? 'S.No / نمبر' : 'S.No'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-[85px]">
                      {isBilingual ? 'SKU / کوڈ' : 'SKU'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-[105px]">
                      {isBilingual ? 'Barcode / بارکوڈ' : 'Prod ID'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800">
                      {isBilingual ? 'Product Name / تفصیل پروڈکٹ' : 'Product Name'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-[60px]">
                      {isBilingual ? 'Qty / تعداد' : 'Quantity'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-[65px]">
                      {isBilingual ? 'Rate / قیمت' : 'Rate/Pcs'}
                    </th>
                    <th className="py-0.5 px-1 font-bold text-slate-900 border-x-2 border-slate-800 text-center w-[75px]">
                      {isBilingual ? 'Amount / کل رقم' : 'Amount'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {chunk.map((item, idx) => {
                    const serialNo = serialOffset + idx + 1;
                    return (
                      <tr key={idx} className="border-b border-slate-400 print:break-inside-avoid text-[11px]">
                        <td className="py-0 px-1 text-center text-slate-900 border-x-2 border-slate-800 font-bold">{serialNo}</td>
                        <td className="py-0 px-1 text-center text-slate-800 border-x-2 border-slate-800 font-mono text-[9px] font-bold whitespace-nowrap">{item.sku || '-'}</td>
                        <td className="py-0 px-1 text-center text-slate-800 border-x-2 border-slate-800 font-mono text-[9px] truncate max-w-[105px]">{item.barcode || item.id}</td>
                        <td className="py-0 px-1 text-slate-900 font-semibold border-x-2 border-slate-800 leading-tight">{item.name}</td>
                        <td className="py-0 px-1 text-center text-slate-900 border-x-2 border-slate-800 font-bold">{item.quantity} <span className="text-[9px] text-slate-600 font-normal">{item.uom || 'Pcs'}</span></td>
                        <td className="py-0 px-1 text-center text-slate-800 border-x-2 border-slate-800">{(item as any).basePrice ? (item as any).basePrice.toFixed(2) : item.price.toFixed(2)}</td>
                        <td className="py-0 px-1 text-center text-slate-900 border-x-2 border-slate-800 font-bold">{(item.quantity * item.price).toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {isLastPage && (
                <div className="flex flex-col items-end border-b-[3px] border-slate-800 pb-1 mt-1 print:border-b-2">
                  {typeof data.taxAmount === 'number' && data.taxAmount > 0 ? (
                    <>
                      <div className="flex items-center justify-between w-64 text-xs py-0.5 border-b border-dashed border-slate-300">
                        <span className="font-semibold text-slate-700 uppercase">
                          {isBilingual ? 'Subtotal / کل میزان:' : 'SUBTOTAL:'}
                        </span>
                        <span className="font-bold text-slate-800 font-mono">
                          {sym} {(data.subTotal || (data.total - data.taxAmount)).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                        </span>
                      </div>
                      <div className="flex items-center justify-between w-64 text-xs py-0.5 border-b border-dashed border-slate-300">
                        <span className="font-semibold text-slate-700 uppercase">
                          {data.taxName || 'GST'} ({data.taxRate || 18}%):
                        </span>
                        <span className="font-bold text-slate-800 font-mono">
                          {sym} {data.taxAmount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                        </span>
                      </div>
                    </>
                  ) : null}

                  <div className="flex items-center gap-4 text-base my-0.5">
                      <span className="font-bold text-slate-900 uppercase tracking-widest text-sm">
                        {isBilingual ? 'GRAND TOTAL / کل رقم:' : 'GRAND TOTAL:'}
                      </span>
                      <span className="font-black text-slate-900 text-base font-mono">
                        {sym} {data.total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                      </span>
                  </div>

                  <span className="font-semibold text-slate-600 italic text-[9px] uppercase">
                      Amount in Words: {toWords(Math.floor(data.total))} {currencyWord} Only
                  </span>

                  {typeof data.previousBalance === 'number' && data.previousBalance > 0 && (
                    <div className="w-full mt-2 pt-1 border-t-2 border-slate-800 flex flex-col items-end bg-amber-50/50 p-1.5 rounded-sm">
                      <div className="flex items-center justify-between w-72 text-xs py-0.5">
                        <span className="font-bold text-amber-900 uppercase">
                          {isBilingual ? 'Previous Khata / سابقہ کھاتہ:' : 'PREVIOUS KHATA BALANCE:'}
                        </span>
                        <span className="font-bold text-amber-900 font-mono">
                          {sym} {data.previousBalance.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                        </span>
                      </div>
                      <div className="flex items-center justify-between w-72 text-[13px] py-0.5 border-t border-amber-300">
                        <span className="font-black text-slate-900 uppercase">
                          {isBilingual ? 'Net Total Due / کل واجب الادا:' : 'NET TOTAL BALANCE DUE:'}
                        </span>
                        <span className="font-black text-slate-900 font-mono">
                          {sym} {(data.total + data.previousBalance).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer — flows naturally after table content, pushed to bottom by flex-1 on table area */}
            <div className="shrink-0 mt-auto pt-2">
              {isLastPage ? (
                <div className="flex justify-between items-end">
                  {typeof data.previousBalance === 'number' && data.previousBalance > 0 ? (
                    <div className="flex items-end gap-6">
                      <div className="w-44 text-center border-t-2 border-slate-800 pt-1 mt-2">
                        <p className="text-[9px] font-bold text-slate-900 uppercase tracking-wider">
                          {isBilingual ? 'Customer Khata Sign / دستخط گاہک' : 'Customer Khata Sign'}
                        </p>
                      </div>
                      <div className="w-44 text-center border-t-2 border-slate-800 pt-1 mt-2">
                        <p className="text-[9px] font-bold text-slate-900 uppercase tracking-wider">
                          {isBilingual ? 'Authorized Sign / مجاز دستخط' : 'Authorized Sign'}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="w-56 text-center border-t-2 border-slate-800 pt-1 mt-2">
                        <p className="text-[10px] font-bold text-slate-900 uppercase tracking-widest">
                          {isBilingual ? 'Authorized Sign / مجاز دستخط' : 'Authorized Sign'}
                        </p>
                    </div>
                  )}
                  <div className="text-[10px] font-semibold text-slate-500 pt-1.5 uppercase tracking-widest flex flex-col items-end gap-0.5">
                      <span>PAGE {pageNumber} OF {totalPages}</span>
                      <span>Powered by <a href="https://precisionqualityservices.vercel.app" onClick={(e) => { if (window.__TAURI_INTERNALS__) { e.preventDefault(); import("@tauri-apps/plugin-shell").then(m => m.open("https://precisionqualityservices.vercel.app")).catch(console.error); } }} target="_blank" rel="noopener noreferrer" className="hover:underline text-blue-500 hover:text-blue-600 transition-colors">Precision Quality Services</a></span>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end border-t-2 border-slate-800 pt-1.5 text-[10px] font-semibold text-slate-500 uppercase tracking-widest">
                   PAGE {pageNumber} OF {totalPages}
                </div>
              )}
            </div>

          </div>
          </div>
        );
      })}
    </div>
  );
}
