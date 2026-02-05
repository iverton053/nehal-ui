// Enterprise Ad Platform Integration Service
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';
import _ from 'lodash';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

// Types for ad campaigns
export interface AdCampaign {
  id: string;
  name: string;
  platform: AdPlatform;
  status: CampaignStatus;
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  cpc: number;
  cpm: number;
  roas: number;
  createdAt: Date;
  updatedAt: Date;
  targeting: AdTargeting;
  creatives: AdCreative[];
  optimization: OptimizationSettings;
}

export type AdPlatform = 
  | 'google_ads' 
  | 'facebook_ads' 
  | 'instagram_ads' 
  | 'linkedin_ads' 
  | 'pinterest_ads' 
  | 'snapchat_ads';

export type CampaignStatus = 'active' | 'paused' | 'completed' | 'draft' | 'reviewing';

export interface AdTargeting {
  demographics: {
    age_range: [number, number];
    gender: string[];
    locations: string[];
    languages: string[];
  };
  interests: string[];
  behaviors: string[];
  custom_audiences: string[];
  lookalike_audiences: string[];
  keywords: string[];
  placements: string[];
}

export interface AdCreative {
  id: string;
  type: 'image' | 'video' | 'carousel' | 'text';
  headline: string;
  description: string;
  cta_text: string;
  media_url?: string;
  performance: {
    impressions: number;
    clicks: number;
    conversions: number;
    ctr: number;
  };
}

export interface OptimizationSettings {
  auto_bidding: boolean;
  bid_strategy: string;
  budget_optimization: boolean;
  creative_rotation: boolean;
  audience_expansion: boolean;
  performance_thresholds: {
    min_ctr: number;
    max_cpc: number;
    min_roas: number;
  };
}

export interface CampaignPerformance {
  date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  revenue: number;
}

export interface AdAccount {
  platform: AdPlatform;
  account_id: string;
  access_token: string;
  refresh_token?: string;
  account_name: string;
  currency: string;
  timezone: string;
  is_active: boolean;
}

class AdPlatformService {
  private API_URL = API_BASE_URL;

  // Helper to get auth headers for this service
  private getServiceAuthHeaders() {
    const token = getAuthToken();
    return {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    };
  }

  private apiEndpoints = {
    google_ads: 'https://googleads.googleapis.com/v16',
    facebook_ads: 'https://graph.facebook.com/v18.0',
    linkedin_ads: 'https://api.linkedin.com/v2',
    pinterest_ads: 'https://api.pinterest.com/v5',
    snapchat_ads: 'https://adsapi.snapchat.com/v1'
  };

  // Create campaign via backend API
  async createCampaignViaAPI(campaignData: any): Promise<AdCampaign> {
    try {
      const response = await axios.post(
        `${this.API_URL}/api/campaigns`,
        campaignData,
        { headers: this.getServiceAuthHeaders() }
      );

      const data = response.data.data || response.data;
      return this.mapBackendToAdCampaign(data);
    } catch (error: any) {
      console.error('Campaign creation failed:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to create campaign');
    }
  }

  // Google Ads Integration - delegates to backend
  async createGoogleAdsCampaign(account: AdAccount, campaignData: Partial<AdCampaign>): Promise<AdCampaign> {
    return this.createCampaignViaAPI({
      name: campaignData.name,
      platform: 'google_ads',
      objective: 'conversions',
      accountId: account.account_id,
      budget: {
        daily: campaignData.budget || 100,
        currency: account.currency || 'USD'
      },
      targeting: campaignData.targeting || {
        locations: ['United States'],
        demographics: { age_min: 18, age_max: 65 }
      },
      schedule: {
        start_date: new Date(),
        time_zone: account.timezone || 'UTC'
      },
      bidding: {
        strategy: 'target_cpa',
        target_cpa: 5.00
      }
    });
  }

  // Facebook/Meta Ads Integration - delegates to backend
  async createFacebookAdsCampaign(account: AdAccount, campaignData: Partial<AdCampaign>): Promise<AdCampaign> {
    return this.createCampaignViaAPI({
      name: campaignData.name,
      platform: 'facebook_ads',
      objective: 'conversions',
      accountId: account.account_id,
      budget: {
        daily: campaignData.budget || 100,
        currency: account.currency || 'USD'
      },
      targeting: campaignData.targeting || {
        locations: ['United States'],
        demographics: { age_min: 18, age_max: 65 }
      },
      schedule: {
        start_date: new Date(),
        time_zone: account.timezone || 'UTC'
      },
      bidding: {
        strategy: 'maximize_conversions'
      }
    });
  }

  // LinkedIn Ads Integration - delegates to backend
  async createLinkedInAdsCampaign(account: AdAccount, campaignData: Partial<AdCampaign>): Promise<AdCampaign> {
    return this.createCampaignViaAPI({
      name: campaignData.name,
      platform: 'linkedin_ads',
      objective: 'leads',
      accountId: account.account_id,
      budget: {
        daily: campaignData.budget || 100,
        currency: account.currency || 'USD'
      },
      targeting: campaignData.targeting || {
        locations: ['United States'],
        demographics: { age_min: 25, age_max: 55 }
      },
      schedule: {
        start_date: new Date(),
        time_zone: account.timezone || 'UTC'
      },
      bidding: {
        strategy: 'manual_cpc',
        amount: 2.00
      }
    });
  }

  // Ad Account Management via Backend API
  async getAdAccounts(): Promise<AdAccount[]> {
    try {
      const response = await axios.get(
        `${this.API_URL}/api/ad-accounts`,
        { headers: this.getServiceAuthHeaders() }
      );
      return (response.data.data || []).map((acc: any) => ({
        platform: acc.platform,
        account_id: acc.account_id,
        access_token: '',
        account_name: acc.account_name,
        currency: acc.account_info?.currency || 'USD',
        timezone: acc.account_info?.timezone || 'UTC',
        is_active: acc.connection_status?.is_connected || false
      }));
    } catch (error: any) {
      console.error('Failed to fetch ad accounts:', error.message);
      return [];
    }
  }

  async connectAdAccount(platform: AdPlatform, credentials: any): Promise<AdAccount> {
    try {
      const response = await axios.post(
        `${this.API_URL}/api/ad-accounts`,
        {
          platform,
          account_id: credentials.account_id,
          account_name: credentials.account_name || `${platform} Account`,
          credentials: {
            access_token: credentials.access_token,
            refresh_token: credentials.refresh_token,
            client_id: credentials.client_id,
            client_secret: credentials.client_secret,
            developer_token: credentials.developer_token
          },
          account_info: {
            currency: credentials.currency || 'USD',
            timezone: credentials.timezone || 'UTC'
          }
        },
        { headers: this.getServiceAuthHeaders() }
      );
      const data = response.data.data;
      return {
        platform: data.platform,
        account_id: data.account_id,
        access_token: '',
        account_name: data.account_name,
        currency: data.account_info?.currency || 'USD',
        timezone: data.account_info?.timezone || 'UTC',
        is_active: true
      };
    } catch (error: any) {
      console.error('Failed to connect ad account:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to connect ad account');
    }
  }

  async disconnectAdAccount(accountId: string): Promise<void> {
    try {
      await axios.delete(
        `${this.API_URL}/api/ad-accounts/${accountId}`,
        { headers: this.getServiceAuthHeaders() }
      );
    } catch (error: any) {
      console.error('Failed to disconnect ad account:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to disconnect ad account');
    }
  }

  async testAccountConnection(accountId: string): Promise<boolean> {
    try {
      const response = await axios.post(
        `${this.API_URL}/api/ad-accounts/${accountId}/test-connection`,
        {},
        { headers: this.getServiceAuthHeaders() }
      );
      return response.data.data?.is_connected || false;
    } catch (error: any) {
      console.error('Failed to test account connection:', error.message);
      return false;
    }
  }

  // Get all campaigns from backend
  async getCampaigns(): Promise<AdCampaign[]> {
    try {
      const response = await axios.get(
        `${this.API_URL}/api/campaigns`,
        { headers: this.getServiceAuthHeaders() }
      );
      return (response.data.data || []).map((c: any) => this.mapBackendToAdCampaign(c));
    } catch (error: any) {
      console.error('Failed to fetch campaigns:', error.message);
      return [];
    }
  }

  // Update campaign via backend
  async updateCampaignViaAPI(campaignId: string, updates: Partial<AdCampaign>): Promise<AdCampaign> {
    try {
      const response = await axios.put(
        `${this.API_URL}/api/campaigns/${campaignId}`,
        {
          name: updates.name,
          status: updates.status,
          budget: updates.budget ? { daily: updates.budget } : undefined,
          targeting: updates.targeting ? {
            locations: updates.targeting.demographics.locations,
            demographics: {
              age_min: updates.targeting.demographics.age_range[0],
              age_max: updates.targeting.demographics.age_range[1],
              genders: updates.targeting.demographics.gender
            },
            interests: updates.targeting.interests,
            behaviors: updates.targeting.behaviors
          } : undefined
        },
        { headers: this.getServiceAuthHeaders() }
      );
      return this.mapBackendToAdCampaign(response.data.data);
    } catch (error: any) {
      console.error('Failed to update campaign:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to update campaign');
    }
  }

  // Delete campaign via backend
  async deleteCampaignViaAPI(campaignId: string): Promise<void> {
    try {
      await axios.delete(
        `${this.API_URL}/api/campaigns/${campaignId}`,
        { headers: this.getServiceAuthHeaders() }
      );
    } catch (error: any) {
      console.error('Failed to delete campaign:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to delete campaign');
    }
  }

  // Pause campaign via backend
  async pauseCampaignViaAPI(campaignId: string): Promise<void> {
    try {
      await axios.patch(
        `${this.API_URL}/api/campaigns/${campaignId}/status`,
        { status: 'paused' },
        { headers: this.getServiceAuthHeaders() }
      );
    } catch (error: any) {
      console.error('Failed to pause campaign:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to pause campaign');
    }
  }

  // Resume campaign via backend
  async resumeCampaignViaAPI(campaignId: string): Promise<void> {
    try {
      await axios.patch(
        `${this.API_URL}/api/campaigns/${campaignId}/status`,
        { status: 'active' },
        { headers: this.getServiceAuthHeaders() }
      );
    } catch (error: any) {
      console.error('Failed to resume campaign:', error.message);
      throw new Error(error.response?.data?.error || 'Failed to resume campaign');
    }
  }

  // Get campaign analytics
  async getCampaignAnalytics(campaignId: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.API_URL}/api/campaigns/${campaignId}/analytics`,
        { headers: this.getServiceAuthHeaders() }
      );
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to fetch campaign analytics:', error.message);
      return null;
    }
  }

  // Get campaign performance summary
  async getCampaignSummary(): Promise<any> {
    try {
      const response = await axios.get(
        `${this.API_URL}/api/campaigns/summary`,
        { headers: this.getServiceAuthHeaders() }
      );
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to fetch campaign summary:', error.message);
      return null;
    }
  }

  // Refresh campaign metrics
  async refreshCampaignMetrics(campaignId?: string): Promise<void> {
    try {
      const endpoint = campaignId
        ? `${this.API_URL}/api/campaigns/${campaignId}/refresh-metrics`
        : `${this.API_URL}/api/campaigns/refresh-all-metrics`;

      await axios.post(endpoint, {}, { headers: this.getServiceAuthHeaders() });
    } catch (error: any) {
      console.error('Failed to refresh metrics:', error.message);
    }
  }

  // Get optimization recommendations
  async getOptimizationRecommendations(campaignId: string): Promise<any> {
    try {
      const response = await axios.post(
        `${this.API_URL}/api/campaigns/${campaignId}/optimize`,
        {},
        { headers: this.getServiceAuthHeaders() }
      );
      return response.data.data;
    } catch (error: any) {
      console.error('Failed to get optimization recommendations:', error.message);
      return { recommendations: [], applied: [] };
    }
  }

  // Map backend campaign data to AdCampaign interface
  private mapBackendToAdCampaign(data: any): AdCampaign {
    return {
      id: data.id || data._id,
      name: data.name,
      platform: data.platform,
      status: this.mapStatus(data.status, data.platform),
      budget: data.budget?.daily || 0,
      spend: data.metrics?.spend || 0,
      impressions: data.metrics?.impressions || 0,
      clicks: data.metrics?.clicks || 0,
      conversions: data.metrics?.conversions || 0,
      ctr: data.metrics?.ctr || 0,
      cpc: data.metrics?.cpc || 0,
      cpm: data.metrics?.cpm || 0,
      roas: data.metrics?.roas || 0,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
      targeting: {
        demographics: {
          age_range: [data.targeting?.demographics?.age_min || 18, data.targeting?.demographics?.age_max || 65],
          gender: data.targeting?.demographics?.genders || ['male', 'female'],
          locations: data.targeting?.locations || [],
          languages: ['English']
        },
        interests: data.targeting?.interests || [],
        behaviors: data.targeting?.behaviors || [],
        custom_audiences: data.targeting?.custom_audiences || [],
        lookalike_audiences: data.targeting?.lookalike_audiences || [],
        keywords: data.targeting?.keywords || [],
        placements: ['automatic']
      },
      creatives: [],
      optimization: {
        auto_bidding: data.automation?.enabled || false,
        bid_strategy: data.bidding?.strategy || 'manual_cpc',
        budget_optimization: true,
        creative_rotation: true,
        audience_expansion: false,
        performance_thresholds: {
          min_ctr: 1.0,
          max_cpc: 5.0,
          min_roas: 200
        }
      }
    };
  }


  // Campaign Performance Analytics
  async getCampaignPerformance(
    platform: AdPlatform,
    campaignId: string,
    dateRange: { start: Date; end: Date }
  ): Promise<CampaignPerformance[]> {
    try {
      const API_URL = '';
      const token = getAuthToken();
      const response = await axios.get(`${API_URL}/api/campaigns/${campaignId}/performance`, {
        params: {
          platform,
          startDate: dateRange.start.toISOString(),
          endDate: dateRange.end.toISOString()
        },
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Failed to fetch campaign performance:', error);
      throw new Error('Failed to fetch campaign performance data');
    }
  }

  // Cross-Platform Campaign Management
  async createMultiPlatformCampaign(
    platforms: AdPlatform[], 
    accounts: AdAccount[], 
    campaignData: Partial<AdCampaign>
  ): Promise<AdCampaign[]> {
    const campaigns: AdCampaign[] = [];
    
    for (const platform of platforms) {
      const account = accounts.find(acc => acc.platform === platform);
      if (!account) continue;

      try {
        let campaign: AdCampaign;
        
        switch (platform) {
          case 'google_ads':
            campaign = await this.createGoogleAdsCampaign(account, campaignData);
            break;
          case 'facebook_ads':
            campaign = await this.createFacebookAdsCampaign(account, campaignData);
            break;
          case 'linkedin_ads':
            campaign = await this.createLinkedInAdsCampaign(account, campaignData);
            break;
          default:
            continue;
        }
        
        campaigns.push(campaign);
      } catch (error) {
        console.error(`Failed to create campaign on ${platform}:`, error);
      }
    }
    
    return campaigns;
  }

  // Campaign Optimization
  async optimizeCampaign(campaign: AdCampaign): Promise<AdCampaign> {
    try {
      const performance = await this.getCampaignPerformance(
        campaign.platform, 
        campaign.id, 
        { start: moment().subtract(7, 'days').toDate(), end: new Date() }
      );

      const optimizations = this.calculateOptimizations(campaign, performance);
      
      // Apply optimizations
      const optimizedCampaign = {
        ...campaign,
        ...optimizations,
        updatedAt: new Date()
      };

      return optimizedCampaign;
    } catch (error) {
      console.error('Campaign optimization failed:', error);
      return campaign;
    }
  }

  // Audience Analysis and Expansion
  async expandAudience(campaign: AdCampaign): Promise<AdTargeting> {
    try {
      const currentTargeting = campaign.targeting;
      
      // AI-powered audience expansion simulation
      const expandedTargeting: AdTargeting = {
        ...currentTargeting,
        interests: [
          ...currentTargeting.interests,
          'digital marketing', 'business growth', 'technology adoption'
        ],
        behaviors: [
          ...currentTargeting.behaviors,
          'frequent_online_shoppers', 'tech_early_adopters'
        ],
        lookalike_audiences: [
          ...currentTargeting.lookalike_audiences,
          'existing_customers_lookalike_1%',
          'high_value_customers_lookalike_2%'
        ]
      };

      return expandedTargeting;
    } catch (error) {
      console.error('Audience expansion failed:', error);
      return campaign.targeting;
    }
  }

  // Real-time Budget Optimization
  async optimizeBudgetAllocation(campaigns: AdCampaign[]): Promise<{ [campaignId: string]: number }> {
    try {
      const budgetAllocations: { [campaignId: string]: number } = {};
      
      // Calculate performance scores
      const performanceScores = campaigns.map(campaign => ({
        id: campaign.id,
        score: this.calculatePerformanceScore(campaign),
        currentBudget: campaign.budget
      }));

      // Sort by performance score
      performanceScores.sort((a, b) => b.score - a.score);
      
      // Reallocate budget based on performance
      const totalBudget = campaigns.reduce((sum, c) => sum + c.budget, 0);
      const topPerformers = performanceScores.slice(0, Math.ceil(campaigns.length * 0.6));
      const topPerformerBudget = totalBudget * 0.8;
      const remainingBudget = totalBudget * 0.2;
      
      // Allocate 80% budget to top performers
      topPerformers.forEach((performer, index) => {
        const allocation = topPerformerBudget * (performer.score / topPerformers.reduce((sum, p) => sum + p.score, 0));
        budgetAllocations[performer.id] = Math.round(allocation);
      });
      
      // Allocate remaining 20% to others
      const others = performanceScores.slice(Math.ceil(campaigns.length * 0.6));
      others.forEach(performer => {
        const allocation = remainingBudget / others.length;
        budgetAllocations[performer.id] = Math.round(allocation);
      });

      return budgetAllocations;
    } catch (error) {
      console.error('Budget optimization failed:', error);
      return {};
    }
  }

  // A/B Testing Management
  async createABTest(campaign: AdCampaign, variations: AdCreative[]): Promise<string> {
    try {
      const testId = uuidv4();
      
      // Create test configuration
      const abTest = {
        id: testId,
        campaign_id: campaign.id,
        variations: variations,
        test_duration_days: 14,
        traffic_split: variations.map(() => 100 / variations.length),
        status: 'running',
        created_at: new Date()
      };

      // Simulate saving A/B test configuration
      console.log('A/B Test created:', abTest);
      
      return testId;
    } catch (error) {
      console.error('A/B test creation failed:', error);
      throw new Error('Failed to create A/B test');
    }
  }

  // Helper Methods
  private mapStatus(status: string, platform: AdPlatform): CampaignStatus {
    const statusMap: { [key: string]: CampaignStatus } = {
      'ENABLED': 'active',
      'PAUSED': 'paused',
      'ACTIVE': 'active',
      'DRAFT': 'draft',
      'DISABLE': 'paused'
    };
    
    return statusMap[status] || 'draft';
  }

  private extractBudget(response: any): number {
    if (response.campaign_budget?.amount_micros) {
      return response.campaign_budget.amount_micros / 1000000;
    }
    if (response.daily_budget) {
      return response.daily_budget / 100;
    }
    if (response.budget) {
      return response.budget / 100;
    }
    return 0;
  }

  private createDefaultTargeting(): AdTargeting {
    return {
      demographics: {
        age_range: [18, 65],
        gender: ['male', 'female'],
        locations: ['United States'],
        languages: ['English']
      },
      interests: [],
      behaviors: [],
      custom_audiences: [],
      lookalike_audiences: [],
      keywords: [],
      placements: ['automatic']
    };
  }

  private createDefaultOptimization(): OptimizationSettings {
    return {
      auto_bidding: true,
      bid_strategy: 'target_cpa',
      budget_optimization: true,
      creative_rotation: true,
      audience_expansion: true,
      performance_thresholds: {
        min_ctr: 1.0,
        max_cpc: 5.0,
        min_roas: 200
      }
    };
  }

  private calculateOptimizations(campaign: AdCampaign, performance: CampaignPerformance[]): Partial<AdCampaign> {
    const avgPerformance = this.calculateAveragePerformance(performance);
    const optimizations: Partial<AdCampaign> = {};
    
    // Optimize based on performance metrics
    if (avgPerformance.ctr < campaign.optimization.performance_thresholds.min_ctr) {
      // Suggest creative refresh or audience adjustment
      optimizations.status = 'paused'; // Pause for review
    }
    
    if (avgPerformance.cpc > campaign.optimization.performance_thresholds.max_cpc) {
      // Reduce bid or improve targeting
      optimizations.budget = campaign.budget * 0.8; // Reduce budget by 20%
    }
    
    return optimizations;
  }

  private calculateAveragePerformance(performance: CampaignPerformance[]): any {
    if (performance.length === 0) return { ctr: 0, cpc: 0, roas: 0 };
    
    const totals = performance.reduce((acc, day) => ({
      impressions: acc.impressions + day.impressions,
      clicks: acc.clicks + day.clicks,
      spend: acc.spend + day.spend,
      revenue: acc.revenue + day.revenue
    }), { impressions: 0, clicks: 0, spend: 0, revenue: 0 });
    
    return {
      ctr: (totals.clicks / totals.impressions) * 100,
      cpc: totals.spend / totals.clicks,
      roas: (totals.revenue / totals.spend) * 100
    };
  }

  private calculatePerformanceScore(campaign: AdCampaign): number {
    // Weighted performance score calculation
    const ctrScore = Math.min(campaign.ctr / 3, 1) * 30; // Max 30 points for CTR
    const roasScore = Math.min(campaign.roas / 400, 1) * 40; // Max 40 points for ROAS
    const conversionScore = Math.min(campaign.conversions / 100, 1) * 30; // Max 30 points for conversions
    
    return ctrScore + roasScore + conversionScore;
  }
}

export const adPlatformService = new AdPlatformService();
export default AdPlatformService;