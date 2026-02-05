export type NotificationType =
  | 'security'
  | 'backup'
  | 'system'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'assignment'
  | 'deadline'
  | 'mention'
  | 'workflow'
  | 'content'
  | 'campaign'
  | 'social'
  | 'seo'
  | 'export'
  | 'sync'
  | 'approval'
  | 'crm';

export type NotificationPriority = 'low' | 'medium' | 'high' | 'critical';

export interface NotificationAction {
  label: string;
  action: () => void;
  style?: 'primary' | 'secondary' | 'danger';
}

export interface BaseNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  priority: NotificationPriority;
  persistent?: boolean; // Won't auto-dismiss
  autoHide?: boolean; // Auto-hide after delay
  hideDelay?: number; // ms to auto-hide
  actions?: NotificationAction[];
  icon?: string;
  category?: string;
  metadata?: Record<string, any>;
}

// Specific notification types for better type safety
export interface SecurityNotification extends BaseNotification {
  type: 'security';
  securityEvent: 'session_warning' | 'account_locked' | 'csrf_refresh' | 'failed_attempt' | 'session_expired';
}

export interface BackupNotification extends BaseNotification {
  type: 'backup';
  backupEvent: 'backup_created' | 'backup_failed' | 'restore_completed' | 'restore_failed' | 'schedule_updated';
  backupId?: string;
}

export interface SystemNotification extends BaseNotification {
  type: 'system';
  systemEvent: 'maintenance' | 'update_available' | 'connection_lost' | 'connection_restored';
}

export interface AssignmentNotification extends BaseNotification {
  type: 'assignment';
  assignmentEvent: 'task_assigned' | 'content_assigned' | 'project_assigned' | 'approval_requested' | 'reassigned';
  assignerId?: string;
  assignerName?: string;
  itemId: string;
  itemType: 'task' | 'content' | 'project' | 'approval';
  itemTitle: string;
  deadline?: string;
  actionUrl?: string;
}

export interface DeadlineNotification extends BaseNotification {
  type: 'deadline';
  deadlineEvent: 'approaching' | 'overdue' | 'today';
  itemId: string;
  itemType: 'task' | 'content' | 'project';
  itemTitle: string;
  deadline: string;
  actionUrl?: string;
}

export interface MentionNotification extends BaseNotification {
  type: 'mention';
  mentionEvent: 'comment' | 'message' | 'note';
  mentionerId: string;
  mentionerName: string;
  contextId: string;
  contextType: 'task' | 'content' | 'document' | 'conversation';
  contextTitle: string;
  actionUrl?: string;
}

export interface WorkflowNotification extends BaseNotification {
  type: 'workflow';
  workflowEvent: 'started' | 'completed' | 'failed' | 'paused' | 'resumed';
  workflowId?: string;
  workflowName: string;
  executionId?: string;
  duration?: number;
  error?: string;
}

export interface ContentNotification extends BaseNotification {
  type: 'content';
  contentEvent: 'generating' | 'generated' | 'failed';
  contentType: 'blog' | 'script' | 'ad-copy' | 'landing-page' | 'repurposed';
  contentTitle?: string;
  wordCount?: number;
}

export interface CampaignNotification extends BaseNotification {
  type: 'campaign';
  campaignEvent: 'started' | 'paused' | 'resumed' | 'completed' | 'duplicated' | 'deleted' | 'sent';
  campaignId?: string;
  campaignName: string;
  recipientCount?: number;
  variantCount?: number;
}

export interface SocialNotification extends BaseNotification {
  type: 'social';
  socialEvent: 'post-scheduled' | 'post-published' | 'sync-complete' | 'alert-triggered';
  platform?: string;
  postId?: string;
}

export interface SEONotification extends BaseNotification {
  type: 'seo';
  seoEvent: 'audit-complete' | 'backlinks-analyzed' | 'keywords-researched' | 'content-gap-found' | 'ranking-checked';
  analysisType: string;
  domain?: string;
}

export interface ExportNotification extends BaseNotification {
  type: 'export';
  exportEvent: 'started' | 'completed' | 'failed';
  dataType: string;
  format: 'csv' | 'json' | 'xlsx' | 'pdf';
}

export interface SyncNotification extends BaseNotification {
  type: 'sync';
  syncEvent: 'started' | 'completed' | 'failed';
  source: string;
}

export interface ApprovalNotification extends BaseNotification {
  type: 'approval';
  approvalEvent: 'requested' | 'approved' | 'rejected' | 'revision-needed';
  contentId: string;
  contentTitle: string;
  requesterId?: string;
  requesterName?: string;
}

export interface CRMNotification extends BaseNotification {
  type: 'crm';
  crmEvent: 'client-added' | 'client-updated' | 'task-created' | 'onboarding-started' | 'onboarding-complete';
  entityId: string;
  entityName: string;
  entityType: 'client' | 'task' | 'lead';
}

// Rename to avoid conflict with browser Notification API
export type AppNotification =
  | SecurityNotification
  | BackupNotification
  | SystemNotification
  | AssignmentNotification
  | DeadlineNotification
  | MentionNotification
  | WorkflowNotification
  | ContentNotification
  | CampaignNotification
  | SocialNotification
  | SEONotification
  | ExportNotification
  | SyncNotification
  | ApprovalNotification
  | CRMNotification
  | BaseNotification;

export interface NotificationFilter {
  types?: NotificationType[];
  priority?: NotificationPriority[];
  read?: boolean;
  category?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

export interface NotificationPreferences {
  enableSound: boolean;
  enableDesktop: boolean;
  enableInApp: boolean;
  autoMarkAsRead: boolean;
  groupSimilar: boolean;
  maxNotifications: number;
  retentionDays: number;
  priorities: {
    [key in NotificationPriority]: {
      sound: boolean;
      desktop: boolean;
      persistent: boolean;
    };
  };
}