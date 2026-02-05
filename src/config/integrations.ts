/**
 * Integration Configuration
 * Centralized configuration for external services and webhooks
 */

// n8n Workflow Automation Configuration
export const N8N_CONFIG = {
  // Base URL for n8n cloud instance
  baseUrl: import.meta.env.VITE_N8N_URL || 'https://mustan-kalu.app.n8n.cloud',

  // Full webhook URLs organized by category
  webhooks: {
    // ==================== ANALYTICS ====================
    aiBusinessRecommendations: '/webhook/ai-recommendations',
    competitorTechStack: '/webhook/tech-stack-detector',
    competitorMonitoring: '/webhook/competitor-monitoring-v3',
    marketTrendGlobal: '/webhook-test/market-analysis',
    performanceAnalytics: '/webhook/performance-intelligence',

    // ==================== CONTENT GENERATION ====================
    adCopyGenerator: '/webhook/ad-copy-generator',
    aiScriptGenerator: '/webhook/generate-script',
    blogPostGenerator: '/webhook/generate-blog-post',
    contentRepurposer: '/webhook/content-repurposer',
    landingPageCopyGenerator: '/webhook/cd740a48-e479-49e5-abe6-7f4cc30cbcd2',

    // ==================== CRM ====================
    // NOTE: clientOnboarding is now handled by code-based automation
    // See: backend/src/services/clientOnboardingService.ts
    // The n8n webhook is kept for backwards compatibility but not actively used
    clientCommunication: '/webhook/client-communication',
    clientOnboarding: '/webhook/client-onboarding', // DEPRECATED: Use POST /api/crm/onboarding instead

    // ==================== EMAIL MARKETING ====================
    // A/B Testing Workflow (ab-testing-email-automation-fixed.json)
    abTestingGenerateVariants: '/webhook/generate-variants',
    abTestingRegenerateVariant: '/webhook/regenerate-variant',
    abTestingStartCampaign: '/webhook/start-campaign',
    abTestingAnalyzeCampaign: '/webhook/analyze-campaign',
    abTestingTrackOpen: '/webhook/track-open',
    abTestingTrackClick: '/webhook/track-click',

    // Email Marketing Automation Workflow (email-marketing-automation-workflow.json)
    emailMarketingGenerate: '/webhook/email-marketing-generate',
    emailMarketingSend: '/webhook/email-marketing-send',

    // Legacy webhooks
    emailMarketingAutomation: '/webhook/email-marketing-automation',
    emailPerformanceOptimization: '/webhook/analyze-campaign',

    // ==================== SEO ====================
    backlinkAnalysis: '/webhook/backlink-analysis',
    contentGapAnalyzer: '/webhook/content-gap-analyzer',
    keywordRankTracker: '/webhook/seo-ranking-check',
    keywordResearchSerp: '/webhook/keyword-analysis',
    seoAudit: '/webhook/seo-audit',
    seoMetaTagGenerator: '/webhook/seo-meta-generator',
    seoContentOptimizer: '/webhook/seo-content-optimizer',

    // ==================== SOCIAL MEDIA ====================
    hashtagAnalyzer: '/webhook/hashtag-analyzer',
    socialMediaPostScheduling: '/webhook/publish-post',
    socialAlertNotification: '/webhook/social-alert',
    socialLeadCapture: '/webhook/social-lead-capture',
    socialMetricsSync: '/webhook/social-metrics-manual-sync',
    socialMediaSync: '/webhook/social-sync/on-demand',

    // ==================== LEGACY (keeping for backwards compatibility) ====================
    seoRanking: '/webhook/seo-ranking-check',
    keywordResearch: '/webhook/keyword-analysis',
    backlinks: '/webhook/backlink-analysis',
    contentGap: '/webhook/content-gap-analyzer',
    techStackAnalysis: '/webhook/tech-stack-detector',
    marketIntelligence: '/webhook-test/market-analysis',
    socialMediaTrends: '/webhook/social-metrics-manual-sync',
    trendingHashtags: '/webhook/hashtag-analyzer',
    socialAnalytics: '/webhook/performance-intelligence',
    contentGeneration: '/webhook/generate-blog-post',
    emailCampaign: '/webhook/email-marketing-automation',
    generateReport: '/webhook/performance-intelligence',
    scheduledReport: '/webhook/performance-intelligence',
    clientSync: '/webhook/client-communication',
    sendNotification: '/webhook/social-alert',
    alertTrigger: '/webhook/social-alert',
  },

  // Default timeout for webhook calls (in ms)
  timeout: 30000,

  // Retry configuration
  retry: {
    maxAttempts: 3,
    delayMs: 1000,
    backoffMultiplier: 2,
  },
};

// Get full webhook URL
export const getWebhookUrl = (webhookKey: keyof typeof N8N_CONFIG.webhooks): string => {
  return `${N8N_CONFIG.baseUrl}${N8N_CONFIG.webhooks[webhookKey]}`;
};

// External API Configuration
export const EXTERNAL_APIS = {
  // Google APIs
  google: {
    analytics: {
      enabled: !!import.meta.env.VITE_GOOGLE_ANALYTICS_ID,
      trackingId: import.meta.env.VITE_GOOGLE_ANALYTICS_ID || '',
    },
    searchConsole: {
      enabled: !!import.meta.env.VITE_GOOGLE_SEARCH_CONSOLE_KEY,
    },
    pagespeed: {
      apiKey: import.meta.env.VITE_GOOGLE_PAGESPEED_API_KEY || '',
      endpoint: 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed',
    },
  },

  // SEO APIs
  seo: {
    serpApi: {
      enabled: !!import.meta.env.VITE_SERPAPI_KEY,
      apiKey: import.meta.env.VITE_SERPAPI_KEY || '',
      endpoint: 'https://serpapi.com/search',
    },
    moz: {
      enabled: !!import.meta.env.VITE_MOZ_ACCESS_ID,
      accessId: import.meta.env.VITE_MOZ_ACCESS_ID || '',
      secretKey: import.meta.env.VITE_MOZ_SECRET_KEY || '',
    },
  },

  // Social Media APIs
  social: {
    facebook: {
      appId: import.meta.env.VITE_FACEBOOK_APP_ID || '',
      enabled: !!import.meta.env.VITE_FACEBOOK_APP_ID,
    },
    twitter: {
      apiKey: import.meta.env.VITE_TWITTER_API_KEY || '',
      enabled: !!import.meta.env.VITE_TWITTER_API_KEY,
    },
    linkedin: {
      clientId: import.meta.env.VITE_LINKEDIN_CLIENT_ID || '',
      enabled: !!import.meta.env.VITE_LINKEDIN_CLIENT_ID,
    },
  },
};

// Feature Flags
export const FEATURE_FLAGS = {
  // Enable/disable features based on environment
  enableMockData: false, // Mock data removed from dashboard
  enableN8nIntegration: true, // n8n integration enabled by default
  enableRealTimeUpdates: import.meta.env.VITE_ENABLE_REALTIME === 'true',
  enableAuditLogging: import.meta.env.VITE_ENABLE_AUDIT_LOGGING !== 'false',
  enableOfflineMode: import.meta.env.VITE_ENABLE_OFFLINE === 'true',
  enableBetaFeatures: import.meta.env.VITE_ENABLE_BETA === 'true',
};

// WebSocket Configuration
export const WEBSOCKET_CONFIG = {
  url: import.meta.env.VITE_WS_URL || 'ws://localhost:3001',
  reconnectAttempts: 5,
  reconnectInterval: 3000,
  heartbeatInterval: 30000,
};

// Cache Configuration
export const CACHE_CONFIG = {
  // Default TTL for cached data (in seconds)
  defaultTTL: 300, // 5 minutes

  // TTL by data type
  ttlByType: {
    seoRankings: 3600, // 1 hour
    competitorData: 1800, // 30 minutes
    socialMetrics: 900, // 15 minutes
    notifications: 60, // 1 minute
    userPreferences: 86400, // 24 hours
  },

  // Maximum cache size (in items)
  maxSize: 1000,
};

export default {
  N8N_CONFIG,
  EXTERNAL_APIS,
  FEATURE_FLAGS,
  WEBSOCKET_CONFIG,
  CACHE_CONFIG,
  getWebhookUrl,
};
