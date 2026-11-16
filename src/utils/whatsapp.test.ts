import { describe, it, expect } from 'vitest';
import {
  formatPhoneNumberForWhatsApp,
  generateCustomerReceiptWhatsAppText,
  generateLedgerStatementWhatsAppText,
} from './whatsapp';

describe('whatsapp utility', () => {
  it('should format Pakistani phone numbers into international 92 format', () => {
    expect(formatPhoneNumberForWhatsApp('03001234567')).toBe('923001234567');
    expect(formatPhoneNumberForWhatsApp('+92-300-1234567')).toBe('923001234567');
    expect(formatPhoneNumberForWhatsApp('00923001234567')).toBe('923001234567');
    expect(formatPhoneNumberForWhatsApp('3001234567')).toBe('923001234567');
    expect(formatPhoneNumberForWhatsApp('')).toBe('');
  });

  it('should generate formatted customer receipt text', () => {
    const text = generateCustomerReceiptWhatsAppText({
      receiptNumber: 'REC-9001',
      clientName: 'Bismillah General Store',
      area: 'Anarkali Bazaar',
      total: 5000,
      subTotal: 4500,
      taxAmount: 500,
      taxRate: 10,
      amountPaid: 3000,
      balanceDue: 2000,
      items: [
        { name: 'Nestle Milkpak 1L', quantity: 2, unit: 'Ctn', price: 2000, total: 4000 },
        { name: 'Lipton Yellow Label', quantity: 1, unit: 'Box', price: 500, total: 500 },
      ],
      ntn: '1234567-8',
    });

    expect(text).toContain('SALES INVOICE / RECEIPT');
    expect(text).toContain('REC-9001');
    expect(text).toContain('Bismillah General Store (Anarkali Bazaar)');
    expect(text).toContain('Nestle Milkpak 1L');
    expect(text).toContain('Grand Total');
    expect(text).toContain('Amount Paid');
    expect(text).toContain('Balance Due');
    expect(text).toContain('NTN: 1234567-8');
    expect(text).toContain('Precision Quality Services');
  });

  it('should generate formatted ledger statement text', () => {
    const text = generateLedgerStatementWhatsAppText({
      clientName: 'Al-Madina Traders',
      totalBilled: 150000,
      totalPaid: 100000,
      balanceDue: 50000,
      bankDetails: 'Meezan Bank - A/C 010203040506',
    });

    expect(text).toContain('ACCOUNT LEDGER STATEMENT');
    expect(text).toContain('Al-Madina Traders');
    expect(text).toContain('CURRENT OUTSTANDING BALANCE');
    expect(text).toContain('50,000');
    expect(text).toContain('Meezan Bank');
    expect(text).toContain('Precision Quality Services');
  });
});
