import { create } from 'zustand';
import { useCustomAuthStore } from './customAuthStore';
import { useComprehensiveClientStore } from './comprehensiveClientStore';
import contentApprovalService, {
  CreateContentData,
  GetContentListOptions,
} from '../services/contentApprovalService';
import {
  ContentItem,
  ApprovalWorkflow,
  ApprovalComment,
  ApprovalAction,
  ClientReviewLink,
  ApprovalNotification,
  ContentApprovalState,
  ApprovalFilters,
  ApprovalStatus,
  ContentType,
  Priority,
  PlatformType,
  ContentVersion,
  ContentApprovalStats
} from '../types/contentApproval';

// Helper functions - still needed for local operations
const generateId = () => Math.random().toString(36).substr(2, 9);

const generateToken = () =>
  Math.random().toString(36).substr(2) + Math.random().toString(36).substr(2);

const generateShareUrl = (token: string) =>
  `${window.location.origin}/review/${token}`;

interface ContentApprovalActions {
  // API sync
  fetchContent: (options?: GetContentListOptions) => Promise<void>;
  syncFromBackend: (contents: ContentItem[]) => void;

  // Content management
  addContent: (contentData: Partial<ContentItem>) => Promise<string>;
  updateContent: (id: string, updates: Partial<ContentItem>) => Promise<void>;
  deleteContent: (id: string) => Promise<void>;
  duplicateContent: (id: string) => Promise<string>;
  bulkUpdateStatus: (ids: string[], status: ApprovalStatus) => Promise<void>;
  
  // Version control
  createNewVersion: (contentId: string, versionData: Partial<ContentVersion>, notes?: string) => Promise<void>;
  revertToVersion: (contentId: string, versionId: string) => Promise<void>;
  compareVersions: (contentId: string, versionId1: string, versionId2: string) => {
    version1: ContentVersion;
    version2: ContentVersion;
    differences: string[];
  } | null;
  
  // Approval workflow
  approveContent: (contentId: string, comments?: string) => Promise<void>;
  rejectContent: (contentId: string, reason: string) => Promise<void>;
  requestRevision: (contentId: string, feedback: string) => Promise<void>;
  advanceToNextStage: (contentId: string) => void;
  assignApprovers: (contentId: string, approverIds: string[]) => Promise<void>;
  
  // Comments system
  addComment: (contentId: string, comment: Omit<ApprovalComment, 'id' | 'createdAt' | 'contentId' | 'status'>) => Promise<void>;
  updateComment: (contentId: string, commentId: string, updates: Partial<ApprovalComment>) => Promise<void>;
  deleteComment: (contentId: string, commentId: string) => Promise<void>;
  resolveComment: (contentId: string, commentId: string) => void;
  addReaction: (commentId: string, emoji: string, userId: string) => void;
  removeReaction: (commentId: string, emoji: string, userId: string) => void;
  
  // Client review links
  generateReviewLink: (contentId: string, clientId: string, settings?: Partial<ClientReviewLink['settings']>) => Promise<string>;
  updateReviewLink: (linkId: string, updates: Partial<ClientReviewLink>) => void;
  deactivateReviewLink: (linkId: string) => void;
  trackLinkAccess: (linkId: string) => void;
  
  // Notifications
  addNotification: (notification: Omit<ApprovalNotification, 'id' | 'createdAt'>) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: (userId: string) => void;
  sendReminders: (contentIds?: string[]) => void;
  
  // Workflows
  createWorkflow: (workflow: Omit<ApprovalWorkflow, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateWorkflow: (workflowId: string, updates: Partial<ApprovalWorkflow>) => void;
  deleteWorkflow: (workflowId: string) => void;
  setDefaultWorkflow: (workflowId: string, clientId: string) => void;
  applyWorkflow: (contentId: string, workflowId: string) => void;
  
  // Filtering and search
  setFilters: (filters: ApprovalFilters) => void;
  clearFilters: () => void;
  searchContent: (query: string) => ContentItem[];
  getContentByStatus: (status: ApprovalStatus) => ContentItem[];
  getOverdueContent: () => ContentItem[];
  getContentByUser: (userId: string, role: 'assigned' | 'created' | 'approved') => ContentItem[];
  
  // View management
  setView: (view: 'board' | 'list' | 'calendar' | 'analytics') => void;
  setSorting: (sortBy: ContentApprovalState['sortBy'], sortOrder: 'asc' | 'desc') => void;
  setSelectedItems: (ids: string[]) => void;
  toggleItemSelection: (id: string) => void;
  selectAll: (filtered?: boolean) => void;
  clearSelection: () => void;
  
  // Analytics and reporting
  refreshStats: (clientId?: string) => Promise<void>;
  getApprovalTimeAnalytics: (clientId?: string) => {
    averageTime: number;
    medianTime: number;
    bottlenecks: { stage: string; averageTime: number }[];
  };
  getPerformanceMetrics: (userId: string) => {
    approvalsCompleted: number;
    averageResponseTime: number;
    approvalRate: number;
  };
  exportReport: (filters: ApprovalFilters, format: 'csv' | 'pdf' | 'excel') => string;
  
  // Bulk operations
  bulkApprove: (contentIds: string[], approverId: string) => Promise<void>;
  bulkReject: (contentIds: string[], rejectorId: string, reason: string) => Promise<void>;
  bulkAssign: (contentIds: string[], approverIds: string[]) => Promise<void>;
  bulkSchedule: (contentIds: string[], scheduleDate: Date) => Promise<void>;
  
  // Smart features
  suggestApprovers: (contentId: string) => string[];
  predictApprovalTime: (contentId: string) => number;
  detectBottlenecks: () => { stage: string; contentIds: string[]; averageDelay: number }[];
  autoEscalate: () => void;
  
  // State management
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  updateSettings: (settings: Partial<ContentApprovalState['settings']>) => void;
  
}

type ContentApprovalStore = ContentApprovalState & ContentApprovalActions;

export const useContentApprovalStore = create<ContentApprovalStore>()(
    (set, get) => ({
      // Initial state
      contentItems: [],
      workflows: [],
      notifications: [],
      filters: {},
      selectedItems: [],
      currentView: 'board',
      boardColumns: ['draft', 'pending', 'in-review', 'approved', 'published'],
      sortBy: 'dueDate',
      sortOrder: 'desc',
      isLoading: false,
      error: null,
      settings: {
        defaultWorkflowId: undefined,
        autoAssignReviewers: true,
        enableClientReviewLinks: true,
        linkExpirationDays: 7,
        enableVersionComparison: true,
        enableBulkApprovals: true,
        enableSmartReminders: true,
        reminderSchedule: {
          first: 24,
          subsequent: 12,
          maximum: 3
        },
        emailNotifications: {
          approvalRequests: true,
          statusChanges: true,
          comments: true,
          reminders: true,
          dailyDigest: false
        },
        smsNotifications: {
          enabled: false,
          urgentOnly: true,
          phoneNumber: undefined
        },
        approvalThresholds: {
          autoApprove: false,
          confidenceThreshold: 85,
          requireManualReview: ['advertisement', 'press-release']
        },
        clientPortalSettings: {
          allowDirectApproval: true,
          showAnalytics: false,
          enableFeedback: true,
          customBranding: false
        }
      },
      stats: {
        totalContent: 0,
        byStatus: {
          draft: 0,
          pending: 0,
          'in-review': 0,
          'revision-requested': 0,
          approved: 0,
          rejected: 0,
          published: 0,
          scheduled: 0
        },
        byContentType: {
          'social-post': 0,
          'blog-article': 0,
          'email-campaign': 0,
          'video-script': 0,
          advertisement: 0,
          'press-release': 0,
          newsletter: 0,
          'landing-page': 0,
          'product-description': 0,
          'marketing-copy': 0
        },
        byPlatform: {
          facebook: 0,
          instagram: 0,
          twitter: 0,
          linkedin: 0,
          youtube: 0,
          website: 0,
          email: 0,
          print: 0,
          other: 0
        },
        averageApprovalTime: 0,
        overdueItems: 0,
        pendingApprovals: 0,
        approvalRate: 0,
        topPerformers: [],
        recentActivity: [],
        upcomingDeadlines: [],
        clientSatisfactionScore: 0,
        bottlenecks: []
      },

      // API sync actions
      fetchContent: async (options = {}) => {
        set({ isLoading: true, error: null });
        try {
          const { selectedClientId } = useComprehensiveClientStore.getState();
          const result = await contentApprovalService.getContentList({
            ...options,
            clientId: options.clientId || selectedClientId || undefined,
          });
          set({
            contentItems: result.contents,
            isLoading: false,
          });
          // Refresh stats after fetching content
          get().refreshStats(options.clientId || selectedClientId || undefined);
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to fetch content:', error);
        }
      },

      syncFromBackend: (contents) => {
        set({ contentItems: contents });
      },

      // Content management actions
      addContent: async (contentData) => {
        set({ isLoading: true, error: null });
        try {
          // Get selectedClientId for proper tenant isolation
          const { selectedClientId } = useComprehensiveClientStore.getState();
          const clientId = contentData.clientId || selectedClientId;
          if (!clientId) {
            throw new Error('No client selected. Please select a client first.');
          }

          // Prepare data for API
          const apiData: CreateContentData = {
            clientId,
            campaignId: contentData.campaignId,
            title: contentData.title || 'Untitled Content',
            description: contentData.description,
            contentType: contentData.contentType || 'social-post',
            platform: contentData.platform || 'facebook',
            status: contentData.status || 'draft',
            priority: contentData.priority || 'medium',
            content: contentData.versions?.[0]?.content || {
              body: '',
              hashtags: [],
              mediaUrls: []
            },
            assignedTo: contentData.assignedTo || [],
            dueDate: contentData.dueDate,
            scheduledPublishDate: contentData.scheduledPublishDate,
            tags: contentData.tags || [],
            brand: contentData.brand,
            targetAudience: contentData.targetAudience,
            objectives: contentData.objectives || [],
          };

          const savedContent = await contentApprovalService.createContent(apiData);

          // Update local state with saved content from backend
          set((state) => ({
            contentItems: [...state.contentItems, savedContent],
            isLoading: false,
          }));

          get().refreshStats();
          return savedContent.id;
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to create content:', error);
          throw error;
        }
      },

      updateContent: async (id, updates) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.updateContent(id, updates);
          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === id ? updatedContent : item
            ),
            isLoading: false,
          }));
          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to update content:', error);
          throw error;
        }
      },

      deleteContent: async (id) => {
        set({ isLoading: true, error: null });
        try {
          await contentApprovalService.deleteContent(id);
          set((state) => ({
            contentItems: state.contentItems.filter((item) => item.id !== id),
            selectedItems: state.selectedItems.filter((selectedId) => selectedId !== id),
            isLoading: false,
          }));
          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to delete content:', error);
          throw error;
        }
      },

      duplicateContent: async (id) => {
        const { contentItems } = get();
        const original = contentItems.find((item) => item.id === id);
        if (!original) return '';

        try {
          const duplicateId = await get().addContent({
            ...original,
            title: `${original.title} (Copy)`,
            status: 'draft',
            approvedBy: [],
            rejectedBy: [],
            actions: [],
            comments: [],
            reviewLinks: [],
            remindersSent: 0,
            lastReminderAt: undefined,
            publishedAt: undefined
          });
          return duplicateId;
        } catch (error) {
          console.error('Failed to duplicate content:', error);
          return '';
        }
      },

      bulkUpdateStatus: async (ids, status) => {
        set({ isLoading: true, error: null });
        try {
          const result = await contentApprovalService.bulkUpdateStatus(ids, status);

          // Refresh content list to get updated items
          await get().fetchContent();

          if (result.failed > 0) {
            set({ error: `${result.failed} items failed to update: ${result.errors.join(', ')}` });
          }

          set({ isLoading: false });
          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to bulk update status:', error);
          throw error;
        }
      },

      // Version control
      createNewVersion: async (contentId, versionData, notes) => {
        set({ isLoading: true, error: null });
        try {
          const { contentItems } = get();
          const content = contentItems.find((item) => item.id === contentId);
          if (!content) {
            throw new Error('Content not found');
          }

          const versionContent = {
            title: versionData.content?.title || content.versions[content.versions.length - 1].content.title,
            body: versionData.content?.body || content.versions[content.versions.length - 1].content.body,
            caption: versionData.content?.caption || content.versions[content.versions.length - 1].content.caption,
            hashtags: versionData.content?.hashtags || content.versions[content.versions.length - 1].content.hashtags,
            callToAction: versionData.content?.callToAction || content.versions[content.versions.length - 1].content.callToAction,
            mediaUrls: versionData.content?.mediaUrls || content.versions[content.versions.length - 1].content.mediaUrls,
            scheduledDate: versionData.content?.scheduledDate || content.versions[content.versions.length - 1].content.scheduledDate
          };

          const updatedContent = await contentApprovalService.createVersion(contentId, versionContent, notes);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to create version:', error);
          throw error;
        }
      },

      revertToVersion: async (contentId, versionId) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.revertToVersion(contentId, versionId);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to revert version:', error);
          throw error;
        }
      },

      compareVersions: (contentId, versionId1, versionId2) => {
        const { contentItems } = get();
        const content = contentItems.find((item) => item.id === contentId);
        if (!content) return null;

        const version1 = content.versions.find((v) => v.id === versionId1);
        const version2 = content.versions.find((v) => v.id === versionId2);

        if (!version1 || !version2) return null;

        // Simple difference detection
        const differences: string[] = [];
        
        if (version1.content.title !== version2.content.title) {
          differences.push('Title changed');
        }
        if (version1.content.body !== version2.content.body) {
          differences.push('Body content changed');
        }
        if (JSON.stringify(version1.content.hashtags) !== JSON.stringify(version2.content.hashtags)) {
          differences.push('Hashtags modified');
        }
        if (JSON.stringify(version1.content.mediaUrls) !== JSON.stringify(version2.content.mediaUrls)) {
          differences.push('Media attachments changed');
        }

        return { version1, version2, differences };
      },

      // Approval workflow
      approveContent: async (contentId, comments) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.approveContent(contentId, comments);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));

          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to approve content:', error);
          throw error;
        }
      },

      rejectContent: async (contentId, reason) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.rejectContent(contentId, reason);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));

          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to reject content:', error);
          throw error;
        }
      },

      requestRevision: async (contentId, feedback) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.requestRevision(contentId, feedback);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));

          get().refreshStats();
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to request revision:', error);
          throw error;
        }
      },

      advanceToNextStage: (contentId) => {
        const statusProgression: ApprovalStatus[] = [
          'draft',
          'pending', 
          'in-review',
          'approved',
          'published'
        ];

        const { contentItems } = get();
        const content = contentItems.find((item) => item.id === contentId);
        if (!content) return;

        const currentIndex = statusProgression.indexOf(content.status);
        if (currentIndex >= 0 && currentIndex < statusProgression.length - 1) {
          const nextStatus = statusProgression[currentIndex + 1];
          get().updateContent(contentId, { status: nextStatus });
        }
      },

      assignApprovers: async (contentId, approverIds) => {
        set({ isLoading: true, error: null });
        try {
          await contentApprovalService.updateContent(contentId, {
            assignedTo: approverIds
          });

          // Refresh content to get updated data
          const updatedContent = await contentApprovalService.getContent(contentId);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to assign approvers:', error);
          throw error;
        }
      },

      // Comments system
      addComment: async (contentId, commentData) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.addComment(contentId, {
            text: commentData.text,
            type: commentData.type,
            parentId: commentData.parentId,
            mentions: commentData.mentions,
            attachments: commentData.attachments,
            isPinned: commentData.isPinned,
          });

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to add comment:', error);
          throw error;
        }
      },

      updateComment: async (contentId, commentId, updates) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.updateComment(contentId, commentId, {
            text: updates.text,
            type: updates.type,
            isPinned: updates.isPinned,
          });

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to update comment:', error);
          throw error;
        }
      },

      deleteComment: async (contentId, commentId) => {
        set({ isLoading: true, error: null });
        try {
          const updatedContent = await contentApprovalService.deleteComment(contentId, commentId);

          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to delete comment:', error);
          throw error;
        }
      },

      resolveComment: (contentId, commentId) => {
        const { contentItems } = get();
        
        set((state) => ({
          contentItems: state.contentItems.map((item) => ({
            ...item,
            comments: item.comments.map((comment) =>
              comment.id === commentId
                ? { ...comment, status: 'resolved', editedAt: new Date() }
                : comment
            ),
            unresolvedComments: item.id === contentId
              ? Math.max(0, item.unresolvedComments - 1)
              : item.unresolvedComments
          }))
        }));
      },

      addReaction: (commentId, emoji, userId) => {
        set((state) => ({
          contentItems: state.contentItems.map((item) => ({
            ...item,
            comments: item.comments.map((comment) => {
              if (comment.id === commentId) {
                const reactions = comment.reactions || [];
                const existingReaction = reactions.find(r => r.emoji === emoji);
                
                if (existingReaction) {
                  if (!existingReaction.users.includes(userId)) {
                    existingReaction.users.push(userId);
                  }
                } else {
                  reactions.push({ emoji, users: [userId] });
                }
                
                return { ...comment, reactions };
              }
              return comment;
            })
          }))
        }));
      },

      removeReaction: (commentId, emoji, userId) => {
        set((state) => ({
          contentItems: state.contentItems.map((item) => ({
            ...item,
            comments: item.comments.map((comment) => {
              if (comment.id === commentId && comment.reactions) {
                const reactions = comment.reactions
                  .map(r => r.emoji === emoji 
                    ? { ...r, users: r.users.filter(u => u !== userId) }
                    : r
                  )
                  .filter(r => r.users.length > 0);
                
                return { ...comment, reactions };
              }
              return comment;
            })
          }))
        }));
      },

      // Client review links
      generateReviewLink: async (contentId, clientId, settings = {}) => {
        set({ isLoading: true, error: null });
        try {
          const { settings: storeSettings } = get();
          const result = await contentApprovalService.generateReviewLink(contentId, {
            clientId,
            expirationDays: storeSettings.linkExpirationDays || 7,
            allowComments: settings.allowComments ?? true,
            allowDownload: settings.allowDownload ?? false,
            requirePassword: settings.requirePassword ?? false,
            password: settings.password,
            notifyOnAccess: settings.notifyOnAccess ?? true,
          });

          // Refresh the content to get the updated review links
          const updatedContent = await contentApprovalService.getContent(contentId);
          set((state) => ({
            contentItems: state.contentItems.map((item) =>
              item.id === contentId ? updatedContent : item
            ),
            isLoading: false,
          }));

          return result.url;
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to generate review link:', error);
          throw error;
        }
      },

      updateReviewLink: (linkId, updates) => {
        set((state) => ({
          contentItems: state.contentItems.map((item) => ({
            ...item,
            reviewLinks: item.reviewLinks.map((link) =>
              link.id === linkId ? { ...link, ...updates } : link
            )
          }))
        }));
      },

      deactivateReviewLink: (linkId) => {
        get().updateReviewLink(linkId, { isActive: false });
      },

      trackLinkAccess: (linkId) => {
        set((state) => ({
          contentItems: state.contentItems.map((item) => ({
            ...item,
            reviewLinks: item.reviewLinks.map((link) =>
              link.id === linkId 
                ? { 
                    ...link, 
                    accessCount: link.accessCount + 1, 
                    lastAccessedAt: new Date() 
                  }
                : link
            )
          }))
        }));
      },

      // Search and filtering
      setFilters: (filters) => set({ filters }),
      
      clearFilters: () => set({ filters: {} }),

      searchContent: (query) => {
        const { contentItems } = get();
        if (!query.trim()) return contentItems;

        const searchTerm = query.toLowerCase();
        return contentItems.filter((item) =>
          item.title.toLowerCase().includes(searchTerm) ||
          item.description?.toLowerCase().includes(searchTerm) ||
          item.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
          item.versions.some(version => 
            version.content.body.toLowerCase().includes(searchTerm) ||
            version.content.title?.toLowerCase().includes(searchTerm)
          )
        );
      },

      getContentByStatus: (status) => {
        const { contentItems } = get();
        return contentItems.filter((item) => item.status === status);
      },

      getOverdueContent: () => {
        const { contentItems } = get();
        const now = new Date();
        return contentItems.filter((item) => 
          item.dueDate && item.dueDate < now && !['approved', 'published'].includes(item.status)
        );
      },

      getContentByUser: (userId, role) => {
        const { contentItems } = get();
        return contentItems.filter((item) => {
          switch (role) {
            case 'assigned':
              return item.assignedTo.includes(userId);
            case 'created':
              return item.createdBy === userId;
            case 'approved':
              return item.approvedBy.includes(userId);
            default:
              return false;
          }
        });
      },

      // View management
      setView: (view) => set({ currentView: view }),
      
      setSorting: (sortBy, sortOrder) => set({ sortBy, sortOrder }),

      setSelectedItems: (ids) => set({ selectedItems: ids }),

      toggleItemSelection: (id) => {
        const { selectedItems } = get();
        if (selectedItems.includes(id)) {
          set({ selectedItems: selectedItems.filter((item) => item !== id) });
        } else {
          set({ selectedItems: [...selectedItems, id] });
        }
      },

      selectAll: (filtered = false) => {
        const { contentItems, filters } = get();
        let items = contentItems;
        
        if (filtered && Object.keys(filters).length > 0) {
          // Apply filters logic here
          items = get().searchContent(filters.searchQuery || '');
        }
        
        set({ selectedItems: items.map(item => item.id) });
      },

      clearSelection: () => set({ selectedItems: [] }),

      // Analytics
      refreshStats: async (clientId) => {
        try {
          const { selectedClientId } = useComprehensiveClientStore.getState();
          const targetClientId = clientId || selectedClientId;

          const stats = await contentApprovalService.getStats(targetClientId || undefined);
          set({ stats });
        } catch (error: any) {
          console.error('Failed to refresh stats:', error);
          // Fall back to local calculation if API fails
          const { contentItems } = get();

          // Calculate actual average approval time from completed items
          const approvedItems = contentItems.filter(item =>
            item.status === 'approved' && item.createdAt
          );
          let averageApprovalTime = 0;
          if (approvedItems.length > 0) {
            const totalHours = approvedItems.reduce((sum, item) => {
              const approvalAction = item.actions.find(a => a.toStatus === 'approved');
              if (approvalAction) {
                const diffMs = new Date(approvalAction.performedAt).getTime() - new Date(item.createdAt).getTime();
                return sum + (diffMs / (1000 * 60 * 60));
              }
              return sum;
            }, 0);
            averageApprovalTime = Math.round(totalHours / approvedItems.length);
          }

          const stats: ContentApprovalStats = {
            totalContent: contentItems.length,
            byStatus: contentItems.reduce((acc, item) => {
              acc[item.status] = (acc[item.status] || 0) + 1;
              return acc;
            }, {} as Record<ApprovalStatus, number>),
            byContentType: contentItems.reduce((acc, item) => {
              acc[item.contentType] = (acc[item.contentType] || 0) + 1;
              return acc;
            }, {} as Record<ContentType, number>),
            byPlatform: contentItems.reduce((acc, item) => {
              acc[item.platform] = (acc[item.platform] || 0) + 1;
              return acc;
            }, {} as Record<PlatformType, number>),
            averageApprovalTime,
            overdueItems: get().getOverdueContent().length,
            pendingApprovals: contentItems.filter(item =>
              ['pending', 'in-review'].includes(item.status)
            ).length,
            approvalRate: contentItems.length > 0
              ? (contentItems.filter(item => item.status === 'approved').length / contentItems.length) * 100
              : 0,
            topPerformers: [],
            recentActivity: contentItems
              .flatMap(item => item.actions)
              .sort((a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime())
              .slice(0, 10),
            upcomingDeadlines: contentItems
              .filter(item => item.dueDate && item.dueDate > new Date())
              .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
              .slice(0, 5),
            clientSatisfactionScore: 0,
            bottlenecks: []
          };

          set({ stats });
        }
      },

      getApprovalTimeAnalytics: (clientId) => {
        const { contentItems } = get();
        const relevantItems = clientId
          ? contentItems.filter(item => item.clientId === clientId)
          : contentItems;

        const approvedItems = relevantItems.filter(item =>
          item.status === 'approved' && item.actions.length > 0
        );

        if (approvedItems.length === 0) {
          return { averageTime: 0, medianTime: 0, bottlenecks: [] };
        }

        const approvalTimes = approvedItems.map(item => {
          const approvalAction = item.actions.find(a => a.toStatus === 'approved');
          if (approvalAction) {
            const diffMs = new Date(approvalAction.performedAt).getTime() - new Date(item.createdAt).getTime();
            return diffMs / (1000 * 60 * 60);
          }
          return 0;
        }).filter(t => t > 0);

        const averageTime = approvalTimes.length > 0
          ? Math.round(approvalTimes.reduce((a, b) => a + b, 0) / approvalTimes.length)
          : 0;

        const sortedTimes = [...approvalTimes].sort((a, b) => a - b);
        const medianTime = sortedTimes.length > 0
          ? Math.round(sortedTimes[Math.floor(sortedTimes.length / 2)])
          : 0;

        return { averageTime, medianTime, bottlenecks: [] };
      },

      getPerformanceMetrics: (userId) => {
        const { contentItems } = get();

        const userApprovals = contentItems.filter(item =>
          item.approvedBy.includes(userId)
        );

        const userActions = contentItems.flatMap(item =>
          item.actions.filter(action => action.performedBy === userId)
        );

        const approvalRate = userActions.length > 0
          ? (userApprovals.length / userActions.length) * 100
          : 0;

        return {
          approvalsCompleted: userApprovals.length,
          averageResponseTime: 0,
          approvalRate: Math.round(approvalRate)
        };
      },

      exportReport: (filters, format) => {
        console.log('Exporting report with filters:', filters, 'in format:', format);
        return '';
      },

      // Bulk operations
      bulkApprove: async (contentIds, approverId) => {
        set({ isLoading: true, error: null });
        try {
          // Use bulk update to set status to approved
          await contentApprovalService.bulkUpdateStatus(contentIds, 'approved');
          await get().fetchContent();
          set({ isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to bulk approve:', error);
          throw error;
        }
      },

      bulkReject: async (contentIds, rejectorId, reason) => {
        set({ isLoading: true, error: null });
        try {
          // Reject each content item with the reason
          for (const id of contentIds) {
            await contentApprovalService.rejectContent(id, reason);
          }
          await get().fetchContent();
          set({ isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to bulk reject:', error);
          throw error;
        }
      },

      bulkAssign: async (contentIds, approverIds) => {
        set({ isLoading: true, error: null });
        try {
          for (const id of contentIds) {
            await contentApprovalService.updateContent(id, { assignedTo: approverIds });
          }
          await get().fetchContent();
          set({ isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to bulk assign:', error);
          throw error;
        }
      },

      bulkSchedule: async (contentIds, scheduleDate) => {
        set({ isLoading: true, error: null });
        try {
          for (const id of contentIds) {
            await contentApprovalService.updateContent(id, { scheduledPublishDate: scheduleDate });
          }
          await get().fetchContent();
          set({ isLoading: false });
        } catch (error: any) {
          set({ isLoading: false, error: error.message });
          console.error('Failed to bulk schedule:', error);
          throw error;
        }
      },

      // Smart features
      suggestApprovers: (contentId) => {
        const { contentItems } = get();
        const content = contentItems.find(item => item.id === contentId);
        if (!content) return [];

        // Suggest previous approvers for similar content types
        const similarContent = contentItems.filter(item =>
          item.contentType === content.contentType &&
          item.status === 'approved' &&
          item.id !== contentId
        );

        const approverCounts = new Map<string, number>();
        similarContent.forEach(item => {
          item.approvedBy.forEach(approver => {
            approverCounts.set(approver, (approverCounts.get(approver) || 0) + 1);
          });
        });

        return Array.from(approverCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([approver]) => approver);
      },

      predictApprovalTime: (contentId) => {
        const { contentItems } = get();
        const content = contentItems.find(item => item.id === contentId);
        if (!content) return 0;

        // Calculate average approval time for similar content
        const similarApproved = contentItems.filter(item =>
          item.contentType === content.contentType &&
          item.status === 'approved'
        );

        if (similarApproved.length === 0) return 0;

        const totalHours = similarApproved.reduce((sum, item) => {
          const approvalAction = item.actions.find(a => a.toStatus === 'approved');
          if (approvalAction) {
            const diffMs = new Date(approvalAction.performedAt).getTime() - new Date(item.createdAt).getTime();
            return sum + (diffMs / (1000 * 60 * 60));
          }
          return sum;
        }, 0);

        return Math.round(totalHours / similarApproved.length);
      },

      detectBottlenecks: () => {
        const { contentItems } = get();
        const bottlenecks: { stage: string; contentIds: string[]; averageDelay: number }[] = [];

        // Find content stuck in review stages
        const pendingContent = contentItems.filter(item =>
          ['pending', 'in-review', 'revision-requested'].includes(item.status)
        );

        const stageGroups = new Map<string, string[]>();
        pendingContent.forEach(item => {
          const ids = stageGroups.get(item.status) || [];
          ids.push(item.id);
          stageGroups.set(item.status, ids);
        });

        stageGroups.forEach((ids, status) => {
          if (ids.length > 2) {
            const items = contentItems.filter(item => ids.includes(item.id));
            const avgDelay = items.reduce((sum, item) => {
              const diffMs = Date.now() - new Date(item.updatedAt).getTime();
              return sum + (diffMs / (1000 * 60 * 60));
            }, 0) / items.length;

            if (avgDelay > 24) {
              bottlenecks.push({
                stage: status,
                contentIds: ids,
                averageDelay: Math.round(avgDelay)
              });
            }
          }
        });

        return bottlenecks;
      },

      autoEscalate: () => {
        const overdueItems = get().getOverdueContent();
        overdueItems.forEach(item => {
          if (item.remindersSent < 3) {
            get().sendReminders([item.id]);
          }
        });
      },

      // Notifications
      addNotification: (notificationData) => {
        const notification: ApprovalNotification = {
          id: generateId(),
          ...notificationData,
          createdAt: new Date()
        };

        set((state) => ({
          notifications: [...state.notifications, notification]
        }));
      },

      markNotificationRead: (notificationId) => {
        set((state) => ({
          notifications: state.notifications.map(notification =>
            notification.id === notificationId
              ? { ...notification, isRead: true }
              : notification
          )
        }));
      },

      markAllNotificationsRead: (userId) => {
        set((state) => ({
          notifications: state.notifications.map(notification =>
            notification.userId === userId
              ? { ...notification, isRead: true }
              : notification
          )
        }));
      },

      sendReminders: (contentIds) => {
        const { contentItems } = get();
        const itemsToRemind = contentIds 
          ? contentItems.filter(item => contentIds.includes(item.id))
          : get().getOverdueContent();

        itemsToRemind.forEach(item => {
          get().updateContent(item.id, {
            remindersSent: item.remindersSent + 1,
            lastReminderAt: new Date()
          });

          // Create reminder notification
          get().addNotification({
            userId: item.createdBy,
            contentId: item.id,
            type: 'deadline_reminder',
            title: 'Content Approval Overdue',
            message: `"${item.title}" requires attention`,
            actionUrl: `/content-approval/${item.id}`,
            isRead: false,
            isSent: false,
            channels: ['email', 'in_app']
          });
        });
      },

      // Workflows
      createWorkflow: (workflowData) => {
        const workflow: ApprovalWorkflow = {
          id: generateId(),
          ...workflowData,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        set((state) => ({
          workflows: [...state.workflows, workflow]
        }));
      },

      updateWorkflow: (workflowId, updates) => {
        set((state) => ({
          workflows: state.workflows.map(workflow =>
            workflow.id === workflowId
              ? { ...workflow, ...updates, updatedAt: new Date() }
              : workflow
          )
        }));
      },

      deleteWorkflow: (workflowId) => {
        set((state) => ({
          workflows: state.workflows.filter(workflow => workflow.id !== workflowId)
        }));
      },

      setDefaultWorkflow: (workflowId, clientId) => {
        set((state) => ({
          workflows: state.workflows.map(workflow =>
            workflow.clientId === clientId
              ? { ...workflow, isDefault: workflow.id === workflowId }
              : workflow
          )
        }));
      },

      applyWorkflow: (contentId, workflowId) => {
        const { workflows } = get();
        const workflow = workflows.find(w => w.id === workflowId);
        if (!workflow) return;

        // Apply workflow stages to content
        const firstStage = workflow.stages.find(stage => stage.order === 0);
        if (firstStage) {
          get().updateContent(contentId, {
            status: firstStage.status,
            assignedTo: firstStage.approvers
          });
        }
      },

      // State management
      setLoading: (loading) => set({ isLoading: loading }),
      
      setError: (error) => set({ error }),

      updateSettings: (settings) => {
        set((state) => ({
          settings: { ...state.settings, ...settings }
        }));
      }
    })
);