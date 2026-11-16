# System Patterns & Architecture

## Architecture
- **Frontend Core:** React 19 + TypeScript + Vite + Tailwind CSS v4.
- **State Management:** Zustand reactive stores (`useCartStore`, `useInventoryStore`).
- **Persistence & Offline Engine:** IndexedDB (`idb-keyval`) + Google Workbox Service Worker + LocalStorage.
- **Concurrency & Locking:** `safeSync.ts` optimistic locking engine (`.gte('stock', qty)`).
- **Hardware Integration:** Dual Barcode Scanning (USB Keystroke buffer listener + WebAssembly WASM camera decoder), 80mm ESC/POS thermal printing.
- **Backend & Cloud DB:** Supabase PostgreSQL with Row Level Security (RLS) and atomic PL/pgSQL stored procedures.
- **Desktop Wrapper:** Tauri v2 (Rust-based native shell).

## Component Hierarchy & Organization
- `src/views/`: Primary route views (`AdminPOSView`, `B2BShopView`, `SalesHistoryView`, `LedgerView`, `SettingsView`, `CashManagementView`).
- `src/components/`: Modular widgets (`Receipt`, `ReportReceipt`, `ReceiptModal`, `OrderPreviewModal`, `admin/*`).
- `src/utils/`: Pure business logic, helpers, accounting, and exports (`accounting.ts`, `currency.ts`, `whatsapp.ts`, `exportManager.ts`, `exportExcel.ts`).
