/**
 * N8N Service
 * Integrates with n8n workflows via backend API (avoids CORS issues)
 * Frontend → Backend API → n8n webhooks
 */

import { N8N_CONFIG } from '../config/integrations';
import { getAuthToken } from '../utils/authStorage';

// Use relative URLs to work with nginx proxy
const API_BASE_URL = '';

export interface PerformanceAnalyticsResult {
  target_url: string;
  mobile_performance: {
    performance_score: number;
    accessibility_score: number;
    best_practices_score: number;
    seo_score: number;
    first_contentful_paint: number;
    speed_index: number;
    largest_contentful_paint: number;
    time_to_interactive: number;
    total_blocking_time: number;
    cumulative_layout_shift: number;
  };
  desktop_performance: {
    performance_score: number;
    accessibility_score: number;
    best_practices_score: number;
    seo_score: number;
    first_contentful_paint: number;
    speed_index: number;
    largest_contentful_paint: number;
    time_to_interactive: number;
    total_blocking_time: number;
    cumulative_layout_shift: number;
  };
  serp_analysis?: {
    organic_results: any[];
    related_searches: any[];
    position: number;
  };
  timestamp: string;
}

export interface AIRecommendationsResult {
  request_details: {
    business_domain: string;
    analysis_type: string;
    focus_areas: string[];
    current_metrics: any;
    timestamp: string;
  };
  recommendations: Array<{
    id: number;
    title: string;
    description: string;
    category: string;
    priority: string;
    implementation_steps: string[];
    expected_outcome: string;
    timeline_weeks: number;
    roi_estimate: string;
    difficulty: string;
    resources_required: string;
    success_metrics: string[];
    risk_level: string;
  }>;
  strategic_insights: {
    current_position: string;
    key_strengths: string[];
    critical_gaps: string[];
    competitive_advantages: string[];
  };
  market_insights: Array<{
    id: number;
    type: string;
    title: string;
    description: string;
    impact_level: string;
    time_horizon: string;
    action_required: string;
    confidence_level: string;
  }>;
  content_strategy: Array<{
    id: number;
    content_type: string;
    title: string;
    description: string;
    target_keywords: string[];
    target_audience: string;
    content_objectives: string[];
    estimated_traffic_boost: string;
    difficulty: string;
    priority: string;
  }>;
  ai_insights: {
    total_recommendations: number;
    high_priority_items: number;
    avg_implementation_time: string;
    confidence_score: number;
  };
  alerts: Array<{
    type: string;
    message: string;
    severity: string;
    timestamp: string;
  }>;
}

class N8NService {
  /**
   * Get auth token for API calls
   */
  private getAuthTokenValue(): string | null {
    return getAuthToken();
  }

  /**
   * Generic method to call backend API (which proxies to n8n)
   */
  private async callBackendAPI<T = any>(
    endpoint: string,
    payload: Record<string, any>
  ): Promise<{ success: boolean; data?: T; error?: string }> {
    try {
      const token = this.getAuthTokenValue();

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        return { success: false, error: result.error || result.message || 'API call failed' };
      }

      return { success: true, data: result.data || result };
    } catch (error: any) {
      console.error(`API ${endpoint} error:`, error);
      return { success: false, error: error.message || 'API call failed' };
    }
  }

  // ==================== ANALYTICS ====================

  /**
   * Call performance analytics workflow
   */
  async runPerformanceAnalytics(targetUrl: string): Promise<{
    success: boolean;
    data?: PerformanceAnalyticsResult;
    error?: string;
  }> {
    return this.callBackendAPI('/api/analytics-workflows/performance', { target_url: targetUrl });
  }

  /**
   * Get AI business recommendations
   */
  async getAIRecommendations(params: {
    businessDomain: string;
    analysisType: 'quick' | 'comprehensive' | 'focused';
    currentData: Record<string, any>;
    focusAreas: string;
  }): Promise<{ success: boolean; data?: AIRecommendationsResult; error?: string }> {
    return this.callBackendAPI('/api/analytics-workflows/ai-recommendations', {
      business_domain: params.businessDomain,
      analysis_type: params.analysisType,
      current_data: params.currentData,
      focus_areas: params.focusAreas,
    });
  }

  /**
   * Analyze competitor tech stack
   */
  async analyzeCompetitorTechStack(websiteUrl: string): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/analytics-workflows/tech-stack', { website_url: websiteUrl });
  }

  /**
   * Run competitor monitoring
   */
  async runCompetitorMonitoring(params: { competitors: string[]; metrics: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/analytics-workflows/competitor-monitoring', params);
  }

  /**
   * Get market trend analysis
   */
  async getMarketTrends(params: { industry: string; region?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/analytics-workflows/market-trends', params);
  }

  // ==================== CONTENT GENERATION ====================

  /**
   * Generate ad copy
   */
  async generateAdCopy(params: { product: string; audience: string; platform: string; tone?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/content-generation/ad-copy', params);
  }

  /**
   * Generate AI script
   */
  async generateScript(params: { topic: string; duration: number; style: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/content-generation/script', params);
  }

  /**
   * Generate blog post
   */
  async generateBlogPost(params: { topic: string; keywords: string[]; length: 'short' | 'medium' | 'long' }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/content-generation/blog-post', params);
  }

  /**
   * Repurpose content
   */
  async repurposeContent(params: { content: string; targetFormat: string; platform?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/content-generation/repurpose', params);
  }

  /**
   * Generate landing page copy
   */
  async generateLandingPageCopy(params: { product: string; audience: string; goal: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/content-generation/landing-page', params);
  }

  // ==================== CRM ====================

  /**
   * Send client communication
   */
  async sendClientCommunication(params: { clientId: string; type: string; message: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/crm/communication', params);
  }

  /**
   * Run client onboarding workflow
   */
  async runClientOnboarding(params: { clientId: string; clientData: Record<string, any> }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/crm/onboarding', params);
  }

  // ==================== EMAIL MARKETING ====================

  /**
   * Generate A/B test variants
   */
  async generateABTestVariants(params: { baseContent: string; variationType: string; count: number }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/ab-testing/generate-variants', params);
  }

  /**
   * Regenerate a variant
   */
  async regenerateVariant(params: { variantId: string; feedback?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/ab-testing/regenerate-variant', params);
  }

  /**
   * Start A/B test campaign
   */
  async startABTestCampaign(params: { campaignId: string; variants: any[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/ab-testing/start-campaign', params);
  }

  /**
   * Run email marketing automation
   */
  async runEmailMarketingAutomation(params: { campaignId: string; trigger: string; recipients?: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/email-marketing/automation', params);
  }

  /**
   * Analyze email campaign performance
   */
  async analyzeEmailCampaign(params: { campaignId: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/email-marketing/analyze', params);
  }

  // ==================== SEO ====================

  /**
   * Run backlink analysis
   */
  async runBacklinkAnalysis(params: { domain: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/backlinks', params);
  }

  /**
   * Analyze content gaps
   */
  async analyzeContentGaps(params: { domain: string; competitors?: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/content-gap', { website_url: params.domain, competitor_urls: params.competitors });
  }

  /**
   * Track keyword rankings
   */
  async trackKeywordRankings(params: { domain: string; keywords: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/rank-check', params);
  }

  /**
   * Run keyword research with SERP analysis
   */
  async runKeywordResearch(params: { seedKeywords: string[]; location?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/keyword-research', { seed_keywords: params.seedKeywords, location: params.location });
  }

  /**
   * Run SEO audit
   */
  async runSEOAudit(params: { url: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/audit', params);
  }

  /**
   * Generate SEO meta tags
   */
  async generateSEOMetaTags(params: { pageContent: string; targetKeywords: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/meta-tags', { page_content: params.pageContent, target_keywords: params.targetKeywords });
  }

  /**
   * Optimize content for SEO
   */
  async optimizeContentForSEO(params: { content: string; targetKeywords: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/seo-workflows/content-optimizer', { content: params.content, target_keyword: params.targetKeywords[0], secondary_keywords: params.targetKeywords.slice(1) });
  }

  // ==================== SOCIAL MEDIA ====================

  /**
   * Analyze trending hashtags
   */
  async analyzeHashtags(params: { platform: 'instagram' | 'facebook' | 'twitter'; topic?: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/hashtag-analysis', params);
  }

  /**
   * Schedule social media post
   */
  async schedulePost(params: { platform: string; content: string; scheduledTime: string; media?: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/schedule-post', params);
  }

  /**
   * Set up social alert notification
   */
  async setupSocialAlert(params: { keywords: string[]; platforms: string[]; alertType: string }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/alerts', params);
  }

  /**
   * Capture and enrich social leads
   */
  async captureSocialLead(params: { platform: string; leadData: Record<string, any> }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/lead-capture', params);
  }

  /**
   * Sync social media metrics
   */
  async syncSocialMetrics(params: { platforms: string[]; dateRange?: { start: string; end: string } }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/sync-metrics', params);
  }

  /**
   * Run on-demand social media sync
   */
  async syncSocialMedia(params: { accounts: string[] }): Promise<{ success: boolean; data?: any; error?: string }> {
    return this.callBackendAPI('/api/social-media/sync', params);
  }

  // ==================== UTILITY METHODS ====================

  /**
   * Check if n8n workflows are configured
   */
  isConfigured(): boolean {
    return Object.keys(N8N_CONFIG.webhooks).length > 0;
  }

  /**
   * Get configuration status
   */
  getStatus(): {
    configured: boolean;
    baseUrl: string;
    webhooksConfigured: number;
  } {
    return {
      configured: this.isConfigured(),
      baseUrl: '/api',
      webhooksConfigured: Object.keys(N8N_CONFIG.webhooks).length,
    };
  }

  /**
   * Trigger a workflow manually
   */
  async triggerWorkflow(
    workflowId: string,
    options: {
      parameters?: Record<string, any>;
      webhookUrl?: string;
    } = {}
  ): Promise<{
    success: boolean;
    data?: {
      executionId: string;
      workflowId: string;
      status: string;
      message: string;
      triggeredAt: string;
    };
    error?: string;
  }> {
    try {
      const response = await fetch(`/api/workflow-status/trigger/${workflowId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parameters: options.parameters || {},
          webhookUrl: options.webhookUrl,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.message || result.error || 'Failed to trigger workflow',
        };
      }

      return {
        success: true,
        data: result.data,
      };
    } catch (error: any) {
      console.error('Trigger workflow error:', error);
      return {
        success: false,
        error: error.message || 'Failed to trigger workflow',
      };
    }
  }

  /**
   * Get execution status
   */
  async getExecutionStatus(executionId: string): Promise<{
    success: boolean;
    data?: {
      executionId: string;
      status: string;
      finished: boolean;
      startedAt?: string;
      stoppedAt?: string;
      workflowId?: string;
    };
    error?: string;
  }> {
    try {
      const response = await fetch(`/api/workflow-status/execution/${executionId}`);
      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.message || result.error || 'Failed to get execution status',
        };
      }

      return {
        success: true,
        data: result.data,
      };
    } catch (error: any) {
      console.error('Get execution status error:', error);
      return {
        success: false,
        error: error.message || 'Failed to get execution status',
      };
    }
  }

  /**
   * List all workflows from n8n
   */
  async listWorkflows(): Promise<{
    success: boolean;
    data?: Array<{
      id: string;
      name: string;
      active: boolean;
      createdAt?: string;
      updatedAt?: string;
      tags?: string[];
      nodes?: number;
    }>;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/workflow-status/workflows');
      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.message || result.error || 'Failed to list workflows',
        };
      }

      return {
        success: true,
        data: result.data,
      };
    } catch (error: any) {
      console.error('List workflows error:', error);
      return {
        success: false,
        error: error.message || 'Failed to list workflows',
      };
    }
  }

  /**
   * Poll execution status until complete
   */
  async waitForExecution(
    executionId: string,
    options: {
      maxAttempts?: number;
      pollInterval?: number;
      onProgress?: (status: string) => void;
    } = {}
  ): Promise<{
    success: boolean;
    status: string;
    data?: any;
    error?: string;
  }> {
    const maxAttempts = options.maxAttempts || 60; // 5 minutes with 5s interval
    const pollInterval = options.pollInterval || 5000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const result = await this.getExecutionStatus(executionId);

      if (!result.success) {
        return { success: false, status: 'error', error: result.error };
      }

      const status = result.data?.status || 'unknown';
      options.onProgress?.(status);

      if (result.data?.finished) {
        return {
          success: status === 'success',
          status,
          data: result.data,
        };
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, pollInterval));
    }

    return {
      success: false,
      status: 'timeout',
      error: 'Execution timed out waiting for completion',
    };
  }
}

export const n8nService = new N8NService();
