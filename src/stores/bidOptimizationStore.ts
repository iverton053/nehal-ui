/**
 * Bid Optimization Store
 *
 * Zustand store for managing bid optimization state including
 * dayparting analysis and bid recommendations.
 */

import { create } from 'zustand';
import {
  bidOptimizationService,
  DaypartingCampaign,
  BidRecommendation,
  BidSummary,
  OptimizationSummary
} from '../services/bidOptimizationService';

interface BidOptimizationState {
  // Dayparting
  daypartingCampaigns: DaypartingCampaign[];
  totalPotentialSavings: number;
  selectedDayparting: DaypartingCampaign | null;

  // Bid Recommendations
  bidSummary: BidSummary | null;
  bidRecommendations: BidRecommendation[];
  selectedBidRecommendation: BidRecommendation | null;

  // Summary
  optimizationSummary: OptimizationSummary | null;

  // Loading states
  loading: {
    dayparting: boolean;
    bids: boolean;
    summary: boolean;
    campaignDetail: boolean;
  };

  // Error
  error: string | null;

  // Actions
  fetchDaypartingReport: () => Promise<void>;
  fetchCampaignDayparting: (campaignId: string) => Promise<void>;
  fetchBidRecommendations: () => Promise<void>;
  fetchCampaignBidRecommendation: (campaignId: string) => Promise<void>;
  fetchOptimizationSummary: () => Promise<void>;
  fetchAll: () => Promise<void>;
  clearSelectedCampaign: () => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  daypartingCampaigns: [],
  totalPotentialSavings: 0,
  selectedDayparting: null,
  bidSummary: null,
  bidRecommendations: [],
  selectedBidRecommendation: null,
  optimizationSummary: null,
  loading: {
    dayparting: false,
    bids: false,
    summary: false,
    campaignDetail: false
  },
  error: null
};

export const useBidOptimizationStore = create<BidOptimizationState>((set, get) => ({
  ...initialState,

  fetchDaypartingReport: async () => {
    set(state => ({ loading: { ...state.loading, dayparting: true }, error: null }));
    try {
      const result = await bidOptimizationService.getDaypartingReport();
      set(state => ({
        daypartingCampaigns: result.campaigns,
        totalPotentialSavings: result.totalPotentialSavings,
        loading: { ...state.loading, dayparting: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch dayparting report',
        loading: { ...state.loading, dayparting: false }
      }));
    }
  },

  fetchCampaignDayparting: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, campaignDetail: true }, error: null }));
    try {
      const result = await bidOptimizationService.getCampaignDayparting(campaignId);
      set(state => ({
        selectedDayparting: result,
        loading: { ...state.loading, campaignDetail: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign dayparting',
        loading: { ...state.loading, campaignDetail: false }
      }));
    }
  },

  fetchBidRecommendations: async () => {
    set(state => ({ loading: { ...state.loading, bids: true }, error: null }));
    try {
      const result = await bidOptimizationService.getBidRecommendations();
      set(state => ({
        bidSummary: result.summary,
        bidRecommendations: result.recommendations,
        loading: { ...state.loading, bids: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch bid recommendations',
        loading: { ...state.loading, bids: false }
      }));
    }
  },

  fetchCampaignBidRecommendation: async (campaignId) => {
    set(state => ({ loading: { ...state.loading, campaignDetail: true }, error: null }));
    try {
      const result = await bidOptimizationService.getCampaignBidRecommendation(campaignId);
      set(state => ({
        selectedBidRecommendation: result,
        loading: { ...state.loading, campaignDetail: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch campaign bid recommendation',
        loading: { ...state.loading, campaignDetail: false }
      }));
    }
  },

  fetchOptimizationSummary: async () => {
    set(state => ({ loading: { ...state.loading, summary: true }, error: null }));
    try {
      const result = await bidOptimizationService.getOptimizationSummary();
      set(state => ({
        optimizationSummary: result,
        loading: { ...state.loading, summary: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch optimization summary',
        loading: { ...state.loading, summary: false }
      }));
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchDaypartingReport(),
      get().fetchBidRecommendations(),
      get().fetchOptimizationSummary()
    ]);
  },

  clearSelectedCampaign: () => set({
    selectedDayparting: null,
    selectedBidRecommendation: null
  }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useBidOptimizationStore;
