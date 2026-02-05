/**
 * @deprecated This file is deprecated. Use financialStoreNew.ts directly.
 *
 * This file now re-exports from financialStoreNew for backwards compatibility.
 * All components should import from financialStoreNew directly.
 *
 * Migration completed - all components now use the new store:
 * - InvoiceManagement.tsx
 * - ProjectManagement.tsx
 * - TimeTracking.tsx
 * - RevenueAnalytics.tsx
 * - PaymentTracking.tsx
 * - FinancialSummaryCards.tsx
 * - SubscriptionManagement.tsx
 * - ClientManagement.tsx
 */

// Re-export everything from the new store for backwards compatibility
export { useFinancialStore } from './financialStoreNew';

// No initialization needed - store initializes on first use
export const initializeFinancialStore = () => {
  console.warn('initializeFinancialStore is deprecated. The store initializes automatically on first use.');
};

export default { useFinancialStore };
