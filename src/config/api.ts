/**
 * Centralized API Configuration
 *
 * This file provides a single source of truth for API endpoints
 * and configuration across the frontend application.
 *
 * IMPORTANT: In production, environment variables MUST be set.
 * Localhost fallbacks are ONLY used in development mode.
 */

import { getAuthToken, setAuthToken, clearAuthToken, getAuthHeaders as getAuthHeadersUtil } from '../utils/authStorage';

const isProduction = import.meta.env.PROD;
const isDevelopment = import.meta.env.DEV;

// Validate required environment variables in production
function getRequiredEnvVar(name: string, fallback?: string): string {
  const value = import.meta.env[name];
  if (value) return value;

  if (isProduction && !fallback) {
    console.error(`🚨 CRITICAL: Missing required environment variable: ${name}`);
    // In production, we can't throw because it breaks the app, but log the error
  }

  return fallback || '';
}

// API Base URL - uses relative URL to leverage nginx proxy
export const API_BASE_URL = '/api';

// Full API URL for external requests (when relative URL won't work)
export const FULL_API_URL = isProduction
  ? getRequiredEnvVar('VITE_API_URL', 'https://dashboard.ivertonai.com/api')
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

// Backend WebSocket URL
export const WS_URL = isProduction
  ? getRequiredEnvVar('VITE_WS_URL', 'wss://dashboard.ivertonai.com')
  : (import.meta.env.VITE_WS_URL || 'ws://localhost:3001');

// N8N Webhook URL - only used in development unless explicitly set
export const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL ||
  (isDevelopment ? 'http://localhost:5678/webhook' : '');

// Client Portal Base Domain - for subdomain-based portal URLs
export const PORTAL_BASE_DOMAIN = import.meta.env.VITE_PORTAL_BASE_DOMAIN ||
  (isDevelopment ? 'localhost:5173' : 'ivertonai.com');

// =============================================================================
// COMPANY CONTACT CONFIGURATION
// These values are used throughout the app for contact information
// Override via environment variables for white-labeling or customization
// =============================================================================
export const COMPANY_CONFIG = {
  name: import.meta.env.VITE_COMPANY_NAME || 'Iverton AI',
  domain: import.meta.env.VITE_COMPANY_DOMAIN || 'ivertonai.com',
  emails: {
    support: import.meta.env.VITE_SUPPORT_EMAIL || 'support@ivertonai.com',
    privacy: import.meta.env.VITE_PRIVACY_EMAIL || 'privacy@ivertonai.com',
    dpo: import.meta.env.VITE_DPO_EMAIL || 'dpo@ivertonai.com',
    legal: import.meta.env.VITE_LEGAL_EMAIL || 'legal@ivertonai.com',
    notifications: import.meta.env.VITE_NOTIFICATIONS_EMAIL || 'notifications@ivertonai.com',
    system: import.meta.env.VITE_SYSTEM_EMAIL || 'system@ivertonai.com',
  },
  phone: import.meta.env.VITE_COMPANY_PHONE || '',
  address: import.meta.env.VITE_COMPANY_ADDRESS || '',
};

/**
 * Get full API endpoint URL
 * @param path - API path (with or without leading slash)
 * @returns Full API URL
 */
export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${cleanPath}`;
}

/**
 * API endpoint constants
 */
export const API_ENDPOINTS = {
  // Authentication
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    me: '/auth/me',
    resetPassword: '/auth/reset-password',
  },

  // Dashboard
  dashboard: {
    metrics: '/dashboard/metrics',
    refresh: '/dashboard/refresh',
    status: '/dashboard/status',
  },

  // Campaigns
  campaigns: {
    list: '/campaigns',
    create: '/campaigns',
    get: (id: string) => `/campaigns/${id}`,
    update: (id: string) => `/campaigns/${id}`,
    delete: (id: string) => `/campaigns/${id}`,
    budgetOverview: '/campaigns/budget-overview',
  },

  // CRM
  crm: {
    contacts: '/crm/contacts',
    contact: (id: string) => `/crm/contacts/${id}`,
    deals: '/crm/deals',
    activities: '/crm/activities',
    import: '/crm/import',
    export: '/crm/export',
    timeline: (contactId: string) => `/crm/contacts/${contactId}/timeline`,
    activityCounts: (contactId: string) => `/crm/contacts/${contactId}/activity-counts`,
  },

  // CRM Integrations (External CRMs: HubSpot, Zoho, Salesforce)
  crmIntegrations: {
    connections: '/crm-integrations/connections',
    connection: (provider: string) => `/crm-integrations/connections/${provider}`,
    auth: (provider: string) => `/crm-integrations/connections/${provider}/auth`,
    callback: (provider: string) => `/crm-integrations/connections/${provider}/callback`,
    disconnect: (provider: string) => `/crm-integrations/connections/${provider}`,
    settings: (provider: string) => `/crm-integrations/connections/${provider}/settings`,
    fieldMappings: (provider: string) => `/crm-integrations/connections/${provider}/field-mappings`,
    syncHistory: (provider: string) => `/crm-integrations/connections/${provider}/sync-history`,
    triggerSync: '/crm-integrations/sync',
    syncStatus: '/crm-integrations/sync/status',
    webhookRegister: (provider: string) => `/crm-integrations/connections/${provider}/webhooks`,
    webhookDeregister: (provider: string) => `/crm-integrations/connections/${provider}/webhooks`,
  },

  // Content
  content: {
    generate: '/content/generate',
    approval: '/content-approval',
    landingPageCopy: '/content-generation/landing-page-copy',
  },

  // Email Marketing
  emailMarketing: {
    campaigns: '/email-marketing/campaigns',
    templates: '/email-marketing/templates',
    send: '/email-marketing/send',
    lists: '/email-marketing/lists',
    subscribers: '/email-marketing/subscribers',
    settings: '/email-marketing/settings',
    providers: '/email-marketing/providers',
    providerTest: (providerId: string) => `/email-marketing/providers/${providerId}/test`,
    providerDelete: (providerId: string) => `/email-marketing/providers/${providerId}`,
    webhooks: '/email-marketing/webhooks',
    webhookDelete: (webhookId: string) => `/email-marketing/webhooks/${webhookId}`,
    automationRules: '/email-marketing/automation-rules',
    automationRule: (ruleId: string) => `/email-marketing/automation-rules/${ruleId}`,
    automationRuleToggle: (ruleId: string) => `/email-marketing/automation-rules/${ruleId}/toggle`,
    n8nWorkflows: '/email-marketing/n8n-workflows',
    n8nWorkflowToggle: (workflowId: string) => `/email-marketing/n8n-workflows/${workflowId}/toggle`,
    analyticsOverview: '/email-marketing/analytics/overview',
  },

  // AB Testing
  abTesting: {
    tests: '/ab-testing/tests',
    test: (testId: string) => `/ab-testing/tests/${testId}`,
    pause: (testId: string) => `/ab-testing/tests/${testId}/pause`,
    stop: (testId: string) => `/ab-testing/tests/${testId}/stop`,
    resume: (testId: string) => `/ab-testing/tests/${testId}/resume`,
  },

  // Social Media
  socialMedia: {
    posts: '/social-media/posts',
    schedule: '/social-media/schedule',
    analytics: '/social-media/analytics',
    accounts: '/social-media/accounts',
    connect: '/social-media/connect',
    disconnect: '/social-media/disconnect',
  },

  // Ad Campaigns
  adCampaigns: {
    list: '/campaigns',
    create: '/campaigns',
    get: (id: string) => `/campaigns/${id}`,
    update: (id: string) => `/campaigns/${id}`,
    delete: (id: string) => `/campaigns/${id}`,
    pause: (id: string) => `/campaigns/${id}/pause`,
    activate: (id: string) => `/campaigns/${id}/activate`,
    analytics: (id: string) => `/campaigns/${id}/analytics`,
    analyticsSummary: '/campaigns/analytics/summary',
    refreshMetrics: (id: string) => `/campaigns/${id}/refresh-metrics`,
    credentials: '/ad-credentials',
    credentialRequirements: '/ad-credentials/requirements',
    credentialByPlatform: (platform: string) => `/ad-credentials/${platform}`,
    accounts: '/ad-accounts',
    accountDelete: (accountId: string) => `/ad-accounts/${accountId}`,
    oauth: {
      status: '/ad-oauth/status',
      authorize: (platform: string) => `/ad-oauth/${platform}/authorize`,
      refresh: (platform: string) => `/ad-oauth/${platform}/refresh`,
    },
    metrics: {
      status: '/ad-metrics/status',
      summary: '/ad-metrics/summary',
      comparison: '/ad-metrics/comparison',
      trends: '/ad-metrics/trends',
      daily: '/ad-metrics/daily',
      topCampaigns: '/ad-metrics/top-campaigns',
      sync: '/ad-metrics/sync',
      syncAccount: (accountId: string) => `/ad-metrics/sync/${accountId}`,
    },
    optimizationRules: '/ad-rules',
    creatives: '/creatives',
    creative: (id: string) => `/creatives/${id}`,
    creativeDuplicate: (id: string) => `/creatives/${id}/duplicate`,
    creativeGenerate: '/creatives/generate',
    scheduledReports: '/ad-scheduled-reports',
    scheduledReport: (id: string) => `/ad-scheduled-reports/${id}`,
    budgetAlerts: '/budget-alerts',
    budgetPacing: '/budget-pacing',
    automation: '/campaign-automation',
    automationRules: '/campaign-automation/rules',
    automationRule: (id: string) => `/campaign-automation/rules/${id}`,
  },

  // Ad Intelligence
  adIntelligence: {
    overview: '/intelligence/overview',
    anomalies: '/intelligence/anomalies',
    analyzeAnomaly: (id: string) => `/intelligence/anomalies/analyze/${id}`,
    fatigue: '/intelligence/fatigue',
    fatigueDetail: (id: string) => `/intelligence/fatigue/${id}`,
    qualityScore: '/intelligence/quality-score',
    qualityScoreHistory: '/intelligence/quality-score/history',
    qualityScoreDetail: (id: string) => `/intelligence/quality-score/${id}`,
    recommendations: '/intelligence/recommendations',
  },

  // Social Leads
  socialLeads: {
    list: '/social-media/leads',
    get: (id: string) => `/social-media/leads/${id}`,
    create: '/social-media/leads',
    update: (id: string) => `/social-media/leads/${id}`,
    delete: (id: string) => `/social-media/leads/${id}`,
    bulk: '/social-media/leads/bulk',
    stats: '/social-media/leads/stats',
    export: '/social-media/leads/export',
  },

  // Workflows
  workflows: {
    list: '/workflows',
    create: '/workflows',
    status: (id: string) => `/workflows/${id}/status`,
    history: (id: string) => `/workflows/${id}/history`,
    trigger: (id: string) => `/workflow-status/trigger/${id}`,
    execution: (executionId: string) => `/workflow-status/execution/${executionId}`,
    allWorkflows: '/workflow-status/workflows',
  },

  // Projects
  projects: {
    list: '/projects',
    create: '/projects',
    get: (id: string) => `/projects/${id}`,
  },

  // Documents
  documents: {
    list: '/documents',
    create: '/documents',
    download: (id: string) => `/documents/${id}/download`,
  },

  // Analytics
  analytics: {
    overview: '/analytics/overview',
    reports: '/analytics/reports',
    events: '/analytics/events',
  },

  // Billing
  billing: {
    subscriptions: '/billing/subscriptions',
    invoices: '/billing/invoices',
    invoicePdf: (id: string) => `/invoices/${id}/pdf`,
  },

  // API Costs
  apiCosts: {
    usage: '/api-costs/usage',
    summary: '/api-costs/summary',
  },

  // Notifications
  notifications: {
    list: '/notifications',
    markRead: (id: string) => `/notifications/${id}/read`,
    internal: '/notifications/internal',
  },

  // Widgets
  widgets: {
    list: '/widgets',
    data: (id: string) => `/widgets/${id}/data`,
  },

  // Clients
  clients: {
    list: '/clients',
    create: '/clients',
    get: (id: string) => `/clients/${id}`,
    update: (id: string) => `/clients/${id}`,
    delete: (id: string) => `/clients/${id}`,
    permanentDelete: (id: string) => `/clients/${id}/permanent`,
    restore: (id: string) => `/clients/${id}/restore`,
    duplicate: (id: string) => `/clients/${id}/duplicate`,
    stats: '/clients/stats',
    bulkUpdate: '/clients/bulk/update',
  },

  // Teams
  teams: {
    list: '/teams',
    create: '/teams',
    get: (id: string) => `/teams/${id}`,
    update: (id: string) => `/teams/${id}`,
    delete: (id: string) => `/teams/${id}`,
    invite: '/teams/invite',
    pendingInvitations: (teamId: string) => `/teams/${teamId}/pending-invitations`,
    members: (teamId: string) => `/teams/${teamId}/members`,
  },

  // Compliance
  compliance: {
    gdprRequest: '/compliance/gdpr-request',
    doNotSell: '/compliance/do-not-sell',
    dataExport: '/compliance/data-export',
  },

  // Time Tracking
  timeTracking: {
    list: '/time-tracking',
    summary: '/time-tracking/summary',
    entry: (id: string) => `/time-tracking/${id}`,
    start: '/time-tracking/start',
    stop: '/time-tracking/stop',
  },

  // Reports
  reports: {
    list: '/reports',
    templates: '/reports/templates',
    generate: '/reports/generate',
    download: (id: string) => `/reports/${id}/download`,
    scheduled: '/reports/scheduled',
  },

  // Brand Assets
  brandAssets: {
    list: '/brand-assets',
    upload: '/brand-assets/upload',
    get: (id: string) => `/brand-assets/${id}`,
    delete: (id: string) => `/brand-assets/${id}`,
    guidelines: '/brand-assets/guidelines',
    collections: '/brand-assets/collections',
  },

  // Knowledge Base
  knowledgeBase: {
    articles: '/knowledge-base/articles',
    article: (id: string) => `/knowledge-base/articles/${id}`,
    categories: '/knowledge-base/categories',
    search: '/knowledge-base/search',
  },

  // File Storage
  fileStorage: {
    upload: '/files/upload',
    download: (key: string) => `/files/download/${key}`,
    delete: (key: string) => `/files/${key}`,
    list: '/files',
  },

  // Predictive Analytics
  predictive: {
    churn: '/predictive/churn',
    revenue: '/predictive/revenue-forecast',
    campaign: '/predictive/campaign-prediction',
    insights: '/predictive/ai-insights',
    seo: '/predictive/seo-analysis',
  },

  // Settings
  settings: {
    get: '/settings',
    profile: '/settings/profile',
    notifications: '/settings/notifications',
    dashboard: '/settings/dashboard',
    privacy: '/settings/privacy',
    application: '/settings/application',
    system: '/settings/system',
    uploadAvatar: '/settings/upload-avatar',
    deleteAvatar: '/settings/avatar',
    reset: (section: string) => `/settings/reset/${section}`,
    testNotification: '/settings/test-notification',
    export: '/settings/export',
    import: '/settings/import',
    // New settings endpoints
    emailMarketing: '/settings/email-marketing',
    socialMedia: '/settings/social-media',
    crm: '/settings/crm',
    aiContent: '/settings/ai-content',
    integrations: '/settings/integrations',
    financial: '/settings/financial',
    // Settings history
    history: '/settings/history',
    // Settings presets
    presets: '/settings/presets',
    preset: (id: string) => `/settings/presets/${id}`,
    applyPreset: (id: string) => `/settings/presets/${id}/apply`,
    // System metrics
    systemMetrics: '/settings/system-metrics',
  },
};

/**
 * Get authorization headers
 * @returns Headers object with authorization token
 */
export function getAuthHeaders(): HeadersInit {
  return getAuthHeadersUtil();
}

/**
 * Default fetch options with auth
 */
export const defaultFetchOptions: RequestInit = {
  headers: getAuthHeaders(),
  credentials: 'include',
};

export default {
  API_BASE_URL,
  WS_URL,
  N8N_WEBHOOK_URL,
  PORTAL_BASE_DOMAIN,
  getApiUrl,
  API_ENDPOINTS,
  getAuthHeaders,
  defaultFetchOptions,
};
