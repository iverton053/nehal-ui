// ============================================
// COLD EMAIL TYPES
// Types for cold email system with Gmail/Outlook integration
// ============================================

export interface ConnectedInbox {
  id: string;
  userId: string;
  teamId: string;
  provider: 'gmail' | 'outlook';
  email: string;
  displayName?: string;
  tokenExpiresAt: string;
  scopes: string[];
  limits: {
    dailyLimit: number;
    sentToday: number;
    lastResetAt: string;
  };
  warmup: {
    status: 'new' | 'warming' | 'warm';
    currentDay: number;
    startedAt?: string;
  };
  health: {
    status: 'healthy' | 'warning' | 'paused';
    bounceRate: number;
    totalSent: number;
    totalBounced: number;
    totalReplied: number;
    lastBounceAt?: string;
    pauseReason?: string;
    pausedAt?: string;
  };
  isActive: boolean;
  isConnected: boolean;
  lastSyncAt?: string;
  connectionError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WarmupInfo {
  status: 'new' | 'warming' | 'warm';
  currentDay: number;
  currentLimit: number;
  daysUntilFullyWarm: number;
  schedule: Array<{
    day: string;
    limit: number;
    current: boolean;
  }>;
}

export interface ColdEmailRecipient {
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  customFields?: Record<string, string>;
  status: 'pending' | 'queued' | 'sent' | 'delivered' | 'bounced' | 'replied' | 'unsubscribed';
  sentAt?: string;
  sentFromInboxId?: string;
  messageId?: string;
  errorMessage?: string;
}

export interface ColdEmailCampaign {
  id: string;
  userId: string;
  teamId: string;
  name: string;
  description?: string;
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
  subject: string;
  htmlContent: string;
  textContent?: string;
  fromName: string;
  sendingConfig: {
    inboxIds: string[];
    rotationStrategy: 'round_robin' | 'random' | 'capacity_based';
    delayBetweenEmails: {
      minSeconds: number;
      maxSeconds: number;
    };
    sendingWindowStart?: number;
    sendingWindowEnd?: number;
    timezone: string;
    maxEmailsPerDay?: number;
  };
  recipients: ColdEmailRecipient[];
  currentRecipientIndex: number;
  safetyConfig: {
    maxBounceRate: number;
    autoPauseOnBounceRate: boolean;
    autoPauseOnComplaint: boolean;
    stopWordsReply: string[];
    autoPauseOnStopWord: boolean;
  };
  progress: {
    total: number;
    pending: number;
    queued: number;
    sent: number;
    delivered: number;
    bounced: number;
    replied: number;
    unsubscribed: number;
    failed: number;
  };
  scheduledAt?: string;
  startedAt?: string;
  pausedAt?: string;
  completedAt?: string;
  pauseReason?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ColdEmailSendLog {
  id: string;
  campaignId: string;
  inboxId: string;
  userId: string;
  teamId: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  messageId?: string;
  status: 'queued' | 'sending' | 'sent' | 'delivered' | 'bounced' | 'complained' | 'replied' | 'failed';
  queuedAt?: string;
  sentAt?: string;
  deliveredAt?: string;
  bouncedAt?: string;
  repliedAt?: string;
  errorCode?: string;
  errorMessage?: string;
  bounceType?: 'hard' | 'soft';
  bounceReason?: string;
  replyContent?: string;
  containsStopWord?: boolean;
  detectedStopWord?: string;
  openedAt?: string;
  clickedAt?: string;
  clickedLinks?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface DailyCapacity {
  totalCapacity: number;
  usedToday: number;
  remainingToday: number;
  inboxes: Array<{
    email: string;
    provider: string;
    dailyLimit: number;
    sentToday: number;
    remaining: number;
    warmupStatus: string;
    healthStatus: string;
  }>;
}

export interface SendingSchedule {
  canSendToday: number;
  daysNeeded: number;
  dailyBreakdown: Array<{
    day: number;
    capacity: number;
    cumulative: number;
  }>;
  recommendation: string;
}

export interface CampaignSendingStatus {
  status: string;
  progress: {
    total: number;
    sent: number;
    pending: number;
    failed: number;
    percentComplete: number;
  };
  inboxStats: Array<{
    email: string;
    sentFromThisInbox: number;
    remainingCapacity: number;
  }>;
  estimatedCompletion?: string;
}

export interface SafetyMetrics {
  bounceRate: number;
  complaintsCount: number;
  unsubscribesCount: number;
  stopWordReplies: number;
  status: 'healthy' | 'warning' | 'critical';
  recommendations: string[];
}

export interface EmailValidation {
  valid: number;
  invalid: number;
  duplicates: number;
  risky: number;
  invalidEmails: string[];
  riskyEmails: string[];
}

export interface ColdEmailConfig {
  gmail: boolean;
  outlook: boolean;
}

// Form types
export interface CreateColdCampaignForm {
  name: string;
  description?: string;
  subject: string;
  htmlContent: string;
  textContent?: string;
  fromName: string;
  inboxIds: string[];
  rotationStrategy?: 'round_robin' | 'random' | 'capacity_based';
  delayBetweenEmails?: {
    minSeconds: number;
    maxSeconds: number;
  };
  sendingWindowStart?: number;
  sendingWindowEnd?: number;
  timezone?: string;
  maxEmailsPerDay?: number;
  recipients: Array<{
    email: string;
    firstName?: string;
    lastName?: string;
    company?: string;
    customFields?: Record<string, string>;
  }>;
  safetyConfig?: {
    maxBounceRate?: number;
    autoPauseOnBounceRate?: boolean;
    autoPauseOnComplaint?: boolean;
    stopWordsReply?: string[];
    autoPauseOnStopWord?: boolean;
  };
  tags?: string[];
}

// Store state interface
export interface ColdEmailState {
  // Data
  inboxes: ConnectedInbox[];
  campaigns: ColdEmailCampaign[];
  selectedInbox: ConnectedInbox | null;
  selectedCampaign: ColdEmailCampaign | null;
  capacity: DailyCapacity | null;
  config: ColdEmailConfig | null;

  // UI State
  isLoading: boolean;
  isConnecting: boolean;
  error: string | null;

  // Pagination
  campaignsPagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}
