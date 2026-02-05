/**
 * useApprovalToEmail Hook
 *
 * Enables approved content to be added to email marketing campaigns.
 * Transforms ContentItem to email campaign content and updates campaigns.
 */

import { useCallback } from 'react';
import { useEmailMarketingStore } from '../stores/emailMarketingStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { ContentItem, ContentType } from '../types/contentApproval';
import { EmailCampaign, CampaignType } from '../types/emailMarketing';

export interface ApprovalToEmailOptions {
  contentItem: ContentItem;
  campaignId?: string; // Existing campaign or create new
  insertAs: 'body' | 'section'; // Full body or as a section
  newCampaignName?: string;
  campaignType?: CampaignType;
}

export interface AddToCampaignResult {
  success: boolean;
  campaignId?: string;
  error?: string;
}

// Map ContentType to eligible email usage
const CONTENT_TYPE_EMAIL_ELIGIBILITY: Record<ContentType, boolean> = {
  'social-post': false,
  'advertisement': true, // As promotional section
  'video-script': false,
  'blog-article': true, // As article section with read more
  'email-campaign': true, // Full email body
  'press-release': true, // As news section
  'newsletter': true, // Full email body
  'landing-page': false, // Not suitable for email
  'product-description': true, // As product feature section
  'marketing-copy': true, // As promotional section
};

// Suggested campaign type based on content type
const CONTENT_TYPE_TO_CAMPAIGN_TYPE: Partial<Record<ContentType, CampaignType>> = {
  'email-campaign': 'newsletter',
  'newsletter': 'newsletter',
  'advertisement': 'promotional',
  'product-description': 'promotional',
  'blog-article': 'newsletter',
  'press-release': 'newsletter',
  'marketing-copy': 'promotional',
};

/**
 * Extract content body from ContentItem's current version
 */
function extractContentBody(contentItem: ContentItem): string {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  if (!currentVersion) {
    const latestVersion = contentItem.versions[contentItem.versions.length - 1];
    return latestVersion?.content?.body || '';
  }
  return currentVersion.content.body || '';
}

/**
 * Extract title from ContentItem's current version
 */
function extractTitle(contentItem: ContentItem): string {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  return currentVersion?.content?.title || contentItem.title;
}

/**
 * Extract CTA from ContentItem
 */
function extractCTA(contentItem: ContentItem): string | undefined {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  return currentVersion?.content?.callToAction;
}

/**
 * Transform content to HTML email format
 */
function transformToEmailHtml(contentItem: ContentItem, insertAs: 'body' | 'section'): string {
  const title = extractTitle(contentItem);
  const body = extractContentBody(contentItem);
  const cta = extractCTA(contentItem);

  if (insertAs === 'body') {
    let html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333; margin-bottom: 16px;">${title}</h1>
        <div style="color: #555; line-height: 1.6;">
          ${body.split('\n').map(p => p.trim() ? `<p>${p}</p>` : '').join('')}
        </div>
    `;

    if (cta) {
      html += `
        <div style="margin-top: 24px;">
          <a href="#" style="display: inline-block; padding: 12px 24px; background-color: #6366f1; color: white; text-decoration: none; border-radius: 6px; font-weight: bold;">
            ${cta}
          </a>
        </div>
      `;
    }

    html += '</div>';
    return html;
  } else {
    // As a section
    let html = `
      <div style="padding: 20px; background-color: #f5f5f5; border-radius: 8px; margin: 20px 0;">
        <h2 style="color: #333; margin-bottom: 12px;">${title}</h2>
        <p style="color: #555; line-height: 1.5;">${body.substring(0, 300)}${body.length > 300 ? '...' : ''}</p>
    `;

    if (cta) {
      html += `
        <a href="#" style="display: inline-block; margin-top: 12px; color: #6366f1; text-decoration: underline; font-weight: 500;">
          ${cta} →
        </a>
      `;
    }

    html += '</div>';
    return html;
  }
}

export const useApprovalToEmail = () => {
  const campaigns = useEmailMarketingStore(state => state.campaigns);
  const createCampaign = useEmailMarketingStore(state => state.createCampaign);
  const updateCampaign = useEmailMarketingStore(state => state.updateCampaign);
  const selectedClient = useComprehensiveClientStore(state => state.selectedClient);
  const authUser = useCustomAuthStore(state => state.user);
  const addActivity = useActivityStreamStore(state => state.addActivity);

  /**
   * Check if content is eligible for email campaigns
   */
  const isEligibleForEmail = useCallback((contentItem: ContentItem): boolean => {
    return CONTENT_TYPE_EMAIL_ELIGIBILITY[contentItem.contentType] || false;
  }, []);

  /**
   * Get available campaigns for the current client
   */
  const getAvailableCampaigns = useCallback((): EmailCampaign[] => {
    if (!selectedClient?.id) return [];
    return campaigns.filter(c =>
      c.clientId === selectedClient.id &&
      ['draft', 'scheduled'].includes(c.status)
    );
  }, [campaigns, selectedClient]);

  /**
   * Get suggested campaign type for content
   */
  const getSuggestedCampaignType = useCallback((contentItem: ContentItem): CampaignType => {
    return CONTENT_TYPE_TO_CAMPAIGN_TYPE[contentItem.contentType] || 'newsletter';
  }, []);

  /**
   * Check if content can be added to email campaign
   */
  const canAddToEmail = useCallback((contentItem: ContentItem): { allowed: boolean; reason?: string } => {
    if (!selectedClient?.id) {
      return { allowed: false, reason: 'Please select a client first' };
    }

    if (contentItem.status !== 'approved') {
      return { allowed: false, reason: 'Content must be approved before adding to email campaigns' };
    }

    if (!isEligibleForEmail(contentItem)) {
      return { allowed: false, reason: `Content type "${contentItem.contentType}" is not suitable for email campaigns` };
    }

    return { allowed: true };
  }, [selectedClient, isEligibleForEmail]);

  /**
   * Add approved content to an email campaign
   */
  const addToCampaign = useCallback(async (
    options: ApprovalToEmailOptions
  ): Promise<AddToCampaignResult> => {
    const {
      contentItem,
      campaignId,
      insertAs,
      newCampaignName,
      campaignType = 'newsletter',
    } = options;

    try {
      // Validate
      const { allowed, reason } = canAddToEmail(contentItem);
      if (!allowed) {
        return { success: false, error: reason };
      }

      const userId = authUser?.id || 'unknown-user';
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Transform content to email HTML
      const emailHtml = transformToEmailHtml(contentItem, insertAs);
      const emailText = extractContentBody(contentItem);

      let targetCampaignId = campaignId;

      if (!campaignId && newCampaignName) {
        // Create a new campaign
        const newCampaign: Partial<EmailCampaign> = {
          teamId: selectedClient?.id || '',
          clientId: selectedClient?.id || '',
          name: newCampaignName,
          subject: extractTitle(contentItem),
          fromName: 'Your Team',
          fromEmail: 'noreply@example.com',
          htmlContent: emailHtml,
          textContent: emailText,
          campaignType,
          status: 'draft',
          priority: 5,
          timezone: 'UTC',
          sendImmediately: false,
          abTestEnabled: false,
          abTestDurationHours: 24,
          trackOpens: true,
          trackClicks: true,
          trackUnsubscribes: true,
          listIds: [],
          tags: [...contentItem.tags, 'from-content-approval'],
          createdBy: userId,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        const teamId = selectedClient?.id || '';
        const createdCampaign = await createCampaign(newCampaign as any, teamId);
        // Use the returned campaign ID if available, otherwise generate a fallback
        targetCampaignId = createdCampaign?.id || `campaign-${Date.now()}`;

      } else if (campaignId) {
        // Update existing campaign
        const existingCampaign = campaigns.find(c => c.id === campaignId);
        if (!existingCampaign) {
          return { success: false, error: 'Campaign not found' };
        }

        const updatedHtml = insertAs === 'body'
          ? emailHtml
          : (existingCampaign.htmlContent || '') + emailHtml;

        const updatedText = insertAs === 'body'
          ? emailText
          : (existingCampaign.textContent || '') + '\n\n' + emailText;

        await updateCampaign(campaignId, {
          htmlContent: updatedHtml,
          textContent: updatedText,
          updatedAt: new Date().toISOString(),
        });

        targetCampaignId = campaignId;
      } else {
        return { success: false, error: 'Please select a campaign or provide a name for a new one' };
      }

      // Log activity
      const campaignName = newCampaignName || campaigns.find(c => c.id === campaignId)?.name || 'campaign';
      addActivity({
        type: 'new',
        icon: 'Mail',
        message: `Content added to campaign: ${campaignName}`,
        details: `${userName} added "${contentItem.title}" to email campaign`,
        sectionId: 'email-marketing',
      });

      return {
        success: true,
        campaignId: targetCampaignId,
      };

    } catch (error: any) {
      console.error('Error adding content to email campaign:', error);
      return {
        success: false,
        error: error.message || 'Failed to add content to email campaign'
      };
    }
  }, [selectedClient, authUser, campaigns, createCampaign, updateCampaign, addActivity, canAddToEmail]);

  /**
   * Get content preview for email
   */
  const getEmailPreview = useCallback((contentItem: ContentItem, insertAs: 'body' | 'section'): string => {
    return transformToEmailHtml(contentItem, insertAs);
  }, []);

  return {
    addToCampaign,
    canAddToEmail,
    isEligibleForEmail,
    getAvailableCampaigns,
    getSuggestedCampaignType,
    getEmailPreview,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useApprovalToEmail;
