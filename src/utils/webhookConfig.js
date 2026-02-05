// Webhook configuration for n8n integration
export const WEBHOOK_CONFIG = {
  // Base URL for n8n webhooks
  BASE_URL: 'https://mustan-kalu.app.n8n.cloud',

  // Webhook endpoints for different widgets
  ENDPOINTS: {
    // Analytics
    AI_RECOMMENDATIONS: '/webhook/ai-recommendations',
    TECH_STACK_DETECTOR: '/webhook/tech-stack-detector',
    COMPETITOR_MONITORING: '/webhook/competitor-monitoring-v3',
    MARKET_ANALYSIS: '/webhook-test/market-analysis',
    PERFORMANCE_ANALYTICS: '/webhook/performance-intelligence',

    // Content Generation
    AD_COPY_GENERATOR: '/webhook/ad-copy-generator',
    AI_SCRIPT_GENERATOR: '/webhook/generate-script',
    BLOG_POST_GENERATOR: '/webhook/generate-blog-post',
    CONTENT_REPURPOSER: '/webhook/content-repurposer',
    LANDING_PAGE_COPY_GENERATOR: '/webhook/cd740a48-e479-49e5-abe6-7f4cc30cbcd2',

    // CRM
    CLIENT_COMMUNICATION: '/webhook/client-communication',
    CLIENT_ONBOARDING: '/webhook/client-onboarding',

    // Email Marketing
    GENERATE_VARIANTS: '/webhook/generate-variants',
    REGENERATE_VARIANT: '/webhook/regenerate-variant',
    START_CAMPAIGN: '/webhook/start-campaign',
    EMAIL_MARKETING_AUTOMATION: '/webhook/email-marketing-automation',
    EMAIL_MARKETING_GENERATE: '/webhook/email-marketing-generate',
    EMAIL_MARKETING_SEND: '/webhook/email-marketing-send',
    ANALYZE_CAMPAIGN: '/webhook/analyze-campaign',

    // SEO
    BACKLINK_ANALYSIS: '/webhook/backlink-analysis',
    CONTENT_GAP_ANALYZER: '/webhook/content-gap-analyzer',
    SEO_RANKING_CHECK: '/webhook/seo-ranking-check',
    KEYWORD_ANALYSIS: '/webhook/keyword-analysis',
    SEO_AUDIT: '/webhook/seo-audit',
    SEO_META_GENERATOR: '/webhook/seo-meta-generator',
    SEO_CONTENT_OPTIMIZER: '/webhook/seo-content-optimizer',

    // Social Media
    HASHTAG_ANALYZER: '/webhook/hashtag-analyzer',
    PUBLISH_POST: '/webhook/publish-post',
    SOCIAL_ALERT: '/webhook/social-alert',
    SOCIAL_LEAD_CAPTURE: '/webhook/social-lead-capture',
    SOCIAL_METRICS_SYNC: '/webhook/social-metrics-manual-sync',
    SOCIAL_SYNC_ON_DEMAND: '/webhook/social-sync/on-demand',

    // Legacy aliases (for backward compatibility)
    SEO_RANKING: '/webhook/seo-ranking-check',
    KEYWORD_RESEARCH: '/webhook/keyword-analysis',
    SEO_META_TAG: '/webhook/seo-meta-generator',
    CONTENT_GAP_ANALYSIS: '/webhook/content-gap-analyzer',
  },

  // Default timeout for webhook requests
  TIMEOUT: 30000, // 30 seconds

  // Enable/disable real webhook calls
  ENABLED: true
};

// Webhook API service
export class WebhookService {
  static async callWebhook(endpoint, data, options = {}) {
    if (!WEBHOOK_CONFIG.ENABLED) {
      console.log('Webhooks disabled, returning mock data');
      return null; // Return null to use mock data
    }

    const url = `${WEBHOOK_CONFIG.BASE_URL}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_CONFIG.TIMEOUT);

    try {
      console.log(`Calling webhook: ${url}`, data);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        body: JSON.stringify(data),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Webhook request failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Webhook response:', result);
      return result;

    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new Error('Webhook request timed out');
      }

      console.error('Webhook error:', error);
      throw error;
    }
  }

  // Analytics webhooks
  static async fetchAIRecommendations(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.AI_RECOMMENDATIONS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async fetchPerformanceAnalytics(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.PERFORMANCE_ANALYTICS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async fetchCompetitorMonitoring(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.COMPETITOR_MONITORING, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async fetchMarketAnalysis(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.MARKET_ANALYSIS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // SEO webhooks
  static async fetchSEORankingData(websiteUrl, keywords) {
    const data = {
      website_url: websiteUrl,
      keywords: keywords.split(',').map(k => k.trim()).filter(k => k),
      timestamp: new Date().toISOString()
    };
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SEO_RANKING_CHECK, data);
  }

  static async fetchSEOAuditData(websiteUrl) {
    const data = {
      website_url: websiteUrl,
      timestamp: new Date().toISOString()
    };
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SEO_AUDIT, data);
  }

  static async fetchBacklinkAnalysis(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.BACKLINK_ANALYSIS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async fetchContentGapAnalysis(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.CONTENT_GAP_ANALYZER, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async fetchKeywordAnalysis(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.KEYWORD_ANALYSIS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // Tech Stack Analyzer webhook
  static async fetchTechStackData(competitorDomain, industry = 'General') {
    const data = {
      competitorDomain: competitorDomain.replace(/^https?:\/\//, '').replace(/\/$/, ''),
      industry: industry,
      timestamp: new Date().toISOString()
    };
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.TECH_STACK_DETECTOR, data);
  }

  // SEO Meta Tag Generator webhook
  static async fetchSEOMetaTagData({ url, site_name = '', tone_style = 'professional' }) {
    const data = {
      url: url,
      site_name: site_name,
      tone_style: tone_style,
      timestamp: new Date().toISOString()
    };
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SEO_META_GENERATOR, data);
  }

  // Content Generation webhooks
  static async generateAdCopy(formData) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.AD_COPY_GENERATOR, {
      ...formData,
      timestamp: new Date().toISOString()
    });
  }

  static async generateScript(formData) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.AI_SCRIPT_GENERATOR, {
      ...formData,
      timestamp: new Date().toISOString()
    });
  }

  static async generateBlogPost(formData) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.BLOG_POST_GENERATOR, {
      ...formData,
      timestamp: new Date().toISOString()
    });
  }

  static async repurposeContent(formData) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.CONTENT_REPURPOSER, {
      ...formData,
      timestamp: new Date().toISOString()
    });
  }

  static async generateLandingPageCopy(formData) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.LANDING_PAGE_COPY_GENERATOR, {
      ...formData,
      timestamp: new Date().toISOString()
    });
  }

  // CRM webhooks
  static async triggerClientCommunication(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.CLIENT_COMMUNICATION, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async triggerClientOnboarding(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.CLIENT_ONBOARDING, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // Email Marketing webhooks
  static async generateEmailVariants(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.GENERATE_VARIANTS, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async regenerateEmailVariant(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.REGENERATE_VARIANT, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async startEmailCampaign(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.START_CAMPAIGN, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async triggerEmailMarketingAutomation(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.EMAIL_MARKETING_AUTOMATION, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async analyzeCampaign(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.ANALYZE_CAMPAIGN, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // Social Media webhooks
  static async analyzeHashtags(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.HASHTAG_ANALYZER, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async publishPost(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.PUBLISH_POST, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async triggerSocialAlert(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SOCIAL_ALERT, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async captureSocialLead(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SOCIAL_LEAD_CAPTURE, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async syncSocialMetrics(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SOCIAL_METRICS_SYNC, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  static async triggerSocialSync(data) {
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SOCIAL_SYNC_ON_DEMAND, {
      ...data,
      timestamp: new Date().toISOString()
    });
  }

  // SEO Content Optimizer webhook
  static async runSEOContentOptimizer({ userUrl, competitorUrl, targetKeyword, country = 'us', analysisDepth = 'comprehensive' }) {
    const data = {
      user_url: userUrl,
      competitor_url: competitorUrl,
      target_keyword: targetKeyword,
      country: country,
      analysis_depth: analysisDepth,
      timestamp: new Date().toISOString()
    };
    return await this.callWebhook(WEBHOOK_CONFIG.ENDPOINTS.SEO_CONTENT_OPTIMIZER, data);
  }
}

// Environment variables helper
export const getWebhookStatus = () => ({
  enabled: WEBHOOK_CONFIG.ENABLED,
  baseUrl: WEBHOOK_CONFIG.BASE_URL,
  endpoints: WEBHOOK_CONFIG.ENDPOINTS
});
