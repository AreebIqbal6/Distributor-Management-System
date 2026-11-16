export interface CurrencyConfig {
  code: string;
  symbol: string;
  label: string;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'PKR', symbol: 'Rs', label: 'Pakistani Rupee (Rs)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'AED', symbol: 'AED', label: 'UAE Dirham (AED)' },
  { code: 'SAR', symbol: 'SAR', label: 'Saudi Riyal (SAR)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
];

const CURRENCY_KEY = 'shaheen_currency_symbol';
const CURRENCY_CODE_KEY = 'shaheen_currency_code';

export function getCurrencySymbol(): string {
  try {
    return localStorage.getItem(CURRENCY_KEY) || 'Rs';
  } catch {
    return 'Rs';
  }
}

export function getCurrencyCode(): string {
  try {
    return localStorage.getItem(CURRENCY_CODE_KEY) || 'PKR';
  } catch {
    return 'PKR';
  }
}

export function getCurrencyWord(): string {
  const code = getCurrencyCode();
  switch (code) {
    case 'USD':
      return 'DOLLARS';
    case 'AED':
      return 'DIRHAMS';
    case 'SAR':
      return 'RIYALS';
    case 'EUR':
      return 'EUROS';
    case 'GBP':
      return 'POUNDS';
    case 'PKR':
    default:
      return 'RUPEES';
  }
}

export function setCurrency(code: string, symbol?: string): void {
  try {
    const matched = SUPPORTED_CURRENCIES.find((c) => c.code === code);
    const sym = symbol || (matched ? matched.symbol : 'Rs');
    localStorage.setItem(CURRENCY_CODE_KEY, code);
    localStorage.setItem(CURRENCY_KEY, sym);
    // Dispatch custom event so reactive components can re-render immediately
    window.dispatchEvent(new Event('shaheen_currency_changed'));
  } catch {
    // Graceful fallback for non-browser/storage environments
  }
}

export function formatCurrency(amount: number, symbolOverride?: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const sym = symbolOverride || getCurrencySymbol();
  const formattedNumber = safeAmount.toLocaleString('en-US', {
    minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });

  return `${sym} ${formattedNumber}`;
}
