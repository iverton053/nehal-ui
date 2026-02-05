// ============================================
// COLD EMAIL STORE - ZUSTAND STATE MANAGEMENT
// State management for cold email outreach system
// ============================================

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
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
  ColdEmailState
} from '../types/coldEmail';
import { coldEmailService } from '../services/coldEmailService';

// ============================================
// COLD EMAIL STORE INTERFACE
// ============================================

interface ColdEmailStoreState extends ColdEmailState {
  // Config Actions
  loadConfig: () => Promise<void>;

  // Inbox Actions
  loadInboxes: () => Promise<void>;
  getInbox: (inboxId: string) => Promise<{ inbox: ConnectedInbox; warmupInfo: WarmupInfo } | null>;
  updateInbox: (inboxId: string, data: { displayName?: string; isActive?: boolean }) => Promise<boolean>;
  disconnectInbox: (inboxId: string) => Promise<boolean>;
  testInbox: (inboxId: string, data?: { toEmail?: string; subject?: string; htmlContent?: string; fromName?: string }) => Promise<{ success: boolean; error?: string }>;
  startWarmup: (inboxId: string) => Promise<boolean>;
  skipWarmup: (inboxId: string) => Promise<boolean>;
  resumeInbox: (inboxId: string) => Promise<boolean>;
  setSelectedInbox: (inbox: ConnectedInbox | null) => void;

  // OAuth Actions
  connectGmail: () => Promise<void>;
  connectOutlook: () => Promise<void>;

  // Campaign Actions
  loadCampaigns: (params?: { status?: string; page?: number; limit?: number }) => Promise<void>;
  getCampaign: (campaignId: string) => Promise<{
    campaign: ColdEmailCampaign;
    sendingStatus: CampaignSendingStatus;
    safetyMetrics: SafetyMetrics;
  } | null>;
  createCampaign: (data: CreateColdCampaignForm) => Promise<ColdEmailCampaign | null>;
  updateCampaign: (campaignId: string, data: Partial<CreateColdCampaignForm>) => Promise<boolean>;
  deleteCampaign: (campaignId: string) => Promise<boolean>;
  startCampaign: (campaignId: string) => Promise<{ success: boolean; error?: string }>;
  pauseCampaign: (campaignId: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  getCampaignLogs: (campaignId: string, params?: { status?: string; page?: number; limit?: number }) => Promise<ColdEmailSendLog[]>;
  setSelectedCampaign: (campaign: ColdEmailCampaign | null) => void;

  // Capacity Actions
  loadCapacity: () => Promise<void>;
  getSchedule: (recipients: number) => Promise<SendingSchedule | null>;

  // Event Recording Actions
  recordBounce: (campaignId: string, email: string, bounceType?: 'hard' | 'soft', reason?: string) => Promise<boolean>;
  recordReply: (campaignId: string, email: string, replyContent?: string) => Promise<{ containsStopWord: boolean; detectedWord?: string } | null>;
  triggerBounceCheck: (inboxId?: string) => Promise<{ success: boolean; bouncesFound?: number }>;

  // Utility Actions
  clearError: () => void;
  resetState: () => void;

  // Computed Properties
  getTotalCapacity: () => number;
  getRemainingCapacity: () => number;
  getActiveInboxes: () => ConnectedInbox[];
  getWarmingInboxes: () => ConnectedInbox[];
  getHealthyInboxes: () => ConnectedInbox[];
  getRunningCampaigns: () => ColdEmailCampaign[];
}

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useColdEmailStore = create<ColdEmailStoreState>()(
  subscribeWithSelector((set, get) => ({
    // Initial State
    inboxes: [],
    campaigns: [],
    selectedInbox: null,
    selectedCampaign: null,
    capacity: null,
    config: null,
    isLoading: false,
    isConnecting: false,
    error: null,
    campaignsPagination: {
      page: 1,
      limit: 20,
      total: 0,
      pages: 0
    },

    // ============================================
    // CONFIG ACTIONS
    // ============================================

    loadConfig: async () => {
      try {
        const config = await coldEmailService.getConfig();
        set({ config });
      } catch (error) {
        console.error('Failed to load cold email config:', error);
      }
    },

    // ============================================
    // INBOX ACTIONS
    // ============================================

    loadInboxes: async () => {
      set({ isLoading: true, error: null });

      try {
        const inboxes = await coldEmailService.getInboxes();
        set({ inboxes, isLoading: false });
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load inboxes',
          isLoading: false
        });
      }
    },

    getInbox: async (inboxId: string) => {
      try {
        const result = await coldEmailService.getInbox(inboxId);
        if (result) {
          set({ selectedInbox: result.inbox });
        }
        return result;
      } catch (error) {
        console.error('Failed to get inbox:', error);
        return null;
      }
    },

    updateInbox: async (inboxId: string, data: { displayName?: string; isActive?: boolean }) => {
      set({ error: null });

      try {
        const inbox = await coldEmailService.updateInbox(inboxId, data);
        if (inbox) {
          set(state => ({
            inboxes: state.inboxes.map(i => i.id === inboxId ? inbox : i),
            selectedInbox: state.selectedInbox?.id === inboxId ? inbox : state.selectedInbox
          }));
          return true;
        }
        return false;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update inbox' });
        return false;
      }
    },

    disconnectInbox: async (inboxId: string) => {
      set({ error: null });

      try {
        const success = await coldEmailService.disconnectInbox(inboxId);
        if (success) {
          set(state => ({
            inboxes: state.inboxes.filter(i => i.id !== inboxId),
            selectedInbox: state.selectedInbox?.id === inboxId ? null : state.selectedInbox
          }));
        }
        return success;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to disconnect inbox' });
        return false;
      }
    },

    testInbox: async (inboxId: string, data?: { toEmail?: string; subject?: string; htmlContent?: string; fromName?: string }) => {
      try {
        return await coldEmailService.testInbox(inboxId, data);
      } catch (error) {
        return { success: false, error: error instanceof Error ? error.message : 'Test failed' };
      }
    },

    startWarmup: async (inboxId: string) => {
      try {
        const success = await coldEmailService.startWarmup(inboxId);
        if (success) {
          await get().loadInboxes();
        }
        return success;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to start warmup' });
        return false;
      }
    },

    skipWarmup: async (inboxId: string) => {
      try {
        const success = await coldEmailService.skipWarmup(inboxId);
        if (success) {
          await get().loadInboxes();
        }
        return success;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to skip warmup' });
        return false;
      }
    },

    resumeInbox: async (inboxId: string) => {
      try {
        const success = await coldEmailService.resumeInbox(inboxId);
        if (success) {
          await get().loadInboxes();
        }
        return success;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to resume inbox' });
        return false;
      }
    },

    setSelectedInbox: (inbox: ConnectedInbox | null) => {
      set({ selectedInbox: inbox });
    },

    // ============================================
    // OAUTH ACTIONS
    // ============================================

    connectGmail: async () => {
      set({ isConnecting: true, error: null });

      try {
        const authUrl = await coldEmailService.getGmailAuthUrl();
        if (authUrl) {
          window.location.href = authUrl;
        } else {
          set({ error: 'Failed to get Gmail auth URL', isConnecting: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to connect Gmail',
          isConnecting: false
        });
      }
    },

    connectOutlook: async () => {
      set({ isConnecting: true, error: null });

      try {
        const authUrl = await coldEmailService.getOutlookAuthUrl();
        if (authUrl) {
          window.location.href = authUrl;
        } else {
          set({ error: 'Failed to get Outlook auth URL', isConnecting: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to connect Outlook',
          isConnecting: false
        });
      }
    },

    // ============================================
    // CAMPAIGN ACTIONS
    // ============================================

    loadCampaigns: async (params?: { status?: string; page?: number; limit?: number }) => {
      set({ isLoading: true, error: null });

      try {
        const result = await coldEmailService.getCampaigns(params);
        set({
          campaigns: result.campaigns,
          campaignsPagination: result.pagination,
          isLoading: false
        });
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load campaigns',
          isLoading: false
        });
      }
    },

    getCampaign: async (campaignId: string) => {
      try {
        const result = await coldEmailService.getCampaign(campaignId);
        if (result) {
          set({ selectedCampaign: result.campaign });
        }
        return result;
      } catch (error) {
        console.error('Failed to get campaign:', error);
        return null;
      }
    },

    createCampaign: async (data: CreateColdCampaignForm) => {
      set({ error: null });

      try {
        const result = await coldEmailService.createCampaign(data);
        if (result) {
          set(state => ({
            campaigns: [result.campaign, ...state.campaigns],
            selectedCampaign: result.campaign
          }));
          return result.campaign;
        }
        return null;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create campaign' });
        return null;
      }
    },

    updateCampaign: async (campaignId: string, data: Partial<CreateColdCampaignForm>) => {
      set({ error: null });

      try {
        const campaign = await coldEmailService.updateCampaign(campaignId, data);
        if (campaign) {
          set(state => ({
            campaigns: state.campaigns.map(c => c.id === campaignId ? campaign : c),
            selectedCampaign: state.selectedCampaign?.id === campaignId ? campaign : state.selectedCampaign
          }));
          return true;
        }
        return false;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update campaign' });
        return false;
      }
    },

    deleteCampaign: async (campaignId: string) => {
      set({ error: null });

      try {
        const success = await coldEmailService.deleteCampaign(campaignId);
        if (success) {
          set(state => ({
            campaigns: state.campaigns.filter(c => c.id !== campaignId),
            selectedCampaign: state.selectedCampaign?.id === campaignId ? null : state.selectedCampaign
          }));
        }
        return success;
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to delete campaign' });
        return false;
      }
    },

    startCampaign: async (campaignId: string) => {
      set({ error: null });

      try {
        const result = await coldEmailService.startCampaign(campaignId);
        if (result.success) {
          set(state => ({
            campaigns: state.campaigns.map(c =>
              c.id === campaignId ? { ...c, status: 'running' as const } : c
            )
          }));
        } else {
          set({ error: result.error });
        }
        return result;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Failed to start campaign';
        set({ error: errorMsg });
        return { success: false, error: errorMsg };
      }
    },

    pauseCampaign: async (campaignId: string, reason?: string) => {
      set({ error: null });

      try {
        const result = await coldEmailService.pauseCampaign(campaignId, reason);
        if (result.success) {
          set(state => ({
            campaigns: state.campaigns.map(c =>
              c.id === campaignId ? { ...c, status: 'paused' as const, pauseReason: reason } : c
            )
          }));
        } else {
          set({ error: result.error });
        }
        return result;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Failed to pause campaign';
        set({ error: errorMsg });
        return { success: false, error: errorMsg };
      }
    },

    getCampaignLogs: async (campaignId: string, params?: { status?: string; page?: number; limit?: number }) => {
      try {
        const result = await coldEmailService.getCampaignLogs(campaignId, params);
        return result.logs;
      } catch (error) {
        console.error('Failed to get campaign logs:', error);
        return [];
      }
    },

    setSelectedCampaign: (campaign: ColdEmailCampaign | null) => {
      set({ selectedCampaign: campaign });
    },

    // ============================================
    // CAPACITY ACTIONS
    // ============================================

    loadCapacity: async () => {
      try {
        const capacity = await coldEmailService.getCapacity();
        set({ capacity });
      } catch (error) {
        console.error('Failed to load capacity:', error);
      }
    },

    getSchedule: async (recipients: number) => {
      try {
        return await coldEmailService.getSchedule(recipients);
      } catch (error) {
        console.error('Failed to get schedule:', error);
        return null;
      }
    },

    // ============================================
    // EVENT RECORDING ACTIONS
    // ============================================

    recordBounce: async (campaignId: string, email: string, bounceType?: 'hard' | 'soft', reason?: string) => {
      try {
        return await coldEmailService.recordBounce(campaignId, email, bounceType, reason);
      } catch (error) {
        console.error('Failed to record bounce:', error);
        return false;
      }
    },

    recordReply: async (campaignId: string, email: string, replyContent?: string) => {
      try {
        return await coldEmailService.recordReply(campaignId, email, replyContent);
      } catch (error) {
        console.error('Failed to record reply:', error);
        return null;
      }
    },

    triggerBounceCheck: async (inboxId?: string) => {
      try {
        return await coldEmailService.triggerBounceCheck(inboxId);
      } catch (error) {
        console.error('Failed to trigger bounce check:', error);
        return { success: false };
      }
    },

    // ============================================
    // UTILITY ACTIONS
    // ============================================

    clearError: () => {
      set({ error: null });
    },

    resetState: () => {
      set({
        inboxes: [],
        campaigns: [],
        selectedInbox: null,
        selectedCampaign: null,
        capacity: null,
        config: null,
        isLoading: false,
        isConnecting: false,
        error: null,
        campaignsPagination: {
          page: 1,
          limit: 20,
          total: 0,
          pages: 0
        }
      });
    },

    // ============================================
    // COMPUTED PROPERTIES
    // ============================================

    getTotalCapacity: () => {
      const { capacity } = get();
      return capacity?.totalCapacity || 0;
    },

    getRemainingCapacity: () => {
      const { capacity } = get();
      return capacity?.remainingToday || 0;
    },

    getActiveInboxes: () => {
      const { inboxes } = get();
      return inboxes.filter(i => i.isActive && i.isConnected);
    },

    getWarmingInboxes: () => {
      const { inboxes } = get();
      return inboxes.filter(i => i.warmup.status === 'warming');
    },

    getHealthyInboxes: () => {
      const { inboxes } = get();
      return inboxes.filter(i => i.health.status === 'healthy');
    },

    getRunningCampaigns: () => {
      const { campaigns } = get();
      return campaigns.filter(c => c.status === 'running');
    }
  }))
);

export default useColdEmailStore;
