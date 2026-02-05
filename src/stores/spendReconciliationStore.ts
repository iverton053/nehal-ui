/**
 * Spend Reconciliation Store
 *
 * Zustand store for managing spend reconciliation state including
 * reconciliation results, invoices, and spend summaries.
 */

import { create } from 'zustand';
import {
  spendReconciliationService,
  ReconciliationResult,
  SpendSummary,
  Invoice
} from '../services/spendReconciliationService';

interface SpendReconciliationState {
  // Reconciliation Results
  reconciliationResults: ReconciliationResult[];
  currentPeriod: string;

  // Spend Summary
  spendSummary: SpendSummary | null;

  // Invoices
  invoices: Invoice[];

  // Selected Period
  selectedYear: number;
  selectedMonth: number;

  // Loading states
  loading: {
    reconciliation: boolean;
    summary: boolean;
    invoices: boolean;
    uploading: boolean;
  };

  // Error
  error: string | null;

  // Actions
  fetchReconciliation: (params?: { year?: number; month?: number }) => Promise<void>;
  fetchSpendSummary: (params?: { year?: number; month?: number }) => Promise<void>;
  fetchInvoices: (platform?: string) => Promise<void>;
  uploadInvoice: (invoiceData: {
    platform: string;
    accountId: string;
    periodStart: string;
    periodEnd: string;
    amount: number;
    currency?: string;
    invoiceNumber?: string;
  }) => Promise<boolean>;
  deleteInvoice: (invoiceNumber: string) => Promise<boolean>;
  setSelectedPeriod: (year: number, month: number) => void;
  fetchAll: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const now = new Date();
const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

const initialState = {
  reconciliationResults: [],
  currentPeriod: '',
  spendSummary: null,
  invoices: [],
  selectedYear: lastMonth.getFullYear(),
  selectedMonth: lastMonth.getMonth() + 1,
  loading: {
    reconciliation: false,
    summary: false,
    invoices: false,
    uploading: false
  },
  error: null
};

export const useSpendReconciliationStore = create<SpendReconciliationState>((set, get) => ({
  ...initialState,

  fetchReconciliation: async (params) => {
    set(state => ({ loading: { ...state.loading, reconciliation: true }, error: null }));
    try {
      const { selectedYear, selectedMonth } = get();
      const result = await spendReconciliationService.getReconciliation({
        year: params?.year || selectedYear,
        month: params?.month || selectedMonth
      });
      set(state => ({
        reconciliationResults: result.results,
        currentPeriod: result.period,
        loading: { ...state.loading, reconciliation: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch reconciliation',
        loading: { ...state.loading, reconciliation: false }
      }));
    }
  },

  fetchSpendSummary: async (params) => {
    set(state => ({ loading: { ...state.loading, summary: true }, error: null }));
    try {
      const { selectedYear, selectedMonth } = get();
      const result = await spendReconciliationService.getSpendSummary({
        year: params?.year || selectedYear,
        month: params?.month || selectedMonth
      });
      set(state => ({
        spendSummary: result,
        loading: { ...state.loading, summary: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch spend summary',
        loading: { ...state.loading, summary: false }
      }));
    }
  },

  fetchInvoices: async (platform) => {
    set(state => ({ loading: { ...state.loading, invoices: true }, error: null }));
    try {
      const result = await spendReconciliationService.getInvoices(platform);
      set(state => ({
        invoices: result,
        loading: { ...state.loading, invoices: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch invoices',
        loading: { ...state.loading, invoices: false }
      }));
    }
  },

  uploadInvoice: async (invoiceData) => {
    set(state => ({ loading: { ...state.loading, uploading: true }, error: null }));
    try {
      await spendReconciliationService.uploadInvoice(invoiceData);
      // Refresh data after upload
      await Promise.all([
        get().fetchReconciliation(),
        get().fetchInvoices()
      ]);
      set(state => ({ loading: { ...state.loading, uploading: false } }));
      return true;
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to upload invoice',
        loading: { ...state.loading, uploading: false }
      }));
      return false;
    }
  },

  deleteInvoice: async (invoiceNumber) => {
    try {
      await spendReconciliationService.deleteInvoice(invoiceNumber);
      // Refresh invoices after delete
      await get().fetchInvoices();
      return true;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to delete invoice' });
      return false;
    }
  },

  setSelectedPeriod: (year, month) => {
    set({ selectedYear: year, selectedMonth: month });
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchReconciliation(),
      get().fetchSpendSummary(),
      get().fetchInvoices()
    ]);
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useSpendReconciliationStore;
