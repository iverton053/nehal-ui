/**
 * Social Lead CRM Sync Service
 *
 * Syncs social media leads to CRM as contacts and activities.
 * Handles lead capture from social platforms, engagement tracking, and conversions.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { crmValidationService } from './crmValidationService';
import { rateLimiterService } from './rateLimiterService';

export type SocialPlatform = 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok' | 'youtube';

export type SocialLeadEventType =
  | 'lead_captured'
  | 'lead_qualified'
  | 'lead_engaged'
  | 'lead_converted'
  | 'dm_received'
  | 'comment_received'
  | 'form_submitted';

interface SocialLead {
  id: string;
  platform: SocialPlatform;
  platformUserId?: string;
  username?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  profileUrl?: string;
  bio?: string;
  followerCount?: number;
  source: string;
  capturedAt: string;
  leadScore?: number;
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'lost';
  tags?: string[];
  notes?: string;
  customFields?: Record<string, string>;
}

interface CrmContactData {
  email?: string;
  fullName?: string;
  phone?: string;
  socialProfiles?: {
    platform: SocialPlatform;
    url: string;
    username?: string;
  }[];
  lifecycleStage: string;
  source: string;
  tags: string[];
  customFields?: Record<string, string>;
}

class SocialLeadCrmSyncService {
  private static instance: SocialLeadCrmSyncService;
  private syncQueue: Array<{ lead: SocialLead; action: SocialLeadEventType }> = [];
  private isSyncing = false;

  private constructor() {}

  static getInstance(): SocialLeadCrmSyncService {
    if (!SocialLeadCrmSyncService.instance) {
      SocialLeadCrmSyncService.instance = new SocialLeadCrmSyncService();
    }
    return SocialLeadCrmSyncService.instance;
  }

  private async findContactByEmail(email: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts?email=${encodeURIComponent(email)}`,
        { headers: getAuthHeaders() }
      );
      if (response.ok) {
        const data = await response.json();
        return data.contacts?.[0]?.id || null;
      }
    } catch (error) {
      console.error('[SocialLeadCrmSync] Failed to find contact:', error);
    }
    return null;
  }

  private async findContactBySocialProfile(platform: SocialPlatform, username: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts?socialPlatform=${platform}&socialUsername=${encodeURIComponent(username)}`,
        { headers: getAuthHeaders() }
      );
      if (response.ok) {
        const data = await response.json();
        return data.contacts?.[0]?.id || null;
      }
    } catch (error) {
      console.error('[SocialLeadCrmSync] Failed to find contact by social:', error);
    }
    return null;
  }

  private async createContact(contactData: CrmContactData): Promise<string | null> {
    try {
      // Validate contact data before sending
      const validation = crmValidationService.validateContact({
        email: contactData.email,
        fullName: contactData.fullName,
        phone: contactData.phone
      });

      // Log warnings if any
      if (validation.warnings.length > 0) {
        console.log('[SocialLeadCrmSync] Validation warnings:', validation.warnings);
      }

      // Sanitize custom fields
      const sanitizedCustomFields = crmValidationService.sanitizeMetadata(contactData.customFields || {});

      const response = await fetch(
        `${API_BASE_URL}/crm/contacts`,
        {
          method: 'POST',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            email: validation.sanitized.email || contactData.email,
            fullName: validation.sanitized.fullName || contactData.fullName,
            phone: validation.sanitized.phone || contactData.phone,
            socialProfiles: contactData.socialProfiles,
            lifecycleStage: contactData.lifecycleStage,
            source: crmValidationService.sanitizeText(contactData.source, 200),
            tags: contactData.tags,
            customFields: sanitizedCustomFields
          })
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log('[SocialLeadCrmSync] Contact created:', data.id);
        return data.id;
      }
    } catch (error) {
      console.error('[SocialLeadCrmSync] Failed to create contact:', error);
    }
    return null;
  }

  private async updateContact(contactId: string, updates: Partial<CrmContactData>): Promise<boolean> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}`,
        {
          method: 'PATCH',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(updates)
        }
      );
      return response.ok;
    } catch (error) {
      console.error('[SocialLeadCrmSync] Failed to update contact:', error);
      return false;
    }
  }

  private async logActivity(contactId: string, activity: {
    type: string;
    title: string;
    description: string;
    metadata?: Record<string, unknown>;
  }): Promise<boolean> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}/activities`,
        {
          method: 'POST',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(activity)
        }
      );
      return response.ok;
    } catch (error) {
      console.error('[SocialLeadCrmSync] Failed to log activity:', error);
      return false;
    }
  }

  private getPlatformLabel(platform: SocialPlatform): string {
    const labels: Record<SocialPlatform, string> = {
      facebook: 'Facebook',
      instagram: 'Instagram',
      twitter: 'Twitter/X',
      linkedin: 'LinkedIn',
      tiktok: 'TikTok',
      youtube: 'YouTube'
    };
    return labels[platform];
  }

  // Sync a single lead to CRM
  async syncLeadToCrm(lead: SocialLead): Promise<{ success: boolean; contactId?: string; isNew?: boolean }> {
    // Try to find existing contact
    let contactId: string | null = null;
    let isNew = false;

    if (lead.email) {
      contactId = await this.findContactByEmail(lead.email);
    }

    if (!contactId && lead.username) {
      contactId = await this.findContactBySocialProfile(lead.platform, lead.username);
    }

    if (!contactId) {
      // Create new contact
      const tags = [
        `social:${lead.platform}`,
        `source:${lead.source}`,
        ...(lead.tags || [])
      ];

      if (lead.leadScore && lead.leadScore >= 70) {
        tags.push('high-value-lead');
      }

      contactId = await this.createContact({
        email: lead.email,
        fullName: lead.fullName,
        phone: lead.phone,
        socialProfiles: [{
          platform: lead.platform,
          url: lead.profileUrl || '',
          username: lead.username
        }],
        lifecycleStage: lead.status === 'qualified' ? 'marketing_qualified_lead' : 'lead',
        source: `Social Media: ${this.getPlatformLabel(lead.platform)}`,
        tags,
        customFields: {
          socialBio: lead.bio || '',
          followerCount: String(lead.followerCount || 0),
          ...lead.customFields
        }
      });
      isNew = true;
    } else {
      // Update existing contact with social profile if not present
      await this.updateContact(contactId, {
        socialProfiles: [{
          platform: lead.platform,
          url: lead.profileUrl || '',
          username: lead.username
        }]
      });
    }

    if (contactId) {
      // Log capture activity
      await this.logActivity(contactId, {
        type: 'lead_captured',
        title: `${this.getPlatformLabel(lead.platform)} Lead Captured`,
        description: `Lead captured from ${this.getPlatformLabel(lead.platform)}${lead.source ? ` via ${lead.source}` : ''}`,
        metadata: {
          leadId: lead.id,
          platform: lead.platform,
          username: lead.username,
          profileUrl: lead.profileUrl,
          followerCount: lead.followerCount,
          capturedAt: lead.capturedAt
        }
      });

      console.log('[SocialLeadCrmSync] Lead synced to CRM:', contactId);
      return { success: true, contactId, isNew };
    }

    return { success: false };
  }

  // Bulk sync multiple leads
  async syncBulkLeads(leads: SocialLead[]): Promise<{ synced: number; failed: number; newContacts: number }> {
    let synced = 0;
    let failed = 0;
    let newContacts = 0;

    for (const lead of leads) {
      const result = await this.syncLeadToCrm(lead);
      if (result.success) {
        synced++;
        if (result.isNew) newContacts++;
      } else {
        failed++;
      }
    }

    return { synced, failed, newContacts };
  }

  // Track engagement event
  async onLeadEngaged(
    lead: SocialLead,
    engagementType: 'like' | 'comment' | 'share' | 'save' | 'dm' | 'click',
    details?: string
  ): Promise<void> {
    let contactId: string | null = null;

    if (lead.email) {
      contactId = await this.findContactByEmail(lead.email);
    }
    if (!contactId && lead.username) {
      contactId = await this.findContactBySocialProfile(lead.platform, lead.username);
    }

    if (!contactId) return;

    await this.logActivity(contactId, {
      type: 'lead_engaged',
      title: `Social Engagement: ${engagementType}`,
      description: `${engagementType.charAt(0).toUpperCase() + engagementType.slice(1)} on ${this.getPlatformLabel(lead.platform)}${details ? `: ${details}` : ''}`,
      metadata: {
        platform: lead.platform,
        engagementType,
        details
      }
    });
  }

  // Track DM received
  async onDmReceived(lead: SocialLead, messagePreview?: string): Promise<void> {
    let contactId: string | null = null;

    if (lead.email) {
      contactId = await this.findContactByEmail(lead.email);
    }
    if (!contactId && lead.username) {
      contactId = await this.findContactBySocialProfile(lead.platform, lead.username);
    }

    if (!contactId) return;

    await this.logActivity(contactId, {
      type: 'dm_received',
      title: `DM Received from ${this.getPlatformLabel(lead.platform)}`,
      description: messagePreview ? `Message: "${messagePreview.substring(0, 100)}${messagePreview.length > 100 ? '...' : ''}"` : 'Direct message received',
      metadata: {
        platform: lead.platform,
        username: lead.username
      }
    });
  }

  // Track lead qualification
  async onLeadQualified(lead: SocialLead, qualificationReason?: string): Promise<void> {
    let contactId: string | null = null;

    if (lead.email) {
      contactId = await this.findContactByEmail(lead.email);
    }
    if (!contactId && lead.username) {
      contactId = await this.findContactBySocialProfile(lead.platform, lead.username);
    }

    if (!contactId) return;

    // Update lifecycle stage
    await this.updateContact(contactId, {
      lifecycleStage: 'marketing_qualified_lead'
    });

    await this.logActivity(contactId, {
      type: 'lead_qualified',
      title: 'Lead Qualified',
      description: qualificationReason || `Lead qualified from ${this.getPlatformLabel(lead.platform)}`,
      metadata: {
        platform: lead.platform,
        leadScore: lead.leadScore,
        qualificationReason
      }
    });
  }

  // Track conversion
  async onLeadConverted(lead: SocialLead, conversionType: string, conversionValue?: number): Promise<void> {
    let contactId: string | null = null;

    if (lead.email) {
      contactId = await this.findContactByEmail(lead.email);
    }
    if (!contactId && lead.username) {
      contactId = await this.findContactBySocialProfile(lead.platform, lead.username);
    }

    if (!contactId) return;

    // Update lifecycle stage
    await this.updateContact(contactId, {
      lifecycleStage: 'customer'
    });

    await this.logActivity(contactId, {
      type: 'lead_converted',
      title: 'Lead Converted',
      description: `Converted via ${conversionType}${conversionValue ? ` - Value: $${conversionValue}` : ''}`,
      metadata: {
        platform: lead.platform,
        conversionType,
        conversionValue,
        originalSource: lead.source
      }
    });
  }
}

export const socialLeadCrmSyncService = SocialLeadCrmSyncService.getInstance();
