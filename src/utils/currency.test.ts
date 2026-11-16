import { describe, it, expect, beforeEach } from 'vitest';
import {
  SUPPORTED_CURRENCIES,
  getCurrencySymbol,
  getCurrencyCode,
  getCurrencyWord,
  setCurrency,
  formatCurrency,
} from './currency';

describe('currency utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('should default to Rs and PKR when no config is stored', () => {
    expect(getCurrencySymbol()).toBe('Rs');
    expect(getCurrencyCode()).toBe('PKR');
  });

  it('should set and retrieve currency code and symbol correctly', () => {
    setCurrency('AED');
    expect(getCurrencyCode()).toBe('AED');
    expect(getCurrencySymbol()).toBe('AED');

    setCurrency('USD');
    expect(getCurrencyCode()).toBe('USD');
    expect(getCurrencySymbol()).toBe('$');
  });

  it('should format numbers with active currency symbol', () => {
    expect(formatCurrency(1500)).toBe('Rs 1,500');
    expect(formatCurrency(2500.5)).toBe('Rs 2,500.50');
    expect(formatCurrency(0)).toBe('Rs 0');
    expect(formatCurrency(NaN)).toBe('Rs 0');
  });

  it('should respect custom symbol override in formatCurrency', () => {
    expect(formatCurrency(100, '$')).toBe('$ 100');
    expect(formatCurrency(45.75, 'SAR')).toBe('SAR 45.75');
  });

  it('should include all required major trade currencies', () => {
    const codes = SUPPORTED_CURRENCIES.map((c) => c.code);
    expect(codes).toContain('PKR');
    expect(codes).toContain('USD');
    expect(codes).toContain('AED');
    expect(codes).toContain('SAR');
  });

  it('should return correct currency word for words conversion', () => {
    expect(getCurrencyWord()).toBe('RUPEES');
    setCurrency('USD');
    expect(getCurrencyWord()).toBe('DOLLARS');
    setCurrency('AED');
    expect(getCurrencyWord()).toBe('DIRHAMS');
  });
});
