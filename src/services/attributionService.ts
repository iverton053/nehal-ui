/**
 * Attribution Service
 *
 * Frontend service for Attribution API endpoints including
 * attribution reports, model comparisons, and campaign attribution.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Attribution Types
export interface AttributionMetrics {
  firstTouch: { conversions: number; revenue: number };
  lastTouch: { conversions: number; revenue: number };
  linear: { conversions: number; revenue: number };
  timeDecay: { conversions: number; revenue: number };
  positionBased: { conversions: number; revenue: number };
}

export interface PlatformAttribution {
  firstTouch: number;
  lastTouch: number;
  linear: number;
  timeDecay: number;
  positionBased: number;
  assistedConversions: number;
  spend: number;
  roas: {
    firstTouch: number;
    lastTouch: number;
    linear: number;
  };
}

export interface CrossPlatformPath {
  path: string[];
  count: number;
  averageValue: number;
}

export interface AttributionReport {
  period: { start: string; end: string };
  totalConversions: number;
  totalRevenue: number;
  byPlatform: Record<string, PlatformAttribution>;
  crossPlatformPaths: CrossPlatformPath[];
  insights: string[];
}

export interface CampaignAttribution {
  platform: string;
  campaignId: string;
  campaignName: string;
  metrics: AttributionMetrics;
  assistedConversions: number;
  totalTouchPoints: number;
  averagePositionInPath: number;
}

export interface ModelComparison {
  models: string[];
  platforms: Array<{
    platform: string;
    values: Record<string, number>;
    difference: { max: number; min: number };
  }>;
  recommendation: string;
}

class AttributionApiService {
  private static instance: AttributionApiService;

  public static getInstance(): AttributionApiService {
    if (!AttributionApiService.instance) {
      AttributionApiService.instance = new AttributionApiService();
    }
    return AttributionApiService.instance;
  }

  // Get attribution report
  async getAttributionReport(params?: { startDate?: string; endDate?: string }): Promise<AttributionReport> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.startDate) queryParams.append('startDate', params.startDate);
      if (params?.endDate) queryParams.append('endDate', params.endDate);

      const response = await fetch(
        `${API_BASE_URL}/attribution?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch attribution report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching attribution report:', error);
      throw error;
    }
  }

  // Get model comparison
  async getModelComparison(): Promise<ModelComparison> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/attribution/models`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch model comparison');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching model comparison:', error);
      throw error;
    }
  }

  // Get campaign attribution
  async getCampaignAttribution(campaignId: string): Promise<CampaignAttribution> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/attribution/campaign/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign attribution');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign attribution:', error);
      throw error;
    }
  }
}

export const attributionService = AttributionApiService.getInstance();
export default attributionService;
