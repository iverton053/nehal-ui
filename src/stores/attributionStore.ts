/**
 * Attribution Store
 *
 * Zustand store for managing attribution state including
 * reports, model comparisons, and campaign attribution.
 */

import { create } from 'zustand';
import {
  attributionService,
  AttributionReport,
  ModelComparison,
  CampaignAttribution
} from '../services/attributionService';

interface AttributionState {
  // Report
  report: AttributionReport | null;

  // Model Comparison
  modelComparison: ModelComparison | null;

  // Campaign Attribution
  selectedCampaignAttribution: CampaignAttribution | null;

  // Date Range
  dateRange: {
    startDate: string;
    endDate: string;
  };

  // Selected Model for Comparison
  selectedModel: string;

  // Loading states
  loading: {
    report: boolean;
    models: boolean;
    campaign: boolean;
  };

  // Error
  error: string | null;

  // Actions
  fetchAttributionReport: (params?: { startDate?: string; endDate?: string }) => Promise<void>;
  fetchModelComparison: () => Promise<void>;
  fetchCampaignAttribution: (campaignId: string) => Promise<void>;
  setDateRange: (startDate: string, endDate: string) => void;
  setSelectedModel: (model: string) => void;
  fetchAll: () => Promise<void>;
  clearSelectedCampaign: () => void;
  clearError: () => void;
  reset: () => void;
}

const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
const today = new Date();

const initialState = {
  report: null,
  modelComparison: null,
  selectedCampaignAttribution: null,
  dateRange: {
    startDate: thirtyDaysAgo.toISOString().split('T')[0],
    endDate: today.toISOString().split('T')[0]
  },
  selectedModel: 'linear',
  loading: {
    report: false,
    models: false,
    campaign: false
  },
  error: null
};

export const useAttributionStore = create<AttributionState>((set, get) => ({
  ...initialState,

  fetchAttributionReport: async (params) => {
    set(state => ({ loading: { ...state.loading, report: true }, error: null }));
    try {
      const { dateRange } = get();
      const result = await attributionService.getAttributionReport({
        startDate: params?.startDate || dateRange.startDate,
        endDate: params?.endDate || dateRange.endDate
      });
      set(state => ({
        report: result,
        loading: { ...state.loading, report: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch attribution report',
        loading: { ...state.loading, report: false }
      }));
    }
  },

  fetchModelComparison: async () => {
    set(state => ({ loading: { ...state.loading, models: true }, error: null }));
    try {
      const result = await attributionService.getModelComparison();
      set(state => ({
        modelComparison: result,
        loading: { ...state.loading, models: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch model comparison',
        loading: { ...state.loading, models: false }
      }));
    }
  },

  fetchCampaignAttribution: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, campaign: true }, error: null }));
    try {
      const result = await attributionService.getCampaignAttribution(campaignId);
      set(state => ({
        selectedCampaignAttribution: result,
        loading: { ...state.loading, campaign: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign attribution',
        loading: { ...state.loading, campaign: false }
      }));
    }
  },

  setDateRange: (startDate, endDate) => {
    set({ dateRange: { startDate, endDate } });
  },

  setSelectedModel: (model) => {
    set({ selectedModel: model });
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchAttributionReport(),
      get().fetchModelComparison()
    ]);
  },

  clearSelectedCampaign: () => set({ selectedCampaignAttribution: null }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useAttributionStore;
