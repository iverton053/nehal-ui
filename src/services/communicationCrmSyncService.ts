/**
 * Communication-CRM Sync Service
 *
 * Syncs communication events to CRM contact activities.
 * Logs conversations, meetings, and important messages as CRM activities.
 * Provides CRM contact context for communication threads.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { crmValidationService } from './crmValidationService';
import { rateLimiterService } from './rateLimiterService';

// Activity types for communication events
export type CommunicationActivityType =
  | 'conversation_started'
  | 'conversation_completed'
  | 'important_message'
  | 'meeting_scheduled'
  | 'meeting_completed'
  | 'meeting_cancelled'
  | 'follow_up_needed'
  | 'support_request';

export interface CommunicationActivity {
  type: CommunicationActivityType;
  contactId?: string;
  clientId?: string;
  conversationId?: string;
  meetingId?: string;
  subject: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface SyncResult {
  success: boolean;
  activityId?: string;
  error?: string;
}

export interface CRMContactContext {
  contactId: string;
  name: string;
  email: string;
  company?: string;
  phone?: string;
  lifecycleStage?: string;
  leadStatus?: string;
  leadScore?: number;
  tags?: string[];
  lastActivityDate?: string;
  totalActivities?: number;
  recentActivities?: Array<{
    id: string;
    type: string;
    subject: string;
    date: string;
    metadata?: {
      financialEventType?: string;
      amount?: number;
      currency?: string;
      invoiceId?: string;
      invoiceNumber?: string;
      paymentMethod?: string;
      daysOverdue?: number;
    };
  }>;
}

class CommunicationCrmSyncService {
  private static instance: CommunicationCrmSyncService;

  public static getInstance(): CommunicationCrmSyncService {
    if (!CommunicationCrmSyncService.instance) {
      CommunicationCrmSyncService.instance = new CommunicationCrmSyncService();
    }
    return CommunicationCrmSyncService.instance;
  }

  /**
   * Log a communication event as a CRM activity
   */
  async logCommunicationActivity(activity: CommunicationActivity): Promise<SyncResult> {
    try {
      // Validate activity data
      const activityValidation = crmValidationService.validateActivity({
        type: activity.type,
        title: activity.subject,
        description: activity.description,
        metadata: activity.metadata
      });

      if (!activityValidation.valid) {
        console.warn('[CommunicationCrmSync] Invalid activity data:', activityValidation.errors);
        return { success: false, error: activityValidation.errors.join(', ') };
      }

      // Find the CRM contact
      let contactId = activity.contactId;
      if (!contactId && activity.clientId) {
        contactId = await this.findContactByClientId(activity.clientId);
      }

      if (!contactId) {
        console.warn('No CRM contact found for communication activity');
        return { success: false, error: 'No CRM contact found' };
      }

      // Create the activity in CRM with sanitized data
      const activityData = {
        type: this.mapActivityType(activity.type),
        subject: crmValidationService.sanitizeTitle(activity.subject),
        content: crmValidationService.sanitizeDescription(activity.description),
        metadata: crmValidationService.sanitizeMetadata({
          communicationEventType: activity.type,
          conversationId: activity.conversationId,
          meetingId: activity.meetingId,
          ...activity.metadata
        })
      };

      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}/activities`,
        {
          method: 'POST',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify(activityData)
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to log activity');
      }

      const result = await response.json();

      return {
        success: true,
        activityId: result.data?.id
      };
    } catch (error) {
      console.error('Error logging communication activity to CRM:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get CRM contact context for a client/email
   */
  async getContactContext(params: {
    clientId?: string;
    email?: string;
    contactId?: string;
  }): Promise<CRMContactContext | null> {
    try {
      let contactId = params.contactId;

      // Find contact by clientId or email
      if (!contactId && params.clientId) {
        contactId = await this.findContactByClientId(params.clientId);
      }
      if (!contactId && params.email) {
        contactId = await this.findContactByEmail(params.email);
      }

      if (!contactId) {
        return null;
      }

      // Fetch contact details
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      const contact = data.data || data;

      // Fetch recent activities from timeline endpoint
      const activitiesResponse = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}/timeline?limit=5`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      let recentActivities: CRMContactContext['recentActivities'] = [];
      if (activitiesResponse.ok) {
        const activitiesData = await activitiesResponse.json();
        const activities = activitiesData.data?.activities || activitiesData.activities || [];
        recentActivities = activities.map((a: any) => ({
          id: a._id || a.id,
          type: a.type,
          subject: a.subject,
          date: a.createdAt || a.date,
          metadata: a.metadata ? {
            financialEventType: a.metadata.financialEventType,
            amount: a.metadata.amount,
            currency: a.metadata.currency,
            invoiceId: a.metadata.invoiceId,
            invoiceNumber: a.metadata.invoiceNumber,
            paymentMethod: a.metadata.paymentMethod,
            daysOverdue: a.metadata.daysOverdue
          } : undefined
        }));
      }

      return {
        contactId: contact._id || contact.id,
        name: `${contact.firstName || ''} ${contact.lastName || ''}`.trim() || contact.name || 'Unknown',
        email: contact.email,
        company: contact.company,
        phone: contact.phone,
        lifecycleStage: contact.lifecycleStage,
        leadStatus: contact.leadStatus,
        leadScore: contact.leadScore,
        tags: contact.tags || [],
        lastActivityDate: contact.lastActivityDate,
        totalActivities: contact.activityCount || recentActivities.length,
        recentActivities
      };
    } catch (error) {
      console.error('Error fetching CRM contact context:', error);
      return null;
    }
  }

  /**
   * Find CRM contact by client ID
   */
  private async findContactByClientId(clientId: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts?clientId=${clientId}&limit=1`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (response.ok) {
        const data = await response.json();
        const contacts = data.data?.contacts || data.contacts || [];
        if (contacts.length > 0) {
          return contacts[0]._id || contacts[0].id;
        }
      }

      return null;
    } catch (error) {
      console.error('Error finding contact by client ID:', error);
      return null;
    }
  }

  /**
   * Find CRM contact by email
   */
  private async findContactByEmail(email: string): Promise<string | null> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts?email=${encodeURIComponent(email)}&limit=1`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (response.ok) {
        const data = await response.json();
        const contacts = data.data?.contacts || data.contacts || [];
        if (contacts.length > 0) {
          return contacts[0]._id || contacts[0].id;
        }
      }

      return null;
    } catch (error) {
      console.error('Error finding contact by email:', error);
      return null;
    }
  }

  /**
   * Map communication event type to CRM activity type
   */
  private mapActivityType(commType: CommunicationActivityType): string {
    const typeMap: Record<CommunicationActivityType, string> = {
      conversation_started: 'note',
      conversation_completed: 'note',
      important_message: 'note',
      meeting_scheduled: 'meeting',
      meeting_completed: 'meeting',
      meeting_cancelled: 'note',
      follow_up_needed: 'task',
      support_request: 'task'
    };
    return typeMap[commType] || 'note';
  }

  /**
   * Fetch financial activities for a contact
   */
  async getFinancialActivities(params: {
    contactId?: string;
    clientId?: string;
    limit?: number;
  }): Promise<CRMContactContext['recentActivities']> {
    try {
      let contactId = params.contactId;

      if (!contactId && params.clientId) {
        contactId = await this.findContactByClientId(params.clientId);
      }

      if (!contactId) {
        return [];
      }

      // Fetch activities from timeline endpoint
      const response = await fetch(
        `${API_BASE_URL}/crm/contacts/${contactId}/timeline?limit=${params.limit || 20}`,
        {
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      const activities = data.data?.activities || data.activities || [];

      // Filter for financial activities and map to our format
      const financialEventTypes = [
        'invoice_sent', 'invoice_paid', 'invoice_overdue', 'invoice_created',
        'invoice_viewed', 'invoice_cancelled', 'payment_received',
        'payment_failed', 'payment_refunded'
      ];

      return activities
        .filter((a: any) =>
          a.metadata?.financialEventType ||
          financialEventTypes.includes(a.metadata?.financialEventType) ||
          a.type === 'deal'
        )
        .map((a: any) => ({
          id: a._id || a.id,
          type: a.type,
          subject: a.subject,
          date: a.createdAt || a.date,
          metadata: {
            financialEventType: a.metadata?.financialEventType,
            amount: a.metadata?.amount,
            currency: a.metadata?.currency,
            invoiceId: a.metadata?.invoiceId,
            invoiceNumber: a.metadata?.invoiceNumber,
            paymentMethod: a.metadata?.paymentMethod,
            daysOverdue: a.metadata?.daysOverdue
          }
        }));
    } catch (error) {
      console.error('Error fetching financial activities:', error);
      return [];
    }
  }

  // ==================== CONVENIENCE METHODS ====================

  /**
   * Log conversation completion to CRM
   */
  async onConversationCompleted(params: {
    clientId?: string;
    contactId?: string;
    conversationId: string;
    summary: string;
    outcome?: string;
    followUpNeeded?: boolean;
  }): Promise<SyncResult> {
    const result = await this.logCommunicationActivity({
      type: 'conversation_completed',
      clientId: params.clientId,
      contactId: params.contactId,
      conversationId: params.conversationId,
      subject: 'Conversation completed',
      description: params.summary,
      metadata: {
        outcome: params.outcome,
        followUpNeeded: params.followUpNeeded
      }
    });

    // Create follow-up task if needed
    if (params.followUpNeeded) {
      await this.logCommunicationActivity({
        type: 'follow_up_needed',
        clientId: params.clientId,
        contactId: params.contactId,
        conversationId: params.conversationId,
        subject: 'Follow-up needed from conversation',
        description: `Follow up required: ${params.summary}`
      });
    }

    return result;
  }

  /**
   * Log meeting scheduled to CRM
   */
  async onMeetingScheduled(params: {
    clientId?: string;
    contactId?: string;
    meetingId: string;
    title: string;
    scheduledTime: string;
    attendees?: string[];
  }): Promise<SyncResult> {
    return this.logCommunicationActivity({
      type: 'meeting_scheduled',
      clientId: params.clientId,
      contactId: params.contactId,
      meetingId: params.meetingId,
      subject: `Meeting scheduled: ${params.title}`,
      description: `Meeting "${params.title}" scheduled for ${new Date(params.scheduledTime).toLocaleString()}`,
      metadata: {
        meetingTitle: params.title,
        scheduledTime: params.scheduledTime,
        attendees: params.attendees
      }
    });
  }

  /**
   * Log meeting completed to CRM
   */
  async onMeetingCompleted(params: {
    clientId?: string;
    contactId?: string;
    meetingId: string;
    title: string;
    notes?: string;
    outcome?: string;
    duration?: number;
  }): Promise<SyncResult> {
    return this.logCommunicationActivity({
      type: 'meeting_completed',
      clientId: params.clientId,
      contactId: params.contactId,
      meetingId: params.meetingId,
      subject: `Meeting completed: ${params.title}`,
      description: params.notes || `Meeting "${params.title}" has been completed.`,
      metadata: {
        meetingTitle: params.title,
        outcome: params.outcome,
        duration: params.duration
      }
    });
  }

  /**
   * Log important message to CRM
   */
  async onImportantMessage(params: {
    clientId?: string;
    contactId?: string;
    conversationId: string;
    messageContent: string;
    context?: string;
  }): Promise<SyncResult> {
    return this.logCommunicationActivity({
      type: 'important_message',
      clientId: params.clientId,
      contactId: params.contactId,
      conversationId: params.conversationId,
      subject: 'Important message flagged',
      description: params.messageContent,
      metadata: {
        context: params.context
      }
    });
  }
}

// Export singleton instance
export const communicationCrmSyncService = CommunicationCrmSyncService.getInstance();
export default communicationCrmSyncService;
