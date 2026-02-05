/**
 * useAppNotifications Hook
 *
 * A simple, easy-to-use hook for triggering in-app notifications from any component.
 * This integrates with the notificationService and notificationStore for consistent
 * notification handling across the dashboard.
 */

import { useCallback } from 'react';
import { notificationService } from '../services/notificationService';
import { useNotificationStore } from '../stores/notificationStore';
import { NotificationPriority, NotificationAction } from '../types/notifications';

// Notification categories for different feature areas
export type NotificationCategory =
  | 'workflow'      // n8n workflows, automations
  | 'content'       // content generation, blog posts, scripts
  | 'email'         // email marketing, campaigns
  | 'social'        // social media operations
  | 'seo'           // SEO operations
  | 'crm'           // CRM operations
  | 'approval'      // content approval
  | 'export'        // data exports
  | 'sync'          // data sync operations
  | 'general';      // general notifications

interface NotifyOptions {
  priority?: NotificationPriority;
  actions?: NotificationAction[];
  autoHide?: boolean;
  hideDelay?: number;
  category?: NotificationCategory;
  persistent?: boolean;
  metadata?: Record<string, any>;
}

interface WorkflowNotifyOptions extends NotifyOptions {
  workflowId?: string;
  workflowName?: string;
  executionId?: string;
  duration?: number; // in seconds
}

interface ContentNotifyOptions extends NotifyOptions {
  contentType?: 'blog' | 'script' | 'ad-copy' | 'landing-page' | 'repurposed';
  wordCount?: number;
  title?: string;
}

interface CampaignNotifyOptions extends NotifyOptions {
  campaignId?: string;
  campaignName?: string;
  recipientCount?: number;
  variantCount?: number;
}

export const useAppNotifications = () => {
  const { openPanel, unreadCount } = useNotificationStore();

  // ==================== GENERIC NOTIFICATIONS ====================

  /**
   * Show a success notification
   */
  const success = useCallback((
    title: string,
    message: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.addSuccess(title, message, options.autoHide !== false);
  }, []);

  /**
   * Show an error notification
   */
  const error = useCallback((
    title: string,
    message: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.addError(title, message, options.actions);
  }, []);

  /**
   * Show a warning notification
   */
  const warning = useCallback((
    title: string,
    message: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'warning',
      title,
      message,
      priority: options.priority || 'medium',
      icon: 'AlertTriangle',
      category: options.category || 'general',
      autoHide: options.autoHide !== false,
      hideDelay: options.hideDelay || 5000,
      actions: options.actions,
    });
  }, []);

  /**
   * Show an info notification
   */
  const info = useCallback((
    title: string,
    message: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'info',
      title,
      message,
      priority: options.priority || 'low',
      icon: 'Info',
      category: options.category || 'general',
      autoHide: options.autoHide !== false,
      hideDelay: options.hideDelay || 4000,
      actions: options.actions,
    });
  }, []);

  // ==================== WORKFLOW/N8N NOTIFICATIONS ====================

  /**
   * Notify when a workflow starts
   */
  const workflowStarted = useCallback((
    workflowName: string,
    options: WorkflowNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'info',
      title: 'Workflow Started',
      message: `"${workflowName}" is now running...`,
      priority: 'low',
      icon: 'Play',
      category: 'workflow',
      autoHide: true,
      hideDelay: 3000,
      metadata: {
        workflowId: options.workflowId,
        workflowName,
        executionId: options.executionId,
        startedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify when a workflow completes successfully
   */
  const workflowCompleted = useCallback((
    workflowName: string,
    options: WorkflowNotifyOptions = {}
  ) => {
    const durationText = options.duration
      ? ` (${options.duration}s)`
      : '';

    return notificationService.add({
      type: 'success',
      title: 'Workflow Completed',
      message: `"${workflowName}" finished successfully${durationText}`,
      priority: 'medium',
      icon: 'CheckCircle',
      category: 'workflow',
      autoHide: true,
      hideDelay: 5000,
      actions: options.actions,
      metadata: {
        workflowId: options.workflowId,
        workflowName,
        executionId: options.executionId,
        duration: options.duration,
        completedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify when a workflow fails
   */
  const workflowFailed = useCallback((
    workflowName: string,
    errorMessage: string,
    options: WorkflowNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'error',
      title: 'Workflow Failed',
      message: `"${workflowName}" failed: ${errorMessage}`,
      priority: 'high',
      icon: 'XCircle',
      category: 'workflow',
      persistent: true,
      actions: options.actions || [
        {
          label: 'View Details',
          action: () => openPanel(),
          style: 'primary',
        },
      ],
      metadata: {
        workflowId: options.workflowId,
        workflowName,
        executionId: options.executionId,
        error: errorMessage,
        failedAt: Date.now(),
      },
    });
  }, [openPanel]);

  // ==================== CONTENT GENERATION NOTIFICATIONS ====================

  /**
   * Notify when content generation starts
   */
  const contentGenerating = useCallback((
    contentType: string,
    options: ContentNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'info',
      title: 'Generating Content',
      message: `Creating your ${contentType}...`,
      priority: 'low',
      icon: 'Sparkles',
      category: 'content',
      autoHide: true,
      hideDelay: 2000,
      metadata: { contentType, startedAt: Date.now() },
    });
  }, []);

  /**
   * Notify when content generation completes
   */
  const contentGenerated = useCallback((
    contentType: string,
    options: ContentNotifyOptions = {}
  ) => {
    const wordText = options.wordCount
      ? ` - ${options.wordCount.toLocaleString()} words`
      : '';
    const titleText = options.title
      ? `: "${options.title}"`
      : '';

    return notificationService.add({
      type: 'success',
      title: 'Content Generated',
      message: `Your ${contentType}${titleText} is ready${wordText}`,
      priority: 'medium',
      icon: 'FileText',
      category: 'content',
      autoHide: false,
      actions: options.actions || [
        {
          label: 'View',
          action: () => {
            // Scroll to the generated content section
            const generatedContentEl = document.getElementById('generated-content-section');
            if (generatedContentEl) {
              generatedContentEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          },
          style: 'primary',
        },
      ],
      metadata: {
        contentType,
        wordCount: options.wordCount,
        title: options.title,
        completedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify when content generation fails
   */
  const contentGenerationFailed = useCallback((
    contentType: string,
    errorMessage: string,
    options: ContentNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'error',
      title: 'Content Generation Failed',
      message: `Failed to generate ${contentType}: ${errorMessage}`,
      priority: 'high',
      icon: 'AlertTriangle',
      category: 'content',
      persistent: true,
      actions: options.actions || [
        {
          label: 'Retry',
          action: () => {},
          style: 'primary',
        },
      ],
      metadata: {
        contentType,
        error: errorMessage,
        failedAt: Date.now(),
      },
    });
  }, []);

  // ==================== EMAIL MARKETING NOTIFICATIONS ====================

  /**
   * Notify about campaign actions
   */
  const campaignAction = useCallback((
    action: 'started' | 'paused' | 'resumed' | 'completed' | 'duplicated' | 'deleted',
    campaignName: string,
    options: CampaignNotifyOptions = {}
  ) => {
    const messages = {
      started: `Campaign "${campaignName}" has been started`,
      paused: `Campaign "${campaignName}" has been paused`,
      resumed: `Campaign "${campaignName}" has been resumed`,
      completed: `Campaign "${campaignName}" has completed`,
      duplicated: `Campaign "${campaignName}" has been duplicated`,
      deleted: `Campaign "${campaignName}" has been deleted`,
    };

    const types = {
      started: 'success',
      paused: 'warning',
      resumed: 'success',
      completed: 'success',
      duplicated: 'success',
      deleted: 'info',
    } as const;

    const icons = {
      started: 'Play',
      paused: 'Pause',
      resumed: 'Play',
      completed: 'CheckCircle',
      duplicated: 'Copy',
      deleted: 'Trash2',
    };

    return notificationService.add({
      type: types[action],
      title: `Campaign ${action.charAt(0).toUpperCase() + action.slice(1)}`,
      message: messages[action],
      priority: action === 'started' || action === 'completed' ? 'high' : 'medium',
      icon: icons[action],
      category: 'email',
      autoHide: true,
      hideDelay: 4000,
      actions: options.actions,
      metadata: {
        campaignId: options.campaignId,
        campaignName,
        action,
        timestamp: Date.now(),
      },
    });
  }, []);

  /**
   * Notify about A/B test variants
   */
  const abTestVariantsGenerated = useCallback((
    variantCount: number,
    options: CampaignNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'success',
      title: 'A/B Test Variants Generated',
      message: `${variantCount} variants have been created and are ready for review`,
      priority: 'medium',
      icon: 'Shuffle',
      category: 'email',
      autoHide: false,
      actions: options.actions,
      metadata: {
        variantCount,
        completedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify about emails sent
   */
  const emailsSent = useCallback((
    recipientCount: number,
    campaignName: string,
    options: CampaignNotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'success',
      title: 'Emails Sent',
      message: `${recipientCount.toLocaleString()} emails sent for "${campaignName}"`,
      priority: 'high',
      icon: 'Send',
      category: 'email',
      persistent: true,
      actions: options.actions,
      metadata: {
        recipientCount,
        campaignName,
        sentAt: Date.now(),
      },
    });
  }, []);

  // ==================== SEO NOTIFICATIONS ====================

  /**
   * Notify about SEO analysis
   */
  const seoAnalysisComplete = useCallback((
    analysisType: 'audit' | 'backlinks' | 'keywords' | 'content-gap' | 'ranking',
    options: NotifyOptions = {}
  ) => {
    const typeLabels = {
      'audit': 'SEO Audit',
      'backlinks': 'Backlink Analysis',
      'keywords': 'Keyword Research',
      'content-gap': 'Content Gap Analysis',
      'ranking': 'Ranking Check',
    };

    return notificationService.add({
      type: 'success',
      title: `${typeLabels[analysisType]} Complete`,
      message: `Your ${typeLabels[analysisType].toLowerCase()} results are ready`,
      priority: 'medium',
      icon: 'Search',
      category: 'seo',
      autoHide: false,
      actions: options.actions,
      metadata: {
        analysisType,
        completedAt: Date.now(),
      },
    });
  }, []);

  // ==================== SOCIAL MEDIA NOTIFICATIONS ====================

  /**
   * Notify about social media actions
   */
  const socialMediaAction = useCallback((
    action: 'post-scheduled' | 'post-published' | 'sync-complete' | 'alert-triggered',
    message: string,
    options: NotifyOptions = {}
  ) => {
    const types = {
      'post-scheduled': 'success',
      'post-published': 'success',
      'sync-complete': 'info',
      'alert-triggered': 'warning',
    } as const;

    const titles = {
      'post-scheduled': 'Post Scheduled',
      'post-published': 'Post Published',
      'sync-complete': 'Social Media Synced',
      'alert-triggered': 'Social Alert',
    };

    const icons = {
      'post-scheduled': 'Clock',
      'post-published': 'Share2',
      'sync-complete': 'RefreshCw',
      'alert-triggered': 'Bell',
    };

    return notificationService.add({
      type: types[action],
      title: titles[action],
      message,
      priority: action === 'alert-triggered' ? 'high' : 'medium',
      icon: icons[action],
      category: 'social',
      autoHide: action !== 'alert-triggered',
      hideDelay: 4000,
      actions: options.actions,
      metadata: {
        action,
        timestamp: Date.now(),
      },
    });
  }, []);

  // ==================== DATA OPERATIONS ====================

  /**
   * Notify about data export
   */
  const dataExported = useCallback((
    dataType: string,
    format: 'csv' | 'json' | 'xlsx' | 'pdf' = 'csv',
    options: NotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'success',
      title: 'Export Complete',
      message: `${dataType} exported as ${format.toUpperCase()}`,
      priority: 'low',
      icon: 'Download',
      category: 'export',
      autoHide: true,
      hideDelay: 3000,
      actions: options.actions,
      metadata: {
        dataType,
        format,
        exportedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify about data sync
   */
  const dataSynced = useCallback((
    source: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'success',
      title: 'Data Synced',
      message: `${source} data has been synchronized`,
      priority: 'low',
      icon: 'RefreshCw',
      category: 'sync',
      autoHide: true,
      hideDelay: 3000,
      actions: options.actions,
      metadata: {
        source,
        syncedAt: Date.now(),
      },
    });
  }, []);

  /**
   * Notify about data refresh
   */
  const dataRefreshed = useCallback((
    dataType: string,
    options: NotifyOptions = {}
  ) => {
    return notificationService.add({
      type: 'info',
      title: 'Data Refreshed',
      message: `${dataType} has been updated`,
      priority: 'low',
      icon: 'RefreshCw',
      category: 'sync',
      autoHide: true,
      hideDelay: 2000,
      metadata: {
        dataType,
        refreshedAt: Date.now(),
      },
    });
  }, []);

  // ==================== APPROVAL NOTIFICATIONS ====================

  /**
   * Notify about content approval actions
   */
  const approvalAction = useCallback((
    action: 'requested' | 'approved' | 'rejected' | 'revision-needed',
    contentTitle: string,
    options: NotifyOptions = {}
  ) => {
    const types = {
      'requested': 'info',
      'approved': 'success',
      'rejected': 'error',
      'revision-needed': 'warning',
    } as const;

    const titles = {
      'requested': 'Approval Requested',
      'approved': 'Content Approved',
      'rejected': 'Content Rejected',
      'revision-needed': 'Revision Needed',
    };

    const messages = {
      'requested': `"${contentTitle}" is waiting for approval`,
      'approved': `"${contentTitle}" has been approved`,
      'rejected': `"${contentTitle}" has been rejected`,
      'revision-needed': `"${contentTitle}" needs revisions`,
    };

    const icons = {
      'requested': 'Clock',
      'approved': 'CheckCircle',
      'rejected': 'XCircle',
      'revision-needed': 'Edit',
    };

    return notificationService.add({
      type: types[action],
      title: titles[action],
      message: messages[action],
      priority: action === 'requested' ? 'high' : 'medium',
      icon: icons[action],
      category: 'approval',
      persistent: action === 'requested' || action === 'revision-needed',
      actions: options.actions,
      metadata: {
        action,
        contentTitle,
        timestamp: Date.now(),
      },
    });
  }, []);

  // ==================== CRM NOTIFICATIONS ====================

  /**
   * Notify about CRM actions
   */
  const crmAction = useCallback((
    action: 'client-added' | 'client-updated' | 'task-created' | 'onboarding-started' | 'onboarding-complete',
    entityName: string,
    options: NotifyOptions = {}
  ) => {
    const titles = {
      'client-added': 'Client Added',
      'client-updated': 'Client Updated',
      'task-created': 'Task Created',
      'onboarding-started': 'Onboarding Started',
      'onboarding-complete': 'Onboarding Complete',
    };

    const messages = {
      'client-added': `"${entityName}" has been added to your CRM`,
      'client-updated': `"${entityName}" has been updated`,
      'task-created': `New task created: "${entityName}"`,
      'onboarding-started': `Onboarding started for "${entityName}"`,
      'onboarding-complete': `"${entityName}" onboarding is complete`,
    };

    const icons = {
      'client-added': 'UserPlus',
      'client-updated': 'UserCheck',
      'task-created': 'CheckSquare',
      'onboarding-started': 'Rocket',
      'onboarding-complete': 'PartyPopper',
    };

    return notificationService.add({
      type: 'success',
      title: titles[action],
      message: messages[action],
      priority: action.includes('onboarding') ? 'high' : 'medium',
      icon: icons[action],
      category: 'crm',
      autoHide: true,
      hideDelay: 4000,
      actions: options.actions,
      metadata: {
        action,
        entityName,
        timestamp: Date.now(),
      },
    });
  }, []);

  // ==================== UTILITY METHODS ====================

  /**
   * Show loading notification that can be updated
   */
  const loading = useCallback((
    title: string,
    message: string
  ) => {
    return notificationService.add({
      type: 'info',
      title,
      message,
      priority: 'low',
      icon: 'Loader2',
      autoHide: false,
      metadata: { isLoading: true, startedAt: Date.now() },
    });
  }, []);

  /**
   * Remove a notification by ID
   */
  const dismiss = useCallback((notificationId: string) => {
    notificationService.remove(notificationId);
  }, []);

  /**
   * Open the notification panel
   */
  const showPanel = useCallback(() => {
    openPanel();
  }, [openPanel]);

  return {
    // Generic
    success,
    error,
    warning,
    info,
    loading,
    dismiss,
    showPanel,
    unreadCount,

    // Workflow/n8n
    workflowStarted,
    workflowCompleted,
    workflowFailed,

    // Content generation
    contentGenerating,
    contentGenerated,
    contentGenerationFailed,

    // Email marketing
    campaignAction,
    abTestVariantsGenerated,
    emailsSent,

    // SEO
    seoAnalysisComplete,

    // Social media
    socialMediaAction,

    // Data operations
    dataExported,
    dataSynced,
    dataRefreshed,

    // Approval
    approvalAction,

    // CRM
    crmAction,
  };
};

export default useAppNotifications;
