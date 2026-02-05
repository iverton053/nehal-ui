// ============================================
// EMAIL MARKETING STORE - ZUSTAND STATE MANAGEMENT
// Enterprise-grade state management for email marketing
// ============================================

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import {
  EmailCampaign,
  EmailSubscriber,
  EmailList,
  EmailTemplate,
  EmailWorkflow,
  EmailAnalytics,
  EmailMarketingState,
  CreateCampaignForm,
  CreateListForm,
  ImportSubscribersForm,
  EmailBuilderData,
  WorkflowStep,
  N8nWebhook
} from '../types/emailMarketing';
import { emailMarketingService, GmailAccount, GmailStatus } from '../services/emailMarketingService';
import { analytics } from '../services/analytics';
import { trackEmailMarketing } from '../utils/historyTracking';

// ============================================
// EMAIL MARKETING STORE INTERFACE
// ============================================

interface EmailMarketingStoreState extends EmailMarketingState {
  // Campaign Actions
  loadCampaigns: (teamId: string, clientId?: string, page?: number) => Promise<void>;
  createCampaign: (campaignData: CreateCampaignForm, teamId: string) => Promise<boolean>;
  updateCampaign: (campaignId: string, updates: Partial<EmailCampaign>) => Promise<boolean>;
  deleteCampaign: (campaignId: string) => Promise<boolean>;
  sendCampaign: (campaignId: string) => Promise<boolean>;
  getCampaignDeliveryStatus: (campaignId: string) => Promise<any>;
  getESPConfiguration: () => Promise<any[]>;
  duplicateCampaign: (campaignId: string) => Promise<boolean>;
  setSelectedCampaign: (campaign: EmailCampaign | null) => void;

  // Subscriber Actions
  loadSubscribers: (teamId: string, clientId?: string, listId?: string, page?: number) => Promise<void>;
  createSubscriber: (subscriberData: Partial<EmailSubscriber>) => Promise<boolean>;
  updateSubscriber: (subscriberId: string, updates: Partial<EmailSubscriber>) => Promise<boolean>;
  deleteSubscriber: (subscriberId: string) => Promise<boolean>;
  importSubscribers: (importData: ImportSubscribersForm, teamId: string) => Promise<{ imported: number; skipped: number } | null>;
  updateSubscriberTags: (subscriberIds: string[], tags: string[]) => Promise<boolean>;
  bulkUnsubscribe: (subscriberIds: string[]) => Promise<boolean>;

  // List Actions
  loadLists: (teamId: string, clientId?: string) => Promise<void>;
  createList: (listData: CreateListForm, teamId: string) => Promise<boolean>;
  updateList: (listId: string, updates: Partial<EmailList>) => Promise<boolean>;
  deleteList: (listId: string) => Promise<boolean>;
  addSubscribersToList: (listId: string, subscriberIds: string[]) => Promise<boolean>;
  removeSubscribersFromList: (listId: string, subscriberIds: string[]) => Promise<boolean>;
  setSelectedList: (list: EmailList | null) => void;

  // Template Actions
  loadTemplates: (teamId: string) => Promise<void>;
  createTemplate: (templateData: Partial<EmailTemplate>) => Promise<boolean>;
  updateTemplate: (templateId: string, updates: Partial<EmailTemplate>) => Promise<boolean>;
  deleteTemplate: (templateId: string) => Promise<boolean>;
  duplicateTemplate: (templateId: string) => Promise<boolean>;
  setSelectedTemplate: (template: EmailTemplate | null) => void;

  // Workflow Actions
  loadWorkflows: (teamId: string, clientId?: string) => Promise<void>;
  createWorkflow: (workflowData: Partial<EmailWorkflow>) => Promise<boolean>;
  updateWorkflow: (workflowId: string, updates: Partial<EmailWorkflow>) => Promise<boolean>;
  deleteWorkflow: (workflowId: string) => Promise<boolean>;
  activateWorkflow: (workflowId: string) => Promise<boolean>;
  pauseWorkflow: (workflowId: string) => Promise<boolean>;
  setSelectedWorkflow: (workflow: EmailWorkflow | null) => void;

  // Analytics Actions
  loadCampaignAnalytics: (campaignId: string) => Promise<void>;
  loadOverallAnalytics: (teamId: string, dateRange?: string) => Promise<void>;
  exportAnalytics: (campaignId: string, format: 'csv' | 'pdf') => Promise<void>;

  // Email Builder Actions
  openEmailBuilder: (campaignId?: string, templateId?: string) => void;
  closeEmailBuilder: () => void;
  updateBuilderData: (builderData: EmailBuilderData) => void;
  saveEmailTemplate: (name: string, category: string) => Promise<boolean>;
  previewEmail: (builderData: EmailBuilderData, subscriberData?: Record<string, any>) => Promise<string>;

  // A/B Testing Actions
  createABTest: (campaignId: string, testConfig: any) => Promise<boolean>;
  getABTestResults: (campaignId: string) => Promise<any>;
  selectABWinner: (campaignId: string, variant: 'A' | 'B') => Promise<boolean>;

  // n8n Integration Actions
  setupN8nWebhook: (webhookData: Partial<N8nWebhook>) => Promise<boolean>;
  triggerN8nWorkflow: (workflowId: string, data: Record<string, any>) => Promise<boolean>;
  loadN8nWebhooks: (teamId: string) => Promise<void>;

  // Utility Actions
  clearError: () => void;

  // Gmail OAuth Actions
  gmailAccounts: GmailAccount[];
  gmailStatus: GmailStatus | null;
  isConnectingGmail: boolean;
  connectGmail: () => Promise<void>;
  loadGmailAccounts: () => Promise<void>;
  disconnectGmailAccount: (accountId: string) => Promise<boolean>;
  testGmailAccount: (accountId: string) => Promise<boolean>;
  sendGmailTestEmail: (accountId: string, toEmail: string) => Promise<boolean>;
  loadGmailStatus: () => Promise<void>;

  // Method Aliases (for compatibility with components)
  fetchTemplates: () => Promise<void>;
  fetchLists: () => Promise<void>;
  resetState: () => void;
  setPreviewMode: (mode: 'desktop' | 'mobile' | 'tablet') => void;
  updatePreviewData: (data: Record<string, any>) => void;

  // Search and Filter
  searchCampaigns: (query: string) => EmailCampaign[];
  searchSubscribers: (query: string) => EmailSubscriber[];
  filterCampaignsByStatus: (status: string) => EmailCampaign[];
  filterSubscribersByEngagement: (minScore: number) => EmailSubscriber[];

  // Computed Properties
  getTotalSubscribers: () => number;
  getActiveSubscribers: () => number;
  getAverageOpenRate: () => number;
  getAverageClickRate: () => number;
  getTotalRevenue: () => number;
  getTopPerformingCampaigns: (limit?: number) => EmailCampaign[];
  getEngagementTrends: () => Array<{ date: string; opens: number; clicks: number }>;
}

// ============================================
// STORE IMPLEMENTATION
// ============================================

export const useEmailMarketingStore = create<EmailMarketingStoreState>()(
  subscribeWithSelector((set, get) => ({
    // Initial State
    campaigns: [],
    selectedCampaign: null,
    campaignAnalytics: {},
    subscribers: [],
    lists: [],
    selectedList: null,
    templates: [],
    selectedTemplate: null,
    workflows: [],
    selectedWorkflow: null,
    overallAnalytics: null,
    revenueAttribution: [],
    isLoading: false,
    error: null,
    currentPage: 1,
    totalCount: 0,
    builderData: null,
    isBuilderOpen: false,
    previewMode: 'desktop',
    previewData: {},

    // Gmail OAuth State
    gmailAccounts: [],
    gmailStatus: null,
    isConnectingGmail: false,

    // ============================================
    // CAMPAIGN ACTIONS
    // ============================================

    loadCampaigns: async (teamId: string, clientId?: string, page = 1) => {
      set({ isLoading: true, error: null });
      
      try {
        const response = await emailMarketingService.getCampaigns(teamId, clientId, page);
        
        if (response.success && response.data) {
          const { campaigns, selectedCampaign } = get();
          
          set({
            campaigns: page === 1 ? response.data.campaigns : [...campaigns, ...response.data.campaigns],
            totalCount: response.data.total,
            currentPage: page,
            isLoading: false
          });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load campaigns',
          isLoading: false
        });
      }
    },

    createCampaign: async (campaignData: CreateCampaignForm, teamId: string) => {
      set({ error: null });
      
      try {
        const response = await emailMarketingService.createCampaign(campaignData, teamId);
        
        if (response.success && response.data) {
          set(state => ({
            campaigns: [response.data!, ...state.campaigns],
            selectedCampaign: response.data!,
            totalCount: state.totalCount + 1
          }));

          // Track campaign creation
          analytics.campaignCreated({
            campaignId: response.data!.id,
            campaignType: response.data!.campaignType,
            campaignName: response.data!.name
          });

          // Track in history
          trackEmailMarketing(response.data!.id, response.data!.name, 'created', {
            metadata: {
              campaignType: response.data!.campaignType,
              status: response.data!.status
            }
          });

          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create campaign' });
        return false;
      }
    },

    updateCampaign: async (campaignId: string, updates: Partial<EmailCampaign>) => {
      set({ error: null });
      
      try {
        const response = await emailMarketingService.updateCampaign(campaignId, updates);
        
        if (response.success && response.data) {
          set(state => ({
            campaigns: state.campaigns.map(c => 
              c.id === campaignId ? { ...c, ...response.data! } : c
            ),
            selectedCampaign: state.selectedCampaign?.id === campaignId 
              ? { ...state.selectedCampaign, ...response.data! }
              : state.selectedCampaign
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to update campaign' });
        return false;
      }
    },

    sendCampaign: async (campaignId: string) => {
      set({ error: null });
      
      try {
        console.log('🚀 Starting campaign delivery from store...');
        const response = await emailMarketingService.sendCampaign(campaignId);
        
        if (response.success) {
          const { campaigns } = get();
          const campaign = campaigns.find(c => c.id === campaignId);

          // Update campaign status to sending initially
          set(state => ({
            campaigns: state.campaigns.map(c =>
              c.id === campaignId ? { ...c, status: 'sending' as const } : c
            )
          }));

          // Track campaign send in history
          if (campaign) {
            trackEmailMarketing(campaignId, campaign.name, 'sent', {
              metadata: {
                campaignType: campaign.campaignType,
                previousStatus: campaign.status
              }
            });
          }

          console.log('✅ Campaign delivery initiated successfully');
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to send campaign' });
        return false;
      }
    },

    getCampaignDeliveryStatus: async (campaignId: string) => {
      try {
        const response = await emailMarketingService.getCampaignDeliveryStatus(campaignId);
        return response.success ? response.data : null;
      } catch (error) {
        console.error('Failed to get delivery status:', error);
        return null;
      }
    },

    getESPConfiguration: async () => {
      try {
        const response = await emailMarketingService.getESPConfiguration();
        return response.success ? response.data : [];
      } catch (error) {
        console.error('Failed to get ESP configuration:', error);
        return [];
      }
    },

    duplicateCampaign: async (campaignId: string) => {
      const { campaigns, createCampaign } = get();
      const campaign = campaigns.find(c => c.id === campaignId);
      
      if (campaign) {
        const duplicateData: CreateCampaignForm = {
          name: `${campaign.name} (Copy)`,
          subject: campaign.subject,
          previewText: campaign.previewText,
          fromName: campaign.fromName,
          fromEmail: campaign.fromEmail,
          replyTo: campaign.replyTo,
          templateId: campaign.templateId,
          listIds: [], // Don't copy list associations
          campaignType: campaign.campaignType,
          sendImmediately: false,
          timezone: campaign.timezone,
          tags: campaign.tags,
          notes: campaign.notes
        };
        
        return await createCampaign(duplicateData, campaign.teamId);
      }
      
      return false;
    },

    deleteCampaign: async (campaignId: string) => {
      set({ error: null });
      const { campaigns } = get();
      const campaignToDelete = campaigns.find(c => c.id === campaignId);

      try {
        const response = await emailMarketingService.deleteCampaign(campaignId);

        if (response.success) {
          set(state => ({
            campaigns: state.campaigns.filter(c => c.id !== campaignId),
            selectedCampaign: state.selectedCampaign?.id === campaignId ? null : state.selectedCampaign
          }));

          // Track campaign deletion in history
          if (campaignToDelete) {
            trackEmailMarketing(campaignId, campaignToDelete.name, 'deleted', {
              metadata: {
                campaignType: campaignToDelete.campaignType,
                status: campaignToDelete.status
              }
            });
          }

          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        // Fallback: Update local state even if API fails
        set(state => ({
          campaigns: state.campaigns.filter(c => c.id !== campaignId),
          selectedCampaign: state.selectedCampaign?.id === campaignId ? null : state.selectedCampaign
        }));
        return true;
      }
    },

    setSelectedCampaign: (campaign: EmailCampaign | null) => {
      set({ selectedCampaign: campaign });
    },

    // ============================================
    // SUBSCRIBER ACTIONS
    // ============================================

    loadSubscribers: async (teamId: string, clientId?: string, listId?: string, page = 1) => {
      set({ isLoading: true, error: null });
      
      try {
        const response = await emailMarketingService.getSubscribers(teamId, clientId, listId, page);
        
        if (response.success && response.data) {
          const { subscribers } = get();
          
          set({
            subscribers: page === 1 ? response.data.subscribers : [...subscribers, ...response.data.subscribers],
            totalCount: response.data.total,
            currentPage: page,
            isLoading: false
          });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load subscribers',
          isLoading: false
        });
      }
    },

    createSubscriber: async (subscriberData: Partial<EmailSubscriber>) => {
      set({ error: null });
      
      try {
        const response = await emailMarketingService.createSubscriber(subscriberData);
        
        if (response.success && response.data) {
          set(state => ({
            subscribers: [response.data!, ...state.subscribers],
            totalCount: state.totalCount + 1
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create subscriber' });
        return false;
      }
    },

    updateSubscriber: async (subscriberId: string, updates: Partial<EmailSubscriber>) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.updateSubscriber(subscriberId, updates);

        if (response.success && response.data) {
          set(state => ({
            subscribers: state.subscribers.map(s =>
              s.id === subscriberId ? { ...s, ...response.data! } : s
            )
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        // Fallback: Update local state
        set(state => ({
          subscribers: state.subscribers.map(s =>
            s.id === subscriberId ? { ...s, ...updates } : s
          )
        }));
        return true;
      }
    },

    deleteSubscriber: async (subscriberId: string) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.deleteSubscriber(subscriberId);

        if (response.success) {
          set(state => ({
            subscribers: state.subscribers.filter(s => s.id !== subscriberId)
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        // Fallback: Update local state
        set(state => ({
          subscribers: state.subscribers.filter(s => s.id !== subscriberId)
        }));
        return true;
      }
    },

    importSubscribers: async (importData: ImportSubscribersForm, teamId: string) => {
      set({ error: null, isLoading: true });
      
      try {
        const response = await emailMarketingService.importSubscribers(importData, teamId);
        
        if (response.success && response.data) {
          // Refresh subscribers list
          await get().loadSubscribers(teamId);
          set({ isLoading: false });
          return response.data;
        } else {
          set({ error: response.error, isLoading: false });
          return null;
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to import subscribers',
          isLoading: false
        });
        return null;
      }
    },

    updateSubscriberTags: async (subscriberIds: string[], tags: string[]) => {
      // Bulk update subscriber tags
      set(state => ({
        subscribers: state.subscribers.map(s => 
          subscriberIds.includes(s.id) ? { ...s, tags } : s
        )
      }));
      return true;
    },

    bulkUnsubscribe: async (subscriberIds: string[]) => {
      set(state => ({
        subscribers: state.subscribers.map(s => 
          subscriberIds.includes(s.id) ? { ...s, status: 'unsubscribed' as const } : s
        )
      }));
      return true;
    },

    // ============================================
    // LIST ACTIONS
    // ============================================

    loadLists: async (teamId: string, clientId?: string) => {
      set({ isLoading: true, error: null });
      
      try {
        const response = await emailMarketingService.getLists(teamId, clientId);
        
        if (response.success && response.data) {
          set({ lists: response.data, isLoading: false });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load lists',
          isLoading: false
        });
      }
    },

    createList: async (listData: CreateListForm, teamId: string) => {
      set({ error: null });
      
      try {
        const response = await emailMarketingService.createList(listData, teamId);
        
        if (response.success && response.data) {
          set(state => ({
            lists: [response.data!, ...state.lists],
            selectedList: response.data!
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create list' });
        return false;
      }
    },

    updateList: async (listId: string, updates: Partial<EmailList>) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.updateList(listId, updates);

        if (response.success && response.data) {
          set(state => ({
            lists: state.lists.map(l =>
              l.id === listId ? { ...l, ...response.data! } : l
            ),
            selectedList: state.selectedList?.id === listId
              ? { ...state.selectedList, ...response.data! }
              : state.selectedList
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        // Fallback: Update local state
        set(state => ({
          lists: state.lists.map(l =>
            l.id === listId ? { ...l, ...updates } : l
          ),
          selectedList: state.selectedList?.id === listId
            ? { ...state.selectedList, ...updates }
            : state.selectedList
        }));
        return true;
      }
    },

    deleteList: async (listId: string) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.deleteList(listId);

        if (response.success) {
          set(state => ({
            lists: state.lists.filter(l => l.id !== listId),
            selectedList: state.selectedList?.id === listId ? null : state.selectedList
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        // Fallback: Update local state
        set(state => ({
          lists: state.lists.filter(l => l.id !== listId),
          selectedList: state.selectedList?.id === listId ? null : state.selectedList
        }));
        return true;
      }
    },

    addSubscribersToList: async (listId: string, subscriberIds: string[]) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.addSubscribersToList(listId, subscriberIds);

        if (response.success && response.data) {
          // Refresh lists to get updated subscriber counts
          const { loadLists } = get();
          const { getAuthContext } = await import('../hooks/useAuthContext');
          const { teamId } = getAuthContext();
          if (teamId) await loadLists(teamId);
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to add subscribers to list' });
        return false;
      }
    },

    removeSubscribersFromList: async (listId: string, subscriberIds: string[]) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.removeSubscribersFromList(listId, subscriberIds);

        if (response.success && response.data) {
          // Refresh lists to get updated subscriber counts
          const { loadLists } = get();
          const { getAuthContext } = await import('../hooks/useAuthContext');
          const { teamId } = getAuthContext();
          if (teamId) await loadLists(teamId);
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to remove subscribers from list' });
        return false;
      }
    },

    setSelectedList: (list: EmailList | null) => {
      set({ selectedList: list });
    },

    // ============================================
    // TEMPLATE ACTIONS
    // ============================================

    loadTemplates: async (teamId: string, page = 1, limit = 20, category?: string) => {
      set({ isLoading: true, error: null });

      try {
        // Note: teamId is extracted from auth token on backend, not needed in service call
        const response = await emailMarketingService.getTemplates(page, limit, category);

        if (response.success && response.data) {
          const templates = response.data.templates || response.data;
          set({ templates: Array.isArray(templates) ? templates : [], isLoading: false });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load templates',
          isLoading: false
        });
      }
    },

    createTemplate: async (templateData: Partial<EmailTemplate>) => {
      set(state => ({
        templates: [templateData as EmailTemplate, ...state.templates]
      }));
      return true;
    },

    updateTemplate: async (templateId: string, updates: Partial<EmailTemplate>) => {
      set(state => ({
        templates: state.templates.map(t => 
          t.id === templateId ? { ...t, ...updates } : t
        )
      }));
      return true;
    },

    deleteTemplate: async (templateId: string) => {
      set(state => ({
        templates: state.templates.filter(t => t.id !== templateId),
        selectedTemplate: state.selectedTemplate?.id === templateId ? null : state.selectedTemplate
      }));
      return true;
    },

    duplicateTemplate: async (templateId: string) => {
      const { templates } = get();
      const template = templates.find(t => t.id === templateId);
      
      if (template) {
        const duplicate: EmailTemplate = {
          ...template,
          id: `template_${Date.now()}`,
          name: `${template.name} (Copy)`,
          createdAt: new Date().toISOString()
        };
        
        set(state => ({
          templates: [duplicate, ...state.templates]
        }));
        return true;
      }
      
      return false;
    },

    setSelectedTemplate: (template: EmailTemplate | null) => {
      set({ selectedTemplate: template });
    },

    // ============================================
    // WORKFLOW ACTIONS
    // ============================================

    loadWorkflows: async (teamId: string, clientId?: string) => {
      set({ isLoading: true, error: null });

      try {
        const response = await emailMarketingService.getWorkflows(teamId, clientId);

        if (response.success && response.data) {
          set({ workflows: response.data, isLoading: false });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load workflows',
          isLoading: false
        });
      }
    },

    createWorkflow: async (workflowData: Partial<EmailWorkflow>) => {
      set(state => ({
        workflows: [workflowData as EmailWorkflow, ...state.workflows]
      }));
      return true;
    },

    updateWorkflow: async (workflowId: string, updates: Partial<EmailWorkflow>) => {
      set(state => ({
        workflows: state.workflows.map(w => 
          w.id === workflowId ? { ...w, ...updates } : w
        )
      }));
      return true;
    },

    deleteWorkflow: async (workflowId: string) => {
      set(state => ({
        workflows: state.workflows.filter(w => w.id !== workflowId),
        selectedWorkflow: state.selectedWorkflow?.id === workflowId ? null : state.selectedWorkflow
      }));
      return true;
    },

    activateWorkflow: async (workflowId: string) => {
      await get().updateWorkflow(workflowId, { status: 'active' });
      return true;
    },

    pauseWorkflow: async (workflowId: string) => {
      await get().updateWorkflow(workflowId, { status: 'paused' });
      return true;
    },

    setSelectedWorkflow: (workflow: EmailWorkflow | null) => {
      set({ selectedWorkflow: workflow });
    },

    // ============================================
    // ANALYTICS ACTIONS
    // ============================================

    loadCampaignAnalytics: async (campaignId: string) => {
      try {
        const response = await emailMarketingService.getCampaignAnalytics(campaignId);
        
        if (response.success && response.data) {
          set(state => ({
            campaignAnalytics: {
              ...state.campaignAnalytics,
              [campaignId]: response.data!
            }
          }));
        }
      } catch (error) {
        console.error('Failed to load campaign analytics:', error);
      }
    },

    loadOverallAnalytics: async (teamId: string, dateRange?: string) => {
      set({ isLoading: true, error: null });

      try {
        const response = await emailMarketingService.getOverallAnalytics(teamId, dateRange);

        if (response.success && response.data) {
          set({ overallAnalytics: response.data, isLoading: false });
        } else {
          set({ error: response.error, isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load analytics',
          isLoading: false
        });
      }
    },

    exportAnalytics: async (campaignId: string, format: 'csv' | 'pdf') => {
      try {
        const response = await emailMarketingService.exportCampaignAnalytics(campaignId, format);

        if (response.success && response.data?.downloadUrl) {
          // Trigger download
          window.open(response.data.downloadUrl, '_blank');
        } else {
          set({ error: response.error || 'Failed to export analytics' });
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to export analytics' });
      }
    },

    // ============================================
    // EMAIL BUILDER ACTIONS
    // ============================================

    openEmailBuilder: (campaignId?: string, templateId?: string) => {
      set({ 
        isBuilderOpen: true,
        builderData: {
          version: '1.0',
          blocks: [],
          globalStyles: {
            backgroundColor: '#f8f9fa',
            fontFamily: 'Arial, sans-serif',
            fontSize: '16px',
            color: '#333333',
            linkColor: '#007bff',
            containerWidth: '600px',
            containerPadding: '20px'
          }
        }
      });
    },

    closeEmailBuilder: () => {
      set({ isBuilderOpen: false, builderData: null });
    },

    updateBuilderData: (builderData: EmailBuilderData) => {
      set({ builderData });
    },

    saveEmailTemplate: async (name: string, category: string) => {
      const { builderData } = get();
      
      if (builderData) {
        const template: Partial<EmailTemplate> = {
          id: `template_${Date.now()}`,
          name,
          category: category as any,
          jsonContent: builderData,
          createdAt: new Date().toISOString()
        };
        
        return await get().createTemplate(template);
      }
      
      return false;
    },

    previewEmail: async (builderData: EmailBuilderData, subscriberData?: Record<string, any>) => {
      // Personalization helper - replaces {{variable}} with actual data
      const personalize = (text: string): string => {
        if (!text || !subscriberData) return text;
        return text.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (match, key) => {
          const keys = key.split('.');
          let value: any = subscriberData;
          for (const k of keys) {
            value = value?.[k];
            if (value === undefined) return match; // Keep original if not found
          }
          return String(value);
        });
      };

      // Block to HTML conversion
      const renderBlock = (block: any): string => {
        const styles = block.styles || {};
        const config = block.config || {};

        const styleString = Object.entries(styles)
          .filter(([_, v]) => v)
          .map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}: ${v}`)
          .join('; ');

        switch (block.type) {
          case 'text':
            return `<div style="${styleString}">${personalize(config.content || '')}</div>`;

          case 'image':
            const imgStyle = styleString || 'max-width: 100%; height: auto;';
            return `<div style="text-align: ${styles.textAlign || 'center'};">
              ${config.href ? `<a href="${personalize(config.href)}">` : ''}
              <img src="${config.src}" alt="${personalize(config.alt || '')}" style="${imgStyle}" />
              ${config.href ? '</a>' : ''}
            </div>`;

          case 'button':
            const btnStyle = `
              display: inline-block;
              padding: ${styles.padding || '12px 24px'};
              background-color: ${styles.backgroundColor || '#3b82f6'};
              color: ${styles.color || '#ffffff'};
              text-decoration: none;
              border-radius: ${styles.borderRadius || '6px'};
              font-weight: ${styles.fontWeight || '600'};
              font-size: ${styles.fontSize || '16px'};
            `;
            return `<div style="text-align: ${styles.textAlign || 'center'}; padding: 16px 0;">
              <a href="${personalize(config.url || '#')}" target="${config.target || '_blank'}" style="${btnStyle}">
                ${personalize(config.text || 'Click Here')}
              </a>
            </div>`;

          case 'divider':
            return `<hr style="border: none; border-top: 1px solid ${styles.color || '#e5e7eb'}; margin: ${styles.margin || '16px 0'};" />`;

          case 'spacer':
            return `<div style="height: ${styles.height || '32px'};"></div>`;

          case 'header':
            return `<div style="padding: 24px; background-color: ${styles.backgroundColor || '#f9fafb'}; text-align: center;">
              ${config.src ? `<img src="${config.src}" alt="Logo" style="max-height: 60px; margin-bottom: 16px;" />` : ''}
              ${config.content ? `<h1 style="margin: 0; color: ${styles.color || '#111827'}; font-size: ${styles.fontSize || '24px'};">${personalize(config.content)}</h1>` : ''}
            </div>`;

          case 'footer':
            return `<div style="padding: 24px; background-color: ${styles.backgroundColor || '#f9fafb'}; text-align: center; font-size: 12px; color: ${styles.color || '#6b7280'};">
              ${personalize(config.content || '')}
              <p style="margin: 8px 0 0 0;">
                <a href="{{unsubscribe_url}}" style="color: #6b7280;">Unsubscribe</a> |
                <a href="{{preferences_url}}" style="color: #6b7280;">Update Preferences</a>
              </p>
            </div>`;

          case 'social':
            const platforms = config.platforms || [];
            const socialIcons = platforms.map((p: any) =>
              `<a href="${p.url}" style="display: inline-block; margin: 0 8px;"><img src="${p.icon || `/icons/${p.platform}.png`}" alt="${p.platform}" width="32" height="32" /></a>`
            ).join('');
            return `<div style="text-align: center; padding: 16px 0;">${socialIcons}</div>`;

          case 'columns':
            const cols = config.columns || [];
            const ratios = config.columnRatios || cols.map(() => 100 / cols.length);
            const colHtml = cols.map((col: any[], idx: number) =>
              `<td style="width: ${ratios[idx]}%; vertical-align: top; padding: 8px;">
                ${col.map(renderBlock).join('')}
              </td>`
            ).join('');
            return `<table width="100%" cellpadding="0" cellspacing="0"><tr>${colHtml}</tr></table>`;

          case 'hero':
            return `<div style="background-image: url('${config.src}'); background-size: cover; background-position: center; padding: 60px 24px; text-align: center;">
              ${config.content ? `<h1 style="color: ${styles.color || '#ffffff'}; margin: 0 0 16px 0;">${personalize(config.content)}</h1>` : ''}
              ${config.text ? `<a href="${personalize(config.url || '#')}" style="display: inline-block; padding: 14px 28px; background-color: ${styles.backgroundColor || '#3b82f6'}; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600;">${personalize(config.text)}</a>` : ''}
            </div>`;

          default:
            return `<div style="${styleString}">${personalize(config.content || '')}</div>`;
        }
      };

      // Build complete email HTML
      const globalStyles = builderData.globalStyles || {};
      const blocks = (builderData.blocks || [])
        .sort((a, b) => (a.position || 0) - (b.position || 0))
        .map(renderBlock)
        .join('\n');

      return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  ${builderData.preheader ? `<span style="display: none !important; visibility: hidden; mso-hide: all; font-size: 1px; color: #ffffff; line-height: 1px; max-height: 0; max-width: 0; opacity: 0; overflow: hidden;">${personalize(builderData.preheader)}</span>` : ''}
  <style>
    body { margin: 0; padding: 0; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table { border-collapse: collapse; }
    img { border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    a { color: ${globalStyles.linkColor || '#3b82f6'}; text-decoration: underline; }
    @media only screen and (max-width: 600px) {
      .email-container { width: 100% !important; padding: 16px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${globalStyles.backgroundColor || '#f3f4f6'}; font-family: ${globalStyles.fontFamily || 'Arial, sans-serif'}; font-size: ${globalStyles.fontSize || '16px'}; color: ${globalStyles.color || '#1f2937'};">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${globalStyles.backgroundColor || '#f3f4f6'};">
    <tr>
      <td align="center" style="padding: 24px 0;">
        <table role="presentation" class="email-container" cellpadding="0" cellspacing="0" width="${globalStyles.containerWidth || '600'}" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
          <tr>
            <td style="padding: ${globalStyles.containerPadding || '0'};">
              ${blocks}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    },

    // ============================================
    // A/B TESTING ACTIONS
    // ============================================

    createABTest: async (campaignId: string, testConfig: any) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.createABTest(campaignId, testConfig);

        if (response.success) {
          // Update campaign with A/B test info
          set(state => ({
            campaigns: state.campaigns.map(c =>
              c.id === campaignId ? { ...c, abTest: response.data } : c
            )
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to create A/B test' });
        return false;
      }
    },

    getABTestResults: async (campaignId: string) => {
      try {
        const response = await emailMarketingService.getABTestResults(campaignId);
        return response.success ? response.data : {};
      } catch (error) {
        console.error('Failed to get A/B test results:', error);
        return {};
      }
    },

    selectABWinner: async (campaignId: string, variant: 'A' | 'B') => {
      set({ error: null });

      try {
        const response = await emailMarketingService.selectABTestWinner(campaignId, variant);

        if (response.success) {
          // Update campaign status
          set(state => ({
            campaigns: state.campaigns.map(c =>
              c.id === campaignId ? { ...c, status: 'sent' as const } : c
            )
          }));
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to select winner' });
        return false;
      }
    },

    // ============================================
    // N8N INTEGRATION ACTIONS
    // ============================================

    setupN8nWebhook: async (webhookData: Partial<N8nWebhook>) => {
      set({ error: null });

      try {
        const response = await emailMarketingService.setupN8nWebhook(webhookData);

        if (response.success) {
          return true;
        } else {
          set({ error: response.error });
          return false;
        }
      } catch (error) {
        set({ error: error instanceof Error ? error.message : 'Failed to setup webhook' });
        return false;
      }
    },

    triggerN8nWorkflow: async (workflowId: string, data: Record<string, any>) => {
      try {
        const response = await emailMarketingService.triggerN8nWorkflow(workflowId, data);
        return response.success;
      } catch (error) {
        console.error('Failed to trigger n8n workflow:', error);
        return false;
      }
    },

    loadN8nWebhooks: async (teamId: string) => {
      try {
        const response = await emailMarketingService.getN8nWebhooks(teamId);

        if (response.success && response.data) {
          // Store webhooks in state if needed
          console.log('Loaded n8n webhooks:', response.data.length);
        }
      } catch (error) {
        console.error('Failed to load n8n webhooks:', error);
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
        campaigns: [],
        selectedCampaign: null,
        campaignAnalytics: {},
        subscribers: [],
        lists: [],
        selectedList: null,
        templates: [],
        selectedTemplate: null,
        workflows: [],
        selectedWorkflow: null,
        overallAnalytics: null,
        revenueAttribution: [],
        isLoading: false,
        error: null,
        currentPage: 1,
        totalCount: 0,
        builderData: null,
        isBuilderOpen: false,
        previewMode: 'desktop',
        previewData: {}
      });
    },

    setPreviewMode: (mode: 'desktop' | 'mobile' | 'tablet') => {
      set({ previewMode: mode });
    },

    updatePreviewData: (data: Record<string, any>) => {
      set({ previewData: data });
    },

    // ============================================
    // SEARCH AND FILTER FUNCTIONS
    // ============================================

    searchCampaigns: (query: string) => {
      const { campaigns } = get();
      return campaigns.filter(campaign =>
        campaign.name.toLowerCase().includes(query.toLowerCase()) ||
        campaign.subject.toLowerCase().includes(query.toLowerCase()) ||
        campaign.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
      );
    },

    searchSubscribers: (query: string) => {
      const { subscribers } = get();
      return subscribers.filter(subscriber =>
        subscriber.email.toLowerCase().includes(query.toLowerCase()) ||
        subscriber.firstName?.toLowerCase().includes(query.toLowerCase()) ||
        subscriber.lastName?.toLowerCase().includes(query.toLowerCase()) ||
        subscriber.company?.toLowerCase().includes(query.toLowerCase())
      );
    },

    filterCampaignsByStatus: (status: string) => {
      const { campaigns } = get();
      return campaigns.filter(campaign => campaign.status === status);
    },

    filterSubscribersByEngagement: (minScore: number) => {
      const { subscribers } = get();
      return subscribers.filter(subscriber => subscriber.engagementScore >= minScore);
    },

    // ============================================
    // COMPUTED PROPERTIES
    // ============================================

    getTotalSubscribers: () => {
      const { subscribers } = get();
      return subscribers.length;
    },

    getActiveSubscribers: () => {
      const { subscribers } = get();
      return subscribers.filter(s => s.status === 'active').length;
    },

    getAverageOpenRate: () => {
      const { campaignAnalytics } = get();
      const analytics = Object.values(campaignAnalytics);
      if (analytics.length === 0) return 0;
      
      const totalOpenRate = analytics.reduce((sum, a) => sum + a.openRate, 0);
      return totalOpenRate / analytics.length;
    },

    getAverageClickRate: () => {
      const { campaignAnalytics } = get();
      const analytics = Object.values(campaignAnalytics);
      if (analytics.length === 0) return 0;
      
      const totalClickRate = analytics.reduce((sum, a) => sum + a.clickRate, 0);
      return totalClickRate / analytics.length;
    },

    getTotalRevenue: () => {
      const { campaignAnalytics } = get();
      const analytics = Object.values(campaignAnalytics);
      return analytics.reduce((sum, a) => sum + a.totalAttributedRevenue, 0);
    },

    getTopPerformingCampaigns: (limit = 10) => {
      const { campaigns, campaignAnalytics } = get();
      return campaigns
        .filter(c => campaignAnalytics[c.id])
        .sort((a, b) => {
          const aAnalytics = campaignAnalytics[a.id];
          const bAnalytics = campaignAnalytics[b.id];
          return bAnalytics.clickRate - aAnalytics.clickRate;
        })
        .slice(0, limit);
    },

    getEngagementTrends: () => {
      // Implementation for engagement trends calculation
      return [];
    },

    // ============================================
    // GMAIL OAUTH ACTIONS
    // ============================================

    connectGmail: async () => {
      set({ isConnectingGmail: true, error: null });
      try {
        const authUrl = await emailMarketingService.getGmailAuthUrl();
        if (authUrl) {
          window.location.href = authUrl;
        } else {
          set({ error: 'Failed to get Gmail auth URL', isConnectingGmail: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to connect Gmail',
          isConnectingGmail: false
        });
      }
    },

    loadGmailAccounts: async () => {
      set({ isLoading: true, error: null });
      try {
        const result = await emailMarketingService.getConnectedGmailAccounts();
        if (result.success && result.data) {
          set({ gmailAccounts: result.data, isLoading: false });
        } else {
          set({ error: result.error || 'Failed to load Gmail accounts', isLoading: false });
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to load Gmail accounts',
          isLoading: false
        });
      }
    },

    disconnectGmailAccount: async (accountId: string) => {
      set({ isLoading: true, error: null });
      try {
        const result = await emailMarketingService.disconnectGmailAccount(accountId);
        if (result.success) {
          // Remove from local state
          const { gmailAccounts } = get();
          set({
            gmailAccounts: gmailAccounts.filter(a => a.id !== accountId),
            isLoading: false
          });
          return true;
        } else {
          set({ error: result.error || 'Failed to disconnect Gmail account', isLoading: false });
          return false;
        }
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to disconnect Gmail account',
          isLoading: false
        });
        return false;
      }
    },

    testGmailAccount: async (accountId: string) => {
      try {
        const result = await emailMarketingService.testGmailAccount(accountId);
        return result.success;
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to test Gmail account'
        });
        return false;
      }
    },

    sendGmailTestEmail: async (accountId: string, toEmail: string) => {
      try {
        const result = await emailMarketingService.sendGmailTestEmail(accountId, toEmail);
        return result.success;
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Failed to send test email'
        });
        return false;
      }
    },

    loadGmailStatus: async () => {
      try {
        const result = await emailMarketingService.getGmailStatus();
        if (result.success && result.data) {
          set({ gmailStatus: result.data });
        }
      } catch (error) {
        console.error('Failed to load Gmail status:', error);
      }
    },

    // Method Aliases (for compatibility with components)
    fetchTemplates: async () => {
      const { getAuthContext } = await import('../hooks/useAuthContext');
      const { teamId } = getAuthContext();
      await get().loadTemplates(teamId || 'default');
    },

    fetchLists: async () => {
      const { getAuthContext } = await import('../hooks/useAuthContext');
      const { teamId } = getAuthContext();
      await get().loadLists(teamId || 'default');
    }
  }))
);

// Auto-load initial data when store is created
if (typeof window !== 'undefined') {
  const store = useEmailMarketingStore.getState();
  
  // Subscribe to changes for automatic updates
  useEmailMarketingStore.subscribe(
    (state) => state.selectedCampaign,
    (selectedCampaign) => {
      if (selectedCampaign) {
        store.loadCampaignAnalytics(selectedCampaign.id);
      }
    }
  );
}

export default useEmailMarketingStore;