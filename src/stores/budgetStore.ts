/**
 * Budget Store
 *
 * Zustand store for managing budget pacing and alerts state.
 */

import { create } from 'zustand';
import {
  budgetService,
  PacingCampaign,
  PacingSummary,
  PacingAlert,
  BudgetOverview,
  CampaignBudgetStatus,
  BudgetThresholds,
  SpendingHistory,
  BudgetRecommendation
} from '../services/budgetService';

interface BudgetState {
  // Pacing
  pacingCampaigns: PacingCampaign[];
  pacingSummary: PacingSummary | null;
  pacingAlerts: PacingAlert[];

  // Budget Alerts
  budgetOverview: BudgetOverview | null;
  campaignBudgets: CampaignBudgetStatus[];
  thresholds: BudgetThresholds | null;
  spendingHistory: SpendingHistory | null;
  recommendations: BudgetRecommendation[];

  // Loading states
  loading: {
    pacing: boolean;
    alerts: boolean;
    overview: boolean;
    history: boolean;
    recommendations: boolean;
    updating: boolean;
  };

  // Error
  error: string | null;

  // Actions
  fetchPacingReport: (params?: { status?: string; platform?: string }) => Promise<void>;
  fetchPacingSummary: () => Promise<void>;
  fetchPacingAlerts: (params?: { severity?: string; limit?: number }) => Promise<void>;
  fetchBudgetOverview: () => Promise<void>;
  fetchCampaignBudgets: () => Promise<void>;
  fetchThresholds: () => Promise<void>;
  fetchSpendingHistory: (days?: number) => Promise<void>;
  fetchRecommendations: () => Promise<void>;
  updateCampaignBudget: (campaignId: string, budget: { daily?: number; lifetime?: number }) => Promise<boolean>;
  updateThresholds: (thresholds: BudgetThresholds) => Promise<boolean>;
  triggerBudgetCheck: () => Promise<number>;
  resetAlerts: (campaignId?: string) => Promise<void>;
  fetchAll: () => Promise<void>;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  pacingCampaigns: [],
  pacingSummary: null,
  pacingAlerts: [],
  budgetOverview: null,
  campaignBudgets: [],
  thresholds: null,
  spendingHistory: null,
  recommendations: [],
  loading: {
    pacing: false,
    alerts: false,
    overview: false,
    history: false,
    recommendations: false,
    updating: false
  },
  error: null
};

export const useBudgetStore = create<BudgetState>((set, get) => ({
  ...initialState,

  fetchPacingReport: async (params) => {
    set(state => ({ loading: { ...state.loading, pacing: true }, error: null }));
    try {
      const result = await budgetService.getPacingReport(params);
      set(state => ({
        pacingCampaigns: result.campaigns,
        loading: { ...state.loading, pacing: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch pacing report',
        loading: { ...state.loading, pacing: false }
      }));
    }
  },

  fetchPacingSummary: async () => {
    set(state => ({ loading: { ...state.loading, pacing: true }, error: null }));
    try {
      const result = await budgetService.getPacingSummary();
      set(state => ({
        pacingSummary: result,
        loading: { ...state.loading, pacing: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch pacing summary',
        loading: { ...state.loading, pacing: false }
      }));
    }
  },

  fetchPacingAlerts: async (params) => {
    set(state => ({ loading: { ...state.loading, alerts: true }, error: null }));
    try {
      const result = await budgetService.getPacingAlerts(params);
      set(state => ({
        pacingAlerts: result.alerts,
        loading: { ...state.loading, alerts: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch pacing alerts',
        loading: { ...state.loading, alerts: false }
      }));
    }
  },

  fetchBudgetOverview: async () => {
    set(state => ({ loading: { ...state.loading, overview: true }, error: null }));
    try {
      const result = await budgetService.getBudgetOverview();
      set(state => ({
        budgetOverview: result,
        loading: { ...state.loading, overview: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch budget overview',
        loading: { ...state.loading, overview: false }
      }));
    }
  },

  fetchCampaignBudgets: async () => {
    set(state => ({ loading: { ...state.loading, overview: true }, error: null }));
    try {
      const result = await budgetService.getCampaignBudgets();
      set(state => ({
        campaignBudgets: result,
        loading: { ...state.loading, overview: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign budgets',
        loading: { ...state.loading, overview: false }
      }));
    }
  },

  fetchThresholds: async () => {
    try {
      const result = await budgetService.getThresholds();
      set({ thresholds: result });
    } catch (error) {
      console.error('Failed to fetch thresholds:', error);
    }
  },

  fetchSpendingHistory: async (days = 30) => {
    set(state => ({ loading: { ...state.loading, history: true }, error: null }));
    try {
      const result = await budgetService.getSpendingHistory(days);
      set(state => ({
        spendingHistory: result,
        loading: { ...state.loading, history: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch spending history',
        loading: { ...state.loading, history: false }
      }));
    }
  },

  fetchRecommendations: async () => {
    set(state => ({ loading: { ...state.loading, recommendations: true }, error: null }));
    try {
      const result = await budgetService.getRecommendations();
      set(state => ({
        recommendations: result,
        loading: { ...state.loading, recommendations: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch recommendations',
        loading: { ...state.loading, recommendations: false }
      }));
    }
  },

  updateCampaignBudget: async (campaignId, budget) => {
    set(state => ({ loading: { ...state.loading, updating: true }, error: null }));
    try {
      await budgetService.updateCampaignBudget(campaignId, budget);
      // Refresh data
      await Promise.all([
        get().fetchCampaignBudgets(),
        get().fetchBudgetOverview()
      ]);
      set(state => ({ loading: { ...state.loading, updating: false } }));
      return true;
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to update budget',
        loading: { ...state.loading, updating: false }
      }));
      return false;
    }
  },

  updateThresholds: async (thresholds) => {
    set(state => ({ loading: { ...state.loading, updating: true }, error: null }));
    try {
      const result = await budgetService.updateThresholds(thresholds);
      set(state => ({
        thresholds: result,
        loading: { ...state.loading, updating: false }
      }));
      return true;
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to update thresholds',
        loading: { ...state.loading, updating: false }
      }));
      return false;
    }
  },

  triggerBudgetCheck: async () => {
    try {
      const result = await budgetService.triggerBudgetCheck();
      // Refresh alerts
      await get().fetchBudgetOverview();
      return result.alertsTriggered;
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to trigger budget check' });
      return 0;
    }
  },

  resetAlerts: async (campaignId) => {
    try {
      await budgetService.resetAlerts(campaignId);
      await get().fetchBudgetOverview();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to reset alerts' });
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchPacingReport(),
      get().fetchPacingSummary(),
      get().fetchPacingAlerts(),
      get().fetchBudgetOverview(),
      get().fetchCampaignBudgets(),
      get().fetchThresholds(),
      get().fetchSpendingHistory(),
      get().fetchRecommendations()
    ]);
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useBudgetStore;
