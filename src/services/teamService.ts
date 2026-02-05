/**
 * Team Management Service
 * Handles all team-related API calls
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

/**
 * Transform snake_case keys to camelCase
 * Handles nested objects and arrays
 */
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function transformKeys(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj.map(transformKeys);
  }
  if (typeof obj === 'object' && obj.constructor === Object) {
    const newObj: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        const camelKey = snakeToCamel(key);
        newObj[camelKey] = transformKeys(obj[key]);
      }
    }
    return newObj;
  }
  return obj;
}

/**
 * Transform team member from API (snake_case) to frontend (camelCase)
 * Only transforms member-specific fields to avoid breaking settings/permissions
 */
function transformMember(member: any): any {
  if (!member) return member;
  return {
    userId: member.user_id || member.userId,
    role: member.role,
    permissions: member.permissions ? {
      canCreateContent: member.permissions.can_create_content ?? member.permissions.canCreateContent ?? false,
      canApproveContent: member.permissions.can_approve_content ?? member.permissions.canApproveContent ?? false,
      canRejectContent: member.permissions.can_reject_content ?? member.permissions.canRejectContent ?? false,
      canEditContent: member.permissions.can_edit_content ?? member.permissions.canEditContent ?? false,
      canDeleteContent: member.permissions.can_delete_content ?? member.permissions.canDeleteContent ?? false,
      canManageWorkflows: member.permissions.can_manage_workflows ?? member.permissions.canManageWorkflows ?? false,
      canManageMembers: member.permissions.can_manage_members ?? member.permissions.canManageMembers ?? false,
      canViewAnalytics: member.permissions.can_view_analytics ?? member.permissions.canViewAnalytics ?? false,
      canExportData: member.permissions.can_export_data ?? member.permissions.canExportData ?? false,
      canManageIntegrations: member.permissions.can_manage_integrations ?? member.permissions.canManageIntegrations ?? false,
    } : {},
    joinedAt: member.joined_at || member.joinedAt,
    invitedBy: member.invited_by || member.invitedBy,
    lastActiveAt: member.last_active_at || member.lastActiveAt,
  };
}

/**
 * Transform team data from API (snake_case) to frontend (camelCase)
 * Only transforms members array, preserves settings and other fields as-is
 */
function transformTeamData(team: any): any {
  if (!team) return team;

  // Create a shallow copy
  const transformed = { ...team };

  // Ensure _id is preserved
  if (team._id) transformed._id = team._id;
  if (team.id) transformed.id = team.id;

  // Transform members array (main source of userId vs user_id issues)
  if (team.members && Array.isArray(team.members)) {
    transformed.members = team.members.map(transformMember);
  }

  // Transform camelCase for common date fields
  if (team.created_at) transformed.createdAt = team.created_at;
  if (team.updated_at) transformed.updatedAt = team.updated_at;
  if (team.created_by) transformed.createdBy = team.created_by;

  return transformed;
}

export interface TeamMember {
  userId: string;
  role: 'owner' | 'admin' | 'manager' | 'member' | 'viewer' | 'guest';
  permissions: {
    canCreateContent: boolean;
    canApproveContent: boolean;
    canRejectContent: boolean;
    canEditContent: boolean;
    canDeleteContent: boolean;
    canManageWorkflows: boolean;
    canManageMembers: boolean;
    canViewAnalytics: boolean;
    canExportData: boolean;
    canManageIntegrations: boolean;
  };
  joinedAt: Date;
  invitedBy?: string;
  lastActiveAt?: Date;
}

export interface TeamSettings {
  defaultWorkflowId?: string;
  autoAssignContent: boolean;
  assignmentStrategy: 'round_robin' | 'workload_based' | 'skill_based' | 'manual';
  approvalRequirements: {
    minApprovals: number;
    requireManagerApproval: boolean;
    allowSelfApproval: boolean;
    escalationHours: number;
  };
  notificationPreferences: {
    newContent: boolean;
    approvalRequests: boolean;
    deadlineReminders: boolean;
    workflowUpdates: boolean;
    memberActivities: boolean;
  };
  workingHours?: {
    timezone: string;
    [key: string]: any;
  };
  contentGuidelines?: string;
  brandGuidelines?: string;
}

export interface TeamMetrics {
  totalContentCreated: number;
  totalContentApproved: number;
  totalContentRejected: number;
  totalContentPublished: number;
  avgApprovalTimeHours: number;
  avgContentQualityScore: number;
  currentWorkload: number;
  productivityScore: number;
  collaborationScore: number;
  lastCalculatedAt?: Date;
}

export interface TeamWorkload {
  currentAssignments: number;
  pendingApprovals: number;
  overdueItems: number;
  capacity: {
    maxConcurrentAssignments: number;
    maxDailyAssignments: number;
    maxWeeklyAssignments: number;
  };
  availability: Array<{
    userId: string;
    status: 'available' | 'busy' | 'unavailable' | 'vacation';
    until?: Date;
    reason?: string;
  }>;
}

export interface TeamActivityEntry {
  timestamp: string;
  userId: string;
  action: 'member_added' | 'member_removed' | 'role_changed' | 'settings_updated' | 'workflow_assigned' | 'content_created' | 'content_approved';
  details: any;
  ipAddress?: string;
}

export interface Team {
  _id: string;
  id?: string;
  name: string;
  description?: string;
  type: 'content_team' | 'marketing_team' | 'design_team' | 'client_team' | 'review_team' | 'custom';
  status: 'active' | 'inactive' | 'archived';
  members: TeamMember[];
  settings: TeamSettings;
  metrics: TeamMetrics;
  workload: TeamWorkload;
  clients: string[];
  projects: string[];
  campaigns: string[];
  parentTeamId?: string;
  childTeams: string[];
  permissions: {
    contentAccess: 'all' | 'assigned_only' | 'team_only';
    workflowAccess: 'all' | 'assigned_only' | 'team_only';
    analyticsAccess: 'full' | 'team_only' | 'limited';
    integrationAccess: 'full' | 'team_only' | 'none';
    clientPortalAccess: boolean;
  };
  activityLog?: TeamActivityEntry[];
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateTeamRequest {
  name: string;
  description?: string;
  type: Team['type'];
  settings?: Partial<TeamSettings>;
  clients?: string[];
  projects?: string[];
  campaigns?: string[];
}

export interface UpdateTeamRequest {
  name?: string;
  description?: string;
  type?: Team['type'];
  status?: Team['status'];
  settings?: Partial<TeamSettings>;
  clients?: string[];
  projects?: string[];
  campaigns?: string[];
  permissions?: Partial<Team['permissions']>;
}

export interface AddMemberRequest {
  userId: string;
  role: TeamMember['role'];
  permissions?: Partial<TeamMember['permissions']>;
}

export interface UpdateMemberRoleRequest {
  role: TeamMember['role'];
}

export interface UpdateMemberPermissionsRequest {
  permissions: Partial<TeamMember['permissions']>;
}

export interface SetMemberAvailabilityRequest {
  status: 'available' | 'busy' | 'unavailable' | 'vacation';
  until?: Date;
  reason?: string;
}

export interface UpdateWorkloadRequest {
  currentAssignments?: number;
  pendingApprovals?: number;
  overdueItems?: number;
}

class TeamService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/teams`;
  }

  /**
   * Get all teams for the current user
   */
  async getMyTeams(): Promise<{ success: boolean; teams?: Team[]; count?: number; error?: string }> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch teams'
        };
      }

      // Transform snake_case to camelCase
      if (data.teams) {
        data.teams = data.teams.map(transformTeamData);
      }

      return data;
    } catch (error) {
      console.error('Error fetching teams:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch teams'
      };
    }
  }

  /**
   * Get team by ID
   */
  async getTeamById(teamId: string): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch team'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error fetching team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch team'
      };
    }
  }

  /**
   * Create a new team
   */
  async createTeam(teamData: CreateTeamRequest): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(teamData),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to create team'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error creating team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create team'
      };
    }
  }

  /**
   * Update team details
   */
  async updateTeam(teamId: string, updates: UpdateTeamRequest): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update team'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error updating team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update team'
      };
    }
  }

  /**
   * Delete/archive a team
   */
  async deleteTeam(teamId: string, permanent: boolean = false): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const url = permanent ? `${this.baseUrl}/${teamId}?permanent=true` : `${this.baseUrl}/${teamId}`;

      const response = await fetch(url, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to delete team'
        };
      }

      return data;
    } catch (error) {
      console.error('Error deleting team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete team'
      };
    }
  }

  /**
   * Add member to team
   */
  async addMember(teamId: string, memberData: AddMemberRequest): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/members`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(memberData),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to add member'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error adding member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add member'
      };
    }
  }

  /**
   * Update member role
   */
  async updateMemberRole(teamId: string, memberId: string, role: TeamMember['role']): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/members/${memberId}/role`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ role }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update member role'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error updating member role:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update member role'
      };
    }
  }

  /**
   * Update member permissions
   */
  async updateMemberPermissions(teamId: string, memberId: string, permissions: UpdateMemberPermissionsRequest): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/members/${memberId}/permissions`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(permissions),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update member permissions'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error updating member permissions:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update member permissions'
      };
    }
  }

  /**
   * Remove member from team
   */
  async removeMember(teamId: string, memberId: string): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/members/${memberId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to remove member'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error removing member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to remove member'
      };
    }
  }

  /**
   * Set member availability
   */
  async setMemberAvailability(teamId: string, memberId: string, availabilityData: SetMemberAvailabilityRequest): Promise<{ success: boolean; team?: Team; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/members/${memberId}/availability`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(availabilityData),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to set member availability'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error setting member availability:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to set member availability'
      };
    }
  }

  /**
   * Get team workload
   */
  async getTeamWorkload(teamId: string): Promise<{ success: boolean; workload?: TeamWorkload; metrics?: TeamMetrics; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/workload`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch workload'
        };
      }

      // Transform snake_case to camelCase
      if (data.workload) {
        data.workload = transformKeys(data.workload);
      }
      if (data.metrics) {
        data.metrics = transformKeys(data.metrics);
      }

      return data;
    } catch (error) {
      console.error('Error fetching workload:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch workload'
      };
    }
  }

  /**
   * Update team workload
   */
  async updateWorkload(teamId: string, workloadData: UpdateWorkloadRequest): Promise<{ success: boolean; workload?: TeamWorkload; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/workload`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(workloadData),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update workload'
        };
      }

      // Transform snake_case to camelCase
      if (data.workload) {
        data.workload = transformKeys(data.workload);
      }

      return data;
    } catch (error) {
      console.error('Error updating workload:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update workload'
      };
    }
  }

  /**
   * Get team metrics
   */
  async getTeamMetrics(teamId: string): Promise<{ success: boolean; metrics?: TeamMetrics; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/metrics`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch metrics'
        };
      }

      // Transform snake_case to camelCase
      if (data.metrics) {
        data.metrics = transformKeys(data.metrics);
      }

      return data;
    } catch (error) {
      console.error('Error fetching metrics:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch metrics'
      };
    }
  }

  /**
   * Recalculate team metrics
   */
  async calculateMetrics(teamId: string): Promise<{ success: boolean; metrics?: TeamMetrics; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/calculate-metrics`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to calculate metrics'
        };
      }

      // Transform snake_case to camelCase
      if (data.metrics) {
        data.metrics = transformKeys(data.metrics);
      }

      return data;
    } catch (error) {
      console.error('Error calculating metrics:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to calculate metrics'
      };
    }
  }

  /**
   * Get team hierarchy
   */
  async getTeamHierarchy(teamId: string): Promise<{ success: boolean; hierarchy?: any; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/hierarchy`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch hierarchy'
        };
      }

      return data;
    } catch (error) {
      console.error('Error fetching hierarchy:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch hierarchy'
      };
    }
  }

  /**
   * Get workload statistics across all teams
   */
  async getWorkloadStats(): Promise<{ success: boolean; stats?: any; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/stats/workload`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch stats'
        };
      }

      // Transform snake_case to camelCase
      if (data.stats) {
        data.stats = transformKeys(data.stats);
      }

      return data;
    } catch (error) {
      console.error('Error fetching stats:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch stats'
      };
    }
  }

  /**
   * Get teams for a specific user
   */
  async getUserTeams(userId: string): Promise<{ success: boolean; teams?: Team[]; count?: number; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/user/${userId}`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch user teams'
        };
      }

      // Transform snake_case to camelCase
      if (data.teams) {
        data.teams = data.teams.map(transformTeamData);
      }

      return data;
    } catch (error) {
      console.error('Error fetching user teams:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch user teams'
      };
    }
  }

  /**
   * Invite a new team member via email
   * Creates a pending user and sends invitation email
   */
  async inviteTeamMember(data: {
    teamId: string;
    email: string;
    name: string;
    role: TeamMember['role'];
  }): Promise<{ success: boolean; invitation?: any; message?: string; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/invite`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || 'Failed to send invitation'
        };
      }

      return result;
    } catch (error) {
      console.error('Error inviting team member:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send invitation'
      };
    }
  }

  /**
   * Get pending invitations for a team
   */
  async getPendingInvitations(teamId: string): Promise<{ success: boolean; invitations?: any[]; count?: number; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/pending-invitations`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch pending invitations'
        };
      }

      return data;
    } catch (error) {
      console.error('Error fetching pending invitations:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch pending invitations'
      };
    }
  }

  /**
   * Cancel a pending invitation
   */
  async cancelInvitation(teamId: string, invitationId: string): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/invitations/${invitationId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to cancel invitation'
        };
      }

      return data;
    } catch (error) {
      console.error('Error cancelling invitation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel invitation'
      };
    }
  }

  /**
   * Resend an invitation email
   */
  async resendInvitation(teamId: string, invitationId: string): Promise<{ success: boolean; expiresAt?: Date; message?: string; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/invitations/${invitationId}/resend`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to resend invitation'
        };
      }

      return data;
    } catch (error) {
      console.error('Error resending invitation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to resend invitation'
      };
    }
  }

  /**
   * Get team activity log with pagination and filters
   */
  async getTeamActivity(teamId: string, queryParams?: string): Promise<{ success: boolean; activity?: any[]; pagination?: any; error?: string }> {
    try {
      const url = queryParams
        ? `${this.baseUrl}/${teamId}/activity?${queryParams}`
        : `${this.baseUrl}/${teamId}/activity`;

      const response = await fetch(url, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch activity'
        };
      }

      // Transform snake_case to camelCase
      if (data.activity) {
        data.activity = data.activity.map(transformKeys);
      }

      return data;
    } catch (error) {
      console.error('Error fetching activity:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch activity'
      };
    }
  }

  /**
   * Restore an archived team
   */
  async restoreTeam(teamId: string): Promise<{ success: boolean; team?: Team; message?: string; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/${teamId}/restore`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to restore team'
        };
      }

      // Transform snake_case to camelCase
      if (data.team) {
        data.team = transformTeamData(data.team);
      }

      return data;
    } catch (error) {
      console.error('Error restoring team:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to restore team'
      };
    }
  }

  /**
   * Get archived teams
   */
  async getArchivedTeams(): Promise<{ success: boolean; teams?: Team[]; count?: number; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/archived/list`, {
        method: 'GET',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to fetch archived teams'
        };
      }

      // Transform snake_case to camelCase
      if (data.teams) {
        data.teams = data.teams.map(transformTeamData);
      }

      return data;
    } catch (error) {
      console.error('Error fetching archived teams:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch archived teams'
      };
    }
  }

  // ==========================================
  // PUBLIC INVITATION ENDPOINTS (No Auth Required)
  // ==========================================

  /**
   * Get invitation details by token (public - no auth required)
   */
  async getInvitationDetails(token: string): Promise<{
    success: boolean;
    invitation?: {
      email: string;
      name: string;
      role: string;
      teamName: string | null;
      inviterName: string;
      expiresAt: string;
    };
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/invitation/${token}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Invalid or expired invitation'
        };
      }

      return data;
    } catch (error) {
      console.error('Error fetching invitation details:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch invitation details'
      };
    }
  }

  /**
   * Accept invitation and create account (public - no auth required)
   */
  async acceptInvitation(
    token: string,
    password: string,
    username?: string
  ): Promise<{
    success: boolean;
    message?: string;
    token?: string;
    refreshToken?: string;
    user?: {
      id: string;
      email: string;
      username: string;
      fullName: string;
      role: string;
    };
    error?: string;
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/invitation/${token}/accept`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password, username }),
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Failed to accept invitation'
        };
      }

      return data;
    } catch (error) {
      console.error('Error accepting invitation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to accept invitation'
      };
    }
  }
}

export const teamService = new TeamService();
export default teamService;
