# Active Context

## Current Milestone: Commercial Enterprise Upgrade
Implementing end-to-end commercial features requested by client/buyer evaluation:
1. **WhatsApp Invoicing & Ledger Statements Utility**:
   - `src/utils/whatsapp.ts`
   - Wire into `Receipt.tsx`, `ReceiptModal.tsx`, `OrderPreviewModal.tsx`, `SalesHistoryView.tsx`, and `LedgerView.tsx`.
2. **Tax Engine & Legal Credentials**:
   - `SettingsView.tsx`: Tax enable toggle, rate %, NTN/STRN inputs.
   - `AdminPOSView.tsx`: Real-time tax calculation in cart and order state.
   - `Receipt.tsx`: Subtotal, Tax, NTN/STRN rendering.
3. **Multi-Currency System**:
   - `src/utils/currency.ts` helper and Settings dropdown (`Rs`, `$`, `AED`, `SAR`, `€`, `£`).
4. **Customer Khata (Credit Balance) on Receipts**:
   - Calculate previous balance + current invoice debt and print on 80mm receipt.
5. **Bilingual Urdu / English Receipt Option**:
   - Settings toggle and bilingual labels on receipt.
6. **Mobile UI Responsiveness Verification**:
   - Verify zero phone UI glitches across 320px–414px breakpoints.
