# Project: Distributor Management System (DMS) - B2B Wholesale & Retail ERP

## Architecture Overview
The system is an enterprise-grade Progressive Web Application (PWA) and Desktop POS application built with React 18, TypeScript, Vite, Tailwind CSS, Zustand, and Supabase.

### Core Views & Modules
- **Admin POS View (`src/views/AdminPOSView.tsx`)**: High-speed point-of-sale terminal, wholesale booking dispatch queue, customer search, automated GST/tax calculation, and multi-currency transaction engine.
- **Booker Portal (`src/views/B2BShopView.tsx`)**: Optimized field sales portal for order bookers with offline sync, GPS tracking, live inventory stock checking, and customer selection.
- **Ledger & Khata Portal (`src/views/LedgerView.tsx`)**: Complete dual-entry customer ledger, balance reconciliation, payment recording, and transaction audit trails.
- **Analytics & Reporting (`src/views/DashboardView.tsx` & `src/views/ReportView.tsx`)**: Real-time sales insights, revenue analytics, profit margins, top-moving SKUs, and exportable financial summaries.
- **Product Inventory Management (`src/views/ProductsView.tsx`)**: Centralized SKU catalog, unit-of-measure (UOM) configurations, multi-tier pricing, and low-stock alert thresholds.
- **System Settings & Compliance (`src/views/SettingsView.tsx`)**: Multi-currency configuration (PKR, USD, AED, SAR, EUR, GBP), automated GST rates with NTN/STRN credentials, printer layout configurations, and database sync status.
- **Thermal Receipt Engine (`src/components/Receipt.tsx` & `src/components/OrderPreviewModal.tsx`)**: 80mm continuous thermal receipt generator featuring bilingual Urdu/English headers, automated tax breakdowns, customer Khata balance, and dual signature lines.
- **WhatsApp Automation Engine (`src/utils/whatsapp.ts`)**: Instant WhatsApp invoice dispatch, payment reminder messages, and comprehensive account statements.
- **Multi-Currency Engine (`src/utils/currency.ts`)**: Real-time conversion, formatting, and symbol rendering supporting global enterprise operations.

## Directory Structure
- `docs/diagrams/`: High-resolution architectural diagrams (ERD, SDS architecture, DFD Levels 0-2, semantic networks, and database schemas).
- `docs/database/`: Production SQL schemas, Row-Level Security (RLS) policies, and Booker location setup scripts.
- `src/components/`: Reusable, modular UI components adhering to Apple Human Interface Guidelines.
- `src/store/`: Zustand state management stores (`useCartStore`, `useInventoryStore`, `useUserStore`).
- `src/types/`: Centralized domain models and TypeScript type definitions.
- `src/utils/`: Pure utility functions for accounting, tax, WhatsApp messaging, currency conversion, cryptography, and storage safety.
- `e2e/`: Automated Playwright end-to-end integration and security test suites.
