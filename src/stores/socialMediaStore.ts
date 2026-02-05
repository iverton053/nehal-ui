// Updated Social Media Store with Real API Integration
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import { useCustomAuthStore } from './customAuthStore';
import { useComprehensiveClientStore } from './comprehensiveClientStore';
import { fileStorage } from '../services/fileStorageService';
import {
  SocialMediaPost,
  SocialMediaAccount,
  SocialMediaAnalytics,
  SocialMediaCampaign,
  SocialPlatform,
  CreatePostForm,
  UpdatePostForm,
  ConnectAccountForm
} from '../types/socialMedia';

// Use relative URLs to work with nginx proxy
const API_BASE_URL = '';

// Transform snake_case API response to camelCase frontend types
const transformAccount = (data: any): SocialMediaAccount => ({
  id: data._id || data.id,
  teamId: data.agency_id,
  clientId: data.client_id,
  platform: data.platform,
  accountId: data.account_id,
  accountName: data.account_name,
  username: data.username,
  profilePicture: data.profile_picture,
  accessToken: data.access_token,
  refreshToken: data.refresh_token,
  permissions: data.permissions || [],
  isActive: data.is_active,
  isConnected: data.is_connected,
  lastSync: data.last_sync,
  createdAt: data.created_at,
  updatedAt: data.updated_at
});

const transformPost = (data: any): SocialMediaPost => ({
  id: data._id || data.id,
  teamId: data.agency_id,
  clientId: data.client_id,
  accountId: data.account_id,
  platform: data.platform,
  content: data.content,
  mediaUrls: data.media_urls || [],
  mediaType: data.media_type,
  postType: data.post_type,
  status: data.status,
  scheduledAt: data.scheduled_at,
  publishedAt: data.published_at,
  timezone: data.timezone || 'UTC',
  platformPostId: data.platform_post_id,
  platformData: data.platform_data,
  metrics: data.metrics,
  tags: data.tags || [],
  campaignId: data.campaign_id,
  approvedBy: data.approved_by,
  approvedAt: data.approved_at,
  createdBy: data.created_by,
  createdAt: data.created_at,
  updatedAt: data.updated_at
});

// Transform camelCase frontend data to snake_case for API
const toSnakeCase = (obj: Record<string, any>): Record<string, any> => {
  const result: Record<string, any> = {};
  for (const key in obj) {
    if (obj[key] !== undefined) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      result[snakeKey] = obj[key];
    }
  }
  return result;
};

interface SocialMediaStore {
  // State
  posts: SocialMediaPost[];
  accounts: SocialMediaAccount[];
  analytics: Record<SocialPlatform, SocialMediaAnalytics>;
  campaigns: SocialMediaCampaign[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchAccounts: (teamId: string, clientId?: string) => Promise<void>;
  fetchPosts: (teamId: string, filters?: any) => Promise<void>;
  addPost: (post: CreatePostForm) => Promise<void>;
  updatePost: (postId: string, updates: UpdatePostForm) => Promise<void>;
  deletePost: (postId: string) => Promise<void>;
  duplicatePost: (post: SocialMediaPost) => Promise<void>;
  publishPost: (postId: string) => Promise<void>;
  pausePost: (postId: string) => Promise<void>;

  addAccount: (account: ConnectAccountForm) => Promise<void>;
  removeAccount: (accountId: string) => Promise<void>;
  refreshAccount: (accountId: string) => Promise<void>;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useSocialMediaStore = create<SocialMediaStore>()(
  persist(
    (set, get) => ({
      // Initial state
      posts: [],
      accounts: [],
      analytics: {} as Record<SocialPlatform, SocialMediaAnalytics>,
      campaigns: [],
      isLoading: false,
      error: null,

      // Fetch accounts from API
      fetchAccounts: async (teamId: string, clientId?: string) => {
        set({ isLoading: true, error: null });
        try {
          const params = new URLSearchParams({ agency_id: teamId });
          if (clientId) params.append('client_id', clientId);

          const response = await axios.get(`${API_BASE_URL}/social-media/accounts?${params}`);

          if (response.data.success) {
            const accounts = response.data.data.map(transformAccount);
            set({ accounts, isLoading: false });
          } else {
            throw new Error(response.data.error || 'Failed to fetch accounts');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error fetching accounts:', error);
        }
      },

      // Fetch posts from API
      fetchPosts: async (teamId: string, filters?: any) => {
        set({ isLoading: true, error: null });
        try {
          const params = new URLSearchParams({ agency_id: teamId });
          if (filters?.clientId) params.append('client_id', filters.clientId);
          if (filters?.platform) params.append('platform', filters.platform);
          if (filters?.status) params.append('status', filters.status);

          const response = await axios.get(`${API_BASE_URL}/social-media/posts?${params}`);

          if (response.data.success) {
            const posts = response.data.data.map(transformPost);
            set({ posts, isLoading: false });
          } else {
            throw new Error(response.data.error || 'Failed to fetch posts');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error fetching posts:', error);
        }
      },

      // Add post via API
      addPost: async (postForm: CreatePostForm) => {
        set({ isLoading: true, error: null });
        try {
          const { getAuthContext } = await import('../hooks/useAuthContext');
          const { teamId, userId } = getAuthContext();

          // Upload media files first if any
          let mediaUrls: string[] = [];
          let mediaType: 'image' | 'video' | null = null;

          if (postForm.mediaFiles && postForm.mediaFiles.length > 0) {
            const uploadPromises = postForm.mediaFiles.map(async (file) => {
              const result = await fileStorage.uploadFile({
                file,
                folder: `social-media/${teamId || userId}/${postForm.platforms[0]}`,
                metadata: {
                  platform: postForm.platforms[0],
                  uploadedFor: 'social-post'
                }
              });
              return result.url;
            });

            mediaUrls = await Promise.all(uploadPromises);

            // Determine media type from first file
            const firstFile = postForm.mediaFiles[0];
            if (firstFile.type.startsWith('video/')) {
              mediaType = 'video';
            } else if (firstFile.type.startsWith('image/')) {
              mediaType = 'image';
            }
          }

          // SECURITY FIX: Get selectedClientId for proper tenant isolation
          const { selectedClientId } = useComprehensiveClientStore.getState();
          if (!selectedClientId) {
            throw new Error('No client selected. Please select a client first.');
          }

          const postData = {
            agency_id: teamId || userId,
            client_id: selectedClientId,
            account_id: get().accounts.find(acc => postForm.platforms.includes(acc.platform))?.id,
            platform: postForm.platforms[0],
            content: postForm.content,
            media_urls: mediaUrls,
            media_type: mediaType,
            post_type: postForm.postType,
            status: postForm.scheduledAt ? 'scheduled' : 'draft',
            scheduled_at: postForm.scheduledAt,
            timezone: postForm.timezone,
            tags: postForm.tags,
            campaign_id: postForm.campaignId,
            created_by: useCustomAuthStore.getState().user?.id || 'anonymous'
          };

          const response = await axios.post(`${API_BASE_URL}/social-media/posts`, postData);

          if (response.data.success) {
            const newPost = transformPost(response.data.data);
            set(state => ({
              posts: [newPost, ...state.posts],
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to create post');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error creating post:', error);
          throw error;
        }
      },

      // Update post via API
      updatePost: async (postId: string, updates: UpdatePostForm) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.put(`${API_BASE_URL}/social-media/posts/${postId}`, toSnakeCase(updates));

          if (response.data.success) {
            const updatedPost = transformPost(response.data.data);
            set(state => ({
              posts: state.posts.map(post =>
                post.id === postId ? updatedPost : post
              ),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to update post');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error updating post:', error);
          throw error;
        }
      },

      // Delete post via API
      deletePost: async (postId: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.delete(`${API_BASE_URL}/social-media/posts/${postId}`);

          if (response.data.success) {
            set(state => ({
              posts: state.posts.filter(post => post.id !== postId),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to delete post');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error deleting post:', error);
          throw error;
        }
      },

      // Duplicate post
      duplicatePost: async (originalPost: SocialMediaPost) => {
        const duplicatedPost: CreatePostForm = {
          content: originalPost.content + ' (Copy)',
          mediaFiles: [], // Would need to download and re-upload media
          platforms: [originalPost.platform],
          timezone: originalPost.timezone,
          postType: originalPost.postType,
          tags: originalPost.tags,
          requiresApproval: false
        };

        await get().addPost(duplicatedPost);
      },

      // Publish post
      publishPost: async (postId: string) => {
        try {
          const response = await axios.post(`${API_BASE_URL}/social-media/posts/${postId}/publish`);

          if (response.data.success) {
            const publishedPost = transformPost(response.data.data);
            set(state => ({
              posts: state.posts.map(post =>
                post.id === postId ? publishedPost : post
              )
            }));
          }
        } catch (error: any) {
          console.error('Error publishing post:', error);
          throw error;
        }
      },

      // Pause post
      pausePost: async (postId: string) => {
        await get().updatePost(postId, {
          status: 'draft'
        });
      },

      // Add account via API
      addAccount: async (accountForm: ConnectAccountForm) => {
        set({ isLoading: true, error: null });
        try {
          const { getAuthContext } = await import('../hooks/useAuthContext');
          const { teamId, userId } = getAuthContext();

          // SECURITY FIX: Get selectedClientId for proper tenant isolation
          const { selectedClientId } = useComprehensiveClientStore.getState();
          if (!selectedClientId) {
            throw new Error('No client selected. Please select a client first.');
          }

          const accountData = {
            agency_id: teamId || userId,
            client_id: selectedClientId,
            platform: accountForm.platform,
            account_id: accountForm.accountId || `${accountForm.platform}_${Date.now()}`,
            account_name: `New ${accountForm.platform} Account`,
            username: `new_${accountForm.platform}_account`,
            access_token: accountForm.accessToken || '',
            permissions: accountForm.permissions
          };

          const response = await axios.post(`${API_BASE_URL}/social-media/accounts`, accountData);

          if (response.data.success) {
            const newAccount = transformAccount(response.data.data);
            set(state => ({
              accounts: [...state.accounts, newAccount],
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to add account');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error adding account:', error);
          throw error;
        }
      },

      // Remove account via API
      removeAccount: async (accountId: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.delete(`${API_BASE_URL}/social-media/accounts/${accountId}`);

          if (response.data.success) {
            set(state => ({
              accounts: state.accounts.filter(account => account.id !== accountId),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to remove account');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error removing account:', error);
          throw error;
        }
      },

      // Refresh account via API
      refreshAccount: async (accountId: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/social-media/accounts/${accountId}/sync`);

          if (response.data.success) {
            const refreshedAccount = transformAccount(response.data.data);
            set(state => ({
              accounts: state.accounts.map(account =>
                account.id === accountId ? refreshedAccount : account
              ),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to refresh account');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error refreshing account:', error);
          throw error;
        }
      },

      // UI actions
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error })
    }),
    {
      name: 'social-media-store',
      partialize: (state) => ({
        // Only persist minimal data
        accounts: state.accounts,
        campaigns: state.campaigns
      })
    }
  )
);
