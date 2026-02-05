/**
 * useCrmToAudience Hook
 *
 * Creates internal ad campaign audience segments from CRM contacts.
 * These audiences are stored in the database and can be used for
 * campaign targeting reference. Actual platform sync (Facebook, Google, etc.)
 * requires platform-specific API integrations configured separately.
 *
 * Bridges CRM and Ad Campaigns sections.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { Contact } from '../types/crm';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface CrmSegmentFilters {
  lifecycleStages?: string[];
  leadStatuses?: string[];
  tags?: string[];
  leadScoreMin?: number;
  leadScoreMax?: number;
  sources?: string[];
  hasEmail?: boolean;
}

export interface AudienceRule {
  id: string;
  type: 'include' | 'exclude';
  category: string;
  field: string;
  operator: string;
  value: string | string[] | number | { min: number; max: number };
}

export interface AudienceSegment {
  id: string;
  name: string;
  description?: string;
  rules: AudienceRule[];
  estimatedSize: number;
  sourceType: 'crm_segment';
  sourceFilters: CrmSegmentFilters;
  contactIds: string[];
  emailCount: number;
  createdAt: string;
  createdBy: string;
  status: 'draft' | 'ready';
}

export interface CreateAudienceOptions {
  name: string;
  description?: string;
  contacts: Contact[];
  filters: CrmSegmentFilters;
}

export interface CreateAudienceResult {
  success: boolean;
  audienceId?: string;
  audienceName?: string;
  contactCount?: number;
  emailCount?: number;
  error?: string;
}

/**
 * Generate unique ID
 */
function generateId(): string {
  return `aud-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Convert CRM filters to audience rules
 */
function filtersToRules(filters: CrmSegmentFilters): AudienceRule[] {
  const rules: AudienceRule[] = [];

  if (filters.lifecycleStages && filters.lifecycleStages.length > 0) {
    rules.push({
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'lifecycle_stage',
      operator: 'in',
      value: filters.lifecycleStages,
    });
  }

  if (filters.leadStatuses && filters.leadStatuses.length > 0) {
    rules.push({
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'lead_status',
      operator: 'in',
      value: filters.leadStatuses,
    });
  }

  if (filters.tags && filters.tags.length > 0) {
    rules.push({
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'tags',
      operator: 'contains_any',
      value: filters.tags,
    });
  }

  if (filters.leadScoreMin !== undefined || filters.leadScoreMax !== undefined) {
    rules.push({
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'lead_score',
      operator: 'between',
      value: {
        min: filters.leadScoreMin || 0,
        max: filters.leadScoreMax || 100,
      },
    });
  }

  if (filters.sources && filters.sources.length > 0) {
    rules.push({
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'source',
      operator: 'in',
      value: filters.sources,
    });
  }

  return rules;
}

export const useCrmToAudience = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [loading, setLoading] = useState(false);

  /**
   * Check if contacts can be used to create an audience
   */
  const canCreateAudience = useCallback(
    (contacts: Contact[]): { allowed: boolean; reason?: string } => {
      if (!selectedClient?.id) {
        return { allowed: false, reason: 'Please select a client first' };
      }

      if (!contacts || contacts.length === 0) {
        return { allowed: false, reason: 'No contacts selected' };
      }

      if (contacts.length < 100) {
        return {
          allowed: true,
          reason: `Warning: Small audience size (${contacts.length}). For best ad targeting results, aim for 1,000+ contacts.`,
        };
      }

      return { allowed: true };
    },
    [selectedClient]
  );

  /**
   * Filter contacts based on segment filters
   */
  const filterContacts = useCallback(
    (contacts: Contact[], filters: CrmSegmentFilters): Contact[] => {
      return contacts.filter((contact) => {
        // Lifecycle stage filter
        if (filters.lifecycleStages && filters.lifecycleStages.length > 0) {
          if (!filters.lifecycleStages.includes(contact.status)) {
            return false;
          }
        }

        // Tags filter
        if (filters.tags && filters.tags.length > 0) {
          const hasMatchingTag = contact.tags?.some((tag) =>
            filters.tags!.includes(tag)
          );
          if (!hasMatchingTag) {
            return false;
          }
        }

        // Lead score filter
        if (filters.leadScoreMin !== undefined) {
          if ((contact.lead_score || 0) < filters.leadScoreMin) {
            return false;
          }
        }
        if (filters.leadScoreMax !== undefined) {
          if ((contact.lead_score || 0) > filters.leadScoreMax) {
            return false;
          }
        }

        // Source filter
        if (filters.sources && filters.sources.length > 0) {
          if (!filters.sources.includes(contact.source)) {
            return false;
          }
        }

        // Has email filter
        if (filters.hasEmail) {
          if (!contact.email) {
            return false;
          }
        }

        return true;
      });
    },
    []
  );

  /**
   * Get audiences from API
   */
  const getAudiences = useCallback(async (): Promise<AudienceSegment[]> => {
    try {
      const token = getAuthToken();

      const response = await fetch('/api/campaigns/audiences', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error fetching audiences:', error);
      return [];
    }
  }, []);

  /**
   * Create an ad audience segment from CRM contacts
   */
  const createAudienceFromSegment = useCallback(
    async (options: CreateAudienceOptions): Promise<CreateAudienceResult> => {
      const { name, description, contacts, filters } = options;

      setLoading(true);

      try {
        // Validate
        const { allowed, reason } = canCreateAudience(contacts);
        if (!allowed && !reason?.startsWith('Warning')) {
          return { success: false, error: reason };
        }

        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        // Filter contacts
        const filteredContacts = filterContacts(contacts, filters);

        if (filteredContacts.length === 0) {
          return { success: false, error: 'No contacts match the selected filters' };
        }

        // Count contacts with email (useful for email-based targeting)
        const emailCount = filteredContacts.filter((c) => c.email).length;

        const token = getAuthToken();

        // Create audience via API
        const response = await fetch('/api/campaigns/audiences', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name,
            description,
            rules: filtersToRules(filters),
            estimatedSize: filteredContacts.length,
            sourceType: 'crm_segment',
            sourceFilters: filters,
            contactIds: filteredContacts.map((c) => c.id),
            emailCount,
            clientId: selectedClient?.id,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to create audience');
        }

        const data = await response.json();
        const audienceId = data.data?.id || data.data?._id || generateId();

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Users',
          message: `Ad audience created: ${name}`,
          details: `${userName} created audience segment from ${filteredContacts.length} CRM contacts (${emailCount} with email)`,
          sectionId: 'ad-campaign',
        });

        return {
          success: true,
          audienceId,
          audienceName: name,
          contactCount: filteredContacts.length,
          emailCount,
        };
      } catch (error: any) {
        console.error('Error creating audience:', error);
        return {
          success: false,
          error: error.message || 'Failed to create audience',
        };
      } finally {
        setLoading(false);
      }
    },
    [selectedClient, authUser, addActivity, canCreateAudience, filterContacts]
  );

  /**
   * Get audience preview (count matching contacts)
   */
  const previewAudience = useCallback(
    (contacts: Contact[], filters: CrmSegmentFilters): { total: number; withEmail: number } => {
      const filtered = filterContacts(contacts, filters);
      return {
        total: filtered.length,
        withEmail: filtered.filter((c) => c.email).length,
      };
    },
    [filterContacts]
  );

  /**
   * Delete an audience
   */
  const deleteAudience = useCallback(async (audienceId: string): Promise<boolean> => {
    try {
      const token = getAuthToken();

      const response = await fetch(`/api/campaigns/audiences/${audienceId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting audience:', error);
      return false;
    }
  }, []);

  return {
    // State
    loading,

    // Queries
    canCreateAudience,
    filterContacts,
    previewAudience,
    getAudiences,

    // Actions
    createAudienceFromSegment,
    deleteAudience,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useCrmToAudience;
