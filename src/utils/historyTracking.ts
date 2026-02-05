import { useHistoryStore } from '../stores/historyStore';
import { useCustomAuthStore } from '../stores/customAuthStore';

/**
 * Get current user session information
 */
const getUserSession = () => {
  const { user } = useCustomAuthStore.getState();
  return {
    userId: user?.id || 'unknown',
    userName: user?.name || 'Unknown User',
    userEmail: user?.email || 'unknown@example.com',
    sessionId: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    ipAddress: '0.0.0.0', // Would be populated from backend in production
    userAgent: navigator.userAgent,
    deviceType: /Mobile|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' as const : 'desktop' as const,
    browser: getBrowserInfo(),
    os: getOSInfo()
  };
};

/**
 * Get browser information
 */
const getBrowserInfo = (): string => {
  const ua = navigator.userAgent;
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Safari')) return 'Safari';
  if (ua.includes('Edge')) return 'Edge';
  return 'Unknown';
};

/**
 * Get OS information
 */
const getOSInfo = (): string => {
  const ua = navigator.userAgent;
  if (ua.includes('Win')) return 'Windows';
  if (ua.includes('Mac')) return 'macOS';
  if (ua.includes('Linux')) return 'Linux';
  if (ua.includes('Android')) return 'Android';
  if (ua.includes('iOS')) return 'iOS';
  return 'Unknown';
};

/**
 * Activity Tracker Factory
 * Creates a tracker for a specific category with common tracking methods
 */
export const createActivityTracker = (category: string, type: string) => {
  return {
    /**
     * Track resource creation
     */
    trackCreate: (resource: { id: string; name: string; [key: string]: any }, metadata?: Record<string, any>) => {
      const { trackUserAction } = useHistoryStore.getState();
      const session = getUserSession();

      trackUserAction({
        action: `${type}_created`,
        category,
        title: `Created ${type}: ${resource.name}`,
        description: `New ${type} "${resource.name}" has been created`,
        ...session,
        resource: {
          type,
          id: resource.id,
          name: resource.name
        },
        status: 'success',
        impact: 'medium',
        tags: [type, 'create', category.toLowerCase().replace(/\s+/g, '-')],
        metadata: {
          ...metadata,
          resourceData: resource
        }
      });
    },

    /**
     * Track resource updates with change tracking
     */
    trackUpdate: (
      resource: { id: string; name: string; [key: string]: any },
      changes: Array<{ field: string; oldValue: any; newValue: any }>,
      metadata?: Record<string, any>
    ) => {
      const { trackUserAction } = useHistoryStore.getState();
      const session = getUserSession();

      trackUserAction({
        action: `${type}_updated`,
        category,
        title: `Updated ${type}: ${resource.name}`,
        description: `Modified ${changes.length} field(s) in ${type} "${resource.name}"`,
        ...session,
        resource: {
          type,
          id: resource.id,
          name: resource.name
        },
        changes: changes.map(change => ({
          ...change,
          operation: 'update' as const
        })),
        status: 'success',
        impact: 'low',
        tags: [type, 'update', category.toLowerCase().replace(/\s+/g, '-')],
        metadata
      });
    },

    /**
     * Track resource deletion
     */
    trackDelete: (resource: { id: string; name: string }, metadata?: Record<string, any>) => {
      const { trackUserAction } = useHistoryStore.getState();
      const session = getUserSession();

      trackUserAction({
        action: `${type}_deleted`,
        category,
        title: `Deleted ${type}: ${resource.name}`,
        description: `${type} "${resource.name}" has been permanently deleted`,
        ...session,
        resource: {
          type,
          id: resource.id,
          name: resource.name
        },
        status: 'success',
        impact: 'high',
        tags: [type, 'delete', category.toLowerCase().replace(/\s+/g, '-')],
        metadata
      });
    },

    /**
     * Track custom action
     */
    trackAction: (
      action: string,
      title: string,
      description: string,
      options?: {
        resource?: { id: string; name: string };
        status?: 'success' | 'warning' | 'error' | 'info';
        impact?: 'low' | 'medium' | 'high' | 'critical';
        changes?: Array<{ field: string; oldValue: any; newValue: any; operation: 'create' | 'update' | 'delete' }>;
        metadata?: Record<string, any>;
        duration?: number;
      }
    ) => {
      const { trackUserAction } = useHistoryStore.getState();
      const session = getUserSession();

      trackUserAction({
        action,
        category,
        title,
        description,
        ...session,
        resource: options?.resource ? {
          type,
          id: options.resource.id,
          name: options.resource.name
        } : undefined,
        changes: options?.changes,
        status: options?.status || 'info',
        impact: options?.impact || 'low',
        duration: options?.duration,
        tags: [type, action.split('_')[0], category.toLowerCase().replace(/\s+/g, '-')],
        metadata: options?.metadata
      });
    }
  };
};

/**
 * Track automation/workflow events
 */
export const trackAutomation = (
  workflowId: string,
  workflowName: string,
  action: 'created' | 'updated' | 'deleted' | 'executed' | 'duplicated' | 'paused' | 'resumed',
  options?: {
    changes?: Array<{ field: string; oldValue: any; newValue: any }>;
    status?: 'success' | 'error' | 'warning';
    duration?: number;
    metadata?: Record<string, any>;
  }
) => {
  const { trackAutomationEvent } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    created: 'Workflow Created',
    updated: 'Workflow Updated',
    deleted: 'Workflow Deleted',
    executed: 'Workflow Executed',
    duplicated: 'Workflow Duplicated',
    paused: 'Workflow Paused',
    resumed: 'Workflow Resumed'
  };

  const actionDescriptions: Record<typeof action, string> = {
    created: `Workflow "${workflowName}" has been created`,
    updated: `Workflow "${workflowName}" configuration updated`,
    deleted: `Workflow "${workflowName}" has been deleted`,
    executed: `Workflow "${workflowName}" execution completed`,
    duplicated: `Created duplicate of workflow "${workflowName}"`,
    paused: `Workflow "${workflowName}" has been paused`,
    resumed: `Workflow "${workflowName}" has been resumed`
  };

  trackAutomationEvent({
    action: `workflow_${action}`,
    category: 'Automation',
    title: actionTitles[action],
    description: actionDescriptions[action],
    ...session,
    resource: {
      type: 'workflow',
      id: workflowId,
      name: workflowName
    },
    changes: options?.changes?.map(change => ({
      ...change,
      operation: 'update' as const
    })),
    status: options?.status || 'success',
    impact: action === 'deleted' ? 'high' : action === 'executed' ? 'medium' : 'low',
    duration: options?.duration,
    tags: ['automation', 'workflow', action],
    metadata: options?.metadata
  });
};

/**
 * Track client/CRM activities
 */
export const trackClient = (
  clientId: string,
  clientName: string,
  action: 'created' | 'updated' | 'deleted' | 'status_changed' | 'contacted',
  options?: {
    changes?: Array<{ field: string; oldValue: any; newValue: any }>;
    metadata?: Record<string, any>;
  }
) => {
  const { trackClientActivity } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    created: 'Client Added',
    updated: 'Client Updated',
    deleted: 'Client Removed',
    status_changed: 'Client Status Changed',
    contacted: 'Client Contacted'
  };

  trackClientActivity({
    action: `client_${action}`,
    category: 'Client Management',
    title: actionTitles[action],
    description: `Client "${clientName}" ${action.replace('_', ' ')}`,
    ...session,
    resource: {
      type: 'client',
      id: clientId,
      name: clientName
    },
    changes: options?.changes?.map(change => ({
      ...change,
      operation: action === 'created' ? 'create' as const : action === 'deleted' ? 'delete' as const : 'update' as const
    })),
    status: 'success',
    impact: action === 'created' || action === 'deleted' ? 'high' : 'medium',
    tags: ['client', 'crm', action],
    metadata: options?.metadata
  });
};

/**
 * Track AI content generation
 */
export const trackAIGeneration = (
  contentType: 'landing-page' | 'ad-copy' | 'blog-post' | 'seo-content' | 'email-template' | 'social-post' | 'script',
  contentTitle: string,
  status: 'success' | 'error',
  metadata?: Record<string, any>
) => {
  const { trackAIGeneration: trackAI } = useHistoryStore.getState();
  const session = getUserSession();

  trackAI({
    action: 'ai_content_generated',
    category: 'AI Generation',
    title: `Generated ${contentType.replace('-', ' ')}`,
    description: `AI-generated ${contentType.replace('-', ' ')}: "${contentTitle}"`,
    ...session,
    resource: {
      type: 'ai_content',
      id: `ai-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: contentTitle
    },
    status,
    impact: 'low',
    tags: ['ai', 'content-generation', contentType],
    metadata: {
      ...metadata,
      contentType,
      model: 'gpt-4'
    }
  });
};

/**
 * Track note activities
 */
export const trackNote = (
  noteId: string,
  noteTitle: string,
  action: 'created' | 'updated' | 'deleted' | 'task_completed',
  options?: {
    changes?: Array<{ field: string; oldValue: any; newValue: any }>;
    metadata?: Record<string, any>;
  }
) => {
  const { trackNoteActivity } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    created: 'Note Created',
    updated: 'Note Updated',
    deleted: 'Note Deleted',
    task_completed: 'Task Completed'
  };

  trackNoteActivity({
    action: `note_${action}`,
    category: 'Content',
    title: actionTitles[action],
    description: `Note "${noteTitle}" ${action.replace('_', ' ')}`,
    ...session,
    resource: {
      type: 'note',
      id: noteId,
      name: noteTitle
    },
    changes: options?.changes?.map(change => ({
      ...change,
      operation: action === 'created' ? 'create' as const : action === 'deleted' ? 'delete' as const : 'update' as const
    })),
    status: 'success',
    impact: 'low',
    tags: ['note', 'content', action],
    metadata: options?.metadata
  });
};

/**
 * Track file operations
 */
export const trackFile = (
  fileId: string,
  fileName: string,
  action: 'uploaded' | 'deleted' | 'renamed' | 'moved' | 'downloaded',
  options?: {
    changes?: Array<{ field: string; oldValue: any; newValue: any }>;
    metadata?: Record<string, any>;
  }
) => {
  const { trackUserAction } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    uploaded: 'File Uploaded',
    deleted: 'File Deleted',
    renamed: 'File Renamed',
    moved: 'File Moved',
    downloaded: 'File Downloaded'
  };

  trackUserAction({
    action: `file_${action}`,
    category: 'File Management',
    title: actionTitles[action],
    description: `File "${fileName}" ${action}`,
    ...session,
    resource: {
      type: 'file',
      id: fileId,
      name: fileName
    },
    changes: options?.changes?.map(change => ({
      ...change,
      operation: action === 'uploaded' ? 'create' as const : action === 'deleted' ? 'delete' as const : 'update' as const
    })),
    status: 'success',
    impact: action === 'deleted' ? 'medium' : 'low',
    tags: ['file', 'storage', action],
    metadata: options?.metadata
  });
};

/**
 * Track settings changes
 */
export const trackSettings = (
  settingName: string,
  oldValue: any,
  newValue: any,
  category: string = 'Settings'
) => {
  const { trackUserAction } = useHistoryStore.getState();
  const session = getUserSession();

  trackUserAction({
    action: 'settings_updated',
    category,
    title: `Settings Updated`,
    description: `Changed "${settingName}" setting`,
    ...session,
    changes: [
      {
        field: settingName,
        oldValue,
        newValue,
        operation: 'update'
      }
    ],
    status: 'success',
    impact: 'low',
    tags: ['settings', 'configuration'],
    metadata: {
      settingCategory: category,
      settingName
    }
  });
};

/**
 * Track authentication events
 */
export const trackAuth = (
  action: 'login' | 'logout' | 'password_changed' | 'profile_updated' | 'failed_login',
  options?: {
    metadata?: Record<string, any>;
  }
) => {
  const { trackUserAction } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    login: 'User Logged In',
    logout: 'User Logged Out',
    password_changed: 'Password Changed',
    profile_updated: 'Profile Updated',
    failed_login: 'Failed Login Attempt'
  };

  trackUserAction({
    action: `auth_${action}`,
    category: 'Authentication',
    title: actionTitles[action],
    description: `User ${action.replace('_', ' ')}`,
    ...session,
    status: action === 'failed_login' ? 'warning' : 'success',
    impact: action === 'password_changed' ? 'high' : action === 'failed_login' ? 'medium' : 'low',
    tags: ['auth', 'security', action],
    metadata: options?.metadata
  });
};

/**
 * Track email marketing activities
 */
export const trackEmailMarketing = (
  campaignId: string,
  campaignName: string,
  action: 'created' | 'sent' | 'scheduled' | 'deleted' | 'updated',
  options?: {
    metadata?: Record<string, any>;
  }
) => {
  const { trackUserAction } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    created: 'Campaign Created',
    sent: 'Campaign Sent',
    scheduled: 'Campaign Scheduled',
    deleted: 'Campaign Deleted',
    updated: 'Campaign Updated'
  };

  trackUserAction({
    action: `email_campaign_${action}`,
    category: 'Email Marketing',
    title: actionTitles[action],
    description: `Email campaign "${campaignName}" ${action}`,
    ...session,
    resource: {
      type: 'email_campaign',
      id: campaignId,
      name: campaignName
    },
    status: 'success',
    impact: action === 'sent' ? 'high' : action === 'deleted' ? 'medium' : 'low',
    tags: ['email', 'marketing', 'campaign', action],
    metadata: options?.metadata
  });
};

/**
 * Track content approval activities
 */
export const trackContentApproval = (
  contentId: string,
  contentTitle: string,
  action: 'submitted' | 'approved' | 'rejected' | 'changes_requested',
  options?: {
    metadata?: Record<string, any>;
  }
) => {
  const { trackUserAction } = useHistoryStore.getState();
  const session = getUserSession();

  const actionTitles: Record<typeof action, string> = {
    submitted: 'Content Submitted',
    approved: 'Content Approved',
    rejected: 'Content Rejected',
    changes_requested: 'Changes Requested'
  };

  trackUserAction({
    action: `content_${action}`,
    category: 'Content Approval',
    title: actionTitles[action],
    description: `Content "${contentTitle}" ${action.replace('_', ' ')}`,
    ...session,
    resource: {
      type: 'content',
      id: contentId,
      name: contentTitle
    },
    status: action === 'approved' ? 'success' : action === 'rejected' ? 'warning' : 'info',
    impact: 'medium',
    tags: ['content', 'approval', action],
    metadata: options?.metadata
  });
};

export default {
  createActivityTracker,
  trackAutomation,
  trackClient,
  trackAIGeneration,
  trackNote,
  trackFile,
  trackSettings,
  trackAuth,
  trackEmailMarketing,
  trackContentApproval
};
