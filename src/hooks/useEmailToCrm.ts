/**
 * useEmailToCrm Hook
 *
 * Syncs email marketing engagement data to CRM contacts.
 * Tracks opens, clicks, and other email interactions to update
 * contact activity history and lead scores.
 *
 * Bridges Email Marketing and CRM sections.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface EmailEngagementEvent {
  type: 'open' | 'click' | 'bounce' | 'unsubscribe' | 'complaint';
  email: string;
  campaignId: string;
  campaignName: string;
  timestamp: string;
  linkUrl?: string;
  linkName?: string;
  metadata?: Record<string, any>;
}

export interface ContactEngagementUpdate {
  contactId: string;
  email: string;
  events: EmailEngagementEvent[];
  totalOpens: number;
  totalClicks: number;
  lastEngagedAt: string;
  leadScoreChange: number;
}

export interface SyncEngagementResult {
  success: boolean;
  contactsUpdated?: number;
  eventsProcessed?: number;
  leadScoreUpdates?: number;
  error?: string;
}

export interface EmailCampaignStats {
  campaignId: string;
  campaignName: string;
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  unsubscribed: number;
  openRate: number;
  clickRate: number;
}

/**
 * Calculate lead score change based on engagement
 */
function calculateLeadScoreChange(events: EmailEngagementEvent[]): number {
  let scoreChange = 0;

  for (const event of events) {
    switch (event.type) {
      case 'open':
        scoreChange += 2; // Small boost for opens
        break;
      case 'click':
        scoreChange += 5; // Larger boost for clicks (higher intent)
        break;
      case 'unsubscribe':
        scoreChange -= 10; // Penalty for unsubscribe
        break;
      case 'bounce':
        scoreChange -= 5; // Penalty for bounced emails
        break;
      case 'complaint':
        scoreChange -= 20; // Large penalty for spam complaints
        break;
    }
  }

  return scoreChange;
}

export const useEmailToCrm = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [loading, setLoading] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);

  /**
   * Get email campaign engagement data
   */
  const getEmailEngagement = useCallback(async (
    campaignId?: string,
    since?: string
  ): Promise<EmailEngagementEvent[]> => {
    try {
      const token = getAuthToken();

      const params = new URLSearchParams();
      if (campaignId) params.append('campaign_id', campaignId);
      if (since) params.append('since', since);

      const response = await fetch(`/api/email-marketing/engagement?${params}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      return data.data || data.events || [];
    } catch (error) {
      console.error('Error fetching email engagement:', error);
      return [];
    }
  }, []);

  /**
   * Get CRM contact by email
   */
  const getContactByEmail = useCallback(async (email: string): Promise<any | null> => {
    try {
      const token = getAuthToken();

      const response = await fetch(`/api/crm/contacts?email=${encodeURIComponent(email)}&limit=1`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const contacts = data.data || data.contacts || [];
      return contacts[0] || null;
    } catch (error) {
      console.error('Error fetching contact by email:', error);
      return null;
    }
  }, []);

  /**
   * Update contact with engagement data
   */
  const updateContactEngagement = useCallback(async (
    contactId: string,
    engagementUpdate: {
      lastEmailEngagement: string;
      emailOpens: number;
      emailClicks: number;
      leadScoreChange: number;
      activityNote: string;
    }
  ): Promise<boolean> => {
    try {
      const token = getAuthToken();

      // Update contact with engagement data
      const response = await fetch(`/api/crm/contacts/${contactId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          last_activity: engagementUpdate.lastEmailEngagement,
          // Increment lead score (backend should handle this properly)
          lead_score_adjustment: engagementUpdate.leadScoreChange,
          // Add activity note
          activity_note: engagementUpdate.activityNote,
        }),
      });

      if (!response.ok) {
        // Fallback: Try adding an activity instead
        await fetch(`/api/crm/contacts/${contactId}/activities`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'email_engagement',
            description: engagementUpdate.activityNote,
            metadata: {
              opens: engagementUpdate.emailOpens,
              clicks: engagementUpdate.emailClicks,
              leadScoreChange: engagementUpdate.leadScoreChange,
            },
            timestamp: engagementUpdate.lastEmailEngagement,
          }),
        });
      }

      return true;
    } catch (error) {
      console.error('Error updating contact engagement:', error);
      return false;
    }
  }, []);

  /**
   * Sync email engagement to CRM contacts
   */
  const syncEngagementToCrm = useCallback(async (
    campaignId?: string
  ): Promise<SyncEngagementResult> => {
    setLoading(true);

    try {
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Get engagement events since last sync
      const events = await getEmailEngagement(campaignId, lastSyncedAt || undefined);

      if (events.length === 0) {
        return { success: true, contactsUpdated: 0, eventsProcessed: 0 };
      }

      // Group events by email
      const eventsByEmail = new Map<string, EmailEngagementEvent[]>();
      for (const event of events) {
        const existing = eventsByEmail.get(event.email) || [];
        existing.push(event);
        eventsByEmail.set(event.email, existing);
      }

      let contactsUpdated = 0;
      let eventsProcessed = 0;
      let leadScoreUpdates = 0;

      // Process each email's events
      for (const [email, emailEvents] of eventsByEmail) {
        // Find contact in CRM
        const contact = await getContactByEmail(email);

        if (!contact) {
          // Contact not in CRM, skip
          continue;
        }

        // Calculate engagement metrics
        const opens = emailEvents.filter((e) => e.type === 'open').length;
        const clicks = emailEvents.filter((e) => e.type === 'click').length;
        const leadScoreChange = calculateLeadScoreChange(emailEvents);

        // Build activity note
        const activityParts: string[] = [];
        if (opens > 0) activityParts.push(`${opens} email open(s)`);
        if (clicks > 0) activityParts.push(`${clicks} click(s)`);

        const latestEvent = emailEvents.reduce((latest, e) =>
          new Date(e.timestamp) > new Date(latest.timestamp) ? e : latest
        );

        // Update contact in CRM
        const updated = await updateContactEngagement(contact._id || contact.id, {
          lastEmailEngagement: latestEvent.timestamp,
          emailOpens: opens,
          emailClicks: clicks,
          leadScoreChange,
          activityNote: `Email engagement: ${activityParts.join(', ')} from "${latestEvent.campaignName}"`,
        });

        if (updated) {
          contactsUpdated++;
          eventsProcessed += emailEvents.length;
          if (leadScoreChange !== 0) {
            leadScoreUpdates++;
          }
        }
      }

      // Update last synced timestamp
      setLastSyncedAt(new Date().toISOString());

      // Log activity
      if (contactsUpdated > 0) {
        addActivity({
          type: 'new',
          icon: 'Mail',
          message: `Email engagement synced to CRM`,
          details: `${userName} synced ${eventsProcessed} email events to ${contactsUpdated} contacts (${leadScoreUpdates} lead score updates)`,
          sectionId: 'crm',
        });
      }

      return {
        success: true,
        contactsUpdated,
        eventsProcessed,
        leadScoreUpdates,
      };
    } catch (error: any) {
      console.error('Error syncing engagement to CRM:', error);
      return {
        success: false,
        error: error.message || 'Failed to sync engagement',
      };
    } finally {
      setLoading(false);
    }
  }, [authUser, addActivity, lastSyncedAt, getEmailEngagement, getContactByEmail, updateContactEngagement]);

  /**
   * Track a single email event and update CRM immediately
   */
  const trackEmailEvent = useCallback(async (
    event: EmailEngagementEvent
  ): Promise<boolean> => {
    try {
      // Find contact in CRM
      const contact = await getContactByEmail(event.email);

      if (!contact) {
        console.log(`Contact not found for email: ${event.email}`);
        return false;
      }

      const leadScoreChange = calculateLeadScoreChange([event]);

      // Build activity description
      let description = '';
      switch (event.type) {
        case 'open':
          description = `Opened email: "${event.campaignName}"`;
          break;
        case 'click':
          description = `Clicked link in email: "${event.campaignName}"${event.linkName ? ` (${event.linkName})` : ''}`;
          break;
        case 'unsubscribe':
          description = `Unsubscribed from email campaign: "${event.campaignName}"`;
          break;
        case 'bounce':
          description = `Email bounced: "${event.campaignName}"`;
          break;
        case 'complaint':
          description = `Marked email as spam: "${event.campaignName}"`;
          break;
      }

      // Update contact
      await updateContactEngagement(contact._id || contact.id, {
        lastEmailEngagement: event.timestamp,
        emailOpens: event.type === 'open' ? 1 : 0,
        emailClicks: event.type === 'click' ? 1 : 0,
        leadScoreChange,
        activityNote: description,
      });

      return true;
    } catch (error) {
      console.error('Error tracking email event:', error);
      return false;
    }
  }, [getContactByEmail, updateContactEngagement]);

  /**
   * Get email campaign performance stats
   */
  const getCampaignStats = useCallback(async (
    campaignId: string
  ): Promise<EmailCampaignStats | null> => {
    try {
      const token = getAuthToken();

      const response = await fetch(`/api/email-marketing/campaigns/${campaignId}/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data.data || data.stats || null;
    } catch (error) {
      console.error('Error fetching campaign stats:', error);
      return null;
    }
  }, []);

  /**
   * Get contacts with recent email engagement
   */
  const getEngagedContacts = useCallback(async (
    days: number = 7
  ): Promise<any[]> => {
    try {
      const token = getAuthToken();

      const since = new Date();
      since.setDate(since.getDate() - days);

      const response = await fetch(
        `/api/crm/contacts?has_email_engagement=true&since=${since.toISOString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      return data.data || data.contacts || [];
    } catch (error) {
      console.error('Error fetching engaged contacts:', error);
      return [];
    }
  }, []);

  /**
   * Check if sync is available
   */
  const canSync = useCallback((): boolean => {
    return !!authUser;
  }, [authUser]);

  return {
    // State
    loading,
    lastSyncedAt,

    // Actions
    syncEngagementToCrm,
    trackEmailEvent,
    getEmailEngagement,
    getCampaignStats,
    getEngagedContacts,

    // Status
    canSync,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useEmailToCrm;
