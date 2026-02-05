/**
 * Ad Intelligence Service
 *
 * Frontend service for Ad Intelligence API endpoints including
 * anomaly detection, creative fatigue, and quality score tracking.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Types
export interface Anomaly {
  id: string;
  campaignId: string;
  campaignName: string;
  type: 'spend_spike' | 'ctr_drop' | 'conversion_drop' | 'cpc_increase' | 'impression_drop';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  metric: string;
  expectedValue: number;
  actualValue: number;
  deviation: number;
  detectedAt: string;
  resolved?: boolean;
}

export interface FatigueCampaign {
  campaignId: string;
  campaignName: string;
  platform: string;
  fatigueScore: number;
  status: 'healthy' | 'warning' | 'fatigued' | 'critical';
  metrics: {
    ctrTrend: number;
    frequencyScore: number;
    engagementDecline: number;
    daysRunning: number;
  };
  recommendations: string[];
  lastUpdated: string;
}

export interface FatigueSummary {
  total: number;
  healthy: number;
  warning: number;
  fatigued: number;
  critical: number;
}

export interface QualityScoreCampaign {
  campaignId: string;
  campaignName: string;
  score: number;
  components: {
    expectedCtr: 'above_average' | 'average' | 'below_average';
    adRelevance: 'above_average' | 'average' | 'below_average';
    landingPageExperience: 'above_average' | 'average' | 'below_average';
  };
  trend: 'improving' | 'stable' | 'declining';
  lastUpdated: string;
}

export interface QualityScoreSummary {
  averageScore: number;
  totalCampaigns: number;
  scoreDistribution: {
    excellent: number; // 8-10
    good: number; // 6-7
    average: number; // 4-5
    poor: number; // 1-3
  };
  campaignScores: QualityScoreCampaign[];
}

export interface QualityScoreHistory {
  campaignId: string;
  campaignName: string;
  date: string;
  score: number;
  components: {
    expectedCtr: string;
    adRelevance: string;
    landingPageExperience: string;
  };
}

export interface IntelligenceOverview {
  alerts: {
    total: number;
    critical: number;
    recentAlerts: Anomaly[];
  };
  creativeFatigue: {
    total: number;
    fatigued: number;
    needsAttention: Array<{
      campaignId: string;
      campaignName: string;
      fatigueScore: number;
      status: string;
    }>;
  };
  qualityScore: {
    average: number;
    lowScoreCampaigns: number;
    topCampaigns: QualityScoreCampaign[];
  };
}

class AdIntelligenceService {
  private static instance: AdIntelligenceService;

  public static getInstance(): AdIntelligenceService {
    if (!AdIntelligenceService.instance) {
      AdIntelligenceService.instance = new AdIntelligenceService();
    }
    return AdIntelligenceService.instance;
  }

  // ==================== ANOMALY DETECTION ====================

  /**
   * Get detected anomalies
   */
  async getAnomalies(params?: {
    severity?: string;
    type?: string;
    limit?: number;
  }): Promise<{ count: number; anomalies: Anomaly[] }> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.severity) queryParams.append('severity', params.severity);
      if (params?.type) queryParams.append('type', params.type);
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const response = await fetch(
        `${API_BASE_URL}/intelligence/anomalies?${queryParams.toString()}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch anomalies');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching anomalies:', error);
      throw error;
    }
  }

  /**
   * Run anomaly detection on specific campaign
   */
  async analyzeCampaign(campaignId: string): Promise<{
    campaignId: string;
    campaignName: string;
    anomaliesDetected: number;
    anomalies: Anomaly[];
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/anomalies/analyze/${campaignId}`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to analyze campaign');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error analyzing campaign:', error);
      throw error;
    }
  }

  // ==================== CREATIVE FATIGUE ====================

  /**
   * Get fatigue report for all campaigns
   */
  async getFatigueReport(): Promise<{
    summary: FatigueSummary;
    campaigns: FatigueCampaign[];
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/fatigue`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch fatigue report');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching fatigue report:', error);
      throw error;
    }
  }

  /**
   * Get fatigue for specific campaign
   */
  async getCampaignFatigue(campaignId: string): Promise<FatigueCampaign> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/fatigue/${campaignId}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch campaign fatigue');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign fatigue:', error);
      throw error;
    }
  }

  // ==================== QUALITY SCORE ====================

  /**
   * Get quality score summary
   */
  async getQualityScoreSummary(): Promise<QualityScoreSummary> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/quality-score`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch quality score summary');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching quality score summary:', error);
      throw error;
    }
  }

  /**
   * Get quality score history
   */
  async getQualityScoreHistory(params?: {
    campaignId?: string;
    limit?: number;
  }): Promise<QualityScoreHistory[]> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.campaignId) queryParams.append('campaignId', params.campaignId);
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const response = await fetch(
        `${API_BASE_URL}/intelligence/quality-score/history?${queryParams.toString()}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch quality score history');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching quality score history:', error);
      throw error;
    }
  }

  /**
   * Get quality score for specific campaign
   */
  async getCampaignQualityScore(campaignId: string): Promise<QualityScoreCampaign> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/quality-score/${campaignId}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch campaign quality score');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign quality score:', error);
      throw error;
    }
  }

  // ==================== OVERVIEW ====================

  /**
   * Get intelligence overview for dashboard
   */
  async getOverview(): Promise<IntelligenceOverview> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/intelligence/overview`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch intelligence overview');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching intelligence overview:', error);
      throw error;
    }
  }
}

export const adIntelligenceService = AdIntelligenceService.getInstance();
export default adIntelligenceService;
