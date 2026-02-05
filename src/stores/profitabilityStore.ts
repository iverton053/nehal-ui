/**
 * Profitability Intelligence Store
 *
 * Zustand store for managing profitability state and data fetching.
 * Provides reactive state for the profitability dashboard components.
 *
 * Created: January 2026
 */

import { create } from 'zustand';
import profitabilityApiService, {
  ClientProfitabilityFilters,
  DateRange,
} from '../services/profitabilityApiService';
import {
  AgencyProfitabilitySummary,
  ClientProfitability,
  ClientProfitabilityListResponse,
  FeatureCostAnalysisResponse,
  ProfitabilityTrendsData,
  ProfitabilityAlertsResponse,
  ProfitabilityInsights,
  ProfitabilityStatus,
} from '../types/profitability';

interface LoadingState {
  summary: boolean;
  clients: boolean;
  clientDetail: boolean;
  features: boolean;
  trends: boolean;
  alerts: boolean;
  insights: boolean;
}

interface FiltersState {
  period: 'week' | 'month' | 'quarter' | 'year';
  dateRange: DateRange | null;
  clientFilters: ClientProfitabilityFilters;
}

interface ProfitabilityStore {
  // Data
  summary: AgencyProfitabilitySummary | null;
  clientsData: ClientProfitabilityListResponse | null;
  selectedClientDetail: (ClientProfitability & { period: { start: string; end: string } }) | null;
  featureCosts: FeatureCostAnalysisResponse | null;
  trends: ProfitabilityTrendsData | null;
  alerts: ProfitabilityAlertsResponse | null;
  insights: ProfitabilityInsights | null;

  // Loading states
  loading: LoadingState;

  // Error states
  error: string | null;

  // Filters
  filters: FiltersState;

  // ========== SUMMARY ACTIONS ==========
  fetchSummary: (period?: 'week' | 'month' | 'quarter' | 'year') => Promise<void>;

  // ========== CLIENT ACTIONS ==========
  fetchClients: (filters?: ClientProfitabilityFilters) => Promise<void>;
  fetchClientDetail: (clientId: string, dateRange?: DateRange) => Promise<void>;
  clearClientDetail: () => void;

  // ========== COST ANALYSIS ACTIONS ==========
  fetchFeatureCosts: (dateRange?: DateRange) => Promise<void>;

  // ========== TRENDS ACTIONS ==========
  fetchTrends: (months?: number) => Promise<void>;

  // ========== ALERTS ACTIONS ==========
  fetchAlerts: (severity?: 'info' | 'warning' | 'critical' | 'all') => Promise<void>;

  // ========== INSIGHTS ACTIONS ==========
  fetchInsights: () => Promise<void>;

  // ========== FILTER ACTIONS ==========
  setPeriod: (period: 'week' | 'month' | 'quarter' | 'year') => void;
  setDateRange: (dateRange: DateRange | null) => void;
  setClientFilters: (filters: Partial<ClientProfitabilityFilters>) => void;
  resetFilters: () => void;

  // ========== UTILITY ACTIONS ==========
  refreshAll: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const defaultFilters: FiltersState = {
  period: 'month',
  dateRange: null,
  clientFilters: {
    sortBy: 'profit',
    sortOrder: 'desc',
    status: 'all',
    profitability: 'all',
  },
};

export const useProfitabilityStore = create<ProfitabilityStore>((set, get) => ({
  // Initial state
  summary: null,
  clientsData: null,
  selectedClientDetail: null,
  featureCosts: null,
  trends: null,
  alerts: null,
  insights: null,

  loading: {
    summary: false,
    clients: false,
    clientDetail: false,
    features: false,
    trends: false,
    alerts: false,
    insights: false,
  },

  error: null,
  filters: { ...defaultFilters },

  // ========== SUMMARY ACTIONS ==========
  fetchSummary: async (period) => {
    const currentPeriod = period || get().filters.period;
    set((state) => ({
      loading: { ...state.loading, summary: true },
      error: null,
    }));

    try {
      const summary = await profitabilityApiService.getSummary(
        currentPeriod,
        get().filters.dateRange || undefined
      );
      set((state) => ({
        summary,
        loading: { ...state.loading, summary: false },
      }));
    } catch (error: any) {
      console.error('Error fetching profitability summary:', error);
      set((state) => ({
        loading: { ...state.loading, summary: false },
        error: error.message || 'Failed to fetch profitability summary',
      }));
    }
  },

  // ========== CLIENT ACTIONS ==========
  fetchClients: async (filters) => {
    set((state) => ({
      loading: { ...state.loading, clients: true },
      error: null,
    }));

    try {
      const mergedFilters = {
        ...get().filters.clientFilters,
        ...filters,
        ...get().filters.dateRange,
      };

      const clientsData = await profitabilityApiService.getClientProfitability(mergedFilters);
      set((state) => ({
        clientsData,
        loading: { ...state.loading, clients: false },
      }));
    } catch (error: any) {
      console.error('Error fetching client profitability:', error);
      set((state) => ({
        loading: { ...state.loading, clients: false },
        error: error.message || 'Failed to fetch client profitability',
      }));
    }
  },

  fetchClientDetail: async (clientId, dateRange) => {
    set((state) => ({
      loading: { ...state.loading, clientDetail: true },
      error: null,
    }));

    try {
      const detail = await profitabilityApiService.getClientProfitabilityById(
        clientId,
        dateRange || get().filters.dateRange || undefined
      );
      set((state) => ({
        selectedClientDetail: detail,
        loading: { ...state.loading, clientDetail: false },
      }));
    } catch (error: any) {
      console.error('Error fetching client detail:', error);
      set((state) => ({
        loading: { ...state.loading, clientDetail: false },
        error: error.message || 'Failed to fetch client detail',
      }));
    }
  },

  clearClientDetail: () => {
    set({ selectedClientDetail: null });
  },

  // ========== COST ANALYSIS ACTIONS ==========
  fetchFeatureCosts: async (dateRange) => {
    set((state) => ({
      loading: { ...state.loading, features: true },
      error: null,
    }));

    try {
      const featureCosts = await profitabilityApiService.getFeatureCostAnalysis(
        dateRange || get().filters.dateRange || undefined
      );
      set((state) => ({
        featureCosts,
        loading: { ...state.loading, features: false },
      }));
    } catch (error: any) {
      console.error('Error fetching feature costs:', error);
      set((state) => ({
        loading: { ...state.loading, features: false },
        error: error.message || 'Failed to fetch feature costs',
      }));
    }
  },

  // ========== TRENDS ACTIONS ==========
  fetchTrends: async (months = 6) => {
    set((state) => ({
      loading: { ...state.loading, trends: true },
      error: null,
    }));

    try {
      const trends = await profitabilityApiService.getTrends(months);
      set((state) => ({
        trends,
        loading: { ...state.loading, trends: false },
      }));
    } catch (error: any) {
      console.error('Error fetching trends:', error);
      set((state) => ({
        loading: { ...state.loading, trends: false },
        error: error.message || 'Failed to fetch trends',
      }));
    }
  },

  // ========== ALERTS ACTIONS ==========
  fetchAlerts: async (severity) => {
    set((state) => ({
      loading: { ...state.loading, alerts: true },
      error: null,
    }));

    try {
      const alerts = await profitabilityApiService.getAlerts(severity);
      set((state) => ({
        alerts,
        loading: { ...state.loading, alerts: false },
      }));
    } catch (error: any) {
      console.error('Error fetching alerts:', error);
      set((state) => ({
        loading: { ...state.loading, alerts: false },
        error: error.message || 'Failed to fetch alerts',
      }));
    }
  },

  // ========== INSIGHTS ACTIONS ==========
  fetchInsights: async () => {
    set((state) => ({
      loading: { ...state.loading, insights: true },
      error: null,
    }));

    try {
      const insights = await profitabilityApiService.getInsights();
      set((state) => ({
        insights,
        loading: { ...state.loading, insights: false },
      }));
    } catch (error: any) {
      console.error('Error fetching insights:', error);
      set((state) => ({
        loading: { ...state.loading, insights: false },
        error: error.message || 'Failed to fetch insights',
      }));
    }
  },

  // ========== FILTER ACTIONS ==========
  setPeriod: (period) => {
    set((state) => ({
      filters: { ...state.filters, period },
    }));
    // Refresh data with new period
    get().refreshAll();
  },

  setDateRange: (dateRange) => {
    set((state) => ({
      filters: { ...state.filters, dateRange },
    }));
    // Refresh data with new date range
    get().refreshAll();
  },

  setClientFilters: (filters) => {
    set((state) => ({
      filters: {
        ...state.filters,
        clientFilters: { ...state.filters.clientFilters, ...filters },
      },
    }));
    // Refresh clients with new filters
    get().fetchClients();
  },

  resetFilters: () => {
    set({ filters: { ...defaultFilters } });
    get().refreshAll();
  },

  // ========== UTILITY ACTIONS ==========
  refreshAll: async () => {
    const state = get();
    await Promise.all([
      state.fetchSummary(),
      state.fetchClients(),
      state.fetchFeatureCosts(),
      state.fetchTrends(),
      state.fetchAlerts(),
      state.fetchInsights(),
    ]);
  },

  clearError: () => {
    set({ error: null });
  },

  reset: () => {
    set({
      summary: null,
      clientsData: null,
      selectedClientDetail: null,
      featureCosts: null,
      trends: null,
      alerts: null,
      insights: null,
      loading: {
        summary: false,
        clients: false,
        clientDetail: false,
        features: false,
        trends: false,
        alerts: false,
        insights: false,
      },
      error: null,
      filters: { ...defaultFilters },
    });
  },
}));

// Selectors for common derived data
export const selectProfitableClientsCount = (state: ProfitabilityStore) =>
  state.summary?.clientCount.profitable ?? 0;

export const selectClientsAtRiskCount = (state: ProfitabilityStore) =>
  state.summary?.clientCount.atLoss ?? 0;

export const selectOverallMargin = (state: ProfitabilityStore) =>
  state.summary?.totals.margin ?? 0;

export const selectCriticalAlerts = (state: ProfitabilityStore) =>
  state.alerts?.alerts.filter((a) => a.severity === 'critical') ?? [];

export const selectTopCostDriver = (state: ProfitabilityStore) =>
  state.summary?.costBreakdown[0] ?? null;

export const selectMarginTrend = (state: ProfitabilityStore): 'improving' | 'stable' | 'declining' => {
  const summary = state.summary;
  if (!summary) return 'stable';

  const currentMargin = summary.totals.margin;
  const prevMargin = summary.previousPeriod.margin;
  const diff = currentMargin - prevMargin;

  if (diff > 2) return 'improving';
  if (diff < -2) return 'declining';
  return 'stable';
};

export default useProfitabilityStore;
