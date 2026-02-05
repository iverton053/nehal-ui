/**
 * Predictive Service
 * Connects frontend to predictive analytics backend APIs
 */

import { getAuthToken } from '../utils/authStorage';

// Use relative URL to go through Vite proxy (avoids CORS issues)
const API_BASE_URL = '/api';

export interface ChurnPrediction {
  churnProbability: number;
  churnRisk: 'low' | 'medium' | 'high' | 'critical';
  confidenceScore: number;
  keyFactors: Array<{ factor: string; impact: string; score: number }>;
  recommendations: string[];
  retentionActions: string[];
  explanation: string;
}

export interface RevenueForecast {
  forecast: Array<{
    date: string;
    predictedRevenue: number;
    confidenceInterval: { low: number; high: number };
  }>;
  totalPredictedRevenue: number;
  growthRate: number;
  trend: 'increasing' | 'decreasing' | 'stable';
  confidenceScore: number;
  insights: string[];
  assumptions: string[];
}

export interface CampaignPrediction {
  predictedMetrics: {
    impressions: { estimate: number; range: { low: number; high: number } };
    clicks: { estimate: number; range: { low: number; high: number } };
    conversions: { estimate: number; range: { low: number; high: number } };
    ctr: number;
    cpc: number;
    cpa: number;
    roi: number;
  };
  confidenceScore: number;
  successProbability: number;
  recommendations: string[];
  optimizations: string[];
  risks: string[];
}

export interface AIInsights {
  answer: string;
  insights: string[];
  recommendations: string[];
  dataPoints: Array<{ metric: string; value: any; interpretation: string }>;
  followUpQuestions: string[];
  confidenceScore: number;
}

export interface CompetitorAnalysis {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
  contentStrategy: string[];
  timingRecommendations: string[];
  hashtagStrategy: string[];
  competitivePosition: 'leading' | 'competitive' | 'behind' | 'far_behind';
  confidenceScore: number;
}

export interface SEOAnalysis {
  overallScore: number;
  opportunities: Array<{
    keyword: string;
    potential: number;
    effort: 'low' | 'medium' | 'high';
    priority: number;
    rationale: string;
  }>;
  technicalIssues: string[];
  contentGaps: string[];
  quickWins: string[];
  longTermStrategy: string[];
  competitorInsights: string[];
  confidenceScore: number;
}

export interface AnomalyAnalysis {
  explanation: string;
  possibleCauses: string[];
  recommendedActions: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  trend: 'improving' | 'stable' | 'declining';
  forecast: string;
  alertPriority: number;
  confidenceScore: number;
}

export interface TrendsAnalysis {
  summary: string;
  keyFindings: string[];
  concerns: string[];
  opportunities: string[];
  recommendations: string[];
  overallHealth: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
  priorityActions: Array<{ action: string; impact: string; urgency: 'high' | 'medium' | 'low' }>;
  confidenceScore: number;
}

export interface ClientForAnalysis {
  id: string;
  name: string;
  company: string;
  industry: string;
  companySize: string;
  status: string;
  metrics: {
    accountAge: number;
    monthlyRetainer: number;
    servicesCount: number;
    lastActivityDays: number;
    accessCount: number;
    revenueCurrentMonth: number;
    revenuePreviousMonth: number;
    revenueGrowthRate: number;
    leadsCurrentMonth: number;
    engagementRate: number;
  };
}

export interface CampaignForecast {
  campaignId: string;
  campaignName: string;
  platform: string;
  period: { start: Date; end: Date };
  metrics: {
    spend: Array<{ date: Date; predicted: number; lowerBound: number; upperBound: number; confidence: number }>;
    impressions: Array<{ date: Date; predicted: number; lowerBound: number; upperBound: number; confidence: number }>;
    clicks: Array<{ date: Date; predicted: number; lowerBound: number; upperBound: number; confidence: number }>;
    conversions: Array<{ date: Date; predicted: number; lowerBound: number; upperBound: number; confidence: number }>;
    revenue: Array<{ date: Date; predicted: number; lowerBound: number; upperBound: number; confidence: number }>;
  };
  summary: {
    totalSpend: { predicted: number; range: { low: number; high: number } };
    totalConversions: { predicted: number; range: { low: number; high: number } };
    totalRevenue: { predicted: number; range: { low: number; high: number } };
    predictedCPA: number;
    predictedROAS: number;
  };
  confidence: number;
  methodology: string;
}

export interface ROASForecast {
  campaignId: string;
  campaignName: string;
  platform: string;
  currentROAS: number;
  forecastedROAS: {
    day7: { value: number; confidence: number };
    day14: { value: number; confidence: number };
    day30: { value: number; confidence: number };
  };
  trend: 'improving' | 'stable' | 'declining';
  factors: string[];
  recommendations: string[];
}

class PredictiveService {
  private getAuthTokenValue(): string {
    return getAuthToken() || '';
  }

  private async fetchAPI(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthTokenValue()}`,
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'API request failed');
    }

    return data;
  }

  /**
   * Predict customer churn probability
   */
  async predictChurn(params: {
    userId: string;
    teamId?: string;
    clientId: string;
    clientData: {
      accountAge: number; // days
      totalSpent: number;
      lastPurchaseDate: string;
      engagementScore: number; // 0-100
      supportTickets: number;
      contractValue: number;
      industryType?: string;
      companySize?: string;
      [key: string]: any;
    };
  }): Promise<ChurnPrediction> {
    const response = await this.fetchAPI('/predictive/churn', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * Forecast revenue for specified timeframe
   */
  async forecastRevenue(params: {
    userId: string;
    teamId?: string;
    historicalData: Array<{
      date: string;
      revenue: number;
      clients: number;
      campaigns: number;
    }>;
    forecastDays: number;
    includeSeasonality?: boolean;
  }): Promise<RevenueForecast> {
    const response = await this.fetchAPI('/predictive/revenue', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * Predict campaign performance
   */
  async predictCampaign(params: {
    userId: string;
    teamId?: string;
    campaignId: string;
    campaignData: {
      type: string;
      budget: number;
      targetAudience: string;
      duration: number;
      platform: string;
      objective: string;
      historicalCampaigns?: any[];
      [key: string]: any;
    };
  }): Promise<CampaignPrediction> {
    const response = await this.fetchAPI('/predictive/campaign', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * Get AI-powered business insights
   */
  async getInsights(params: {
    userId: string;
    teamId?: string;
    query: string;
    context?: {
      currentMetrics?: any;
      historicalData?: any;
      businessInfo?: any;
    };
  }): Promise<AIInsights> {
    const response = await this.fetchAPI('/predictive/insights', {
      method: 'POST',
      body: JSON.stringify(params),
    });

    return response.data;
  }

  /**
   * Get prediction history
   */
  async getPredictionHistory(params: {
    userId: string;
    predictionType?: string;
    limit?: number;
  }): Promise<any[]> {
    const queryParams = new URLSearchParams({
      userId: params.userId,
      ...(params.predictionType && { predictionType: params.predictionType }),
      ...(params.limit && { limit: params.limit.toString() }),
    });

    const response = await this.fetchAPI(`/predictive/history?${queryParams}`);
    return response.data;
  }

  /**
   * Clear prediction cache (admin only)
   */
  async clearCache(): Promise<void> {
    await this.fetchAPI('/predictive/cache', {
      method: 'DELETE',
    });
  }

  /**
   * Analyze competitor with AI
   */
  async analyzeCompetitor(params: {
    userId: string;
    teamId?: string;
    competitorData: {
      platform: string;
      username: string;
      follower_count: number;
      engagement_rate: number;
      avg_likes: number;
      avg_comments: number;
      posting_frequency: number;
      content_themes: string[];
      hashtag_usage: Array<{ hashtag: string; count: number }>;
      top_posts: Array<{ content: string; likes: number; comments: number; engagement_rate: number }>;
    };
    ownMetrics?: {
      follower_count: number;
      engagement_rate: number;
      posting_frequency: number;
    };
  }): Promise<CompetitorAnalysis> {
    const response = await this.fetchAPI('/predictive/competitor', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return response.data;
  }

  /**
   * Analyze SEO with AI
   */
  async analyzeSEO(params: {
    userId: string;
    teamId?: string;
    seoData: {
      url?: string;
      domain?: string;
      keywords?: Array<{
        keyword: string;
        searchVolume: number;
        difficulty: number;
        currentRank?: number;
        cpc?: number;
      }>;
      domainAuthority?: number;
      pageAuthority?: number;
      backlinks?: number;
      organicTraffic?: number;
      technicalScore?: number;
      competitors?: string[];
    };
  }): Promise<SEOAnalysis> {
    const response = await this.fetchAPI('/predictive/seo', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return response.data;
  }

  /**
   * Analyze anomalies with AI
   */
  async analyzeAnomalies(params: {
    userId: string;
    teamId?: string;
    metricName: string;
    dataPoints: Array<{ date: string; value: number }>;
    anomalies: Array<{ index: number; value: number; expectedValue: number; severity: string }>;
    context?: {
      businessType?: string;
      recentChanges?: string[];
      externalFactors?: string[];
    };
  }): Promise<AnomalyAnalysis> {
    const response = await this.fetchAPI('/predictive/anomalies', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return response.data;
  }

  /**
   * Analyze performance trends with AI
   */
  async analyzeTrends(params: {
    userId: string;
    teamId?: string;
    metrics: Array<{
      name: string;
      data: Array<{ date: string; value: number }>;
      trend: 'up' | 'down' | 'stable';
      changePercent: number;
    }>;
    period: string;
    businessContext?: string;
  }): Promise<TrendsAnalysis> {
    const response = await this.fetchAPI('/predictive/trends', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return response.data;
  }

  /**
   * Get clients for churn analysis
   */
  async getClientsForAnalysis(userId: string): Promise<ClientForAnalysis[]> {
    const response = await this.fetchAPI(`/predictive/clients?userId=${userId}`);
    return response.data;
  }

  /**
   * Get revenue history for forecasting
   */
  async getRevenueHistory(userId: string, months: number = 12): Promise<{
    data: Array<{ date: string; revenue: number; clients: number; campaigns: number }>;
    summary: { totalRevenue: number; avgMonthlyRevenue: number; currentClients: number };
  }> {
    const response = await this.fetchAPI(`/predictive/revenue-history?userId=${userId}&months=${months}`);
    return { data: response.data, summary: response.summary };
  }

  /**
   * Get campaigns for forecasting
   */
  async getCampaigns(userId: string): Promise<any[]> {
    const response = await this.fetchAPI(`/predictive/campaigns?userId=${userId}`);
    return response.data;
  }

  /**
   * Get campaign forecast
   */
  async getCampaignForecast(campaignId: string, days: number = 30): Promise<CampaignForecast> {
    const response = await this.fetchAPI(`/predictive/campaign-forecast/${campaignId}?days=${days}`);
    return response.data;
  }

  /**
   * Get ROAS forecast
   */
  async getROASForecast(campaignId: string): Promise<ROASForecast> {
    const response = await this.fetchAPI(`/predictive/roas-forecast/${campaignId}`);
    return response.data;
  }

  /**
   * Get budget scenarios
   */
  async getBudgetScenarios(campaignId: string): Promise<Array<{
    scenario: 'conservative' | 'moderate' | 'aggressive';
    budgetMultiplier: number;
    projectedSpend: number;
    projectedConversions: number;
    projectedRevenue: number;
    projectedROAS: number;
    risk: 'low' | 'medium' | 'high';
    recommendation: string;
  }>> {
    const response = await this.fetchAPI(`/predictive/budget-scenarios/${campaignId}`);
    return response.data;
  }

  /**
   * Get forecast summary for user
   */
  async getForecastSummary(userId: string): Promise<{
    totalPredictedSpend: number;
    totalPredictedRevenue: number;
    averageROAS: number;
    campaignsAnalyzed: number;
    topOpportunities: Array<{ campaignId: string; campaignName: string; predictedROAS: number; trend: string }>;
  }> {
    const response = await this.fetchAPI(`/predictive/forecast-summary?userId=${userId}`);
    return response.data;
  }
}

export const predictiveService = new PredictiveService();
