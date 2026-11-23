import type { Order, CartItem } from '../types/index';
import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Product } from '../views/ProductsView';
import Receipt from './Receipt';
import { FolderDown, Globe, Printer, X, Check, Download, CheckCircle2, MessageCircle, FileText } from 'lucide-react';
import { saveOrderBackup } from '../utils/exportManager';
import { generateCustomerReceiptWhatsAppText, openWhatsAppMessage } from '../utils/whatsapp';
import toast from 'react-hot-toast';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

interface OrderPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDispatch?: () => Promise<boolean | void> | void;
  onBackupSuccess?: () => void;
  cart: CartItem[];
  total: number;
  subTotal: number;
  taxAmount?: number;
  taxRate?: number;
  taxName?: string;
  previousBalance?: number;
  clientName: string;
  paymentTerms: string;
  area?: string;
  bookerName?: string;
  contactNumber?: string;
  draftOrderId: string;
  createdAt?: string | Date;
  isSubmitting?: boolean;
  isDispatched?: boolean;
}

export default function OrderPreviewModal({
  isOpen,
  onClose,
  onDispatch,
  onBackupSuccess,
  cart,
  total,
  subTotal,
  taxAmount,
  taxRate,
  taxName,
  previousBalance,
  clientName,
  paymentTerms,
  area,
  bookerName,
  contactNumber,
  draftOrderId,
  createdAt,
  isSubmitting,
  isDispatched
}: OrderPreviewModalProps) {
  const [isLocalSubmitting, setIsLocalSubmitting] = useState(false);
  const [isCompletedLocally, setIsCompletedLocally] = useState(false);
  const submitting = isSubmitting || isLocalSubmitting;
  const isSubmittingRef = useRef(false);

  const handleShareWhatsApp = async () => {
    if (!cart || cart.length === 0) {
      toast.error('Cannot generate receipt for an empty order.');
      return;
    }
    const rawStore = localStorage.getItem('shaheen_store_name');
    const storeName = (!rawStore || rawStore.toLowerCase().includes('shaheen')) ? 'Distributor Management System' : rawStore;
    const ntn = localStorage.getItem('shaheen_ntn') || undefined;
    const strn = localStorage.getItem('shaheen_strn') || undefined;
    const text = generateCustomerReceiptWhatsAppText({
      receiptNumber: draftOrderId,
      storeName,
      clientName,
      area,
      date: createdAt ? (typeof createdAt === 'string' ? createdAt : createdAt.toISOString()) : new Date().toISOString(),
      items: cart.map(item => ({
        name: item.name,
        quantity: item.quantity,
        unit: item.uom,
        price: item.price,
        total: item.price * item.quantity
      })),
      subTotal,
      taxAmount: taxAmount || (total > subTotal ? total - subTotal : undefined),
      taxRate,
      total,
      previousBalance,
      netTotalDue: previousBalance ? total + previousBalance : undefined,
      ntn,
      strn
    });

    try {
      await navigator.clipboard.writeText(text);
      toast.success('Invoice copied to clipboard!');
    } catch {
      // Ignore clipboard write restrictions
    }

    await openWhatsAppMessage(contactNumber, text);
  };

  useEffect(() => {
    if (isOpen) {
      setIsCompletedLocally(false);
      const originalTitle = document.title;
      document.title = draftOrderId;
      return () => {
        document.title = originalTitle;
      };
    }
  }, [isOpen, draftOrderId]);

  if (!isOpen) return null;

  if (!cart || cart.length === 0) {
    return createPortal(
      <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-[100] p-4 print:hidden" onClick={onClose}>
        <div className="bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 dark:border-zinc-700 text-center" onClick={e => e.stopPropagation()}>
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <FileText size={24} />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Receipt Unavailable</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-6">
            This order contains no line items. Empty receipts cannot be displayed or printed.
          </p>
          <button onClick={onClose} className="px-5 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity">
            Close
          </button>
        </div>
      </div>,
      document.body
    );
  }

  const isAdmin = window.location.pathname.startsWith('/admin');
  return createPortal(
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-[100] p-4" onClick={onClose}>
      <div className="bg-white dark:bg-slate-800 w-[900px] max-w-full rounded-sm shadow-2xl flex flex-col max-h-[85vh] border border-zinc-200 dark:border-zinc-700 relative" onClick={(e) => e.stopPropagation()}>
        <button 
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-sm bg-red-100 hover:bg-red-500 text-red-600 hover:text-white dark:bg-red-900/30 dark:hover:bg-red-600 transition-colors shadow-sm"
        >
          <X size={18} strokeWidth={2.5} />
        </button>
        
        {/* Invoice Content (Preview) */}
        <div className="flex-1 overflow-hidden text-black bg-slate-100 dark:bg-zinc-900 font-sans relative">
           <TransformWrapper
             initialScale={window.innerWidth < 768 ? 0.45 : 1}
             minScale={0.2}
             maxScale={3}
             centerOnInit={true}
             wheel={{ wheelDisabled: false }}
           >
             <TransformComponent wrapperClass="!w-full !h-full" contentClass="w-full h-full flex justify-center pb-8 p-4 md:p-8">
               <div id="receipt-print-area" className="w-auto h-auto">
                 <Receipt 
                   isPrintable={true}
                   data={{
                     id: draftOrderId,
                     clientName: clientName || 'General Cash Sale',
                     area: area || 'Samnabad',
                     contactNumber: contactNumber || '-',
                     bookerName: bookerName || 'Irfan',
                     createdAt: createdAt ? (typeof createdAt === 'string' ? createdAt : createdAt.toISOString()) : new Date().toISOString(),
                     items: cart,
                     subTotal,
                     taxAmount,
                     taxRate,
                     taxName,
                     previousBalance,
                     paymentTerms,
                     total: total
                   }} 
                 />
               </div>
             </TransformComponent>
           </TransformWrapper>
        </div>
        
        {/* Action Bar */}
        <div className="bg-zinc-100 border-t border-zinc-200 dark:border-zinc-700 p-4 flex flex-col sm:flex-row justify-end gap-3 rounded-b-sm print:hidden">
           {isDispatched ? (
             <>

                  <button 
                    onClick={handleShareWhatsApp}
                    className="px-4 py-2.5 rounded-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                   <MessageCircle size={18} />
                   Share WhatsApp
                 </button>
                 <button 
                    onClick={() => {
                      window.print();
                    }}
                    className="px-4 py-2.5 rounded-sm font-semibold text-zinc-700 bg-white border border-zinc-300 hover:bg-zinc-50 transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                   <Printer size={18} />
                   Print Receipt
                 </button>
                  <button 
                    onClick={async () => {
                      // Bypass browser print dialog completely and force a perfect jsPDF download
                      import('../utils/exportPdf').then(async m => {
                        const result = await m.exportReceiptToPDF(draftOrderId, false);
                        if (result) {
                          try {
                            const { saveBlobAsFile } = await import('../utils/saveFile');
                            await saveBlobAsFile(result.blob, result.filename);
                          } catch (e) {
                            console.error('FS Write Error:', e);
                            const { saveAs } = await import('file-saver');
                            saveAs(result.blob, result.filename);
                          }
                        }
                      });
                    }}
                    className="px-4 py-2.5 rounded-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                  >
                   <Download size={18} />
                   Download PDF
                 </button>


             </>
           ) : (
             <>

               
               {isAdmin && (
                 <button 
                   onClick={() => window.print()}
                   className="px-4 py-2.5 rounded-sm font-semibold text-zinc-700 bg-white dark:bg-slate-800 border border-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                 >
                   <Printer size={18} />
                   Print
                 </button>
               )}

                               <button 
                  onClick={handleShareWhatsApp}
                  className="px-4 py-2.5 rounded-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <MessageCircle size={18} />
                  Share WhatsApp
                </button>
<button 
                onClick={async () => {
                  const { exportReceiptToPDF } = await import('../utils/exportPdf');
                   const result = await exportReceiptToPDF(draftOrderId, true);
                   if (result) {
                     const { saveBlobAsFile } = await import('../utils/saveFile');
                     await saveBlobAsFile(result.blob, result.filename);
                   }
                }}
                className="px-4 py-2.5 rounded-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <Download size={18} />
                Download PDF
              </button>

               {onDispatch && (
                     isCompletedLocally ? (
                       <button 
                         disabled
                         className="px-4 py-2.5 rounded-sm font-semibold text-emerald-700 bg-emerald-100 flex items-center justify-center gap-2 shadow-sm border border-emerald-300 cursor-not-allowed opacity-100"
                       >
                         <CheckCircle2 size={18} />
                         Order Completed
                       </button>
                     ) : (
                       <button 
                         onClick={async () => {
                           if (isSubmittingRef.current) return;
                           isSubmittingRef.current = true;
                           setIsLocalSubmitting(true);
                           let backupSuccess = true;
                           if (isAdmin) {
                             const details = { clientName, paymentTerms, area, bookerName, contactNumber, total, subTotal };
                             backupSuccess = await saveOrderBackup(draftOrderId, cart, details);
                           }
                           
                           if (onDispatch) {
                              const dispatchResult = await onDispatch();
                              
                              if (dispatchResult !== false && backupSuccess) {
                                 toast.success('Order has been saved and is completed successfully');
                                 setIsCompletedLocally(true);
                                 if (onBackupSuccess) onBackupSuccess();
                              } else if (dispatchResult !== false && !backupSuccess) {
                                 toast.success('Order completed (Local backup file failed)');
                                 setIsCompletedLocally(true);
                                 if (onBackupSuccess) onBackupSuccess();
                              } else {
                                 isSubmittingRef.current = false;
                              }
                           }
                           setIsLocalSubmitting(false);
                         }}
                         disabled={submitting}
                         className="px-4 py-2.5 rounded-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                       >
                         <Check size={18} />
                         Complete Order
                       </button>
                     )
               )}
             </>
           )}
        </div>
      </div>

      {/* DEDICATED PRINT COMPONENT (Portaled directly to body to escape all CSS layout contexts) */}
      {createPortal(
        <div className="absolute top-0 -left-[9999px] opacity-0 print:opacity-100 print:left-0 w-full m-0 p-0 text-black bg-white z-[999999]">
          <Receipt 
            isPrintable={true}
            data={{
              id: draftOrderId,
              clientName: clientName || 'General Cash Sale',
              area: area || 'Samnabad',
              contactNumber: contactNumber || '-',
              bookerName: bookerName || 'Irfan',
              createdAt: new Date().toISOString(),
              items: cart,
              subTotal,
              taxAmount,
              taxRate,
              taxName,
              previousBalance,
              total,
              paymentTerms
            }} 
          />
        </div>,
        document.body
      )}
    </div>,
    document.body
  );
}
