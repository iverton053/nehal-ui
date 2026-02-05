/**
 * Ad Intelligence Store
 *
 * Zustand store for managing ad intelligence state including
 * anomaly detection, creative fatigue, and quality score tracking.
 */

import { create } from 'zustand';
import {
  adIntelligenceService,
  Anomaly,
  FatigueCampaign,
  FatigueSummary,
  QualityScoreSummary,
  QualityScoreHistory,
  IntelligenceOverview
} from '../services/adIntelligenceService';

interface AdIntelligenceState {
  // Anomalies
  anomalies: Anomaly[];
  anomalyCount: number;

  // Fatigue
  fatigueSummary: FatigueSummary | null;
  fatigueCampaigns: FatigueCampaign[];

  // Quality Score
  qualityScoreSummary: QualityScoreSummary | null;
  qualityScoreHistory: QualityScoreHistory[];

  // Overview
  overview: IntelligenceOverview | null;

  // Loading states
  loading: {
    anomalies: boolean;
    fatigue: boolean;
    qualityScore: boolean;
    overview: boolean;
    analyzing: boolean;
  };

  // Errors
  error: string | null;

  // Filters
  filters: {
    anomalySeverity: string | null;
    anomalyType: string | null;
    fatigueStatus: string | null;
  };

  // Actions
  fetchAnomalies: (params?: { severity?: string; type?: string; limit?: number }) => Promise<void>;
  analyzeCampaign: (campaignId: string) => Promise<Anomaly[]>;
  fetchFatigueReport: () => Promise<void>;
  fetchCampaignFatigue: (campaignId: string) => Promise<FatigueCampaign | null>;
  fetchQualityScoreSummary: () => Promise<void>;
  fetchQualityScoreHistory: (params?: { campaignId?: string; limit?: number }) => Promise<void>;
  fetchCampaignQualityScore: (campaignId: string) => Promise<void>;
  fetchOverview: () => Promise<void>;
  setFilters: (filters: Partial<AdIntelligenceState['filters']>) => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  anomalies: [],
  anomalyCount: 0,
  fatigueSummary: null,
  fatigueCampaigns: [],
  qualityScoreSummary: null,
  qualityScoreHistory: [],
  overview: null,
  loading: {
    anomalies: false,
    fatigue: false,
    qualityScore: false,
    overview: false,
    analyzing: false
  },
  error: null,
  filters: {
    anomalySeverity: null,
    anomalyType: null,
    fatigueStatus: null
  }
};

export const useAdIntelligenceStore = create<AdIntelligenceState>((set, get) => ({
  ...initialState,

  fetchAnomalies: async (params) => {
    set(state => ({ loading: { ...state.loading, anomalies: true }, error: null }));
    try {
      const result = await adIntelligenceService.getAnomalies(params);
      set({
        anomalies: result.anomalies,
        anomalyCount: result.count,
        loading: { ...get().loading, anomalies: false }
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch anomalies',
        loading: { ...get().loading, anomalies: false }
      });
    }
  },

  analyzeCampaign: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, analyzing: true }, error: null }));
    try {
      const result = await adIntelligenceService.analyzeCampaign(campaignId);
      // Add new anomalies to existing list
      set(state => ({
        anomalies: [...result.anomalies, ...state.anomalies].slice(0, 100),
        anomalyCount: state.anomalyCount + result.anomaliesDetected,
        loading: { ...state.loading, analyzing: false }
      }));
      return result.anomalies;
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to analyze campaign',
        loading: { ...get().loading, analyzing: false }
      });
      return [];
    }
  },

  fetchFatigueReport: async () => {
    set(state => ({ loading: { ...state.loading, fatigue: true }, error: null }));
    try {
      const result = await adIntelligenceService.getFatigueReport();
      set({
        fatigueSummary: result.summary,
        fatigueCampaigns: result.campaigns,
        loading: { ...get().loading, fatigue: false }
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch fatigue report',
        loading: { ...get().loading, fatigue: false }
      });
    }
  },

  fetchCampaignFatigue: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, fatigue: true }, error: null }));
    try {
      const result = await adIntelligenceService.getCampaignFatigue(campaignId);
      // Update campaign in list if exists
      set(state => ({
        fatigueCampaigns: state.fatigueCampaigns.map(c =>
          c.campaignId === campaignId ? result : c
        ),
        loading: { ...state.loading, fatigue: false }
      }));
      return result;
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign fatigue',
        loading: { ...get().loading, fatigue: false }
      });
      return null;
    }
  },

  fetchQualityScoreSummary: async () => {
    set(state => ({ loading: { ...state.loading, qualityScore: true }, error: null }));
    try {
      const result = await adIntelligenceService.getQualityScoreSummary();
      set({
        qualityScoreSummary: result,
        loading: { ...get().loading, qualityScore: false }
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch quality score summary',
        loading: { ...get().loading, qualityScore: false }
      });
    }
  },

  fetchQualityScoreHistory: async (params) => {
    set(state => ({ loading: { ...state.loading, qualityScore: true }, error: null }));
    try {
      const result = await adIntelligenceService.getQualityScoreHistory(params);
      set({
        qualityScoreHistory: result,
        loading: { ...get().loading, qualityScore: false }
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch quality score history',
        loading: { ...get().loading, qualityScore: false }
      });
    }
  },

  fetchCampaignQualityScore: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, qualityScore: true }, error: null }));
    try {
      const result = await adIntelligenceService.getCampaignQualityScore(campaignId);
      // Update campaign score in summary if exists
      set(state => ({
        qualityScoreSummary: state.qualityScoreSummary ? {
          ...state.qualityScoreSummary,
          campaignScores: state.qualityScoreSummary.campaignScores.map(c =>
            c.campaignId === campaignId ? result : c
          )
        } : null,
        loading: { ...state.loading, qualityScore: false }
      }));
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign quality score',
        loading: { ...get().loading, qualityScore: false }
      });
    }
  },

  fetchOverview: async () => {
    set(state => ({ loading: { ...state.loading, overview: true }, error: null }));
    try {
      const result = await adIntelligenceService.getOverview();
      set({
        overview: result,
        loading: { ...get().loading, overview: false }
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch intelligence overview',
        loading: { ...get().loading, overview: false }
      });
    }
  },

  setFilters: (filters) => {
    set(state => ({
      filters: { ...state.filters, ...filters }
    }));
  },

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useAdIntelligenceStore;
