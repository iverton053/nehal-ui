/**
 * Chat Permission Service
 *
 * API client for managing chat permissions between team members and clients.
 * Handles CRUD operations for permissions and rules.
 */

import {
  ChatPermission,
  ChatPermissionRule,
  PermissionCheckResult,
  PermissionStats,
  GrantPermissionRequest,
  BulkGrantPermissionRequest,
  UpdateRuleRequest,
  ChatPermissionListResponse,
  ChatPermissionRulesResponse,
  ChatPermissionCheckResponse,
  PermissionStatsResponse,
} from '../types/chatPermission';
import { getAuthHeaders } from '../utils/authStorage';

const API_BASE = '/api/chat-permissions';

/**
 * Chat Permission Service
 */
class ChatPermissionService {
  private static instance: ChatPermissionService;

  private constructor() {}

  public static getInstance(): ChatPermissionService {
    if (!ChatPermissionService.instance) {
      ChatPermissionService.instance = new ChatPermissionService();
    }
    return ChatPermissionService.instance;
  }

  /**
   * Get headers for API requests
   */
  private getHeaders(): HeadersInit {
    return {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
    };
  }

  /**
   * Handle API response
   */
  private async handleResponse<T>(response: Response): Promise<T> {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || data.message || 'API request failed');
    }
    return data;
  }

  // ============================================================================
  // PERMISSION CRUD OPERATIONS
  // ============================================================================

  /**
   * Get all permissions with optional filters
   */
  async getPermissions(filters?: {
    teamMemberId?: string;
    clientId?: string;
    includeRevoked?: boolean;
    page?: number;
    limit?: number;
  }): Promise<ChatPermissionListResponse> {
    const params = new URLSearchParams();
    if (filters?.teamMemberId) params.append('teamMemberId', filters.teamMemberId);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.includeRevoked) params.append('includeRevoked', 'true');
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await fetch(`${API_BASE}?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<ChatPermissionListResponse>(response);
  }

  /**
   * Get a single permission by ID
   */
  async getPermission(permissionId: string): Promise<{ success: boolean; data: ChatPermission; error?: string }> {
    const response = await fetch(`${API_BASE}/${permissionId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }

  /**
   * Grant permission for a team member to chat with a client
   */
  async grantPermission(request: GrantPermissionRequest): Promise<{ success: boolean; data: ChatPermission; error?: string }> {
    const response = await fetch(API_BASE, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request),
    });

    return this.handleResponse(response);
  }

  /**
   * Grant permissions in bulk
   */
  async bulkGrantPermissions(request: BulkGrantPermissionRequest): Promise<{ success: boolean; data: ChatPermission[]; error?: string }> {
    const response = await fetch(`${API_BASE}/bulk`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(request),
    });

    return this.handleResponse(response);
  }

  /**
   * Revoke a permission
   */
  async revokePermission(permissionId: string, reason?: string): Promise<{ success: boolean; data: ChatPermission; error?: string }> {
    const response = await fetch(`${API_BASE}/${permissionId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
    });

    return this.handleResponse(response);
  }

  /**
   * Revoke all permissions for a team member
   */
  async revokeAllForMember(teamMemberId: string, reason?: string): Promise<{ success: boolean; count: number; error?: string }> {
    const response = await fetch(`${API_BASE}/member/${teamMemberId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
    });

    return this.handleResponse(response);
  }

  /**
   * Revoke all permissions for a client
   */
  async revokeAllForClient(clientId: string, reason?: string): Promise<{ success: boolean; count: number; error?: string }> {
    const response = await fetch(`${API_BASE}/client/${clientId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
    });

    return this.handleResponse(response);
  }

  // ============================================================================
  // PERMISSION CHECK OPERATIONS
  // ============================================================================

  /**
   * Check if a team member can chat with a client
   */
  async checkPermission(teamMemberId: string, clientId: string): Promise<ChatPermissionCheckResponse> {
    const response = await fetch(`${API_BASE}/check/${teamMemberId}/${clientId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<ChatPermissionCheckResponse>(response);
  }

  /**
   * Get all clients accessible by a team member
   */
  async getAccessibleClients(teamMemberId: string): Promise<{ success: boolean; data: string[]; error?: string }> {
    const response = await fetch(`${API_BASE}/accessible-clients/${teamMemberId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }

  /**
   * Get all team members who can access a client
   */
  async getAuthorizedMembers(clientId: string): Promise<{ success: boolean; data: string[]; error?: string }> {
    const response = await fetch(`${API_BASE}/authorized-members/${clientId}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }

  // ============================================================================
  // RULE OPERATIONS
  // ============================================================================

  /**
   * Get all permission rules
   */
  async getRules(): Promise<ChatPermissionRulesResponse> {
    const response = await fetch(`${API_BASE}/rules`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<ChatPermissionRulesResponse>(response);
  }

  /**
   * Create a new permission rule
   */
  async createRule(rule: UpdateRuleRequest): Promise<{ success: boolean; data: ChatPermissionRule; error?: string }> {
    const response = await fetch(`${API_BASE}/rules`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(rule),
    });

    return this.handleResponse(response);
  }

  /**
   * Update a permission rule
   */
  async updateRule(ruleId: string, updates: Partial<UpdateRuleRequest>): Promise<{ success: boolean; data: ChatPermissionRule; error?: string }> {
    const response = await fetch(`${API_BASE}/rules/${ruleId}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });

    return this.handleResponse(response);
  }

  /**
   * Delete a permission rule
   */
  async deleteRule(ruleId: string): Promise<{ success: boolean; error?: string }> {
    const response = await fetch(`${API_BASE}/rules/${ruleId}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }

  /**
   * Set the global permission mode (quick action)
   */
  async setGlobalMode(mode: 'allow_all' | 'restrict_individual' | 'deny_all'): Promise<{ success: boolean; data: ChatPermissionRule; error?: string }> {
    const response = await fetch(`${API_BASE}/rules/global-mode`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ mode }),
    });

    return this.handleResponse(response);
  }

  // ============================================================================
  // STATISTICS & ANALYTICS
  // ============================================================================

  /**
   * Get permission statistics
   */
  async getStats(): Promise<PermissionStatsResponse> {
    const response = await fetch(`${API_BASE}/stats`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse<PermissionStatsResponse>(response);
  }

  /**
   * Get pending clients (clients without any permissions configured)
   */
  async getPendingClients(): Promise<{ success: boolean; data: Array<{ id: string; name: string; email: string; company?: string; addedAt: Date }>; error?: string }> {
    const response = await fetch(`${API_BASE}/pending-clients`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }

  /**
   * Get permission history for audit
   */
  async getPermissionHistory(filters?: {
    teamMemberId?: string;
    clientId?: string;
    action?: 'grant' | 'revoke';
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
  }): Promise<{ success: boolean; data: any[]; pagination?: any; error?: string }> {
    const params = new URLSearchParams();
    if (filters?.teamMemberId) params.append('teamMemberId', filters.teamMemberId);
    if (filters?.clientId) params.append('clientId', filters.clientId);
    if (filters?.action) params.append('action', filters.action);
    if (filters?.fromDate) params.append('fromDate', filters.fromDate);
    if (filters?.toDate) params.append('toDate', filters.toDate);
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await fetch(`${API_BASE}/history?${params.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    return this.handleResponse(response);
  }
}

// Export singleton instance
export const chatPermissionService = ChatPermissionService.getInstance();
export default chatPermissionService;
