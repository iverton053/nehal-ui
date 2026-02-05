// Social Media Lead Store with Real API Integration
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

// Types for social media leads
export type SocialPlatform = 'facebook' | 'instagram' | 'linkedin' | 'youtube' | 'threads' | 'twitter' | 'pinterest' | 'reddit';
export type QualityLevel = 'high' | 'medium' | 'low';
export type Priority = 'urgent' | 'high' | 'normal' | 'low';
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'converted' | 'lost' | 'nurturing';
export type CrmStatus = 'synced' | 'pending' | 'failed' | 'not_synced';

export interface SocialMediaLead {
  id: string;
  teamId: string;
  clientId?: string;
  platform: SocialPlatform;
  socialId: string;

  // Contact Information
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  location?: string;
  profileUrl?: string;
  avatarUrl?: string;

  // Interaction Details
  connectionType?: string;
  interactionType?: string;
  message?: string;
  interactionTimestamp?: string;

  // Lead Scoring
  leadScore: number;
  qualityLevel: QualityLevel;
  priority: Priority;

  // Social Profile Data
  followersCount: number;
  isVerified: boolean;
  bio?: string;
  website?: string;
  interests: string[];

  // Lead Management
  status: LeadStatus;
  assignedTo?: string;
  territory?: string;
  tags: string[];

  // CRM Integration
  crmStatus: CrmStatus;
  crmId?: string;
  lastSync?: string;

  // Timestamps
  createdAt: string;
  updatedAt: string;
}

export interface LeadFilters {
  platform?: SocialPlatform;
  qualityLevel?: QualityLevel;
  priority?: Priority;
  status?: LeadStatus;
  assignedTo?: string;
  dateFrom?: string;
  dateTo?: string;
  minScore?: number;
  maxScore?: number;
}

export interface LeadStats {
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  converted: number;
  averageScore: number;
  highQualityCount: number;
  mediumQualityCount: number;
  lowQualityCount: number;
  byPlatform: Record<SocialPlatform, number>;
  byStatus: Record<LeadStatus, number>;
  conversionRate: number;
}

interface SocialLeadStore {
  // State
  leads: SocialMediaLead[];
  stats: LeadStats | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchLeads: (teamId: string, filters?: LeadFilters) => Promise<void>;
  fetchLeadStats: (teamId: string, clientId?: string) => Promise<void>;
  updateLead: (leadId: string, updates: Partial<SocialMediaLead>) => Promise<void>;
  assignLead: (leadId: string, userId: string) => Promise<void>;
  updateLeadStatus: (leadId: string, status: LeadStatus) => Promise<void>;
  syncToCRM: (leadId: string) => Promise<void>;
  bulkUpdateLeads: (leadIds: string[], updates: Partial<SocialMediaLead>) => Promise<void>;

  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useSocialLeadStore = create<SocialLeadStore>()(
  persist(
    (set, get) => ({
      // Initial state
      leads: [],
      stats: null,
      isLoading: false,
      error: null,

      // Fetch leads with optional filters
      fetchLeads: async (teamId: string, filters?: LeadFilters) => {
        set({ isLoading: true, error: null });
        try {
          const params = new URLSearchParams({ agency_id: teamId });

          if (filters?.platform) params.append('platform', filters.platform);
          if (filters?.qualityLevel) params.append('quality_level', filters.qualityLevel);
          if (filters?.priority) params.append('priority', filters.priority);
          if (filters?.status) params.append('status', filters.status);
          if (filters?.assignedTo) params.append('assigned_to', filters.assignedTo);
          if (filters?.dateFrom) params.append('date_from', filters.dateFrom);
          if (filters?.dateTo) params.append('date_to', filters.dateTo);
          if (filters?.minScore !== undefined) params.append('min_score', filters.minScore.toString());
          if (filters?.maxScore !== undefined) params.append('max_score', filters.maxScore.toString());

          const response = await axios.get(`${API_BASE_URL}/social-media/leads?${params}`);

          if (response.data.success) {
            // Transform backend data to frontend format
            const transformedLeads = response.data.data.map((lead: any) => ({
              id: lead._id,
              teamId: lead.agency_id,
              clientId: lead.client_id,
              platform: lead.platform,
              socialId: lead.social_id,
              name: lead.name,
              username: lead.username,
              email: lead.email,
              phone: lead.phone,
              company: lead.company,
              jobTitle: lead.job_title,
              location: lead.location,
              profileUrl: lead.profile_url,
              avatarUrl: lead.avatar_url,
              connectionType: lead.connection_type,
              interactionType: lead.interaction_type,
              message: lead.message,
              interactionTimestamp: lead.interaction_timestamp,
              leadScore: lead.lead_score,
              qualityLevel: lead.quality_level,
              priority: lead.priority,
              followersCount: lead.followers_count || 0,
              isVerified: lead.is_verified || false,
              bio: lead.bio,
              website: lead.website,
              interests: lead.interests || [],
              status: lead.status,
              assignedTo: lead.assigned_to,
              territory: lead.territory,
              tags: lead.tags || [],
              crmStatus: lead.crm_status,
              crmId: lead.crm_id,
              lastSync: lead.last_sync,
              createdAt: lead.created_at,
              updatedAt: lead.updated_at
            }));

            set({ leads: transformedLeads, isLoading: false });
          } else {
            throw new Error(response.data.error || 'Failed to fetch leads');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error fetching leads:', error);
        }
      },

      // Fetch lead statistics
      fetchLeadStats: async (teamId: string, clientId?: string) => {
        try {
          const params = new URLSearchParams({ agency_id: teamId });
          if (clientId) params.append('client_id', clientId);

          const response = await axios.get(`${API_BASE_URL}/social-media/leads/stats?${params}`);

          if (response.data.success) {
            set({ stats: response.data.data });
          }
        } catch (error: any) {
          console.error('Error fetching lead stats:', error);
        }
      },

      // Update lead information
      updateLead: async (leadId: string, updates: Partial<SocialMediaLead>) => {
        set({ isLoading: true, error: null });
        try {
          // Transform frontend format to backend format
          const backendUpdates: any = {};
          if (updates.name !== undefined) backendUpdates.name = updates.name;
          if (updates.email !== undefined) backendUpdates.email = updates.email;
          if (updates.phone !== undefined) backendUpdates.phone = updates.phone;
          if (updates.company !== undefined) backendUpdates.company = updates.company;
          if (updates.jobTitle !== undefined) backendUpdates.job_title = updates.jobTitle;
          if (updates.status !== undefined) backendUpdates.status = updates.status;
          if (updates.assignedTo !== undefined) backendUpdates.assigned_to = updates.assignedTo;
          if (updates.tags !== undefined) backendUpdates.tags = updates.tags;
          if (updates.leadScore !== undefined) backendUpdates.lead_score = updates.leadScore;
          if (updates.qualityLevel !== undefined) backendUpdates.quality_level = updates.qualityLevel;
          if (updates.priority !== undefined) backendUpdates.priority = updates.priority;

          const response = await axios.put(`${API_BASE_URL}/social-media/leads/${leadId}`, backendUpdates);

          if (response.data.success) {
            set(state => ({
              leads: state.leads.map(lead =>
                lead.id === leadId ? { ...lead, ...updates } : lead
              ),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to update lead');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error updating lead:', error);
          throw error;
        }
      },

      // Assign lead to user
      assignLead: async (leadId: string, userId: string) => {
        await get().updateLead(leadId, { assignedTo: userId });
      },

      // Update lead status
      updateLeadStatus: async (leadId: string, status: LeadStatus) => {
        await get().updateLead(leadId, { status });
      },

      // Sync lead to CRM
      syncToCRM: async (leadId: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/social-media/leads/${leadId}/sync-crm`);

          if (response.data.success) {
            set(state => ({
              leads: state.leads.map(lead =>
                lead.id === leadId
                  ? {
                      ...lead,
                      crmStatus: 'synced',
                      crmId: response.data.crmId,
                      lastSync: new Date().toISOString()
                    }
                  : lead
              ),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to sync to CRM');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error syncing to CRM:', error);
          throw error;
        }
      },

      // Bulk update multiple leads
      bulkUpdateLeads: async (leadIds: string[], updates: Partial<SocialMediaLead>) => {
        set({ isLoading: true, error: null });
        try {
          const backendUpdates: any = {};
          if (updates.status !== undefined) backendUpdates.status = updates.status;
          if (updates.assignedTo !== undefined) backendUpdates.assigned_to = updates.assignedTo;
          if (updates.tags !== undefined) backendUpdates.tags = updates.tags;
          if (updates.priority !== undefined) backendUpdates.priority = updates.priority;

          const response = await axios.put(`${API_BASE_URL}/social-media/leads/bulk`, {
            lead_ids: leadIds,
            updates: backendUpdates
          });

          if (response.data.success) {
            set(state => ({
              leads: state.leads.map(lead =>
                leadIds.includes(lead.id) ? { ...lead, ...updates } : lead
              ),
              isLoading: false
            }));
          } else {
            throw new Error(response.data.error || 'Failed to bulk update leads');
          }
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
          console.error('Error bulk updating leads:', error);
          throw error;
        }
      },

      // UI actions
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error })
    }),
    {
      name: 'social-lead-store',
      partialize: (state) => ({
        // Only persist minimal data
        leads: [] // Don't persist leads, always fetch fresh
      })
    }
  )
);
