import { safeGetJSON, safeSetJSON } from './storage';
import { getCurrencySymbol } from './currency';
import type { ShiftSession, CashMovement, ShiftZReportData, Order, LedgerPayment } from '../types/index';

export const ACTIVE_SHIFT_KEY = 'shaheen_active_shift';
export const SHIFT_HISTORY_KEY = 'shaheen_shift_history';
export const SHIFT_EVENT = 'shaheen_shift_updated';

export const STANDARD_EXPENSE_CATEGORIES = [
  'Staff Tea / Refreshment',
  'Delivery Fuel & Transport',
  'Shop Supplies & Maintenance',
  'Supplier Spot Cash Advance',
  'Owner Withdrawal / Cash Drop',
  'Other Operational Expense',
] as const;

/**
 * Dispatches a DOM event across window so active views/widgets can re-render reactively.
 */
export function notifyShiftUpdated(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    try {
      window.dispatchEvent(new Event(SHIFT_EVENT));
    } catch {
      // safe fallback
    }
  }
}

/**
 * Retrieves the currently active shift, or initializes a new shift session if none is open.
 */
export function getActiveShift(defaultCashier: string = 'Admin / Cashier'): ShiftSession {
  const active = safeGetJSON<ShiftSession | null>(ACTIVE_SHIFT_KEY, null);
  if (active && active.status === 'OPEN') {
    return active;
  }

  const history = getShiftHistory();
  const nextShiftNumber = history.length + 1;

  const newShift: ShiftSession = {
    id: `shift_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    shiftNumber: nextShiftNumber,
    openedAt: new Date().toISOString(),
    status: 'OPEN',
    cashierName: defaultCashier,
    openingFloat: 0,
    openingNotes: '',
    movements: [],
  };

  safeSetJSON(ACTIVE_SHIFT_KEY, newShift);
  return newShift;
}

/**
 * Sets or updates the opening float of the active shift.
 */
export function setShiftOpeningFloat(
  amount: number,
  cashier: string,
  notes?: string
): ShiftSession {
  const shift = getActiveShift(cashier);
  const safeAmount = Math.max(0, Number(amount) || 0);

  shift.openingFloat = safeAmount;
  shift.cashierName = cashier || shift.cashierName;
  if (notes !== undefined) {
    shift.openingNotes = notes;
  }

  // Remove any previous OPENING_FLOAT movement to prevent duplication
  shift.movements = shift.movements.filter((m) => m.type !== 'OPENING_FLOAT');
  if (safeAmount > 0) {
    const openMovement: CashMovement = {
      id: `m_open_${Date.now()}`,
      shiftId: shift.id,
      type: 'OPENING_FLOAT',
      category: 'Opening Cash Float',
      amount: safeAmount,
      note: notes || 'Shift initialized with opening cash',
      timestamp: new Date().toISOString(),
      cashier: shift.cashierName,
    };
    shift.movements.unshift(openMovement);
  }

  safeSetJSON(ACTIVE_SHIFT_KEY, shift);
  notifyShiftUpdated();
  return shift;
}

/**
 * Records a cash movement (FLOAT_IN or EXPENSE_OUT) within the active shift.
 */
export function recordShiftCashMovement(params: {
  type: 'FLOAT_IN' | 'EXPENSE_OUT';
  category: string;
  amount: number;
  note: string;
  cashier: string;
}): { shift: ShiftSession; movement: CashMovement } {
  const shift = getActiveShift(params.cashier);
  const safeAmount = Math.max(0, Number(params.amount) || 0);

  const movement: CashMovement = {
    id: `m_${params.type.toLowerCase()}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    shiftId: shift.id,
    type: params.type,
    category: params.category || 'Operational Expense',
    amount: safeAmount,
    note: params.note || '',
    timestamp: new Date().toISOString(),
    cashier: params.cashier || shift.cashierName,
  };

  shift.movements = [movement, ...(shift.movements || [])];
  safeSetJSON(ACTIVE_SHIFT_KEY, shift);
  notifyShiftUpdated();

  return { shift, movement };
}

/**
 * Calculates a complete deterministic Z-report financial summary for a shift.
 */
export function calculateShiftZReport(params: {
  shift: ShiftSession;
  orders: Order[];
  ledgerPayments?: LedgerPayment[];
  countedCash?: number;
  storeName?: string;
  storeAddress?: string;
  storePhone?: string;
  storeNtn?: string;
  storeStrn?: string;
  currencySymbol?: string;
  managerNotes?: string;
}): ShiftZReportData {
  const { shift, orders, ledgerPayments = [], countedCash, storeName, storeAddress, storePhone, storeNtn, storeStrn, currencySymbol, managerNotes } = params;

  const shiftStart = new Date(shift.openedAt).getTime();
  const shiftEnd = shift.closedAt ? new Date(shift.closedAt).getTime() : Date.now();

  // Filter orders created during this shift's duration
  const relevantOrders = orders.filter((o) => {
    if (o.status === 'Rejected') return false;
    const orderTime = new Date(o.date).getTime();
    return orderTime >= shiftStart && orderTime <= shiftEnd;
  });

  let cashSalesAmount = 0;
  let creditSalesAmount = 0;
  let bankSalesAmount = 0;

  for (const o of relevantOrders) {
    const total = Number(o.total) || 0;
    const method = (o.paymentMethod || 'CASH').toUpperCase();

    if (method === 'CREDIT' || method === 'KHATA') {
      creditSalesAmount += total;
    } else if (method === 'BANK' || method === 'ONLINE' || method === 'TRANSFER' || method === 'JAZZCASH' || method === 'EASYPAISA') {
      bankSalesAmount += total;
    } else {
      cashSalesAmount += total;
    }
  }

  // Filter Khata payments collected in cash during this shift
  let khataCollectedAmount = 0;
  for (const lp of ledgerPayments) {
    const paymentTime = new Date(lp.date).getTime();
    if (paymentTime >= shiftStart && paymentTime <= shiftEnd) {
      khataCollectedAmount += Number(lp.amount) || 0;
    }
  }

  // Calculate float in & expenses from movements
  let floatInAmount = 0;
  let expensesTotal = 0;
  const expenseCatMap: Record<string, number> = {};

  for (const m of shift.movements || []) {
    if (m.type === 'FLOAT_IN') {
      floatInAmount += m.amount;
    } else if (m.type === 'EXPENSE_OUT') {
      expensesTotal += m.amount;
      expenseCatMap[m.category] = (expenseCatMap[m.category] || 0) + m.amount;
    }
  }

  const expensesBreakdown = Object.entries(expenseCatMap).map(([category, amount]) => ({
    category,
    amount,
  }));

  const expectedCashInDrawer = shift.openingFloat + cashSalesAmount + khataCollectedAmount + floatInAmount - expensesTotal;
  const actualCounted = countedCash !== undefined ? Number(countedCash) : expectedCashInDrawer;
  const variance = actualCounted - expectedCashInDrawer;

  return {
    shiftId: shift.id,
    shiftNumber: shift.shiftNumber,
    openedAt: shift.openedAt,
    closedAt: shift.closedAt || new Date().toISOString(),
    cashierName: shift.cashierName,
    storeName: storeName || 'Distributor Management System',
    storeAddress: storeAddress || 'Main Wholesale Market',
    storePhone: storePhone || '+92 300 0000000',
    storeNtn: storeNtn,
    storeStrn: storeStrn,
    currencySymbol: currencySymbol || getCurrencySymbol(),
    openingFloat: shift.openingFloat,
    totalOrdersCount: relevantOrders.length,
    cashSalesAmount,
    creditSalesAmount,
    bankSalesAmount,
    khataCollectedAmount,
    floatInAmount,
    expensesTotal,
    expensesBreakdown,
    expectedCashInDrawer,
    countedCash: actualCounted,
    variance,
    managerNotes: managerNotes || shift.managerNotes || '',
  };
}

/**
 * Closes the active shift, calculates final reconciliation, and appends to shift history.
 */
export function closeShiftAndArchive(params: {
  countedCash: number;
  orders: Order[];
  ledgerPayments?: LedgerPayment[];
  managerNotes?: string;
  storeDetails?: {
    name?: string;
    address?: string;
    phone?: string;
    ntn?: string;
    strn?: string;
  };
}): { closedShift: ShiftSession; zReport: ShiftZReportData } {
  const active = getActiveShift();
  const closedAt = new Date().toISOString();

  active.closedAt = closedAt;
  active.status = 'CLOSED';
  active.countedCash = Math.max(0, Number(params.countedCash) || 0);
  active.managerNotes = params.managerNotes || '';

  const zReport = calculateShiftZReport({
    shift: active,
    orders: params.orders,
    ledgerPayments: params.ledgerPayments,
    countedCash: active.countedCash,
    storeName: params.storeDetails?.name,
    storeAddress: params.storeDetails?.address,
    storePhone: params.storeDetails?.phone,
    storeNtn: params.storeDetails?.ntn,
    storeStrn: params.storeDetails?.strn,
    managerNotes: params.managerNotes,
  });

  active.variance = zReport.variance;

  // Save to archive history
  const history = getShiftHistory();
  const updatedHistory = [active, ...history];
  safeSetJSON(SHIFT_HISTORY_KEY, updatedHistory);

  // Initialize a fresh open shift
  const newShift: ShiftSession = {
    id: `shift_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    shiftNumber: updatedHistory.length + 1,
    openedAt: new Date().toISOString(),
    status: 'OPEN',
    cashierName: active.cashierName,
    openingFloat: 0,
    openingNotes: '',
    movements: [],
  };
  safeSetJSON(ACTIVE_SHIFT_KEY, newShift);
  notifyShiftUpdated();

  return { closedShift: active, zReport };
}

/**
 * Returns all archived closed shifts.
 */
export function getShiftHistory(): ShiftSession[] {
  return safeGetJSON<ShiftSession[]>(SHIFT_HISTORY_KEY, []);
}
