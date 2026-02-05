/**
 * useAdBudgetSync Hook
 *
 * Syncs ad campaign spend data to the Financial section as expenses.
 * Creates actual expense records for ad spend tracking and profitability analysis.
 *
 * Bridges Ad Campaigns and Financial sections.
 */

import { useCallback, useState, useEffect } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface AdCampaignBudget {
  campaignId: string;
  campaignName: string;
  platform: string;
  budgetType: 'daily' | 'lifetime' | 'monthly';
  budgetAmount: number;
  currency: string;
  spent: number;
  remaining: number;
  startDate: string;
  endDate?: string;
  status: 'active' | 'paused' | 'completed' | 'draft';
}

export interface BudgetSyncResult {
  success: boolean;
  syncedCount?: number;
  totalSpend?: number;
  expenseIds?: string[];
  error?: string;
}

export interface BudgetSummary {
  totalBudget: number;
  totalSpent: number;
  totalRemaining: number;
  activeCampaigns: number;
  byPlatform: Record<string, { budget: number; spent: number }>;
  currency: string;
}

export interface ExpenseCategory {
  _id: string;
  name: string;
  type: string;
}

export const useAdBudgetSync = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [loading, setLoading] = useState(false);
  const [campaigns, setCampaigns] = useState<AdCampaignBudget[]>([]);
  const [advertisingCategoryId, setAdvertisingCategoryId] = useState<string | null>(null);

  /**
   * Get or create advertising expense category
   */
  const getAdvertisingCategory = useCallback(async (): Promise<string | null> => {
    try {
      const token = getAuthToken();

      // Fetch existing categories
      const response = await fetch('/api/expenses/categories', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        console.error('Failed to fetch expense categories');
        return null;
      }

      const data = await response.json();
      const categories = data.data || data.categories || data || [];

      // Find advertising/marketing category
      const advertisingCategory = categories.find(
        (cat: ExpenseCategory) =>
          cat.name.toLowerCase().includes('advertising') ||
          cat.name.toLowerCase().includes('marketing') ||
          cat.name.toLowerCase().includes('ads')
      );

      if (advertisingCategory) {
        return advertisingCategory._id;
      }

      // If no category found, use the first expense category or return null
      // The expense categories should be created via the admin interface
      if (categories.length > 0) {
        // Use "Marketing" or first available category
        const marketingCat = categories.find(
          (cat: ExpenseCategory) => cat.type === 'expense'
        );
        return marketingCat?._id || categories[0]._id;
      }

      return null;
    } catch (error) {
      console.error('Error fetching expense categories:', error);
      return null;
    }
  }, []);

  /**
   * Load campaigns from ad campaign API
   */
  const loadCampaigns = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const token = getAuthToken();

      const response = await fetch('/api/campaigns', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        const campaignData = data.data || data.campaigns || data || [];

        // Transform to budget format
        const budgets: AdCampaignBudget[] = campaignData.map((c: any) => {
          // Handle budget which can be an object {daily, lifetime, currency} or a number
          let budgetAmount = 0;
          let budgetType: 'daily' | 'lifetime' | 'monthly' = 'daily';
          let currency = selectedClient?.business?.currency || 'USD';

          if (typeof c.budget === 'object' && c.budget !== null) {
            budgetAmount = c.budget.daily || c.budget.lifetime || 0;
            budgetType = c.budget.lifetime ? 'lifetime' : 'daily';
            currency = c.budget.currency || currency;
          } else if (typeof c.budget === 'number') {
            budgetAmount = c.budget;
          } else if (c.budget_amount) {
            budgetAmount = c.budget_amount;
          }

          const spent = c.spent || c.total_spent || c.metrics?.spend || 0;

          return {
            campaignId: c.id || c._id,
            campaignName: c.name || c.title,
            platform: c.platform || 'other',
            budgetType,
            budgetAmount,
            currency,
            spent,
            remaining: Math.max(0, budgetAmount - spent),
            startDate: c.start_date || c.startDate || c.schedule?.start_date || new Date().toISOString(),
            endDate: c.end_date || c.endDate || c.schedule?.end_date,
            status: c.status || 'active',
          };
        });

        setCampaigns(budgets);
      }

      // Also load the advertising category
      const catId = await getAdvertisingCategory();
      setAdvertisingCategoryId(catId);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedClient?.business?.currency, getAdvertisingCategory]);

  // Load data on mount
  useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  /**
   * Get budget summary
   */
  const getBudgetSummary = useCallback((): BudgetSummary => {
    const activeCampaigns = campaigns.filter((c) => c.status === 'active');

    const byPlatform: Record<string, { budget: number; spent: number }> = {};
    activeCampaigns.forEach((c) => {
      if (!byPlatform[c.platform]) {
        byPlatform[c.platform] = { budget: 0, spent: 0 };
      }
      byPlatform[c.platform].budget += c.budgetAmount;
      byPlatform[c.platform].spent += c.spent;
    });

    return {
      totalBudget: activeCampaigns.reduce((sum, c) => sum + c.budgetAmount, 0),
      totalSpent: activeCampaigns.reduce((sum, c) => sum + c.spent, 0),
      totalRemaining: activeCampaigns.reduce((sum, c) => sum + c.remaining, 0),
      activeCampaigns: activeCampaigns.length,
      byPlatform,
      currency: selectedClient?.business?.currency || 'USD',
    };
  }, [campaigns, selectedClient?.business?.currency]);

  /**
   * Sync campaign spend to Financial as actual expense records
   */
  const syncBudgetsToFinancial = useCallback(
    async (campaignIds?: string[]): Promise<BudgetSyncResult> => {
      setLoading(true);

      try {
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        // Get campaigns to sync
        const toSync = campaignIds
          ? campaigns.filter((c) => campaignIds.includes(c.campaignId))
          : campaigns.filter((c) => c.status === 'active' && c.spent > 0);

        if (toSync.length === 0) {
          return { success: false, error: 'No campaigns with spend to sync' };
        }

        // Get advertising category if not already loaded
        let categoryId = advertisingCategoryId;
        if (!categoryId) {
          categoryId = await getAdvertisingCategory();
          if (!categoryId) {
            return {
              success: false,
              error: 'No expense category available. Please create an "Advertising" expense category first.',
            };
          }
          setAdvertisingCategoryId(categoryId);
        }

        const token = getAuthToken();
        let syncedCount = 0;
        let totalSpend = 0;
        const expenseIds: string[] = [];

        for (const campaign of toSync) {
          if (campaign.spent <= 0) continue;

          try {
            const response = await fetch('/api/expenses', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                category_id: categoryId,
                description: `Ad Spend: ${campaign.campaignName} (${campaign.platform})`,
                amount: campaign.spent,
                expense_date: new Date().toISOString(),
                vendor: campaign.platform,
                payment_method: 'credit_card',
                tax_deductible: true,
                billable: false,
                notes: `Campaign ID: ${campaign.campaignId}, Budget Type: ${campaign.budgetType}, Total Budget: ${campaign.budgetAmount}`,
                tags: ['ad-spend', campaign.platform.toLowerCase(), 'auto-synced'],
              }),
            });

            if (response.ok) {
              const data = await response.json();
              syncedCount++;
              totalSpend += campaign.spent;
              if (data.data?._id) {
                expenseIds.push(data.data._id);
              }
            } else {
              console.error(`Failed to create expense for campaign ${campaign.campaignId}`);
            }
          } catch (err) {
            console.error(`Error syncing campaign ${campaign.campaignId}:`, err);
          }
        }

        if (syncedCount === 0) {
          return { success: false, error: 'Failed to create any expense records' };
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'DollarSign',
          message: `Ad spend synced to Financial`,
          details: `${userName} recorded ${syncedCount} ad spend expenses - Total: ${totalSpend.toLocaleString()} ${selectedClient?.business?.currency || 'USD'}`,
          sectionId: 'financial',
        });

        return {
          success: true,
          syncedCount,
          totalSpend,
          expenseIds,
        };
      } catch (error: any) {
        console.error('Error syncing budgets:', error);
        return {
          success: false,
          error: error.message || 'Failed to sync budgets',
        };
      } finally {
        setLoading(false);
      }
    },
    [campaigns, selectedClient, authUser, addActivity, advertisingCategoryId, getAdvertisingCategory]
  );

  /**
   * Get campaigns with budget alerts (over 80% spent)
   */
  const getCampaignsWithAlerts = useCallback((): AdCampaignBudget[] => {
    return campaigns.filter((c) => {
      const percentSpent = c.budgetAmount > 0 ? (c.spent / c.budgetAmount) * 100 : 0;
      return percentSpent >= 80 && c.status === 'active';
    });
  }, [campaigns]);

  /**
   * Calculate ROI (if revenue data available)
   */
  const calculateROI = useCallback(
    (revenue: number): { roi: number; roas: number } => {
      const summary = getBudgetSummary();
      const totalSpent = summary.totalSpent;

      if (totalSpent === 0) {
        return { roi: 0, roas: 0 };
      }

      const roi = ((revenue - totalSpent) / totalSpent) * 100;
      const roas = revenue / totalSpent;

      return {
        roi: Math.round(roi * 100) / 100,
        roas: Math.round(roas * 100) / 100,
      };
    },
    [getBudgetSummary]
  );

  /**
   * Check if sync is available
   */
  const canSync = useCallback((): { allowed: boolean; reason?: string } => {
    if (!authUser) {
      return { allowed: false, reason: 'Please log in to sync budgets' };
    }

    const campaignsWithSpend = campaigns.filter((c) => c.spent > 0 && c.status === 'active');
    if (campaignsWithSpend.length === 0) {
      return { allowed: false, reason: 'No active campaigns with spend to sync' };
    }

    return { allowed: true };
  }, [authUser, campaigns]);

  return {
    // State
    campaigns,
    loading,

    // Data
    getBudgetSummary,
    getCampaignsWithAlerts,
    calculateROI,
    canSync,

    // Actions
    loadCampaigns,
    syncBudgetsToFinancial,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
    currency: selectedClient?.business?.currency || 'USD',
  };
};

export default useAdBudgetSync;
