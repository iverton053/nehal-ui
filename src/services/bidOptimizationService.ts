/**
 * Bid Optimization Service
 *
 * Frontend service for Bid Optimization API endpoints including
 * dayparting analysis and bid recommendations.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Hourly Performance Data
export interface HourlyPerformanceData {
  hour: number;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  conversionRate: number;
  cpa: number;
  roas: number;
}

// Dayparting Types
export interface DaypartingRecommendation {
  type: 'increase_bid' | 'decrease_bid' | 'pause' | 'schedule';
  timeSlot: { hours?: number[]; days?: string[] };
  adjustmentPercent?: number;
  reason: string;
}

export interface DaypartingCampaign {
  campaignId: string;
  campaignName: string;
  platform: string;
  analysis: {
    bestHours: number[];
    worstHours: number[];
    bestDays: string[];
    worstDays: string[];
    peakPerformanceWindow: { start: number; end: number };
  };
  recommendations: DaypartingRecommendation[];
  hourlyBreakdown: HourlyPerformanceData[];
  potentialSavings: number;
  potentialImprovement: number;
}

// Bid Recommendation Types
export interface BidFactor {
  name: string;
  impact: 'positive' | 'negative' | 'neutral';
  weight: number;
  description: string;
}

export interface BidRecommendation {
  campaignId: string;
  campaignName: string;
  platform: string;
  currentBid: number;
  recommendedBid: number;
  adjustmentPercent: number;
  confidence: number;
  factors: BidFactor[];
  expectedOutcome: {
    impressionChange: number;
    clickChange: number;
    conversionChange: number;
    cpaChange: number;
  };
}

export interface BidSummary {
  total: number;
  increaseBid: number;
  decreaseBid: number;
  maintain: number;
}

// Optimization Summary
export interface OptimizationSummary {
  totalPotentialSavings: number;
  campaignsNeedingAttention: number;
  bidRecommendations: {
    increase: number;
    decrease: number;
    maintain: number;
  };
  topOpportunities: Array<{
    campaignId: string;
    campaignName: string;
    type: string;
    impact: number;
  }>;
}

class BidOptimizationService {
  private static instance: BidOptimizationService;

  public static getInstance(): BidOptimizationService {
    if (!BidOptimizationService.instance) {
      BidOptimizationService.instance = new BidOptimizationService();
    }
    return BidOptimizationService.instance;
  }

  // ==================== DAYPARTING ====================

  async getDaypartingReport(): Promise<{
    count: number;
    totalPotentialSavings: number;
    campaigns: DaypartingCampaign[];
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/bid-optimization/dayparting`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch dayparting report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching dayparting report:', error);
      throw error;
    }
  }

  async getCampaignDayparting(campaignId: string): Promise<DaypartingCampaign> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/bid-optimization/dayparting/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign dayparting');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign dayparting:', error);
      throw error;
    }
  }

  // ==================== BID RECOMMENDATIONS ====================

  async getBidRecommendations(): Promise<{
    summary: BidSummary;
    recommendations: BidRecommendation[];
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/bid-optimization/bids`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch bid recommendations');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching bid recommendations:', error);
      throw error;
    }
  }

  async getCampaignBidRecommendation(campaignId: string): Promise<BidRecommendation> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/bid-optimization/bids/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign bid recommendation');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign bid recommendation:', error);
      throw error;
    }
  }

  // ==================== SUMMARY ====================

  async getOptimizationSummary(): Promise<OptimizationSummary> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/bid-optimization/summary`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch optimization summary');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching optimization summary:', error);
      throw error;
    }
  }
}

export const bidOptimizationService = BidOptimizationService.getInstance();
export default bidOptimizationService;
