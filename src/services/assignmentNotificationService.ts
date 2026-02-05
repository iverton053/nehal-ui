// ============================================
// ASSIGNMENT NOTIFICATION SERVICE
// Centralized service for sending assignment-related notifications
// ============================================

import { notificationService } from './notificationService';
import { NotificationPriority, NotificationAction } from '../types/notifications';

export interface AssignmentDetails {
  itemId: string;
  itemType: 'task' | 'content' | 'project' | 'approval';
  itemTitle: string;
  assigneeId: string;
  assigneeName?: string;
  assignerId?: string;
  assignerName?: string;
  deadline?: string | Date;
  priority?: NotificationPriority;
  actionUrl?: string;
  teamId?: string;
  teamName?: string;
}

export interface DeadlineDetails {
  itemId: string;
  itemType: 'task' | 'content' | 'project';
  itemTitle: string;
  userId: string;
  deadline: string | Date;
  actionUrl?: string;
}

export interface MentionDetails {
  contextId: string;
  contextType: 'task' | 'content' | 'document' | 'conversation';
  contextTitle: string;
  mentionedUserId: string;
  mentionerId: string;
  mentionerName: string;
  actionUrl?: string;
}

class AssignmentNotificationService {
  private static instance: AssignmentNotificationService;

  private constructor() {}

  static getInstance(): AssignmentNotificationService {
    if (!AssignmentNotificationService.instance) {
      AssignmentNotificationService.instance = new AssignmentNotificationService();
    }
    return AssignmentNotificationService.instance;
  }

  /**
   * Send notification when a task is assigned to a user
   */
  notifyTaskAssigned(details: AssignmentDetails): string {
    const deadline = details.deadline
      ? typeof details.deadline === 'string'
        ? details.deadline
        : details.deadline.toLocaleDateString()
      : undefined;

    return notificationService.addAssignment(
      'task_assigned',
      details.itemId,
      details.itemType,
      details.itemTitle,
      {
        assignerId: details.assignerId,
        assignerName: details.assignerName,
        deadline,
        actionUrl: details.actionUrl || `/tasks/${details.itemId}`,
        priority: details.priority || 'high',
      }
    );
  }

  /**
   * Send notification when content is assigned for creation/editing
   */
  notifyContentAssigned(details: AssignmentDetails): string {
    const deadline = details.deadline
      ? typeof details.deadline === 'string'
        ? details.deadline
        : details.deadline.toLocaleDateString()
      : undefined;

    return notificationService.addAssignment(
      'content_assigned',
      details.itemId,
      'content',
      details.itemTitle,
      {
        assignerId: details.assignerId,
        assignerName: details.assignerName,
        deadline,
        actionUrl: details.actionUrl || `/content-approval/${details.itemId}`,
        priority: details.priority || 'high',
      }
    );
  }

  /**
   * Send notification when approval is requested
   */
  notifyApprovalRequested(details: AssignmentDetails): string {
    return notificationService.addAssignment(
      'approval_requested',
      details.itemId,
      'approval',
      details.itemTitle,
      {
        assignerId: details.assignerId,
        assignerName: details.assignerName,
        actionUrl: details.actionUrl || `/content-approval/${details.itemId}`,
        priority: 'high',
        actions: [
          {
            label: 'Review',
            action: () => window.location.href = details.actionUrl || `/content-approval/${details.itemId}`,
            style: 'primary',
          },
        ],
      }
    );
  }

  /**
   * Send notification when work is reassigned
   */
  notifyReassigned(details: AssignmentDetails): string {
    const deadline = details.deadline
      ? typeof details.deadline === 'string'
        ? details.deadline
        : details.deadline.toLocaleDateString()
      : undefined;

    return notificationService.addAssignment(
      'reassigned',
      details.itemId,
      details.itemType,
      details.itemTitle,
      {
        assignerId: details.assignerId,
        assignerName: details.assignerName,
        deadline,
        actionUrl: details.actionUrl,
        priority: 'medium',
      }
    );
  }

  /**
   * Send notification when a deadline is approaching
   */
  notifyDeadlineApproaching(details: DeadlineDetails): string {
    const deadline = typeof details.deadline === 'string'
      ? details.deadline
      : details.deadline.toLocaleDateString();

    return notificationService.addDeadline(
      'approaching',
      details.itemId,
      details.itemType,
      details.itemTitle,
      deadline,
      {
        actionUrl: details.actionUrl,
      }
    );
  }

  /**
   * Send notification when something is due today
   */
  notifyDueToday(details: DeadlineDetails): string {
    return notificationService.addDeadline(
      'today',
      details.itemId,
      details.itemType,
      details.itemTitle,
      'Today',
      {
        actionUrl: details.actionUrl,
        priority: 'high',
      }
    );
  }

  /**
   * Send notification when a deadline is overdue
   */
  notifyOverdue(details: DeadlineDetails): string {
    const deadline = typeof details.deadline === 'string'
      ? details.deadline
      : details.deadline.toLocaleDateString();

    return notificationService.addDeadline(
      'overdue',
      details.itemId,
      details.itemType,
      details.itemTitle,
      deadline,
      {
        actionUrl: details.actionUrl,
        priority: 'critical',
      }
    );
  }

  /**
   * Send notification when user is mentioned
   */
  notifyMentioned(details: MentionDetails): string {
    return notificationService.addMention(
      'comment',
      details.mentionerId,
      details.mentionerName,
      details.contextId,
      details.contextType,
      details.contextTitle,
      {
        actionUrl: details.actionUrl,
      }
    );
  }

  /**
   * Send assignment notification to backend for multi-channel delivery
   * (email, push, etc.)
   */
  async sendAssignmentToBackend(details: AssignmentDetails): Promise<boolean> {
    try {
      const response = await fetch('/api/notifications/internal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: details.assigneeId,
          type: 'assignment',
          title: `New ${details.itemType} assigned: ${details.itemTitle}`,
          message: details.assignerName
            ? `${details.assignerName} assigned you a ${details.itemType}`
            : `You have been assigned a new ${details.itemType}`,
          data: {
            itemId: details.itemId,
            itemType: details.itemType,
            itemTitle: details.itemTitle,
            assignerId: details.assignerId,
            assignerName: details.assignerName,
            deadline: details.deadline,
            actionUrl: details.actionUrl,
          },
          priority: details.priority || 'high',
          channels: ['in_app', 'email'],
          actionUrl: details.actionUrl,
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to send assignment notification to backend:', error);
      return false;
    }
  }

  /**
   * Request desktop notification permission
   */
  async requestDesktopPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }

  /**
   * Show desktop notification for an assignment
   */
  showDesktopNotification(details: AssignmentDetails): void {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    const notification = new Notification(`New ${details.itemType} assigned`, {
      body: details.itemTitle,
      icon: '/favicon.ico',
      tag: `assignment-${details.itemId}`,
      requireInteraction: true,
    });

    notification.onclick = () => {
      window.focus();
      if (details.actionUrl) {
        window.location.href = details.actionUrl;
      }
      notification.close();
    };
  }

  /**
   * Full assignment notification flow - in-app + backend + desktop
   */
  async notifyAssignment(details: AssignmentDetails): Promise<{
    inAppId: string;
    backendSuccess: boolean;
    desktopShown: boolean;
  }> {
    // Send in-app notification
    const inAppId = this.notifyTaskAssigned(details);

    // Send to backend for email/push
    const backendSuccess = await this.sendAssignmentToBackend(details);

    // Show desktop notification if permitted
    let desktopShown = false;
    if (Notification.permission === 'granted') {
      this.showDesktopNotification(details);
      desktopShown = true;
    }

    return { inAppId, backendSuccess, desktopShown };
  }
}

export const assignmentNotificationService = AssignmentNotificationService.getInstance();
export default assignmentNotificationService;
