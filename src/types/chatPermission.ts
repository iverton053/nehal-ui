/**
 * Chat Permission Types
 *
 * Defines types for the chat permission system that controls
 * which team members can communicate with which clients.
 *
 * Key concepts:
 * - Team-to-Team: Always allowed (no permissions needed)
 * - Team-to-Client: Requires explicit permission
 * - New clients default to requiring permission
 */

// Rule types for bulk permission management
export type ChatPermissionRuleType =
  | 'allow_all'           // All team members can chat with all clients
  | 'allow_by_role'       // Members of specific roles can chat with all clients
  | 'restrict_individual' // Permissions must be granted individually
  | 'deny_all';           // No team members can chat with clients (except admin)

// Team member roles for permission rules
export type TeamMemberRole = 'owner' | 'admin' | 'manager' | 'member' | 'viewer';

/**
 * Individual permission grant
 * Links a specific team member to a specific client
 */
export interface ChatPermission {
  id: string;
  teamMemberId: string;
  teamMemberName?: string;
  teamMemberEmail?: string;
  clientId: string;
  clientName?: string;
  clientEmail?: string;
  clientCompany?: string;
  grantedBy: string;          // User ID who granted this permission
  grantedByName?: string;
  grantedAt: Date;
  revokedAt?: Date;           // If set, permission has been revoked
  revokedBy?: string;
  revokedByName?: string;
  // For audit trail
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Bulk permission rule
 * Applies permissions to groups of users/clients
 */
export interface ChatPermissionRule {
  id: string;
  ruleType: ChatPermissionRuleType;
  // For role-based rules
  teamMemberRoles?: TeamMemberRole[];  // Roles that this rule applies to
  // For specific client rules
  clientIds?: string[];                 // Specific clients this rule applies to
  // Metadata
  name: string;                         // Human-readable name for the rule
  description?: string;
  isActive: boolean;
  priority: number;                     // Higher priority rules are evaluated first
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Permission check result
 */
export interface PermissionCheckResult {
  allowed: boolean;
  reason: 'admin_override' | 'global_rule' | 'role_rule' | 'individual_permission' | 'default_deny' | 'team_member';
  ruleId?: string;                      // ID of the rule that granted/denied access
  permissionId?: string;                // ID of individual permission if applicable
}

/**
 * Contact with permission status for UI display
 */
export interface ContactWithPermission {
  id: string;
  name: string;
  email: string;
  role: 'team' | 'client';
  department?: string;
  company?: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: Date;
  source: 'team' | 'crm';
  // Permission status
  canChat: boolean;
  permissionSource?: PermissionCheckResult['reason'];
  isPending?: boolean;                  // True if new contact without permissions configured
}

/**
 * Permission grant request
 */
export interface GrantPermissionRequest {
  teamMemberId: string;
  clientId: string;
  notes?: string;
}

/**
 * Bulk permission grant request
 */
export interface BulkGrantPermissionRequest {
  teamMemberIds: string[];
  clientIds: string[];
  notes?: string;
}

/**
 * Permission rule update request
 */
export interface UpdateRuleRequest {
  ruleType: ChatPermissionRuleType;
  teamMemberRoles?: TeamMemberRole[];
  clientIds?: string[];
  name?: string;
  description?: string;
  isActive?: boolean;
  priority?: number;
}

/**
 * Permission statistics for dashboard
 */
export interface PermissionStats {
  totalPermissions: number;
  activePermissions: number;
  revokedPermissions: number;
  pendingClients: number;              // Clients without any permissions configured
  totalClients: number;
  totalTeamMembers: number;
  rulesSummary: {
    ruleType: ChatPermissionRuleType;
    count: number;
  }[];
}

/**
 * Chat Permission API Response types
 */
export interface ChatPermissionListResponse {
  success: boolean;
  data: ChatPermission[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
  error?: string;
}

export interface ChatPermissionRulesResponse {
  success: boolean;
  data: ChatPermissionRule[];
  error?: string;
}

export interface ChatPermissionCheckResponse {
  success: boolean;
  data: PermissionCheckResult;
  error?: string;
}

export interface PermissionStatsResponse {
  success: boolean;
  data: PermissionStats;
  error?: string;
}
