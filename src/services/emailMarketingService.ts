// ============================================
// EMAIL MARKETING SERVICE - ULTIMATE BACKEND
// Integrates with Resend, SendGrid, n8n, and MongoDB (via Backend API)
// ============================================
//
// MIGRATION STATUS (2025-12-24):
// This service is being migrated from Supabase to Backend API (MongoDB).
//
// MIGRATED (using Backend API):
// ✅ getCampaigns, createCampaign, updateCampaign, sendCampaign
// ✅ getSubscribers, createSubscriber
// ✅ getLists, createList
//
// PENDING MIGRATION (still using Supabase - needs backend endpoints):
// ⏳ getESPProviders, updateESPProvider - needs /api/email-marketing/providers
// ⏳ getAnalytics, getEventLogs - needs /api/email-marketing/analytics/*
// ⏳ importSubscribers, updateSubscriberScore - needs backend support
// ⏳ n8n webhook storage - needs /api/email-marketing/webhooks
//
// The remaining Supabase calls will be migrated as backend endpoints are added.
// ============================================

import {
  EmailCampaign,
  EmailSubscriber,
  EmailList,
  EmailTemplate,
  EmailWorkflow,
  EmailEvent,
  EmailAnalytics,
  EmailMarketingApiResponse,
  CampaignListResponse,
  SubscriberListResponse,
  CreateCampaignForm,
  CreateListForm,
  ImportSubscribersForm,
  EmailServiceProvider,
  N8nWebhook
} from '../types/emailMarketing';
import { emailDeliveryService } from './emailDeliveryService';
import { getAuthToken } from '../utils/authStorage';

// ============================================
// API HELPER - Backend API calls (MongoDB)
// ============================================

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const token = getAuthToken();

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.error || `API error: ${response.status}` };
    }

    return { success: true, data: result.data };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'API request failed'
    };
  }
}

// ============================================
// EMAIL SERVICE PROVIDERS INTEGRATION
// ============================================

interface ESPConfig {
  resend?: {
    apiKey: string;
    baseUrl: string;
  };
  sendgrid?: {
    apiKey: string;
    baseUrl: string;
  };
}

class EmailServiceProviders {
  private config: ESPConfig;

  constructor(config: ESPConfig) {
    this.config = config;
  }

  // Resend integration
  async sendWithResend(campaign: EmailCampaign, subscribers: EmailSubscriber[]): Promise<any> {
    if (!this.config.resend) throw new Error('Resend not configured');

    const response = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.resend.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${campaign.fromName} <${campaign.fromEmail}>`,
        to: subscribers.map(s => s.email),
        subject: campaign.subject,
        html: campaign.htmlContent,
        text: campaign.textContent,
        reply_to: campaign.replyTo,
        tags: [
          { name: 'campaign_id', value: campaign.id },
          { name: 'campaign_type', value: campaign.campaignType },
          ...campaign.tags.map(tag => ({ name: 'tag', value: tag }))
        ],
        headers: {
          'X-Campaign-ID': campaign.id,
          'X-Agency-ID': campaign.teamId,
          'X-Client-ID': campaign.clientId
        }
      }),
    });

    if (!response.ok) {
      throw new Error(`Resend API error: ${response.statusText}`);
    }

    return response.json();
  }

  // SendGrid integration
  async sendWithSendGrid(campaign: EmailCampaign, subscribers: EmailSubscriber[]): Promise<any> {
    if (!this.config.sendgrid) throw new Error('SendGrid not configured');

    const personalizations = subscribers.map(subscriber => ({
      to: [{ email: subscriber.email, name: `${subscriber.firstName} ${subscriber.lastName}`.trim() }],
      substitutions: {
        '{{first_name}}': subscriber.firstName || '',
        '{{last_name}}': subscriber.lastName || '',
        '{{email}}': subscriber.email,
        '{{company}}': subscriber.company || '',
        '{{subscriber_id}}': subscriber.id,
        ...subscriber.customFields
      }
    }));

    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.sendgrid.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations,
        from: {
          email: campaign.fromEmail,
          name: campaign.fromName
        },
        reply_to: campaign.replyTo ? { email: campaign.replyTo } : undefined,
        subject: campaign.subject,
        content: [
          {
            type: 'text/html',
            value: campaign.htmlContent
          },
          campaign.textContent ? {
            type: 'text/plain',
            value: campaign.textContent
          } : null
        ].filter(Boolean),
        categories: [campaign.campaignType, ...campaign.tags],
        custom_args: {
          campaign_id: campaign.id,
          agency_id: campaign.teamId,
          client_id: campaign.clientId
        },
        tracking_settings: {
          click_tracking: { enable: campaign.trackClicks },
          open_tracking: { enable: campaign.trackOpens },
          subscription_tracking: { enable: campaign.trackUnsubscribes }
        }
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`SendGrid API error: ${JSON.stringify(error)}`);
    }

    return { success: true, messageId: response.headers.get('x-message-id') };
  }

  // Smart ESP selection (load balancing, failover)
  // NOTE: This method is called by the backend directly, not from frontend
  // Frontend uses emailMarketingService.sendCampaign() which calls backend API
  async sendCampaignDirect(campaign: EmailCampaign, subscribers: EmailSubscriber[]): Promise<any> {
    // ESP selection is now handled by the backend
    // This method remains for direct ESP calls if needed
    try {
      // Try Resend first (primary)
      if (this.config.resend?.apiKey) {
        return await this.sendWithResend(campaign, subscribers);
      }
      // Fallback to SendGrid
      if (this.config.sendgrid?.apiKey) {
        return await this.sendWithSendGrid(campaign, subscribers);
      }
      throw new Error('No email service provider configured');
    } catch (error) {
      console.error('ESP send failed:', error);
      throw error;
    }
  }
}

// ============================================
// N8N INTEGRATION SERVICE
// ============================================

import { N8N_CONFIG, getWebhookUrl } from '../config/integrations';

class N8nIntegration {
  // Map event types to webhook keys
  private readonly eventToWebhookMap: Record<string, keyof typeof N8N_CONFIG.webhooks> = {
    'campaign_created': 'emailMarketingAutomation',
    'campaign_updated': 'emailMarketingAutomation',
    'campaign_sending': 'emailMarketingAutomation',
    'campaign_delivery_failed': 'emailMarketingAutomation',
    'subscriber_added': 'emailMarketingAutomation',
    'subscribers_imported': 'emailMarketingAutomation',
    'list_created': 'emailMarketingAutomation',
    'email_event': 'emailPerformanceOptimization',
    'workflow_trigger': 'emailMarketingAutomation',
  };

  // Send event to n8n workflow
  async triggerWebhook(eventType: string, data: any): Promise<void> {
    const webhookKey = this.eventToWebhookMap[eventType];
    if (!webhookKey) {
      console.warn(`No webhook configured for event type: ${eventType}`);
      return;
    }

    try {
      const webhookUrl = getWebhookUrl(webhookKey);

      await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          event_type: eventType,
          timestamp: new Date().toISOString(),
          data
        }),
      });

      console.log(`n8n webhook triggered: ${eventType}`);
    } catch (error) {
      console.error(`n8n webhook failed for ${eventType}:`, error);
    }
  }
}

// ============================================
// MAIN EMAIL MARKETING SERVICE
// ============================================

export class EmailMarketingService {
  private espService: EmailServiceProviders;
  private n8nService: N8nIntegration;

  constructor() {
    this.espService = new EmailServiceProviders({
      resend: {
        apiKey: import.meta.env.VITE_RESEND_API_KEY || '',
        baseUrl: 'https://api.resend.com'
      },
      sendgrid: {
        apiKey: import.meta.env.VITE_SENDGRID_API_KEY || '',
        baseUrl: 'https://api.sendgrid.com/v3'
      }
    });
    this.n8nService = new N8nIntegration();
  }

  // ============================================
  // CAMPAIGN MANAGEMENT
  // ============================================

  async getCampaigns(
    teamId: string,
    clientId?: string,
    page = 1,
    limit = 20,
    status?: string
  ): Promise<EmailMarketingApiResponse<CampaignListResponse>> {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        ...(status && { status }),
        ...(clientId && { clientId })
      });

      const result = await apiCall<{ campaigns: EmailCampaign[]; pagination: any }>(
        `/email-marketing/campaigns?${params}`
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      return {
        success: true,
        data: {
          campaigns: result.data?.campaigns || [],
          total: result.data?.pagination?.total || 0,
          page,
          limit
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch campaigns'
      };
    }
  }

  async createCampaign(campaignData: CreateCampaignForm, teamId: string, clientId?: string): Promise<EmailMarketingApiResponse<EmailCampaign>> {
    try {
      const result = await apiCall<EmailCampaign>('/email-marketing/campaigns', {
        method: 'POST',
        body: JSON.stringify({ ...campaignData, clientId })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      // Trigger n8n workflow
      await this.n8nService.triggerWebhook('campaign_created', {
        campaign_id: result.data?.id,
        agency_id: teamId,
        client_id: clientId,
        campaign_data: campaignData
      });

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create campaign'
      };
    }
  }

  async updateCampaign(campaignId: string, updates: Partial<EmailCampaign>): Promise<EmailMarketingApiResponse<EmailCampaign>> {
    try {
      const result = await apiCall<EmailCampaign>(`/email-marketing/campaigns/${campaignId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      // Trigger n8n workflow
      await this.n8nService.triggerWebhook('campaign_updated', {
        campaign_id: campaignId,
        updates
      });

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update campaign'
      };
    }
  }

  async sendCampaign(campaignId: string): Promise<EmailMarketingApiResponse<{ deliveryStatus: any }>> {
    try {
      console.log(`🚀 Starting campaign delivery via backend API for: ${campaignId}`);

      // Get auth token
      const token = getAuthToken();

      // Call backend API to send campaign - use relative URL in production
      const apiBase = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');
      const response = await fetch(`${apiBase}/api/email-marketing/campaigns/${campaignId}/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send campaign');
      }

      console.log(`✅ Campaign delivery initiated: ${result.data?.totalSubscribers || 0} subscribers`);

      // Trigger n8n workflow for campaign sent event
      await this.n8nService.triggerWebhook('campaign_sending', {
        campaign_id: campaignId,
        total_subscribers: result.data?.totalSubscribers || 0,
        status: 'sending',
        timestamp: new Date().toISOString()
      });

      return {
        success: true,
        data: {
          deliveryStatus: {
            campaignId,
            totalSubscribers: result.data?.totalSubscribers || 0,
            status: 'sending',
            message: result.message
          }
        }
      };

    } catch (error) {
      console.error(`💥 Campaign delivery failed for ${campaignId}:`, error);

      // Trigger n8n workflow for failure
      await this.n8nService.triggerWebhook('campaign_delivery_failed', {
        campaign_id: campaignId,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to deliver campaign'
      };
    }
  }

  // Get delivery status from backend API
  async getCampaignDeliveryStatus(campaignId: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/campaigns/${campaignId}/delivery-status`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return {
        success: true,
        data: result.data || null
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get delivery status'
      };
    }
  }

  // Get ESP configuration from backend API
  async getESPConfiguration(): Promise<EmailMarketingApiResponse<any[]>> {
    try {
      const result = await apiCall<{ providers: any[] }>('/email-marketing/providers');

      if (!result.success) {
        throw new Error(result.error);
      }

      return {
        success: true,
        data: result.data?.providers || []
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get ESP configuration'
      };
    }
  }

  // ============================================
  // SUBSCRIBER MANAGEMENT
  // ============================================

  async getSubscribers(
    teamId: string,
    clientId?: string,
    listId?: string,
    page = 1,
    limit = 50
  ): Promise<EmailMarketingApiResponse<SubscriberListResponse>> {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        ...(listId && { listId }),
        ...(clientId && { clientId })
      });

      const result = await apiCall<{ subscribers: EmailSubscriber[]; pagination: any }>(
        `/email-marketing/subscribers?${params}`
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      return {
        success: true,
        data: {
          subscribers: result.data?.subscribers || [],
          total: result.data?.pagination?.total || 0,
          page,
          limit
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch subscribers'
      };
    }
  }

  async createSubscriber(subscriberData: Partial<EmailSubscriber>): Promise<EmailMarketingApiResponse<EmailSubscriber>> {
    try {
      const result = await apiCall<EmailSubscriber>('/email-marketing/subscribers', {
        method: 'POST',
        body: JSON.stringify(subscriberData)
      });

      if (!result.success) {
        // Check for duplicate error
        if (result.error?.includes('already exists')) {
          return {
            success: false,
            error: 'Subscriber with this email already exists'
          };
        }
        throw new Error(result.error);
      }

      const data = result.data!;

      // Trigger n8n workflow
      await this.n8nService.triggerWebhook('subscriber_added', {
        subscriber_id: data.id,
        email: data.email,
        agency_id: data.agency_id,
        client_id: data.client_id,
        source: data.source
      });

      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create subscriber'
      };
    }
  }

  async importSubscribers(importData: ImportSubscribersForm, teamId: string): Promise<EmailMarketingApiResponse<{ imported: number; skipped: number }>> {
    try {
      // Parse CSV data on frontend
      const lines = importData.csvData.split('\n');
      const headers = lines[0].split(',').map(h => h.trim());
      const subscribers = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const values = line.split(',');
        if (values.length === headers.length) {
          const subscriber: Record<string, any> = {
            tags: importData.tags,
            source: 'import'
          };

          headers.forEach((header, index) => {
            const mappedField = importData.fieldMapping[header];
            if (mappedField && values[index]) {
              subscriber[mappedField] = values[index].trim();
            }
          });

          if (subscriber.email) {
            subscribers.push(subscriber);
          }
        }
      }

      // Send to backend API for batch import
      const result = await apiCall<{ imported: number; skipped: number; errors?: string[] }>(
        '/email-marketing/subscribers/import',
        {
          method: 'POST',
          body: JSON.stringify({
            subscribers,
            listId: importData.listId,
            tags: importData.tags
          })
        }
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      const { imported = 0, skipped = 0 } = result.data || {};

      // Trigger n8n workflow
      await this.n8nService.triggerWebhook('subscribers_imported', {
        agency_id: teamId,
        list_id: importData.listId,
        imported_count: imported,
        skipped_count: skipped
      });

      return {
        success: true,
        data: { imported, skipped }
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to import subscribers'
      };
    }
  }

  // ============================================
  // LIST MANAGEMENT
  // ============================================

  async getLists(teamId: string, clientId?: string): Promise<EmailMarketingApiResponse<EmailList[]>> {
    try {
      const params = new URLSearchParams();
      if (clientId) params.append('clientId', clientId);

      const result = await apiCall<{ lists: EmailList[] }>(
        `/email-marketing/lists?${params}`
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data?.lists || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch lists'
      };
    }
  }

  async createList(listData: CreateListForm, teamId: string, clientId?: string): Promise<EmailMarketingApiResponse<EmailList>> {
    try {
      const result = await apiCall<EmailList>('/email-marketing/lists', {
        method: 'POST',
        body: JSON.stringify({ ...listData, clientId })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      const data = result.data!;

      // Trigger n8n workflow
      await this.n8nService.triggerWebhook('list_created', {
        list_id: data.id,
        agency_id: teamId,
        client_id: clientId,
        list_data: listData
      });

      return { success: true, data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create list'
      };
    }
  }

  // ============================================
  // ANALYTICS & REPORTING
  // ============================================

  async getCampaignAnalytics(campaignId: string): Promise<EmailMarketingApiResponse<EmailAnalytics>> {
    try {
      const result = await apiCall<EmailAnalytics>(`/email-marketing/campaigns/${campaignId}/analytics`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch analytics'
      };
    }
  }

  // ============================================
  // DOUBLE OPT-IN WORKFLOW
  // ============================================

  async sendDoubleOptInConfirmation(subscriberId: string): Promise<EmailMarketingApiResponse<{ email: string; sentAt: Date }>> {
    try {
      const result = await apiCall<{ email: string; sentAt: Date }>('/email-marketing/subscribers/send-confirmation', {
        method: 'POST',
        body: JSON.stringify({ subscriberId })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send confirmation email'
      };
    }
  }

  async confirmSubscription(token: string, subscriberId: string): Promise<EmailMarketingApiResponse<{ email: string; confirmedAt: Date }>> {
    try {
      const result = await apiCall<{ email: string; confirmedAt: Date }>('/email-marketing/subscribers/confirm', {
        method: 'POST',
        body: JSON.stringify({ token, subscriberId })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to confirm subscription'
      };
    }
  }

  async resendConfirmation(subscriberId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>('/email-marketing/subscribers/resend-confirmation', {
        method: 'POST',
        body: JSON.stringify({ subscriberId })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to resend confirmation'
      };
    }
  }

  // ============================================
  // GDPR CONSENT MANAGEMENT
  // ============================================

  async getSubscriberConsent(subscriberId: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/subscribers/${subscriberId}/consent`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get consent records'
      };
    }
  }

  async recordConsent(
    subscriberId: string,
    consent: {
      consentType: 'marketing' | 'data_processing' | 'third_party_sharing' | 'profiling' | 'cookies';
      granted: boolean;
      source?: string;
      consentText: string;
    }
  ): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/subscribers/${subscriberId}/consent`, {
        method: 'POST',
        body: JSON.stringify(consent)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record consent'
      };
    }
  }

  async exportConsentData(subscriberId: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/consent/export/${subscriberId}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to export consent data'
      };
    }
  }

  async deleteSubscriberData(subscriberId: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/subscribers/${subscriberId}/data`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete subscriber data'
      };
    }
  }

  // ============================================
  // BOUNCE & SUPPRESSION LIST MANAGEMENT
  // ============================================

  async getBounces(page = 1, limit = 50, bounceType?: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        ...(bounceType && { bounceType })
      });

      const result = await apiCall<any>(`/email-marketing/bounces?${params}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get bounces'
      };
    }
  }

  async getSuppressionList(page = 1, limit = 100): Promise<EmailMarketingApiResponse<any>> {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit)
      });

      const result = await apiCall<any>(`/email-marketing/suppression-list?${params}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get suppression list'
      };
    }
  }

  async addToSuppressionList(emails: string[], reason?: string): Promise<EmailMarketingApiResponse<{ added: number; skipped: number }>> {
    try {
      const result = await apiCall<{ added: number; skipped: number }>('/email-marketing/suppression-list/add', {
        method: 'POST',
        body: JSON.stringify({ emails, reason })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add to suppression list'
      };
    }
  }

  async removeFromSuppressionList(email: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/suppression-list/${encodeURIComponent(email)}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: undefined };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove from suppression list'
      };
    }
  }

  async checkSuppression(emails: string[]): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>('/email-marketing/check-suppression', {
        method: 'POST',
        body: JSON.stringify({ emails })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check suppression status'
      };
    }
  }

  // ============================================
  // SMART SEND-TIME OPTIMIZATION
  // ============================================

  async getOptimalSendTimes(listId?: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const params = new URLSearchParams();
      if (listId) params.append('listId', listId);

      const result = await apiCall<any>(`/email-marketing/optimal-send-times?${params}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get optimal send times'
      };
    }
  }

  async getActivityHeatmap(): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>('/email-marketing/subscriber-activity-heatmap');

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get activity heatmap'
      };
    }
  }

  // ============================================
  // EMAIL TEMPLATES
  // ============================================

  async getTemplates(page = 1, limit = 20, category?: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        ...(category && { category })
      });

      const result = await apiCall<any>(`/email-marketing/templates?${params}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get templates'
      };
    }
  }

  async createTemplate(templateData: any): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>('/email-marketing/templates', {
        method: 'POST',
        body: JSON.stringify(templateData)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create template'
      };
    }
  }

  // ============================================
  // EVENT TRACKING (Webhooks from ESPs)
  // ============================================
  // Note: ESP webhook events are handled by the backend directly.
  // The backend receives webhooks from Resend/SendGrid and stores events in MongoDB.
  // This frontend method is kept for potential direct integrations.

  async handleWebhookEvent(eventData: any): Promise<void> {
    try {
      // Send event to backend for processing
      await apiCall('/email-marketing/events', {
        method: 'POST',
        body: JSON.stringify(eventData)
      });

      // Trigger n8n workflows
      const eventType = this.mapESPEventType(eventData.type || eventData.event);
      await this.n8nService.triggerWebhook('email_event', {
        event_type: eventType,
        event_data: eventData
      });
    } catch (error) {
      console.error('Failed to handle webhook event:', error);
    }
  }

  private mapESPEventType(espEventType: string): string {
    const eventMap: Record<string, string> = {
      // Resend events
      'email.sent': 'sent',
      'email.delivered': 'delivered',
      'email.delivery_delayed': 'deferred',
      'email.bounced': 'bounced',
      'email.complained': 'complained',
      'email.opened': 'opened',
      'email.clicked': 'clicked',

      // SendGrid events
      'processed': 'sent',
      'delivered': 'delivered',
      'open': 'opened',
      'click': 'clicked',
      'bounce': 'bounced',
      'dropped': 'bounced',
      'spamreport': 'complained',
      'unsubscribe': 'unsubscribed',
      'group_unsubscribe': 'unsubscribed'
    };

    return eventMap[espEventType] || espEventType;
  }

  // ============================================
  // EMAIL DOMAIN MANAGEMENT
  // ============================================

  async getEmailDomains(clientId?: string): Promise<EmailMarketingApiResponse<{ domains: any[]; hasVerifiedDomain: boolean }>> {
    const params = new URLSearchParams();
    if (clientId) params.append('clientId', clientId);
    return apiCall(`/email-domains?${params}`);
  }

  async addEmailDomain(domain: string, clientId?: string): Promise<EmailMarketingApiResponse<any>> {
    return apiCall('/email-domains', {
      method: 'POST',
      body: JSON.stringify({ domain, clientId })
    });
  }

  async verifyEmailDomain(domainId: string): Promise<EmailMarketingApiResponse<any>> {
    return apiCall(`/email-domains/${domainId}/verify`, {
      method: 'POST'
    });
  }

  async getEmailDomain(domainId: string): Promise<EmailMarketingApiResponse<any>> {
    return apiCall(`/email-domains/${domainId}`);
  }

  async updateEmailDomain(domainId: string, data: { defaultFromEmail?: string; defaultFromName?: string }): Promise<EmailMarketingApiResponse<any>> {
    return apiCall(`/email-domains/${domainId}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    });
  }

  async deleteEmailDomain(domainId: string): Promise<EmailMarketingApiResponse<any>> {
    return apiCall(`/email-domains/${domainId}`, {
      method: 'DELETE'
    });
  }

  async checkHasVerifiedDomain(clientId?: string): Promise<EmailMarketingApiResponse<{ hasVerifiedDomain: boolean; domain: string | null; fromEmail: string | null }>> {
    const params = new URLSearchParams();
    if (clientId) params.append('clientId', clientId);
    return apiCall(`/email-domains/check/has-verified?${params}`);
  }

  // ============================================
  // CRM INTEGRATION
  // ============================================

  /**
   * Get CRM contacts available for email import
   */
  async getCrmContacts(options: {
    clientId?: string;
    search?: string;
    page?: number;
    limit?: number;
    excludeExisting?: boolean;
  } = {}): Promise<EmailMarketingApiResponse<{
    contacts: Array<{
      id: string;
      firstName: string;
      lastName: string;
      fullName: string;
      email: string;
      company?: string;
      jobTitle?: string;
      phone?: string;
      tags: string[];
      leadScore: number;
      lifecycleStage: string;
      createdAt: string;
    }>;
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    stats: {
      totalCrmContacts: number;
      alreadyImported: number;
      availableToImport: number;
    };
  }>> {
    const params = new URLSearchParams();
    if (options.clientId) params.append('clientId', options.clientId);
    if (options.search) params.append('search', options.search);
    if (options.page) params.append('page', options.page.toString());
    if (options.limit) params.append('limit', options.limit.toString());
    if (options.excludeExisting !== undefined) params.append('excludeExisting', options.excludeExisting.toString());

    return apiCall(`/email-marketing/crm/contacts?${params}`);
  }

  /**
   * Import CRM contacts as email subscribers
   */
  async importCrmContacts(data: {
    contactIds: string[];
    listIds: string[];
    clientId?: string;
    tags?: string[];
    syncEnabled?: boolean;
  }): Promise<EmailMarketingApiResponse<{
    imported: number;
    updated: number;
    skipped: number;
    errors: string[];
    total: number;
  }>> {
    return apiCall('/email-marketing/crm/import', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * Get CRM integration statistics
   */
  async getCrmStats(clientId?: string): Promise<EmailMarketingApiResponse<{
    totalCrmContacts: number;
    linkedSubscribers: number;
    availableToImport: number;
    syncEnabledCount: number;
    syncDisabledCount: number;
  }>> {
    const params = new URLSearchParams();
    if (clientId) params.append('clientId', clientId);
    return apiCall(`/email-marketing/crm/stats?${params}`);
  }

  /**
   * Sync email engagement back to CRM
   */
  async syncEngagementToCrm(data: {
    subscriberId: string;
    engagementType: 'email_sent' | 'email_opened' | 'email_clicked' | 'email_bounced' | 'email_unsubscribed';
    campaignId?: string;
    metadata?: Record<string, any>;
  }): Promise<EmailMarketingApiResponse<{ synced: boolean; message: string }>> {
    return apiCall('/email-marketing/crm/sync-engagement', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // ============================================
  // N8N WORKFLOW INTEGRATION - AI EMAIL GENERATION
  // ============================================

  /**
   * Generate AI email preview using n8n workflow
   */
  async generateAIEmailPreview(data: {
    campaign_id?: string;
    company_name: string;
    url: string;
    action_type?: 'promotional' | 'newsletter' | 'announcement' | 'welcome' | 'follow_up';
    trigger_event?: string;
    brand_voice?: 'professional' | 'friendly' | 'casual' | 'formal' | 'persuasive';
    target_audience?: string;
    sender_name?: string;
    generate_subject?: boolean;
    generate_content?: boolean;
    personalize_subject_with_name?: boolean;
    subject_line?: string;
    email_content?: string;
    regeneration_hint?: string;
    client_id?: string;
  }): Promise<EmailMarketingApiResponse<{
    status: string;
    preview_id: string;
    campaign_id: string;
    subject_line: string;
    email_content: string;
    generated: {
      subject: boolean;
      content: boolean;
    };
    personalize_subject_with_name: boolean;
    company_name: string;
    brand_voice: string;
    target_audience: string;
  }>> {
    return apiCall('/email-marketing/n8n/generate-preview', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * Send approved emails or regenerate content via n8n workflow
   */
  async sendOrRegenerateEmails(data: {
    action: 'approve' | 'regenerate_subject' | 'regenerate_content' | 'regenerate_both';
    preview_id?: string;
    campaign_id: string;
    company_name?: string;
    url?: string;
    action_type?: string;
    trigger_event?: string;
    brand_voice?: string;
    target_audience?: string;
    sender_name?: string;
    subject_line?: string;
    email_content?: string;
    email_sender?: string;
    reply_to_email?: string;
    subscriber_email_list?: Array<{ email: string; name?: string }>;
    personalize_subject_with_name?: boolean;
    regeneration_hint?: string;
  }): Promise<EmailMarketingApiResponse<{
    status: string;
    campaign_id: string;
    total_emails?: number;
    emails?: Array<{
      to: string;
      to_name?: string;
      from: string;
      reply_to: string;
      subject: string;
      html_body: string;
      campaign_id: string;
      email_index: number;
      personalized: boolean;
    }>;
    // Regeneration response fields
    preview_id?: string;
    subject_line?: string;
    email_content?: string;
    generated?: {
      subject: boolean;
      content: boolean;
    };
    // Send results from backend
    sendResults?: {
      sent: number;
      failed: number;
      errors: Array<{ email: string; error: string }>;
    };
  }>> {
    return apiCall('/email-marketing/n8n/send-or-regenerate', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // ============================================
  // N8N WORKFLOW INTEGRATION - A/B TESTING
  // ============================================

  /**
   * Generate A/B test email variants using n8n workflow
   */
  async generateABVariants(data: {
    companyInfo?: {
      companyName: string;
      fromEmail?: string;
      fromName?: string;
    };
    campaignGoal: string;
    productDetails?: string;
    targetAudience?: string;
    tone?: 'professional' | 'friendly' | 'casual' | 'formal' | 'persuasive' | 'urgent';
    keyMessage?: string;
    cta?: string;
    destinationUrl: string;
  }): Promise<EmailMarketingApiResponse<{
    success: boolean;
    message: string;
    sessionId: string;
    userId: string;
    actions: string[];
    variants: {
      variantA: {
        subject: string;
        content: string;
      };
      variantB: {
        subject: string;
        content: string;
      };
    };
  }>> {
    return apiCall('/email-marketing/n8n/ab/generate-variants', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * Regenerate specific A/B variant
   */
  async regenerateABVariant(data: {
    sessionId: string;
    regenerateType: 'A' | 'B' | 'both';
  }): Promise<EmailMarketingApiResponse<{
    success: boolean;
    message: string;
    sessionId: string;
    userId: string;
    actions: string[];
    variants: {
      variantA: {
        subject: string;
        content: string;
      };
      variantB: {
        subject: string;
        content: string;
      };
    };
  }>> {
    return apiCall('/email-marketing/n8n/ab/regenerate-variant', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * Start A/B test campaign
   */
  async startABCampaign(data: {
    sessionId: string;
    emailList: Array<{ email: string; name?: string }>;
    companyInfo?: {
      fromEmail: string;
      fromName: string;
    };
  }): Promise<EmailMarketingApiResponse<{
    success: boolean;
    message: string;
    campaignId: string;
    userId: string;
    fromEmail: string;
    fromName: string;
    stats: {
      totalEmails: number;
      variantASent: number;
      variantBSent: number;
    };
    emails: Array<{
      emailId: string;
      recipientEmail: string;
      recipientName: string;
      subject: string;
      html: string;
      variantId: 'A' | 'B';
    }>;
    sendResults?: {
      sent: number;
      failed: number;
      errors: Array<{ email: string; error: string }>;
    };
  }>> {
    return apiCall('/email-marketing/n8n/ab/start-campaign', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  /**
   * Analyze A/B test campaign performance
   */
  async analyzeABCampaign(data: {
    campaignId: string;
    campaignName?: string;
  }): Promise<EmailMarketingApiResponse<{
    success: boolean;
    campaignId: string;
    campaignName: string;
    userId: string;
    analyzedAt: string;
    metrics: {
      overall: {
        totalSent: number;
        totalOpened: number;
        totalClicked: number;
        openRate: number;
        clickRate: number;
        clickToOpenRate: number;
      };
      variantA: {
        sent: number;
        opens: number;
        clicks: number;
        openRate: number;
        clickRate: number;
      };
      variantB: {
        sent: number;
        opens: number;
        clicks: number;
        openRate: number;
        clickRate: number;
      };
    };
    performance: {
      overall: string;
      openRate: string;
      clickRate: string;
      clickToOpenRate: string;
      score: number;
      grade: string;
    };
    abTestResults: {
      winner: string;
      winnerVariant: 'A' | 'B' | null;
      confidence: number;
      variantComparison: {
        openRateDifference: number;
        clickRateDifference: number;
      };
      recommendation: string;
    };
    recommendations: Array<{
      category: string;
      priority: 'high' | 'medium' | 'low';
      current: string;
      target: string;
      issue: string;
      suggestions: string[];
      estimatedImpact: string;
    }>;
    summary: {
      totalRecommendations: number;
      highPriority: number;
      mediumPriority: number;
      lowPriority: number;
      optimizationScore: number;
      performanceGrade: string;
    };
    benchmarks: {
      openRate: { excellent: number; good: number; average: number; poor: number };
      clickRate: { excellent: number; good: number; average: number; poor: number };
      clickToOpenRate: { excellent: number; good: number; average: number; poor: number };
    };
  }>> {
    return apiCall('/email-marketing/n8n/ab/analyze', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // ============================================
  // MISSING METHODS - CAMPAIGN MANAGEMENT
  // ============================================

  async deleteCampaign(campaignId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/campaigns/${campaignId}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete campaign'
      };
    }
  }

  // ============================================
  // MISSING METHODS - SUBSCRIBER MANAGEMENT
  // ============================================

  async updateSubscriber(subscriberId: string, updates: Partial<EmailSubscriber>): Promise<EmailMarketingApiResponse<EmailSubscriber>> {
    try {
      const result = await apiCall<EmailSubscriber>(`/email-marketing/subscribers/${subscriberId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update subscriber'
      };
    }
  }

  async deleteSubscriber(subscriberId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/subscribers/${subscriberId}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete subscriber'
      };
    }
  }

  // ============================================
  // MISSING METHODS - LIST MANAGEMENT
  // ============================================

  async updateList(listId: string, updates: Partial<EmailList>): Promise<EmailMarketingApiResponse<EmailList>> {
    try {
      const result = await apiCall<EmailList>(`/email-marketing/lists/${listId}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update list'
      };
    }
  }

  async deleteList(listId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/lists/${listId}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete list'
      };
    }
  }

  async addSubscribersToList(listId: string, subscriberIds: string[]): Promise<EmailMarketingApiResponse<{ added: number }>> {
    try {
      const result = await apiCall<{ added: number }>(`/email-marketing/lists/${listId}/subscribers`, {
        method: 'POST',
        body: JSON.stringify({ subscriberIds })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add subscribers to list'
      };
    }
  }

  async removeSubscribersFromList(listId: string, subscriberIds: string[]): Promise<EmailMarketingApiResponse<{ removed: number }>> {
    try {
      const result = await apiCall<{ removed: number }>(`/email-marketing/lists/${listId}/subscribers`, {
        method: 'DELETE',
        body: JSON.stringify({ subscriberIds })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove subscribers from list'
      };
    }
  }

  // ============================================
  // MISSING METHODS - WORKFLOWS
  // ============================================

  async getWorkflows(teamId: string, clientId?: string): Promise<EmailMarketingApiResponse<EmailWorkflow[]>> {
    try {
      const params = new URLSearchParams();
      if (clientId) params.append('clientId', clientId);

      const result = await apiCall<{ workflows: EmailWorkflow[] }>(
        `/email-marketing/workflows?${params}`
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data?.workflows || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch workflows'
      };
    }
  }

  // ============================================
  // MISSING METHODS - ANALYTICS
  // ============================================

  async getOverallAnalytics(teamId: string, dateRange?: { start: string; end: string }): Promise<EmailMarketingApiResponse<any>> {
    try {
      const params = new URLSearchParams();
      if (dateRange) {
        params.append('startDate', dateRange.start);
        params.append('endDate', dateRange.end);
      }

      const result = await apiCall<any>(`/email-marketing/analytics/overview?${params}`);

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch overall analytics'
      };
    }
  }

  async exportCampaignAnalytics(campaignId: string, format: 'csv' | 'pdf' = 'csv'): Promise<EmailMarketingApiResponse<{ downloadUrl: string }>> {
    try {
      const result = await apiCall<{ downloadUrl: string }>(
        `/email-marketing/campaigns/${campaignId}/export?format=${format}`
      );

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to export analytics'
      };
    }
  }

  // ============================================
  // MISSING METHODS - A/B TESTING (Store wrappers)
  // ============================================

  async createABTest(campaignId: string, testConfig: any): Promise<EmailMarketingApiResponse<any>> {
    // This wraps the n8n generate-variants endpoint for store compatibility
    return this.generateABVariants({
      campaignGoal: testConfig.goal || 'engagement',
      productDetails: testConfig.productDetails,
      targetAudience: testConfig.targetAudience,
      tone: testConfig.tone || 'professional',
      keyMessage: testConfig.keyMessage,
      cta: testConfig.cta,
      destinationUrl: testConfig.destinationUrl
    });
  }

  async getABTestResults(campaignId: string): Promise<EmailMarketingApiResponse<any>> {
    // This wraps the n8n analyze endpoint for store compatibility
    return this.analyzeABCampaign({
      campaignId,
      include_recommendations: true
    });
  }

  async selectABTestWinner(campaignId: string, variant: 'A' | 'B'): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/ab-testing/${campaignId}/select-winner`, {
        method: 'POST',
        body: JSON.stringify({ winner: variant })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to select A/B test winner'
      };
    }
  }

  // ============================================
  // MISSING METHODS - N8N WEBHOOK MANAGEMENT
  // ============================================

  async getN8nWebhooks(teamId: string): Promise<EmailMarketingApiResponse<N8nWebhook[]>> {
    try {
      const result = await apiCall<{ webhooks: N8nWebhook[] }>('/email-marketing/n8n/webhooks');

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data?.webhooks || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch n8n webhooks'
      };
    }
  }

  async setupN8nWebhook(webhookData: Partial<N8nWebhook>): Promise<EmailMarketingApiResponse<N8nWebhook>> {
    try {
      const result = await apiCall<N8nWebhook>('/email-marketing/n8n/webhooks', {
        method: 'POST',
        body: JSON.stringify(webhookData)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data! };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to setup n8n webhook'
      };
    }
  }

  async triggerN8nWorkflow(workflowId: string, data: any): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/n8n/workflows/${workflowId}/trigger`, {
        method: 'POST',
        body: JSON.stringify(data)
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to trigger n8n workflow'
      };
    }
  }

  // ============================================
  // MISSING METHODS - AUTOMATION RULES
  // ============================================

  async getAutomationRules(teamId: string): Promise<EmailMarketingApiResponse<any[]>> {
    try {
      const result = await apiCall<{ rules: any[] }>('/email-marketing/automation-rules');

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data?.rules || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch automation rules'
      };
    }
  }

  async toggleAutomationRule(ruleId: string): Promise<EmailMarketingApiResponse<any>> {
    try {
      const result = await apiCall<any>(`/email-marketing/automation-rules/${ruleId}/toggle`, {
        method: 'PUT'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to toggle automation rule'
      };
    }
  }

  async deleteAutomationRule(ruleId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/automation-rules/${ruleId}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete automation rule'
      };
    }
  }

  /**
   * Send test email to verify campaign before sending
   */
  async sendTestEmail(campaignId: string, emails: string[]): Promise<EmailMarketingApiResponse<{
    sent: number;
    failed: number;
    results: Array<{ email: string; success: boolean; error?: string }>;
  }>> {
    try {
      const result = await apiCall<{
        sent: number;
        failed: number;
        results: Array<{ email: string; success: boolean; error?: string }>;
      }>(`/email-marketing/campaigns/${campaignId}/test-send`, {
        method: 'POST',
        body: JSON.stringify({ emails })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send test email'
      };
    }
  }

  // ============================================
  // GMAIL OAUTH METHODS
  // ============================================

  /**
   * Get Gmail OAuth URL for connecting account
   */
  async getGmailAuthUrl(): Promise<string | null> {
    try {
      const result = await apiCall<{ authUrl: string }>('/email-marketing/gmail/auth');
      return result.success ? result.data?.authUrl || null : null;
    } catch (error) {
      console.error('Failed to get Gmail auth URL:', error);
      return null;
    }
  }

  /**
   * Get connected Gmail accounts
   */
  async getConnectedGmailAccounts(): Promise<EmailMarketingApiResponse<GmailAccount[]>> {
    try {
      const result = await apiCall<GmailAccount[]>('/email-marketing/gmail/accounts');

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data || [] };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch Gmail accounts'
      };
    }
  }

  /**
   * Disconnect a Gmail account
   */
  async disconnectGmailAccount(accountId: string): Promise<EmailMarketingApiResponse<void>> {
    try {
      const result = await apiCall<void>(`/email-marketing/gmail/accounts/${accountId}`, {
        method: 'DELETE'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disconnect Gmail account'
      };
    }
  }

  /**
   * Test Gmail account connection
   */
  async testGmailAccount(accountId: string): Promise<EmailMarketingApiResponse<{ message: string }>> {
    try {
      const result = await apiCall<{ message: string }>(`/email-marketing/gmail/accounts/${accountId}/test`, {
        method: 'POST'
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to test Gmail account'
      };
    }
  }

  /**
   * Send test email from Gmail account
   */
  async sendGmailTestEmail(accountId: string, toEmail: string): Promise<EmailMarketingApiResponse<{ messageId?: string }>> {
    try {
      const result = await apiCall<{ messageId?: string }>(`/email-marketing/gmail/accounts/${accountId}/send-test`, {
        method: 'POST',
        body: JSON.stringify({ toEmail })
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send test email'
      };
    }
  }

  /**
   * Get Gmail OAuth status and capacity
   */
  async getGmailStatus(): Promise<EmailMarketingApiResponse<GmailStatus>> {
    try {
      const result = await apiCall<GmailStatus>('/email-marketing/gmail/status');

      if (!result.success) {
        throw new Error(result.error);
      }

      return { success: true, data: result.data };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get Gmail status'
      };
    }
  }
}

// Gmail types
export interface GmailAccount {
  id: string;
  email: string;
  displayName?: string;
  dailyLimit: number;
  sentToday: number;
  remainingCapacity: number;
  isConnected: boolean;
  connectionError?: string;
  lastUsedAt?: string;
  createdAt: string;
}

export interface GmailStatus {
  isConfigured: boolean;
  connectedAccounts: number;
  totalDailyCapacity: number;
  totalRemainingCapacity: number;
}

// Export singleton instance
export const emailMarketingService = new EmailMarketingService();
export default emailMarketingService;