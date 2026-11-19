export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  barcode: string;
  item_type?: 'Local' | 'Imported';
  itemType?: 'Local' | 'Imported';
  sku?: string;
  pcsPerBox?: number;
  boxPerCtn?: number;
  retail_price?: number;
  retailPrice?: number;
  cost_price?: number;
  costPrice?: number;
  category?: string;
  min_stock?: number;
  minStock?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CartItem extends Product {
  cartId: string;
  quantity: number;
  uom?: string;
  basePrice?: number;
}

export interface Order {
  receiptNumber: string | number;
  date: Date;
  items: CartItem[];
  total: number;
  clientName: string;
  area: string;
  address?: string;
  bookerName?: string;
  status: 'Acknowledged' | 'Pending' | 'Rejected' | 'Dispatched';
  idempotency_key?: string;
  id?: string | number;
  shopName?: string;
  phone?: string;
  paymentMethod?: string;
  subTotal?: number;
  tax?: number;
  taxAmount?: number;
  taxRate?: number;
  taxName?: string;
  isTaxExempt?: boolean;
  currency?: string;
  currencySymbol?: string;
  khataBalance?: number;
  notes?: string;
  created_at?: string;
  synced?: boolean;
}

export type UOMType = 'Pcs' | 'Box' | 'Ctn';

export interface OurOrderItem {
  id: string;
  name: string;
  barcode: string;
  quantityNeeded: number;
  sku?: string;
  unit?: UOMType;
  unitQuantity?: number;
  receivedUnitQuantity?: number;
  receivedQuantityNeeded?: number;
  costPrice?: number;
  totalCost?: number;
  pcsPerBox?: number;
  boxPerCtn?: number;
  retailPrice?: number;
  category?: string;
  itemType?: 'Local' | 'Imported';
  minStock?: number;
  isNewProduct?: boolean;
  supplierName?: string;
  status?: 'PENDING' | 'ORDERED' | 'PARTIALLY_RECEIVED' | 'RECEIVED';
  receivedAt?: string;
  shortShippedReason?: string;
}

export interface ConfirmedPurchaseOrder {
  id: string;
  orderNumber: string;
  date: string;
  supplierName?: string;
  supplierPhone?: string;
  items: OurOrderItem[];
  totalAmount: number;
  paymentMethod?: 'CASH' | 'BANK' | 'VENDOR_CREDIT' | 'UNPAID';
  paidAmount?: number;
  status: 'PENDING' | 'PARTIALLY_RECEIVED' | 'RECEIVED';
  notes?: string;
}

export interface VendorLedgerEntry {
  id: string;
  vendorName: string;
  orderNumber: string;
  amount: number;
  type: 'BILL' | 'PAYMENT';
  date: string;
  paymentMethod?: string;
  notes?: string;
}

export interface Booker {
  id?: string;
  booker_number: string;
  name: string;
  username: string;
  phone: string;
  target?: number;
  target_start_date?: string;
  target_end_date?: string;
  auth_token?: string;
}

export interface LedgerPayment {
  id: string;
  clientName: string;
  amount: number;
  date: string;
  notes: string;
}

export interface BookerLocation {
  id: string;
  booker_name: string;
  lat: number;
  lng: number;
  updated_at: string;
}

export interface Shop {
  id: string;
  name: string;
  ownerName?: string;
  owner_name?: string;
  contactNumber?: string;
  contact_number?: string;
  phone?: string;
  address?: string;
  area?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Area {
  id: string;
  name: string;
  code?: string;
  created_at?: string;
}

export interface TaxConfig {
  enabled: boolean;
  rate: number;
  name: string;
  ntn?: string;
  strn?: string;
}

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  exchangeRate: number;
  symbolPosition: 'before' | 'after';
}

export interface CashMovement {
  id: string;
  shiftId: string;
  type: 'FLOAT_IN' | 'EXPENSE_OUT' | 'OPENING_FLOAT';
  category: string;
  amount: number;
  note: string;
  timestamp: string;
  cashier: string;
}

export interface ShiftSession {
  id: string;
  shiftNumber: number;
  openedAt: string;
  closedAt?: string;
  status: 'OPEN' | 'CLOSED';
  cashierName: string;
  openingFloat: number;
  openingNotes?: string;
  movements: CashMovement[];
  countedCash?: number;
  variance?: number;
  managerNotes?: string;
}

export interface ShiftZReportData {
  shiftId: string;
  shiftNumber: number;
  openedAt: string;
  closedAt: string;
  cashierName: string;
  storeName: string;
  storeAddress?: string;
  storePhone?: string;
  storeNtn?: string;
  storeStrn?: string;
  currencySymbol: string;
  openingFloat: number;
  totalOrdersCount: number;
  cashSalesAmount: number;
  creditSalesAmount: number;
  bankSalesAmount: number;
  khataCollectedAmount: number;
  floatInAmount: number;
  expensesTotal: number;
  expensesBreakdown: { category: string; amount: number }[];
  expectedCashInDrawer: number;
  countedCash: number;
  variance: number;
  managerNotes?: string;
}

export interface TradeScheme {
  id: string;
  name: string;
  type: 'BUY_X_GET_Y_FREE' | 'VOLUME_SLAB' | 'TRADE_DISCOUNT';
  productId: string;
  productName?: string;
  buyQuantity: number;
  freeQuantity?: number;
  freeProductId?: string;
  freeProductName?: string;
  discountPercent?: number;
  discountAmount?: number;
  minQuantity?: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  notes?: string;
  created_at?: string;
}

export interface BookerTargetRecord {
  id: string;
  bookerId: string;
  bookerName: string;
  month: string; // YYYY-MM
  targetAmount: number;
  targetVolumeCartons?: number;
  commissionRate: number; // percentage, e.g. 2.5%
  bonusAmount?: number;
  notes?: string;
  created_at?: string;
}

export interface AgingCreditBucket {
  shopId: string;
  shopName: string;
  ownerName?: string;
  phone?: string;
  area: string;
  totalBalance: number;
  current0_30: number;
  aging31_60: number;
  aging61_90: number;
  overdue90Plus: number;
  lastPaymentDate?: string;
  lastOrderDate?: string;
  status: 'CURRENT' | 'ATTENTION' | 'OVERDUE' | 'CRITICAL';
}

export interface VanTripSheet {
  id: string;
  tripNumber: string;
  date: string;
  vanNumber: string;
  driverName: string;
  routeArea: string;
  loadedItems: {
    productId: string;
    productName: string;
    quantityLoaded: number;
    uom: string;
  }[];
  assignedOrders: string[];
  returnedItems: {
    productId: string;
    productName: string;
    quantityReturned: number;
    uom: string;
  }[];
  cashCollected: number;
  fuelExpenses: number;
  status: 'PREPARING' | 'DISPATCHED' | 'RECONCILED' | 'CLOSED';
  notes?: string;
  created_at?: string;
}


