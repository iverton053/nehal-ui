/**
 * Landing Page Analyzer Store
 *
 * Zustand store for managing landing page analysis state.
 */

import { create } from 'zustand';
import {
  landingPageAnalyzerService,
  LandingPageSummary,
  LandingPageAnalysis,
  RecommendationsByCategory,
  ABSuggestions
} from '../services/landingPageAnalyzerService';

interface LandingPageAnalyzerState {
  // Summary
  summary: LandingPageSummary | null;

  // Analyses
  analyses: LandingPageAnalysis[];
  selectedAnalysis: LandingPageAnalysis | null;

  // Recommendations
  recommendations: RecommendationsByCategory | null;

  // A/B Suggestions
  abSuggestions: ABSuggestions | null;

  // Loading states
  loading: {
    summary: boolean;
    analyses: boolean;
    recommendations: boolean;
    abSuggestions: boolean;
    refreshing: boolean;
  };

  // Error
  error: string | null;

  // Actions
  fetchSummary: () => Promise<void>;
  fetchAnalyses: (campaignId?: string) => Promise<void>;
  fetchCampaignAnalysis: (campaignId: string) => Promise<void>;
  refreshAnalysis: (campaignId: string) => Promise<void>;
  fetchRecommendations: () => Promise<void>;
  fetchABSuggestions: () => Promise<void>;
  fetchAll: () => Promise<void>;
  clearSelectedAnalysis: () => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  summary: null,
  analyses: [],
  selectedAnalysis: null,
  recommendations: null,
  abSuggestions: null,
  loading: {
    summary: false,
    analyses: false,
    recommendations: false,
    abSuggestions: false,
    refreshing: false
  },
  error: null
};

export const useLandingPageAnalyzerStore = create<LandingPageAnalyzerState>((set, get) => ({
  ...initialState,

  fetchSummary: async () => {
    set(state => ({ loading: { ...state.loading, summary: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.getSummary();
      set(state => ({
        summary: result,
        loading: { ...state.loading, summary: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch summary',
        loading: { ...state.loading, summary: false }
      }));
    }
  },

  fetchAnalyses: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, analyses: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.getAnalyses(campaignId);
      set(state => ({
        analyses: result.analyses,
        loading: { ...state.loading, analyses: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch analyses',
        loading: { ...state.loading, analyses: false }
      }));
    }
  },

  fetchCampaignAnalysis: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, analyses: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.getCampaignAnalysis(campaignId);
      set(state => ({
        selectedAnalysis: result,
        loading: { ...state.loading, analyses: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign analysis',
        loading: { ...state.loading, analyses: false }
      }));
    }
  },

  refreshAnalysis: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, refreshing: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.refreshAnalysis(campaignId);
      set(state => ({
        selectedAnalysis: result,
        analyses: state.analyses.map(a =>
          a.campaignId === campaignId ? result : a
        ),
        loading: { ...state.loading, refreshing: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to refresh analysis',
        loading: { ...state.loading, refreshing: false }
      }));
    }
  },

  fetchRecommendations: async () => {
    set(state => ({ loading: { ...state.loading, recommendations: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.getAllRecommendations();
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

  fetchABSuggestions: async () => {
    set(state => ({ loading: { ...state.loading, abSuggestions: true }, error: null }));
    try {
      const result = await landingPageAnalyzerService.getABSuggestions();
      set(state => ({
        abSuggestions: result,
        loading: { ...state.loading, abSuggestions: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch A/B suggestions',
        loading: { ...state.loading, abSuggestions: false }
      }));
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchSummary(),
      get().fetchAnalyses(),
      get().fetchRecommendations(),
      get().fetchABSuggestions()
    ]);
  },

  clearSelectedAnalysis: () => set({ selectedAnalysis: null }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useLandingPageAnalyzerStore;
