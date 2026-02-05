/**
 * CRM ↔ Email Marketing Integration Service
 *
 * Syncs contacts between CRM and Email Marketing systems
 * Ensures agencies have unified view of their clients' customers
 */

import { EmailSubscriber } from '../types/emailMarketing';
import { COMPANY_CONFIG } from '../config/api';

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  leadScore: number;
  lifecycleStage: string;
  leadStatus: string;
  tags: string[];
  originalSource: string;
  contactOwner: {
    firstName: string;
    lastName: string;
    email: string;
  };
  // Email integration
  emailSubscriberId?: string;
  emailEngagementScore?: number;
  lastEmailActivity?: Date;
}

export interface UnifiedContact {
  id: string;
  teamId: string;
  clientId: string;

  // Basic Info (shared between CRM and Email)
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  tags: string[];
  customFields: Record<string, any>;

  // CRM-specific data
  crmContactId?: string;
  leadScore: number;
  lifecycleStage: string;
  leadStatus: string;
  contactOwner?: string;
  originalSource: string;

  // Email Marketing-specific data
  emailSubscriberId?: string;
  subscriberStatus: 'active' | 'unsubscribed' | 'bounced' | 'complained' | 'pending';
  engagementScore: number;
  totalEmailOpens: number;
  totalEmailClicks: number;
  avgOpenRate: number;
  avgClickRate: number;
  lastEmailOpenedAt?: Date;
  lastEmailClickedAt?: Date;
  emailOptIn: boolean;
  emailFrequency: 'daily' | 'weekly' | 'monthly' | 'as_needed';

  // Integration metadata
  source: 'crm' | 'email_marketing' | 'both';
  syncedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailCampaignTarget {
  type: 'all' | 'crm_segment' | 'email_list' | 'custom';

  // CRM segment criteria
  crmSegment?: {
    leadScoreMin?: number;
    leadScoreMax?: number;
    lifecycleStages?: string[];
    leadStatuses?: string[];
    tags?: string[];
    contactOwners?: string[];
    hasEmailActivity?: boolean;
    emailEngagementMin?: number;
  };

  // Email list IDs
  listIds?: string[];

  // Manual contact selection
  contactIds?: string[];
}

export interface EmailActivityForCRM {
  contactId: string;
  emailCampaignId?: string;
  emailCampaignName?: string;
  activityType: 'email_sent' | 'email_opened' | 'email_clicked' | 'email_bounced' | 'email_unsubscribed';
  subject: string;
  timestamp: Date;
  metadata?: {
    clickedUrl?: string;
    openCount?: number;
    clickCount?: number;
    deviceType?: string;
    location?: string;
  };
}

class CRMEmailIntegrationService {
  private static instance: CRMEmailIntegrationService;

  public static getInstance(): CRMEmailIntegrationService {
    if (!CRMEmailIntegrationService.instance) {
      CRMEmailIntegrationService.instance = new CRMEmailIntegrationService();
    }
    return CRMEmailIntegrationService.instance;
  }

  /**
   * Sync a CRM contact to Email Marketing as a subscriber
   */
  async syncContactToEmailMarketing(
    contact: Contact,
    teamId: string,
    clientId: string,
    opts: { forceOptIn?: boolean; addToListIds?: string[] } = {}
  ): Promise<EmailSubscriber | null> {
    try {
      // Check if contact already has a linked subscriber
      if (contact.emailSubscriberId) {
        return await this.updateExistingSubscriber(contact.emailSubscriberId, contact);
      }

      // Create new subscriber from contact
      const subscriber: Partial<EmailSubscriber> = {
        id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        teamId,
        clientId,
        email: contact.email,
        firstName: contact.firstName,
        lastName: contact.lastName,
        phone: contact.phone,
        company: contact.company,
        jobTitle: contact.jobTitle,

        // Map CRM data to subscriber fields
        customFields: {
          leadScore: contact.leadScore,
          lifecycleStage: contact.lifecycleStage,
          leadStatus: contact.leadStatus,
          crmContactId: contact.id
        },
        tags: contact.tags,
        source: 'integration',

        // Set based on CRM stage
        status: this.determineSubscriberStatus(contact.lifecycleStage),
        engagementScore: contact.emailEngagementScore || 0,

        // Initialize email stats
        totalOpens: 0,
        totalClicks: 0,
        avgOpenRate: 0,
        avgClickRate: 0,

        preferredLanguage: 'en',
        frequencyPreference: 'weekly',

        // Link back to CRM
        crmContactId: contact.id,
        externalIds: {
          crm: contact.id
        },

        subscribedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      console.log('✅ Created email subscriber from CRM contact:', subscriber.id);
      return subscriber as EmailSubscriber;
    } catch (error) {
      console.error('Error syncing contact to email marketing:', error);
      return null;
    }
  }

  /**
   * Sync email subscriber to CRM as a contact
   */
  async syncSubscriberToCRM(
    subscriber: EmailSubscriber,
    teamId: string,
    clientId: string
  ): Promise<Partial<Contact> | null> {
    try {
      // Check if subscriber already has a linked contact
      if (subscriber.crmContactId) {
        return await this.updateExistingContact(subscriber.crmContactId, subscriber);
      }

      // Create new contact from subscriber
      const contact: Partial<Contact> = {
        id: `contact_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        firstName: subscriber.firstName || '',
        lastName: subscriber.lastName || '',
        fullName: `${subscriber.firstName || ''} ${subscriber.lastName || ''}`.trim(),
        email: subscriber.email,
        phone: subscriber.phone,
        company: subscriber.company,
        jobTitle: subscriber.jobTitle,

        // Map email engagement to lead score
        leadScore: this.calculateLeadScoreFromEngagement(subscriber),
        lifecycleStage: this.determineLifecycleStage(subscriber),
        leadStatus: subscriber.status === 'active' ? 'open' : 'unqualified',

        tags: subscriber.tags,
        originalSource: subscriber.source || 'email_marketing',

        // Store email data
        emailSubscriberId: subscriber.id,
        emailEngagementScore: subscriber.engagementScore,
        lastEmailActivity: subscriber.lastEngagementAt ? new Date(subscriber.lastEngagementAt) : undefined,

        contactOwner: {
          firstName: 'System',
          lastName: 'Auto-created',
          email: COMPANY_CONFIG.emails.system
        }
      };

      console.log('✅ Created CRM contact from email subscriber:', contact.id);
      return contact;
    } catch (error) {
      console.error('Error syncing subscriber to CRM:', error);
      return null;
    }
  }

  /**
   * Get contacts matching email campaign targeting criteria
   */
  async getContactsForCampaign(
    target: EmailCampaignTarget,
    teamId: string,
    clientId?: string
  ): Promise<string[]> {
    // This would query the database in a real implementation
    // For now, returns mock contact IDs based on criteria

    console.log('🎯 Getting contacts for campaign target:', target.type);

    if (target.type === 'all') {
      return ['all'];
    }

    if (target.type === 'crm_segment' && target.crmSegment) {
      console.log('📊 CRM Segment criteria:', target.crmSegment);
      // Would filter contacts based on:
      // - Lead score range
      // - Lifecycle stages
      // - Lead statuses
      // - Tags
      // - Email engagement
      return [];
    }

    if (target.type === 'custom' && target.contactIds) {
      return target.contactIds;
    }

    return [];
  }

  /**
   * Log email activity in CRM
   */
  async logEmailActivityInCRM(activity: EmailActivityForCRM): Promise<void> {
    console.log('📧 Logging email activity in CRM:', {
      contact: activity.contactId,
      type: activity.activityType,
      campaign: activity.emailCampaignName
    });

    // This would create a CRM activity record
    // Update contact's last email activity timestamp
    // Possibly update lead score based on engagement

    // Lead score updates:
    // - Email opened: +5 points
    // - Email clicked: +10 points
    // - Email bounced: -5 points
    // - Unsubscribed: Update status, no score change
  }

  /**
   * Update email engagement score in CRM when subscriber engages
   */
  async updateContactEmailEngagement(
    contactId: string,
    engagement: {
      opens: number;
      clicks: number;
      engagementScore: number;
      lastActivityAt: Date;
    }
  ): Promise<void> {
    console.log('📈 Updating contact email engagement:', {
      contactId,
      ...engagement
    });

    // Would update the CRM contact record with latest email engagement data
  }

  /**
   * Merge duplicate contacts/subscribers
   */
  async mergeDuplicates(
    email: string,
    teamId: string,
    clientId: string
  ): Promise<UnifiedContact | null> {
    console.log('🔀 Merging duplicates for:', email);

    // Find all records with this email
    // Merge CRM and Email Marketing data
    // Keep most recent data for each field
    // Create unified contact

    return null;
  }

  /**
   * Bulk sync contacts to email marketing
   */
  async bulkSyncContactsToEmail(
    contactIds: string[],
    teamId: string,
    clientId: string,
    listId?: string
  ): Promise<{ synced: number; skipped: number; errors: string[] }> {
    console.log('📦 Bulk syncing contacts to email marketing:', contactIds.length);

    const results = {
      synced: 0,
      skipped: 0,
      errors: [] as string[]
    };

    // Would process each contact and create/update subscribers

    return results;
  }

  /**
   * Get unified contact view (CRM + Email data)
   */
  async getUnifiedContact(
    email: string,
    teamId: string,
    clientId: string
  ): Promise<UnifiedContact | null> {
    console.log('🔍 Getting unified contact for:', email);

    // Query both CRM and Email Marketing systems
    // Merge data into single UnifiedContact object

    return null;
  }

  // Private helper methods

  private async updateExistingSubscriber(
    subscriberId: string,
    contact: Contact
  ): Promise<EmailSubscriber | null> {
    console.log('🔄 Updating existing subscriber:', subscriberId);
    // Would update subscriber fields from contact data
    return null;
  }

  private async updateExistingContact(
    contactId: string,
    subscriber: EmailSubscriber
  ): Promise<Partial<Contact> | null> {
    console.log('🔄 Updating existing contact:', contactId);
    // Would update contact fields from subscriber data
    return null;
  }

  private determineSubscriberStatus(lifecycleStage: string): 'active' | 'unsubscribed' | 'bounced' | 'complained' | 'pending' {
    // Map CRM lifecycle stage to subscriber status
    if (lifecycleStage === 'customer' || lifecycleStage === 'lead') {
      return 'active';
    }
    if (lifecycleStage === 'unqualified') {
      return 'pending';
    }
    return 'active';
  }

  private calculateLeadScoreFromEngagement(subscriber: EmailSubscriber): number {
    // Calculate lead score based on email engagement
    let score = 0;

    // Base score from engagement score (0-100)
    score += subscriber.engagementScore;

    // Bonus for high open rate
    if (subscriber.avgOpenRate > 50) {
      score += 20;
    } else if (subscriber.avgOpenRate > 30) {
      score += 10;
    }

    // Bonus for high click rate
    if (subscriber.avgClickRate > 10) {
      score += 30;
    } else if (subscriber.avgClickRate > 5) {
      score += 15;
    }

    // Recent engagement bonus
    if (subscriber.lastEngagementAt) {
      const daysSince = (Date.now() - new Date(subscriber.lastEngagementAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince < 7) {
        score += 20;
      } else if (daysSince < 30) {
        score += 10;
      }
    }

    return Math.min(score, 100);
  }

  private determineLifecycleStage(subscriber: EmailSubscriber): string {
    // Determine lifecycle stage based on engagement
    if (subscriber.totalClicks > 10 && subscriber.avgClickRate > 10) {
      return 'marketing_qualified_lead';
    }
    if (subscriber.totalOpens > 5) {
      return 'lead';
    }
    if (subscriber.status === 'active') {
      return 'subscriber';
    }
    return 'other';
  }
}

export const crmEmailIntegrationService = CRMEmailIntegrationService.getInstance();
export default crmEmailIntegrationService;
