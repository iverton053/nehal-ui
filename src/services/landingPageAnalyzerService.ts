/**
 * Landing Page Analyzer Service
 *
 * Frontend service for Landing Page Analyzer API endpoints.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Landing Page Types
export interface LandingPageMetrics {
  score: number;
  loadTime: number;
  mobileScore: number;
  desktopScore: number;
  seoScore: number;
  accessibilityScore: number;
  bestPracticesScore: number;
  lcp: number;
  fid: number;
  cls: number;
  pageSize: number;
  requestCount: number;
  imageCount: number;
  scriptCount: number;
}

export interface ConversionElements {
  hasForm: boolean;
  formFields: number;
  hasCTA: boolean;
  ctaCount: number;
  ctaVisibility: string;
  hasPhoneNumber: boolean;
  hasLiveChat: boolean;
  hasTestimonials: boolean;
  hasTrustBadges: boolean;
  hasPricing: boolean;
}

export interface LandingPageRecommendation {
  category: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  impact: string;
  effort: string;
}

export interface ABTestSuggestion {
  element: string;
  hypothesis: string;
  expectedLift: string;
  testType: string;
}

export interface LandingPageAnalysis {
  _id: string;
  campaignId: string;
  campaignName: string;
  platform: string;
  url: string;
  metrics: LandingPageMetrics;
  conversionElements: ConversionElements;
  recommendations: LandingPageRecommendation[];
  abTestSuggestions: ABTestSuggestion[];
  status: 'completed' | 'failed' | 'pending';
  analyzedAt: string;
}

export interface LandingPageSummary {
  totalPages: number;
  averageScore: number;
  byStatus: {
    excellent: number;
    good: number;
    needs_improvement: number;
    poor: number;
  };
  topPerformers: Array<{
    url: string;
    campaignName: string;
    score: number;
  }>;
  needsAttention: Array<{
    url: string;
    campaignName: string;
    score: number;
    topIssue: string;
  }>;
  overallRecommendations: string[];
}

export interface RecommendationsByCategory {
  totalPages: number;
  totalRecommendations: number;
  byCategory: Record<string, Array<{
    campaignName: string;
    url: string;
    recommendation: LandingPageRecommendation;
  }>>;
}

export interface ABSuggestions {
  totalSuggestions: number;
  suggestions: Array<{
    campaignName: string;
    url: string;
    pageScore: number;
    element: string;
    hypothesis: string;
    expectedLift: string;
    testType: string;
  }>;
}

class LandingPageAnalyzerApiService {
  private static instance: LandingPageAnalyzerApiService;

  public static getInstance(): LandingPageAnalyzerApiService {
    if (!LandingPageAnalyzerApiService.instance) {
      LandingPageAnalyzerApiService.instance = new LandingPageAnalyzerApiService();
    }
    return LandingPageAnalyzerApiService.instance;
  }

  // Get landing page summary
  async getSummary(): Promise<LandingPageSummary> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch summary');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching landing page summary:', error);
      throw error;
    }
  }

  // Get all analyses
  async getAnalyses(campaignId?: string): Promise<{
    count: number;
    analyses: LandingPageAnalysis[];
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (campaignId) queryParams.append('campaignId', campaignId);

      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer/analysis?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch analyses');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching landing page analyses:', error);
      throw error;
    }
  }

  // Get analysis for specific campaign
  async getCampaignAnalysis(campaignId: string): Promise<LandingPageAnalysis> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign analysis');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign analysis:', error);
      throw error;
    }
  }

  // Refresh analysis
  async refreshAnalysis(campaignId: string): Promise<LandingPageAnalysis> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer/${campaignId}/refresh`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to refresh analysis');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error refreshing analysis:', error);
      throw error;
    }
  }

  // Get all recommendations
  async getAllRecommendations(): Promise<RecommendationsByCategory> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer/recommendations/all`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch recommendations');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      throw error;
    }
  }

  // Get A/B test suggestions
  async getABSuggestions(): Promise<ABSuggestions> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/lp-analyzer/ab-suggestions/all`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch A/B suggestions');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching A/B suggestions:', error);
      throw error;
    }
  }
}

export const landingPageAnalyzerService = LandingPageAnalyzerApiService.getInstance();
export default landingPageAnalyzerService;
