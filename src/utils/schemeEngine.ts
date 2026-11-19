import type { CartItem, Product, TradeScheme } from '../types';
import { supabase } from '../lib/supabase';

export const SCHEMES_STORAGE_KEY = 'dms_trade_schemes';

export const DEFAULT_TRADE_SCHEMES: TradeScheme[] = [];

export function getTradeSchemes(): TradeScheme[] {
  try {
    const raw = localStorage.getItem(SCHEMES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse trade schemes:', e);
    return [];
  }
}

export function saveTradeSchemes(schemes: TradeScheme[]): void {
  try {
    localStorage.setItem(SCHEMES_STORAGE_KEY, JSON.stringify(schemes));
    window.dispatchEvent(new CustomEvent('trade_schemes_updated', { detail: schemes }));
  } catch (e) {
    console.error('Failed to save trade schemes to localStorage:', e);
  }
}

export async function fetchTradeSchemesFromCloud(): Promise<TradeScheme[]> {
  try {
    const { data, error } = await supabase.from('settings').select('*').eq('key', SCHEMES_STORAGE_KEY).single();
    if (!error && data?.value) {
      const parsed = typeof data.value === 'string' ? JSON.parse(data.value) : data.value;
      if (Array.isArray(parsed)) {
        localStorage.setItem(SCHEMES_STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Could not fetch trade schemes from cloud (using local cache):', err);
  }
  return getTradeSchemes();
}

export async function saveTradeSchemesToCloud(schemes: TradeScheme[]): Promise<void> {
  saveTradeSchemes(schemes);
  try {
    await supabase.from('settings').upsert({
      key: SCHEMES_STORAGE_KEY,
      value: JSON.stringify(schemes),
      updated_at: new Date().toISOString()
    });
  } catch (err) {
    console.error('Failed to sync trade schemes to cloud database:', err);
  }
}

export interface SchemeEvaluationResult {
  appliedSchemes: {
    scheme: TradeScheme;
    itemTitle: string;
    description: string;
    freeQuantity?: number;
    discountAmount: number;
  }[];
  totalSavings: number;
  freeGoodsBonus: {
    productName: string;
    quantity: number;
    uom: string;
  }[];
}

export function evaluateCartSchemes(cartItems: CartItem[], activeSchemes?: TradeScheme[]): SchemeEvaluationResult {
  const schemes = (activeSchemes || getTradeSchemes()).filter(s => s.isActive);
  const result: SchemeEvaluationResult = {
    appliedSchemes: [],
    totalSavings: 0,
    freeGoodsBonus: []
  };

  if (!cartItems || cartItems.length === 0 || schemes.length === 0) {
    return result;
  }

  for (const item of cartItems) {
    const qty = Number(item.quantity) || 0;
    const itemPrice = Number(item.price) || 0;
    const lineTotal = qty * itemPrice;

    for (const scheme of schemes) {
      // Check if scheme applies to this specific product or broad category/all
      const matchesProduct = 
        scheme.productId === item.id || 
        scheme.productId === item.barcode ||
        scheme.productId === 'all-products' ||
        (scheme.productId === 'all-confectionery' && item.category?.toLowerCase().includes('confectionery'));

      if (!matchesProduct) continue;

      if (scheme.type === 'BUY_X_GET_Y_FREE' && scheme.buyQuantity > 0) {
        if (qty >= scheme.buyQuantity) {
          const multipliers = Math.floor(qty / scheme.buyQuantity);
          const freeQty = multipliers * (scheme.freeQuantity || 1);
          const savings = freeQty * itemPrice;

          result.appliedSchemes.push({
            scheme,
            itemTitle: item.name,
            description: `Applied ${scheme.name}: ${freeQty} Free ${item.uom || 'Unit(s)'} earned!`,
            freeQuantity: freeQty,
            discountAmount: savings
          });

          result.freeGoodsBonus.push({
            productName: scheme.freeProductName || item.name,
            quantity: freeQty,
            uom: item.uom || 'Units'
          });

          result.totalSavings += savings;
        }
      } else if (scheme.type === 'VOLUME_SLAB' && scheme.discountPercent && scheme.discountPercent > 0) {
        const threshold = scheme.minQuantity || scheme.buyQuantity;
        if (qty >= threshold) {
          const slabSavings = (lineTotal * scheme.discountPercent) / 100;
          result.appliedSchemes.push({
            scheme,
            itemTitle: item.name,
            description: `Applied ${scheme.name}: ${scheme.discountPercent}% bulk discount (Save Rs. ${slabSavings.toLocaleString()})`,
            discountAmount: slabSavings
          });
          result.totalSavings += slabSavings;
        }
      } else if (scheme.type === 'TRADE_DISCOUNT' && scheme.discountAmount && scheme.discountAmount > 0) {
        const discountTotal = qty * scheme.discountAmount;
        result.appliedSchemes.push({
          scheme,
          itemTitle: item.name,
          description: `Applied ${scheme.name}: Rs. ${scheme.discountAmount} off per unit (Save Rs. ${discountTotal.toLocaleString()})`,
          discountAmount: discountTotal
        });
        result.totalSavings += discountTotal;
      }
    }
  }

  return result;
}
