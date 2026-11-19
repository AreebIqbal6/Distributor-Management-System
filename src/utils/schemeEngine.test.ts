import { describe, it, expect, beforeEach } from 'vitest';
import { evaluateCartSchemes, TradeScheme } from './schemeEngine';
import type { CartItem } from '../types';

describe('Trade Scheme Engine', () => {
  const sampleSchemes: TradeScheme[] = [
    {
      id: 'scheme-1',
      name: '12+1 Juice Bonus',
      type: 'BUY_X_GET_Y_FREE',
      productId: 'prod-juice-1',
      productName: 'Mango Juice 250ml',
      buyQuantity: 12,
      freeQuantity: 1,
      isActive: true
    },
    {
      id: 'scheme-2',
      name: 'Bulk Slab 10% Off',
      type: 'VOLUME_SLAB',
      productId: 'all-products',
      buyQuantity: 50,
      minQuantity: 50,
      discountPercent: 10,
      isActive: true
    },
    {
      id: 'scheme-inactive',
      name: 'Old Promo',
      type: 'BUY_X_GET_Y_FREE',
      productId: 'prod-juice-1',
      buyQuantity: 6,
      freeQuantity: 1,
      isActive: false
    }
  ];

  it('correctly calculates Buy X Get Y Free free units and savings', () => {
    const cart: CartItem[] = [
      {
        id: 'prod-juice-1',
        cartId: 'c1',
        name: 'Mango Juice 250ml',
        price: 100,
        stock: 50,
        barcode: '111111',
        quantity: 24, // 2x 12 = 2 free units
        uom: 'Ctn'
      }
    ];

    const result = evaluateCartSchemes(cart, sampleSchemes);
    expect(result.appliedSchemes.length).toBe(1);
    expect(result.freeGoodsBonus.length).toBe(1);
    expect(result.freeGoodsBonus[0].quantity).toBe(2);
    expect(result.totalSavings).toBe(200); // 2 * 100
  });

  it('correctly applies volume slab discount percentage', () => {
    const cart: CartItem[] = [
      {
        id: 'prod-biscuit-1',
        cartId: 'c2',
        name: 'Digestive Biscuits',
        price: 200,
        stock: 100,
        barcode: '222222',
        quantity: 60, // 60 * 200 = 12000 => 10% = 1200
        uom: 'Ctn'
      }
    ];

    const result = evaluateCartSchemes(cart, sampleSchemes);
    expect(result.appliedSchemes.length).toBe(1);
    expect(result.totalSavings).toBe(1200);
  });

  it('ignores inactive schemes and non-qualifying quantities', () => {
    const cart: CartItem[] = [
      {
        id: 'prod-juice-1',
        cartId: 'c1',
        name: 'Mango Juice 250ml',
        price: 100,
        stock: 50,
        barcode: '111111',
        quantity: 5 // less than 12
      }
    ];

    const result = evaluateCartSchemes(cart, sampleSchemes);
    expect(result.appliedSchemes.length).toBe(0);
    expect(result.totalSavings).toBe(0);
  });
});
