// ============================================
// COLD EMAIL SERVICE
// API client for cold email backend endpoints
// ============================================

import {
  ConnectedInbox,
  ColdEmailCampaign,
  ColdEmailSendLog,
  DailyCapacity,
  SendingSchedule,
  CampaignSendingStatus,
  SafetyMetrics,
  WarmupInfo,
  CreateColdCampaignForm,
  ColdEmailConfig,
  EmailValidation
} from '../types/coldEmail';
import { getAuthToken } from '../utils/authStorage';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api/cold-email'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api') + '/cold-email';

// ============================================
// API HELPER
// ============================================

async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const token = getAuthToken();

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.error || `API error: ${response.status}` };
    }

    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'API request failed'
    };
  }
}

// ============================================
// CONFIGURATION
// ============================================

export async function getConfig(): Promise<ColdEmailConfig | null> {
  const result = await apiCall<ColdEmailConfig>('/config');
  return result.success ? result.data! : null;
}

// ============================================
// OAUTH / INBOX CONNECTION
// ============================================

export async function getGmailAuthUrl(): Promise<string | null> {
  const result = await apiCall<{ authUrl: string }>('/inbox/gmail/auth');
  return result.success ? result.data!.authUrl : null;
}

export async function getOutlookAuthUrl(): Promise<string | null> {
  const result = await apiCall<{ authUrl: string }>('/inbox/outlook/auth');
  return result.success ? result.data!.authUrl : null;
}

// ============================================
// INBOX MANAGEMENT
// ============================================

export async function getInboxes(): Promise<ConnectedInbox[]> {
  const result = await apiCall<{ inboxes: ConnectedInbox[] }>('/inboxes');
  return result.success ? result.data!.inboxes : [];
}

export async function getInbox(inboxId: string): Promise<{ inbox: ConnectedInbox; warmupInfo: WarmupInfo } | null> {
  const result = await apiCall<{ inbox: ConnectedInbox; warmupInfo: WarmupInfo }>(`/inboxes/${inboxId}`);
  return result.success ? result.data! : null;
}

export async function updateInbox(inboxId: string, data: { displayName?: string; isActive?: boolean }): Promise<ConnectedInbox | null> {
  const result = await apiCall<{ inbox: ConnectedInbox }>(`/inboxes/${inboxId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return result.success ? result.data!.inbox : null;
}

export async function disconnectInbox(inboxId: string): Promise<boolean> {
  const result = await apiCall(`/inboxes/${inboxId}`, { method: 'DELETE' });
  return result.success;
}

export async function testInbox(inboxId: string, data?: { toEmail?: string; subject?: string; htmlContent?: string; fromName?: string }): Promise<{ success: boolean; messageId?: string; error?: string }> {
  const result = await apiCall<{ message: string; messageId?: string }>(`/inboxes/${inboxId}/test`, {
    method: 'POST',
    body: JSON.stringify(data || {}),
  });
  return result.success
    ? { success: true, messageId: result.data?.messageId }
    : { success: false, error: result.error };
}

export async function startWarmup(inboxId: string): Promise<boolean> {
  const result = await apiCall(`/inboxes/${inboxId}/warmup/start`, { method: 'POST' });
  return result.success;
}

export async function skipWarmup(inboxId: string): Promise<boolean> {
  const result = await apiCall(`/inboxes/${inboxId}/warmup/skip`, { method: 'POST' });
  return result.success;
}

export async function resumeInbox(inboxId: string): Promise<boolean> {
  const result = await apiCall(`/inboxes/${inboxId}/resume`, { method: 'POST' });
  return result.success;
}

// ============================================
// CAMPAIGN MANAGEMENT
// ============================================

export async function getCampaigns(params?: { status?: string; page?: number; limit?: number }): Promise<{
  campaigns: ColdEmailCampaign[];
  pagination: { page: number; limit: number; total: number; pages: number };
}> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.set('status', params.status);
  if (params?.page) queryParams.set('page', String(params.page));
  if (params?.limit) queryParams.set('limit', String(params.limit));

  const result = await apiCall<{
    campaigns: ColdEmailCampaign[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>(`/campaigns?${queryParams.toString()}`);

  return result.success
    ? result.data!
    : { campaigns: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } };
}

export async function getCampaign(campaignId: string): Promise<{
  campaign: ColdEmailCampaign;
  sendingStatus: CampaignSendingStatus;
  safetyMetrics: SafetyMetrics;
} | null> {
  const result = await apiCall<{
    campaign: ColdEmailCampaign;
    sendingStatus: CampaignSendingStatus;
    safetyMetrics: SafetyMetrics;
  }>(`/campaigns/${campaignId}`);
  return result.success ? result.data! : null;
}

export async function createCampaign(data: CreateColdCampaignForm): Promise<{
  campaign: ColdEmailCampaign;
  validation: EmailValidation;
} | null> {
  const result = await apiCall<{
    campaign: ColdEmailCampaign;
    validation: EmailValidation;
  }>('/campaigns', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return result.success ? result.data! : null;
}

export async function updateCampaign(campaignId: string, data: Partial<CreateColdCampaignForm>): Promise<ColdEmailCampaign | null> {
  const result = await apiCall<{ campaign: ColdEmailCampaign }>(`/campaigns/${campaignId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  return result.success ? result.data!.campaign : null;
}

export async function deleteCampaign(campaignId: string): Promise<boolean> {
  const result = await apiCall(`/campaigns/${campaignId}`, { method: 'DELETE' });
  return result.success;
}

export async function startCampaign(campaignId: string): Promise<{ success: boolean; message?: string; error?: string }> {
  const result = await apiCall<{ message: string }>(`/campaigns/${campaignId}/start`, { method: 'POST' });
  return result.success
    ? { success: true, message: result.data?.message }
    : { success: false, error: result.error };
}

export async function pauseCampaign(campaignId: string, reason?: string): Promise<{ success: boolean; message?: string; error?: string }> {
  const result = await apiCall<{ message: string }>(`/campaigns/${campaignId}/pause`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
  return result.success
    ? { success: true, message: result.data?.message }
    : { success: false, error: result.error };
}

export async function getCampaignLogs(campaignId: string, params?: { status?: string; page?: number; limit?: number }): Promise<{
  logs: ColdEmailSendLog[];
  pagination: { page: number; limit: number; total: number; pages: number };
}> {
  const queryParams = new URLSearchParams();
  if (params?.status) queryParams.set('status', params.status);
  if (params?.page) queryParams.set('page', String(params.page));
  if (params?.limit) queryParams.set('limit', String(params.limit));

  const result = await apiCall<{
    logs: ColdEmailSendLog[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>(`/campaigns/${campaignId}/logs?${queryParams.toString()}`);

  return result.success
    ? result.data!
    : { logs: [], pagination: { page: 1, limit: 50, total: 0, pages: 0 } };
}

// ============================================
// CAPACITY
// ============================================

export async function getCapacity(): Promise<DailyCapacity | null> {
  const result = await apiCall<DailyCapacity>('/capacity');
  return result.success ? result.data! : null;
}

export async function getSchedule(recipients: number): Promise<SendingSchedule | null> {
  const result = await apiCall<SendingSchedule>(`/capacity/schedule?recipients=${recipients}`);
  return result.success ? result.data! : null;
}

// ============================================
// BOUNCE/EVENT RECORDING
// ============================================

export async function recordBounce(campaignId: string, email: string, bounceType?: 'hard' | 'soft', reason?: string): Promise<boolean> {
  const result = await apiCall('/record/bounce', {
    method: 'POST',
    body: JSON.stringify({ campaignId, email, bounceType, reason }),
  });
  return result.success;
}

export async function recordReply(campaignId: string, email: string, replyContent?: string): Promise<{ containsStopWord: boolean; detectedWord?: string } | null> {
  const result = await apiCall<{ success: boolean; containsStopWord: boolean; detectedWord?: string }>('/record/reply', {
    method: 'POST',
    body: JSON.stringify({ campaignId, email, replyContent }),
  });
  return result.success ? result.data! : null;
}

export async function triggerBounceCheck(inboxId?: string): Promise<{ success: boolean; bouncesFound?: number; totalBounces?: number }> {
  const result = await apiCall<{ success: boolean; bouncesFound?: number; totalBounces?: number }>('/check-bounces', {
    method: 'POST',
    body: JSON.stringify({ inboxId }),
  });
  return result.success ? result.data! : { success: false };
}

// ============================================
// EXPORT SERVICE
// ============================================

export const coldEmailService = {
  // Config
  getConfig,

  // OAuth
  getGmailAuthUrl,
  getOutlookAuthUrl,

  // Inboxes
  getInboxes,
  getInbox,
  updateInbox,
  disconnectInbox,
  testInbox,
  startWarmup,
  skipWarmup,
  resumeInbox,

  // Campaigns
  getCampaigns,
  getCampaign,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  startCampaign,
  pauseCampaign,
  getCampaignLogs,

  // Capacity
  getCapacity,
  getSchedule,

  // Events
  recordBounce,
  recordReply,
  triggerBounceCheck,
};

export default coldEmailService;
