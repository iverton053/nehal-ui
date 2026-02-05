/**
 * Email CRM Sync Service
 *
 * Syncs email marketing engagement events to CRM as activities.
 * Tracks opens, clicks, replies, unsubscribes, and bounces.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { crmValidationService } from './crmValidationService';
import { rateLimiterService } from './rateLimiterService';

export type EmailEventType =
  | 'email_sent'
  | 'email_opened'
  | 'email_clicked'
  | 'email_replied'
  | 'email_bounced'
  | 'email_unsubscribed'
  | 'campaign_engaged';

interface EmailEvent {
  contactId?: string;
  contactEmail: string;
  eventType: EmailEventType;
  campaignId?: string;
  campaignName?: string;
  emailSubject?: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
}

interface CrmActivity {
  type: string;
  title: string;
  description: string;
  metadata?: Record<string, unknown>;
}

class EmailCrmSyncService {
  private static instance: EmailCrmSyncService;
  private syncQueue: EmailEvent[] = [];
  private isSyncing = false;
  private batchSize = 10;
  private batchDelay = 2000;

  private constructor() {}

  static getInstance(): EmailCrmSyncService {
    if (!EmailCrmSyncService.instance) {
      EmailCrmSyncService.instance = new EmailCrmSyncService();
    }
    return EmailCrmSyncService.instance;
  }

  private async findContactByEmail(email: string): Promise<string | null> {
    try {
      const response = await rateLimiterService.executeWithRetry(
        () => fetch(
          `${API_BASE_URL}/crm/contacts?email=${encodeURIComponent(email)}`,
          { headers: getAuthHeaders() }
        ),
        'default'
      );
      if (response.ok) {
        const data = await response.json();
        return data.contacts?.[0]?.id || null;
      }
    } catch (error) {
      console.error('[EmailCrmSync] Failed to find contact:', error);
    }
    return null;
  }

  private formatActivity(event: EmailEvent): CrmActivity {
    const titles: Record<EmailEventType, string> = {
      email_sent: 'Email Sent',
      email_opened: 'Email Opened',
      email_clicked: 'Email Link Clicked',
      email_replied: 'Email Reply Received',
      email_bounced: 'Email Bounced',
      email_unsubscribed: 'Contact Unsubscribed',
      campaign_engaged: 'Campaign Engagement'
    };

    const descriptions: Record<EmailEventType, string> = {
      email_sent: `Sent email: "${event.emailSubject || 'Unknown'}"`,
      email_opened: `Opened email: "${event.emailSubject || 'Unknown'}"`,
      email_clicked: `Clicked link in "${event.emailSubject || 'Unknown'}": ${event.linkUrl || 'N/A'}`,
      email_replied: `Replied to email: "${event.emailSubject || 'Unknown'}"`,
      email_bounced: `Email bounced: "${event.emailSubject || 'Unknown'}"`,
      email_unsubscribed: `Unsubscribed from ${event.campaignName || 'email list'}`,
      campaign_engaged: `Engaged with campaign: "${event.campaignName || 'Unknown'}"`
    };

    return {
      type: event.eventType,
      title: titles[event.eventType],
      description: descriptions[event.eventType],
      metadata: {
        campaignId: event.campaignId,
        campaignName: event.campaignName,
        emailSubject: event.emailSubject,
        linkUrl: event.linkUrl,
        ...event.metadata
      }
    };
  }

  private async syncEventToCrm(event: EmailEvent): Promise<boolean> {
    try {
      // Validate email before syncing
      const emailValidation = crmValidationService.validateEmail(event.contactEmail);
      if (!emailValidation.valid) {
        console.warn('[EmailCrmSync] Invalid email, skipping:', emailValidation.error);
        return false;
      }

      const sanitizedEmail = emailValidation.sanitized;
      let contactId = event.contactId;

      if (!contactId) {
        contactId = await this.findContactByEmail(sanitizedEmail);
      }

      if (!contactId) {
        console.log('[EmailCrmSync] No CRM contact found for:', sanitizedEmail);
        return false;
      }

      // Validate and format activity
      const activity = this.formatActivity(event);
      const activityValidation = crmValidationService.validateActivity({
        type: activity.type,
        title: activity.title,
        description: activity.description,
        metadata: activity.metadata
      });

      if (!activityValidation.valid) {
        console.warn('[EmailCrmSync] Invalid activity data:', activityValidation.errors);
        return false;
      }

      const response = await rateLimiterService.executeWithRetry(
        () => fetch(
          `${API_BASE_URL}/crm/contacts/${contactId}/activities`,
          {
            method: 'POST',
            headers: {
              ...getAuthHeaders(),
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              type: activityValidation.sanitized.type,
              title: activityValidation.sanitized.title,
              description: activityValidation.sanitized.description,
              metadata: activityValidation.sanitized.metadata
            })
          }
        ),
        'default'
      );

      if (response.ok) {
        console.log('[EmailCrmSync] Activity logged:', event.eventType);
        return true;
      }
    } catch (error) {
      console.error('[EmailCrmSync] Failed to sync event:', error);
    }
    return false;
  }

  private async processQueue(): Promise<void> {
    if (this.isSyncing || this.syncQueue.length === 0) return;

    this.isSyncing = true;
    const batch = this.syncQueue.splice(0, this.batchSize);

    for (const event of batch) {
      await this.syncEventToCrm(event);
    }

    this.isSyncing = false;

    if (this.syncQueue.length > 0) {
      setTimeout(() => this.processQueue(), this.batchDelay);
    }
  }

  // Public API methods
  async onEmailSent(email: string, subject: string, campaignId?: string, campaignName?: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_sent',
      emailSubject: subject,
      campaignId,
      campaignName
    });
    this.processQueue();
  }

  async onEmailOpened(email: string, subject: string, campaignId?: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_opened',
      emailSubject: subject,
      campaignId
    });
    this.processQueue();
  }

  async onEmailClicked(email: string, subject: string, linkUrl: string, campaignId?: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_clicked',
      emailSubject: subject,
      linkUrl,
      campaignId
    });
    this.processQueue();
  }

  async onEmailReplied(email: string, subject: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_replied',
      emailSubject: subject
    });
    this.processQueue();
  }

  async onEmailBounced(email: string, subject: string, bounceType?: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_bounced',
      emailSubject: subject,
      metadata: { bounceType }
    });
    this.processQueue();
  }

  async onUnsubscribed(email: string, listName?: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'email_unsubscribed',
      campaignName: listName
    });
    this.processQueue();
  }

  async onCampaignEngagement(email: string, campaignId: string, campaignName: string, engagementType: string): Promise<void> {
    this.syncQueue.push({
      contactEmail: email,
      eventType: 'campaign_engaged',
      campaignId,
      campaignName,
      metadata: { engagementType }
    });
    this.processQueue();
  }

  // Bulk sync for batch operations
  async syncBatch(events: EmailEvent[]): Promise<{ synced: number; failed: number }> {
    let synced = 0;
    let failed = 0;

    for (const event of events) {
      const success = await this.syncEventToCrm(event);
      if (success) synced++;
      else failed++;
    }

    return { synced, failed };
  }
}

export const emailCrmSyncService = EmailCrmSyncService.getInstance();
