import { formatCurrency, getCurrencySymbol } from './currency';

export function formatPhoneNumberForWhatsApp(rawPhone: string): string {
  if (!rawPhone) return '';
  let digits = rawPhone.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Pakistan local 03xx -> 923xx
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '92' + digits.slice(1);
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = '92' + digits;
  }

  return digits;
}

export interface CustomerReceiptWhatsAppPayload {
  receiptNumber: string;
  storeName?: string;
  clientName?: string;
  area?: string;
  date?: string;
  items: Array<{
    name: string;
    quantity: number;
    unit?: string;
    price: number;
    total?: number;
  }>;
  subTotal?: number;
  taxAmount?: number;
  taxRate?: number;
  total: number;
  amountPaid?: number;
  balanceDue?: number;
  previousBalance?: number;
  netTotalDue?: number;
  ntn?: string;
  strn?: string;
}

export function generateCustomerReceiptWhatsAppText(payload: CustomerReceiptWhatsAppPayload): string {
  const store = payload.storeName || 'Distributor Management System';
  const sym = getCurrencySymbol();
  const dateStr = payload.date ? new Date(payload.date).toLocaleDateString() : new Date().toLocaleDateString();

  let text = `🧾 *SALES INVOICE / RECEIPT*\n`;
  text += `🏢 *${store}*\n`;
  text += `📋 *Invoice #:* ${payload.receiptNumber}\n`;
  text += `📅 *Date:* ${dateStr}\n`;

  if (payload.clientName && payload.clientName.trim() !== '' && payload.clientName.trim() !== 'Walking Customer') {
    text += `👤 *Customer:* ${payload.clientName.trim()}`;
    if (payload.area && payload.area.trim() !== '') {
      text += ` (${payload.area.trim()})`;
    }
    text += `\n`;
  }

  if (payload.ntn || payload.strn) {
    const taxIds = [payload.ntn ? `NTN: ${payload.ntn}` : '', payload.strn ? `STRN: ${payload.strn}` : '']
      .filter(Boolean)
      .join(' | ');
    text += `🏛️ *Tax Reg:* ${taxIds}\n`;
  }

  text += `----------------------------------------\n`;
  text += `*ITEMS PURCHASED:*\n`;

  payload.items.forEach((item, index) => {
    const qtyUnit = item.unit ? `${item.quantity} ${item.unit}` : `${item.quantity}`;
    const lineTotal = item.total ?? item.price * item.quantity;
    text += `${index + 1}. *${item.name}*\n   • Qty: ${qtyUnit} @ ${formatCurrency(item.price, sym)} = ${formatCurrency(lineTotal, sym)}\n`;
  });

  text += `----------------------------------------\n`;

  if (payload.taxAmount && payload.taxAmount > 0) {
    const sub = payload.subTotal ?? payload.total - payload.taxAmount;
    text += `• *Subtotal:* ${formatCurrency(sub, sym)}\n`;
    const rateLabel = payload.taxRate ? ` (${payload.taxRate}%)` : '';
    text += `• *Sales Tax / GST${rateLabel}:* ${formatCurrency(payload.taxAmount, sym)}\n`;
  }

  text += `💰 *Grand Total:* ${formatCurrency(payload.total, sym)}\n`;

  if (typeof payload.amountPaid === 'number' && payload.amountPaid > 0) {
    text += `💵 *Amount Paid:* ${formatCurrency(payload.amountPaid, sym)}\n`;
  }

  if (typeof payload.previousBalance === 'number' && payload.previousBalance > 0) {
    text += `📑 *Previous Ledger Balance:* ${formatCurrency(payload.previousBalance, sym)}\n`;
  }

  if (typeof payload.netTotalDue === 'number' && payload.netTotalDue > 0) {
    text += `⚠️ *Net Total Balance Due:* ${formatCurrency(payload.netTotalDue, sym)}\n`;
  } else if (typeof payload.balanceDue === 'number' && payload.balanceDue > 0) {
    text += `⚠️ *Balance Due:* ${formatCurrency(payload.balanceDue, sym)}\n`;
  }

  text += `\n_Thank you for doing business with us!_\n`;
  text += `_Software by Precision Quality Services_`;

  return text;
}

export interface LedgerStatementWhatsAppPayload {
  clientName: string;
  storeName?: string;
  totalBilled: number;
  totalPaid: number;
  balanceDue: number;
  notes?: string;
  bankDetails?: string;
}

export function generateLedgerStatementWhatsAppText(payload: LedgerStatementWhatsAppPayload): string {
  const store = payload.storeName || 'Distributor Management System';
  const sym = getCurrencySymbol();
  const dateStr = new Date().toLocaleDateString();

  let text = `📑 *ACCOUNT LEDGER STATEMENT*\n`;
  text += `🏢 *${store}*\n`;
  text += `👤 *Client / Account:* ${payload.clientName}\n`;
  text += `📅 *Statement Date:* ${dateStr}\n`;
  text += `----------------------------------------\n`;
  text += `• *Total Invoiced Purchases:* ${formatCurrency(payload.totalBilled, sym)}\n`;
  text += `• *Total Payments Received:* ${formatCurrency(payload.totalPaid, sym)}\n`;
  text += `----------------------------------------\n`;
  text += `⚠️ *CURRENT OUTSTANDING BALANCE:* ${formatCurrency(payload.balanceDue, sym)}\n`;
  text += `----------------------------------------\n`;

  if (payload.notes && payload.notes.trim() !== '') {
    text += `📝 *Note:* ${payload.notes.trim()}\n\n`;
  }

  if (payload.bankDetails && payload.bankDetails.trim() !== '') {
    text += `🏦 *Payment Details:*\n${payload.bankDetails.trim()}\n\n`;
  }

  text += `_Please arrange payment at your earliest convenience to maintain an active credit line._\n`;
  text += `_Generated via Precision Quality Services_`;

  return text;
}

export async function openWhatsAppMessage(phone: string | undefined, messageText: string): Promise<void> {
  const cleanPhone = phone ? formatPhoneNumberForWhatsApp(phone) : '';
  const encoded = encodeURIComponent(messageText);
  const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;

  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(url);
      return;
    } catch (err) {
      console.warn('Tauri shell open failed, falling back to window.open', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}
