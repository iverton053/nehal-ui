/**
 * Chat Permission Store
 *
 * Zustand store for managing chat permissions state.
 * Handles permission rules, individual permissions, and pending contacts.
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import {
  ChatPermission,
  ChatPermissionRule,
  ChatPermissionRuleType,
  PermissionCheckResult,
  PermissionStats,
  ContactWithPermission,
  TeamMemberRole,
} from '../types/chatPermission';
import { chatPermissionService } from '../services/chatPermissionService';
import { Contact } from '../hooks/useCommunicationBridge';

interface PendingContact {
  id: string;
  name: string;
  email: string;
  company?: string;
  addedAt: Date;
}

interface ChatPermissionState {
  // State
  permissions: ChatPermission[];
  rules: ChatPermissionRule[];
  pendingClients: PendingContact[];
  stats: PermissionStats | null;
  isLoading: boolean;
  error: string | null;

  // Cache for permission checks (teamMemberId:clientId -> result)
  permissionCache: Map<string, PermissionCheckResult>;

  // Actions - Permissions
  fetchPermissions: (filters?: { teamMemberId?: string; clientId?: string }) => Promise<void>;
  grantPermission: (teamMemberId: string, clientId: string, notes?: string) => Promise<boolean>;
  bulkGrantPermissions: (teamMemberIds: string[], clientIds: string[], notes?: string) => Promise<boolean>;
  revokePermission: (permissionId: string, reason?: string) => Promise<boolean>;

  // Actions - Rules
  fetchRules: () => Promise<void>;
  createRule: (rule: Partial<ChatPermissionRule>) => Promise<boolean>;
  updateRule: (ruleId: string, updates: Partial<ChatPermissionRule>) => Promise<boolean>;
  deleteRule: (ruleId: string) => Promise<boolean>;
  setGlobalMode: (mode: 'allow_all' | 'restrict_individual' | 'deny_all') => Promise<boolean>;

  // Actions - Permission Checks
  canChat: (teamMemberId: string, clientId: string, teamMemberRole?: TeamMemberRole) => boolean;
  checkPermission: (teamMemberId: string, clientId: string) => Promise<PermissionCheckResult>;
  getAccessibleClients: (teamMemberId: string, allClients: Contact[]) => ContactWithPermission[];

  // Actions - Pending Clients
  fetchPendingClients: () => Promise<void>;
  checkForNewContacts: (currentContacts: Contact[]) => void;

  // Actions - Stats
  fetchStats: () => Promise<void>;

  // Utility
  clearCache: () => void;
  clearError: () => void;
}

export const useChatPermissionStore = create<ChatPermissionState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    permissions: [],
    rules: [],
    pendingClients: [],
    stats: null,
    isLoading: false,
    error: null,
    permissionCache: new Map(),

    // ========================================================================
    // PERMISSION ACTIONS
    // ========================================================================

    fetchPermissions: async (filters) => {
      set({ isLoading: true, error: null });
      try {
        const response = await chatPermissionService.getPermissions({
          ...filters,
          includeRevoked: false,
        });

        if (response.success) {
          set({ permissions: response.data, isLoading: false });
        } else {
          set({ error: response.error || 'Failed to fetch permissions', isLoading: false });
        }
      } catch (error) {
        console.error('Error fetching permissions:', error);
        set({ error: (error as Error).message, isLoading: false });
      }
    },

    grantPermission: async (teamMemberId, clientId, notes) => {
      set({ error: null });
      try {
        const response = await chatPermissionService.grantPermission({
          teamMemberId,
          clientId,
          notes,
        });

        if (response.success) {
          // Add to permissions list
          set(state => ({
            permissions: [...state.permissions, response.data],
            // Remove from pending if present
            pendingClients: state.pendingClients.filter(c => c.id !== clientId),
          }));

          // Clear cache for this pair
          get().permissionCache.delete(`${teamMemberId}:${clientId}`);

          return true;
        } else {
          set({ error: response.error || 'Failed to grant permission' });
          return false;
        }
      } catch (error) {
        console.error('Error granting permission:', error);
        set({ error: (error as Error).message });
        return false;
      }
    },

    bulkGrantPermissions: async (teamMemberIds, clientIds, notes) => {
      set({ isLoading: true, error: null });
      try {
        const response = await chatPermissionService.bulkGrantPermissions({
          teamMemberIds,
          clientIds,
          notes,
        });

        if (response.success) {
          // Add to permissions list
          set(state => ({
            permissions: [...state.permissions, ...response.data],
            // Remove from pending
            pendingClients: state.pendingClients.filter(c => !clientIds.includes(c.id)),
            isLoading: false,
          }));

          // Clear cache for affected pairs
          const cache = get().permissionCache;
          teamMemberIds.forEach(memberId => {
            clientIds.forEach(clientId => {
              cache.delete(`${memberId}:${clientId}`);
            });
          });

          return true;
        } else {
          set({ error: response.error || 'Failed to grant permissions', isLoading: false });
          return false;
        }
      } catch (error) {
        console.error('Error bulk granting permissions:', error);
        set({ error: (error as Error).message, isLoading: false });
        return false;
      }
    },

    revokePermission: async (permissionId, reason) => {
      set({ error: null });
      try {
        const permission = get().permissions.find(p => p.id === permissionId);
        const response = await chatPermissionService.revokePermission(permissionId, reason);

        if (response.success) {
          // Remove from active permissions
          set(state => ({
            permissions: state.permissions.filter(p => p.id !== permissionId),
          }));

          // Clear cache for this pair
          if (permission) {
            get().permissionCache.delete(`${permission.teamMemberId}:${permission.clientId}`);
          }

          return true;
        } else {
          set({ error: response.error || 'Failed to revoke permission' });
          return false;
        }
      } catch (error) {
        console.error('Error revoking permission:', error);
        set({ error: (error as Error).message });
        return false;
      }
    },

    // ========================================================================
    // RULE ACTIONS
    // ========================================================================

    fetchRules: async () => {
      set({ isLoading: true, error: null });
      try {
        const response = await chatPermissionService.getRules();

        if (response.success) {
          set({ rules: response.data, isLoading: false });
        } else {
          set({ error: response.error || 'Failed to fetch rules', isLoading: false });
        }
      } catch (error) {
        console.error('Error fetching rules:', error);
        set({ error: (error as Error).message, isLoading: false });
      }
    },

    createRule: async (rule) => {
      set({ error: null });
      try {
        const response = await chatPermissionService.createRule({
          ruleType: rule.ruleType || 'restrict_individual',
          name: rule.name || 'New Rule',
          ...rule,
        });

        if (response.success) {
          set(state => ({
            rules: [...state.rules, response.data],
          }));
          // Clear all cache when rules change
          get().clearCache();
          return true;
        } else {
          set({ error: response.error || 'Failed to create rule' });
          return false;
        }
      } catch (error) {
        console.error('Error creating rule:', error);
        set({ error: (error as Error).message });
        return false;
      }
    },

    updateRule: async (ruleId, updates) => {
      set({ error: null });
      try {
        const response = await chatPermissionService.updateRule(ruleId, updates);

        if (response.success) {
          set(state => ({
            rules: state.rules.map(r => r.id === ruleId ? response.data : r),
          }));
          // Clear all cache when rules change
          get().clearCache();
          return true;
        } else {
          set({ error: response.error || 'Failed to update rule' });
          return false;
        }
      } catch (error) {
        console.error('Error updating rule:', error);
        set({ error: (error as Error).message });
        return false;
      }
    },

    deleteRule: async (ruleId) => {
      set({ error: null });
      try {
        const response = await chatPermissionService.deleteRule(ruleId);

        if (response.success) {
          set(state => ({
            rules: state.rules.filter(r => r.id !== ruleId),
          }));
          // Clear all cache when rules change
          get().clearCache();
          return true;
        } else {
          set({ error: response.error || 'Failed to delete rule' });
          return false;
        }
      } catch (error) {
        console.error('Error deleting rule:', error);
        set({ error: (error as Error).message });
        return false;
      }
    },

    setGlobalMode: async (mode) => {
      set({ isLoading: true, error: null });
      try {
        const response = await chatPermissionService.setGlobalMode(mode);

        if (response.success) {
          // Refresh rules to get updated state
          await get().fetchRules();
          // Clear all cache
          get().clearCache();
          set({ isLoading: false });
          return true;
        } else {
          set({ error: response.error || 'Failed to set global mode', isLoading: false });
          return false;
        }
      } catch (error) {
        console.error('Error setting global mode:', error);
        set({ error: (error as Error).message, isLoading: false });
        return false;
      }
    },

    // ========================================================================
    // PERMISSION CHECK ACTIONS
    // ========================================================================

    /**
     * Synchronous permission check using cached rules and permissions
     * This is the primary method used by the UI for quick checks
     */
    canChat: (teamMemberId, clientId, teamMemberRole) => {
      const { rules, permissions, permissionCache } = get();

      // Check cache first
      const cacheKey = `${teamMemberId}:${clientId}`;
      const cached = permissionCache.get(cacheKey);
      if (cached) {
        return cached.allowed;
      }

      // Admin and owner always have access
      if (teamMemberRole === 'owner' || teamMemberRole === 'admin') {
        permissionCache.set(cacheKey, { allowed: true, reason: 'admin_override' });
        return true;
      }

      // Check global rules first (sorted by priority)
      const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);

      for (const rule of sortedRules) {
        if (!rule.isActive) continue;

        // Global allow all
        if (rule.ruleType === 'allow_all') {
          permissionCache.set(cacheKey, { allowed: true, reason: 'global_rule', ruleId: rule.id });
          return true;
        }

        // Global deny all (except admin - already handled above)
        if (rule.ruleType === 'deny_all') {
          permissionCache.set(cacheKey, { allowed: false, reason: 'global_rule', ruleId: rule.id });
          return false;
        }

        // Role-based rules
        if (rule.ruleType === 'allow_by_role' && teamMemberRole) {
          if (rule.teamMemberRoles?.includes(teamMemberRole)) {
            // Check if this rule applies to specific clients or all
            if (!rule.clientIds || rule.clientIds.length === 0 || rule.clientIds.includes(clientId)) {
              permissionCache.set(cacheKey, { allowed: true, reason: 'role_rule', ruleId: rule.id });
              return true;
            }
          }
        }
      }

      // Check individual permissions
      const permission = permissions.find(
        p => p.teamMemberId === teamMemberId && p.clientId === clientId && !p.revokedAt
      );

      if (permission) {
        permissionCache.set(cacheKey, { allowed: true, reason: 'individual_permission', permissionId: permission.id });
        return true;
      }

      // Default deny
      permissionCache.set(cacheKey, { allowed: false, reason: 'default_deny' });
      return false;
    },

    /**
     * Async permission check that queries the server
     * Use this when you need a definitive answer from the server
     */
    checkPermission: async (teamMemberId, clientId) => {
      try {
        const response = await chatPermissionService.checkPermission(teamMemberId, clientId);

        if (response.success) {
          // Update cache
          get().permissionCache.set(`${teamMemberId}:${clientId}`, response.data);
          return response.data;
        }

        return { allowed: false, reason: 'default_deny' };
      } catch (error) {
        console.error('Error checking permission:', error);
        return { allowed: false, reason: 'default_deny' };
      }
    },

    /**
     * Get all clients with their permission status for a team member
     */
    getAccessibleClients: (teamMemberId, allClients) => {
      const { permissions, rules, pendingClients } = get();

      // Get user role from auth store
      // We'll infer it from permissions or default to 'member'
      const teamMemberRole: TeamMemberRole = 'member'; // Default, will be overridden by caller

      return allClients.map(client => {
        // Team members always accessible
        if (client.role === 'team') {
          return {
            ...client,
            canChat: true,
            permissionSource: 'team_member' as const,
            isPending: false,
          };
        }

        // Check if this client is in pending list
        const isPending = pendingClients.some(p => p.id === client.id);

        // Use canChat for synchronous check
        const canChat = get().canChat(teamMemberId, client.id, teamMemberRole);

        // Determine permission source
        let permissionSource: PermissionCheckResult['reason'] = 'default_deny';
        const cacheKey = `${teamMemberId}:${client.id}`;
        const cached = get().permissionCache.get(cacheKey);
        if (cached) {
          permissionSource = cached.reason;
        }

        return {
          ...client,
          canChat,
          permissionSource,
          isPending,
        };
      });
    },

    // ========================================================================
    // PENDING CLIENTS ACTIONS
    // ========================================================================

    fetchPendingClients: async () => {
      try {
        const response = await chatPermissionService.getPendingClients();

        if (response.success) {
          set({
            pendingClients: response.data.map(c => ({
              ...c,
              addedAt: new Date(c.addedAt),
            })),
          });
        }
      } catch (error) {
        console.error('Error fetching pending clients:', error);
      }
    },

    /**
     * Check for new contacts that need permission configuration
     * Called when CRM contacts change
     */
    checkForNewContacts: (currentContacts) => {
      const { permissions, pendingClients } = get();

      // Get all client contacts
      const clientContacts = currentContacts.filter(c => c.role === 'client');

      // Find clients that have no permissions configured at all
      const clientsWithPermissions = new Set(permissions.map(p => p.clientId));
      const pendingIds = new Set(pendingClients.map(p => p.id));

      const newPending: PendingContact[] = [];

      for (const client of clientContacts) {
        // If no permissions exist for this client and not already in pending
        if (!clientsWithPermissions.has(client.id) && !pendingIds.has(client.id)) {
          newPending.push({
            id: client.id,
            name: client.name,
            email: client.email,
            company: client.company,
            addedAt: new Date(),
          });
        }
      }

      if (newPending.length > 0) {
        set(state => ({
          pendingClients: [...state.pendingClients, ...newPending],
        }));
      }
    },

    // ========================================================================
    // STATS ACTIONS
    // ========================================================================

    fetchStats: async () => {
      try {
        const response = await chatPermissionService.getStats();

        if (response.success) {
          set({ stats: response.data });
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    },

    // ========================================================================
    // UTILITY ACTIONS
    // ========================================================================

    clearCache: () => {
      set({ permissionCache: new Map() });
    },

    clearError: () => {
      set({ error: null });
    },
  }))
);

export default useChatPermissionStore;
