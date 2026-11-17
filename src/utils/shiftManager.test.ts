import { describe, it, expect, beforeEach } from 'vitest';
import {
  getActiveShift,
  setShiftOpeningFloat,
  recordShiftCashMovement,
  calculateShiftZReport,
  closeShiftAndArchive,
  getShiftHistory,
  ACTIVE_SHIFT_KEY,
  SHIFT_HISTORY_KEY
} from './shiftManager';
import type { Order, LedgerPayment } from '../types/index';

describe('Shift & Petty Cash Manager (shiftManager)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes a fresh active shift if none exists', () => {
    const shift = getActiveShift('Cashier Umer');
    expect(shift).toBeDefined();
    expect(shift.status).toBe('OPEN');
    expect(shift.shiftNumber).toBe(1);
    expect(shift.openingFloat).toBe(0);
    expect(shift.movements).toEqual([]);
  });

  it('persists and retrieves the active shift', () => {
    const shift1 = getActiveShift('Cashier Ali');
    const shift2 = getActiveShift('Different Name');
    expect(shift1.id).toBe(shift2.id);
  });

  it('sets opening float and records OPENING_FLOAT movement', () => {
    const shift = setShiftOpeningFloat(5000, 'Cashier Test', 'Starting change');
    expect(shift.openingFloat).toBe(5000);
    expect(shift.movements.length).toBe(1);
    expect(shift.movements[0].type).toBe('OPENING_FLOAT');
    expect(shift.movements[0].amount).toBe(5000);
  });

  it('records cash movements (FLOAT_IN and EXPENSE_OUT)', () => {
    setShiftOpeningFloat(2000, 'Cashier');
    const { movement: exp } = recordShiftCashMovement({
      type: 'EXPENSE_OUT',
      category: 'Staff Tea / Refreshment',
      amount: 350,
      note: 'Evening chai',
      cashier: 'Cashier',
    });
    expect(exp.amount).toBe(350);
    expect(exp.type).toBe('EXPENSE_OUT');

    const { movement: floatIn } = recordShiftCashMovement({
      type: 'FLOAT_IN',
      category: 'Change addition',
      amount: 1000,
      note: 'Added 50s and 100s',
      cashier: 'Cashier',
    });
    expect(floatIn.amount).toBe(1000);
    expect(floatIn.type).toBe('FLOAT_IN');

    const active = getActiveShift();
    expect(active.movements.length).toBe(3); // Opening float + Expense + Float In
  });

  it('calculates Z-Report financial summary accurately', () => {
    const shift = setShiftOpeningFloat(10000, 'Cashier A');

    recordShiftCashMovement({
      type: 'EXPENSE_OUT',
      category: 'Delivery Fuel & Transport',
      amount: 1500,
      note: 'Suzuki van diesel',
      cashier: 'Cashier A',
    });

    recordShiftCashMovement({
      type: 'FLOAT_IN',
      category: 'Float In',
      amount: 2000,
      note: 'Mid-shift float',
      cashier: 'Cashier A',
    });

    const shiftTime = new Date().toISOString();
    const mockOrders: Order[] = [
      {
        receiptNumber: 'ORD-001',
        date: new Date(shiftTime),
        items: [],
        total: 5000,
        clientName: 'Shop A',
        area: 'Market',
        status: 'Dispatched',
        paymentMethod: 'CASH',
      },
      {
        receiptNumber: 'ORD-002',
        date: new Date(shiftTime),
        items: [],
        total: 8000,
        clientName: 'Shop B',
        area: 'Market',
        status: 'Dispatched',
        paymentMethod: 'CREDIT',
      },
      {
        receiptNumber: 'ORD-003',
        date: new Date(shiftTime),
        items: [],
        total: 3000,
        clientName: 'Shop C',
        area: 'Market',
        status: 'Dispatched',
        paymentMethod: 'BANK',
      },
    ];

    const mockPayments: LedgerPayment[] = [
      {
        id: 'p1',
        clientName: 'Shop B',
        amount: 2500,
        date: shiftTime,
        notes: 'Khata recovery cash',
      },
    ];

    // Expected cash in drawer:
    // Opening (10,000) + Cash Sales (5,000) + Khata Recovery (2,500) + Float In (2,000) - Expense (1,500) = 18,000
    const report = calculateShiftZReport({
      shift: getActiveShift(),
      orders: mockOrders,
      ledgerPayments: mockPayments,
      countedCash: 18000,
    });

    expect(report.openingFloat).toBe(10000);
    expect(report.cashSalesAmount).toBe(5000);
    expect(report.creditSalesAmount).toBe(8000);
    expect(report.bankSalesAmount).toBe(3000);
    expect(report.khataCollectedAmount).toBe(2500);
    expect(report.floatInAmount).toBe(2000);
    expect(report.expensesTotal).toBe(1500);
    expect(report.expectedCashInDrawer).toBe(18000);
    expect(report.countedCash).toBe(18000);
    expect(report.variance).toBe(0);
  });

  it('detects cash drawer variance (surplus and shortage)', () => {
    const shift = setShiftOpeningFloat(5000, 'Cashier A');
    
    // Counted 4,800 when expected is 5,000 -> shortage of -200
    const shortageReport = calculateShiftZReport({
      shift,
      orders: [],
      countedCash: 4800,
    });
    expect(shortageReport.variance).toBe(-200);

    // Counted 5,200 when expected is 5,000 -> surplus of +200
    const surplusReport = calculateShiftZReport({
      shift,
      orders: [],
      countedCash: 5200,
    });
    expect(surplusReport.variance).toBe(200);
  });

  it('closes shift, archives it to history, and boots new shift session', () => {
    setShiftOpeningFloat(4000, 'Cashier Close');
    const { closedShift, zReport } = closeShiftAndArchive({
      countedCash: 4000,
      orders: [],
      managerNotes: 'Day 1 closed cleanly',
    });

    expect(closedShift.status).toBe('CLOSED');
    expect(closedShift.countedCash).toBe(4000);
    expect(zReport.expectedCashInDrawer).toBe(4000);

    const history = getShiftHistory();
    expect(history.length).toBe(1);
    expect(history[0].id).toBe(closedShift.id);

    const newShift = getActiveShift();
    expect(newShift.status).toBe('OPEN');
    expect(newShift.shiftNumber).toBe(2);
    expect(newShift.id).not.toBe(closedShift.id);
  });
});
