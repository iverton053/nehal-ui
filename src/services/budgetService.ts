/**
 * Budget Service
 *
 * Frontend service for Budget Pacing and Budget Alerts API endpoints.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Budget Pacing Types
export interface PacingCampaign {
  campaignId: string;
  campaignName: string;
  platform: string;
  status: 'on_track' | 'underspending' | 'overspending' | 'at_risk';
  dailyBudget: number;
  currentSpend: number;
  projectedSpend: number;
  pacePercentage: number;
  daysRemaining: number;
  lifetimeBudget?: number;
  lifetimeSpend?: number;
  recommendations: string[];
}

export interface PacingSummary {
  totalBudget: number;
  totalSpend: number;
  overallPace: number;
  campaignsOnTrack: number;
  campaignsUnderspending: number;
  campaignsOverspending: number;
  campaignsAtRisk: number;
}

export interface PacingAlert {
  id: string;
  campaignId: string;
  campaignName: string;
  type: 'underspending' | 'overspending' | 'budget_depleted' | 'pace_warning';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  createdAt: string;
}

// Budget Alerts Types
export interface BudgetOverview {
  totalDailyBudget: number;
  totalSpend: number;
  utilizationPercentage: number;
  campaignsCount: number;
  alertsCount: number;
  statusBreakdown: {
    healthy: number;
    warning: number;
    critical: number;
    overBudget: number;
  };
}

export interface CampaignBudgetStatus {
  id: string;
  name: string;
  platform: string;
  campaignStatus: string;
  budgetStatus: 'healthy' | 'warning' | 'critical' | 'over_budget';
  dailyBudget: number;
  currentSpend: number;
  remaining: number;
  percentageUsed: number;
}

export interface BudgetThresholds {
  warning: number;
  critical: number;
  overBudget: number;
}

export interface SpendingHistory {
  history: Array<{
    date: string;
    spend: number;
    budget: number;
    utilization: number;
  }>;
  totalSpend: number;
  totalBudget: number;
  days: number;
}

export interface BudgetRecommendation {
  campaignId: string;
  campaignName: string;
  type: 'increase_budget' | 'decrease_budget' | 'review_targeting';
  priority: 'high' | 'medium' | 'low';
  message: string;
  suggestedAction: {
    currentBudget?: number;
    suggestedBudget?: number;
    currentSpend?: number;
    targetSpend?: number;
    reason: string;
  };
}

class BudgetService {
  private static instance: BudgetService;

  public static getInstance(): BudgetService {
    if (!BudgetService.instance) {
      BudgetService.instance = new BudgetService();
    }
    return BudgetService.instance;
  }

  // ==================== BUDGET PACING ====================

  async getPacingReport(params?: { status?: string; platform?: string }): Promise<{
    count: number;
    campaigns: PacingCampaign[];
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.status) queryParams.append('status', params.status);
      if (params?.platform) queryParams.append('platform', params.platform);

      const response = await fetch(
        `${API_BASE_URL}/budget-pacing?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch pacing report');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching pacing report:', error);
      throw error;
    }
  }

  async getPacingSummary(): Promise<PacingSummary> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-pacing/summary`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch pacing summary');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching pacing summary:', error);
      throw error;
    }
  }

  async getPacingAlerts(params?: { severity?: string; limit?: number }): Promise<{
    count: number;
    alerts: PacingAlert[];
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.severity) queryParams.append('severity', params.severity);
      if (params?.limit) queryParams.append('limit', params.limit.toString());

      const response = await fetch(
        `${API_BASE_URL}/budget-pacing/alerts?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch pacing alerts');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching pacing alerts:', error);
      throw error;
    }
  }

  async getCampaignPacing(campaignId: string): Promise<PacingCampaign> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-pacing/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign pacing');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign pacing:', error);
      throw error;
    }
  }

  async getCampaignRecommendation(campaignId: string): Promise<{
    suggestedDailyBudget: number;
    suggestedAction: string;
    reason: string;
  }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-pacing/${campaignId}/recommendation`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch recommendation');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching recommendation:', error);
      throw error;
    }
  }

  // ==================== BUDGET ALERTS ====================

  async getBudgetOverview(): Promise<BudgetOverview> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch budget overview');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching budget overview:', error);
      throw error;
    }
  }

  async getCampaignBudgets(): Promise<CampaignBudgetStatus[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/campaigns`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign budgets');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign budgets:', error);
      throw error;
    }
  }

  async getCampaignBudgetStatus(campaignId: string): Promise<CampaignBudgetStatus> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/campaign/${campaignId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch campaign budget status');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching campaign budget status:', error);
      throw error;
    }
  }

  async triggerBudgetCheck(): Promise<{ alertsTriggered: number; alerts: any[] }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/check`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to trigger budget check');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error triggering budget check:', error);
      throw error;
    }
  }

  async updateCampaignBudget(campaignId: string, budget: {
    daily?: number;
    lifetime?: number;
    currency?: string;
  }): Promise<any> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/campaign/${campaignId}/budget`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(budget)
        }
      );

      if (!response.ok) throw new Error('Failed to update campaign budget');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating campaign budget:', error);
      throw error;
    }
  }

  async resetAlerts(campaignId?: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/reset`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ campaignId })
        }
      );

      if (!response.ok) throw new Error('Failed to reset alerts');
    } catch (error) {
      console.error('Error resetting alerts:', error);
      throw error;
    }
  }

  async getThresholds(): Promise<BudgetThresholds> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/thresholds`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch thresholds');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching thresholds:', error);
      throw error;
    }
  }

  async updateThresholds(thresholds: BudgetThresholds): Promise<BudgetThresholds> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/thresholds`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(thresholds)
        }
      );

      if (!response.ok) throw new Error('Failed to update thresholds');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating thresholds:', error);
      throw error;
    }
  }

  async getSpendingHistory(days: number = 30): Promise<SpendingHistory> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/spending-history?days=${days}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch spending history');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching spending history:', error);
      throw error;
    }
  }

  async getRecommendations(): Promise<BudgetRecommendation[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/budget-alerts/recommendations`,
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
}

export const budgetService = BudgetService.getInstance();
export default budgetService;
