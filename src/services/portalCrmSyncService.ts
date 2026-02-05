/**
 * Portal-CRM Sync Service
 *
 * Syncs client portal activities to CRM contact activities.
 * Logs portal access, file downloads, messages, and form submissions.
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';
import { crmValidationService } from './crmValidationService';
import { rateLimiterService } from './rateLimiterService';

// Activity types for portal events
export type PortalActivityType =
  | 'portal_accessed'
  | 'portal_login'
  | 'file_downloaded'
  | 'message_sent'
  | 'report_viewed'
  | 'calendar_booked'
  | 'form_submitted';

export interface PortalActivity {
  type: PortalActivityType;
  contactId?: string;
  clientId?: string;
  portalId: string;
  userEmail: string;
  userName?: string;
  subject: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface SyncResult {
  success: boolean;
  activityId?: string;
  error?: string;
}

class PortalCrmSyncService {
  private static instance: PortalCrmSyncService;

  public static getInstance(): PortalCrmSyncService {
    if (!PortalCrmSyncService.instance) {
      PortalCrmSyncService.instance = new PortalCrmSyncService();
    }
    return PortalCrmSyncService.instance;
  }

  /**
   * Log a portal activity to CRM
   */
  async logPortalActivity(activity: PortalActivity): Promise<SyncResult> {
    try {
      // Validate email before syncing
      const emailValidation = crmValidationService.validateEmail(activity.userEmail);
      if (!emailValidation.valid) {
        console.warn('[PortalCrmSync] Invalid email, skipping:', emailValidation.error);
        return { success: false, error: emailValidation.error };
      }

      const sanitizedEmail = emailValidation.sanitized;

      // Find CRM contact by email
      let contactId = activity.contactId;
      if (!contactId) {
        contactId = await this.findContactByEmail(sanitizedEmail);
      }

      if (!contactId) {
        // Silently skip if no CRM contact - not all portal users may be in CRM
        console.log(`No CRM contact found for portal user ${sanitizedEmail}`);
        return { success: true }; // Return success to not block portal operations
      }

      // Validate activity data
      const activityValidation = crmValidationService.validateActivity({
        type: activity.type,
        title: activity.subject,
        description: activity.description,
        metadata: activity.metadata
      });

      if (!activityValidation.valid) {
        console.warn('[PortalCrmSync] Invalid activity data:', activityValidation.errors);
        return { success: false, error: activityValidation.errors.join(', ') };
      }

      // Create the activity in CRM with sanitized data
      const activityData = {
        type: this.mapActivityType(activity.type),
        subject: crmValidationService.sanitizeTitle(activity.subject),
        content: crmValidationService.sanitizeDescription(activity.description),
        metadata: crmValidationService.sanitizeMetadata({
          portalEventType: activity.type,
          portalId: activity.portalId,
          userEmail: sanitizedEmail,
          userName: crmValidationService.sanitizeName(activity.userName || ''),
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
      console.error('Error logging portal activity to CRM:', error);
      // Return success anyway to not block portal operations
      return { success: true };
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
   * Map portal event type to CRM activity type
   */
  private mapActivityType(portalType: PortalActivityType): string {
    const typeMap: Record<PortalActivityType, string> = {
      portal_accessed: 'note',
      portal_login: 'note',
      file_downloaded: 'note',
      message_sent: 'email',
      report_viewed: 'note',
      calendar_booked: 'meeting',
      form_submitted: 'note'
    };
    return typeMap[portalType] || 'note';
  }

  // ==================== CONVENIENCE METHODS ====================

  /**
   * Log portal access/login
   */
  async onPortalAccess(params: {
    portalId: string;
    userEmail: string;
    userName?: string;
    portalName?: string;
  }): Promise<SyncResult> {
    return this.logPortalActivity({
      type: 'portal_accessed',
      portalId: params.portalId,
      userEmail: params.userEmail,
      userName: params.userName,
      subject: 'Client portal accessed',
      description: `${params.userName || params.userEmail} accessed the client portal${params.portalName ? ` "${params.portalName}"` : ''}`,
      metadata: {
        portalName: params.portalName,
        accessTime: new Date().toISOString()
      }
    });
  }

  /**
   * Log file download
   */
  async onFileDownloaded(params: {
    portalId: string;
    userEmail: string;
    userName?: string;
    fileName: string;
    fileCategory?: string;
    fileSize?: number;
  }): Promise<SyncResult> {
    return this.logPortalActivity({
      type: 'file_downloaded',
      portalId: params.portalId,
      userEmail: params.userEmail,
      userName: params.userName,
      subject: `File downloaded: ${params.fileName}`,
      description: `${params.userName || params.userEmail} downloaded "${params.fileName}"${params.fileCategory ? ` (${params.fileCategory})` : ''}`,
      metadata: {
        fileName: params.fileName,
        fileCategory: params.fileCategory,
        fileSize: params.fileSize
      }
    });
  }

  /**
   * Log message sent from portal
   */
  async onMessageSent(params: {
    portalId: string;
    userEmail: string;
    userName?: string;
    subject?: string;
    isReply?: boolean;
  }): Promise<SyncResult> {
    return this.logPortalActivity({
      type: 'message_sent',
      portalId: params.portalId,
      userEmail: params.userEmail,
      userName: params.userName,
      subject: params.isReply ? 'Portal message reply sent' : 'Portal message sent',
      description: `${params.userName || params.userEmail} sent a message${params.subject ? `: "${params.subject}"` : ''} via client portal`,
      metadata: {
        messageSubject: params.subject,
        isReply: params.isReply
      }
    });
  }

  /**
   * Log report viewed
   */
  async onReportViewed(params: {
    portalId: string;
    userEmail: string;
    userName?: string;
    reportName: string;
    reportType?: string;
  }): Promise<SyncResult> {
    return this.logPortalActivity({
      type: 'report_viewed',
      portalId: params.portalId,
      userEmail: params.userEmail,
      userName: params.userName,
      subject: `Report viewed: ${params.reportName}`,
      description: `${params.userName || params.userEmail} viewed the "${params.reportName}" report`,
      metadata: {
        reportName: params.reportName,
        reportType: params.reportType
      }
    });
  }

  /**
   * Log calendar booking
   */
  async onCalendarBooked(params: {
    portalId: string;
    userEmail: string;
    userName?: string;
    eventTitle: string;
    eventDate: string;
  }): Promise<SyncResult> {
    return this.logPortalActivity({
      type: 'calendar_booked',
      portalId: params.portalId,
      userEmail: params.userEmail,
      userName: params.userName,
      subject: `Meeting booked: ${params.eventTitle}`,
      description: `${params.userName || params.userEmail} booked "${params.eventTitle}" for ${new Date(params.eventDate).toLocaleString()}`,
      metadata: {
        eventTitle: params.eventTitle,
        eventDate: params.eventDate
      }
    });
  }
}

// Export singleton instance
export const portalCrmSyncService = PortalCrmSyncService.getInstance();
export default portalCrmSyncService;
