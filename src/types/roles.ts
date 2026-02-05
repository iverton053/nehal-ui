/**
 * Centralized Role and Permission Type Definitions
 *
 * This file provides a single source of truth for all role-related types.
 * Import from here instead of defining roles in multiple places.
 */

/**
 * Base user roles for dashboard access control
 * These are the primary roles used throughout the application
 */
export type UserRole = 'admin' | 'manager' | 'user' | 'viewer';

/**
 * Extended roles for specific features (e.g., brand asset management)
 */
export type ExtendedUserRole =
  | 'super_admin'     // Full system access
  | 'org_admin'       // Organization admin
  | 'brand_manager'   // Can manage brand assets and guidelines
  | 'designer'        // Can upload and edit assets
  | 'viewer'          // Read-only access
  | 'external';       // External collaborator with limited access

/**
 * Combined role type for systems that support both base and extended roles
 */
export type AnyUserRole = UserRole | ExtendedUserRole;

/**
 * Role hierarchy levels (higher number = more permissions)
 */
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  viewer: 1,
  user: 2,
  manager: 3,
  admin: 4,
};

/**
 * Extended role hierarchy
 */
export const EXTENDED_ROLE_HIERARCHY: Record<ExtendedUserRole, number> = {
  external: 1,
  viewer: 2,
  designer: 3,
  brand_manager: 4,
  org_admin: 5,
  super_admin: 6,
};

/**
 * Permission action types
 */
export type PermissionAction = 'create' | 'read' | 'update' | 'delete' | 'manage' | 'export' | 'import';

/**
 * Resource types that can have permissions
 */
export type PermissionResource =
  | 'dashboard'
  | 'widgets'
  | 'reports'
  | 'users'
  | 'teams'
  | 'clients'
  | 'campaigns'
  | 'content'
  | 'settings'
  | 'system'
  | 'company'
  | 'profile'
  | 'notifications'
  | 'application'
  | 'backup'
  | 'assets'
  | 'brand'
  | 'analytics'
  | 'billing';

/**
 * Permission definition
 */
export interface Permission {
  resource: PermissionResource;
  action: PermissionAction;
}

/**
 * Detailed permission with metadata
 */
export interface DetailedPermission {
  id: string;
  name: string;
  resource: PermissionResource;
  action: PermissionAction;
  description: string;
}

/**
 * Role definition with permissions
 */
export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  color?: string;
}

/**
 * User-to-role assignment (tracks who assigned what role to whom)
 */
export interface UserRoleAssignment {
  userId: string;
  roleId: string;
  assignedAt: Date;
  assignedBy: string;
}

/**
 * Role-based permissions mapping
 */
export interface RolePermissions {
  role: UserRole;
  permissions: Permission[];
}

/**
 * Default permissions for each base role
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  viewer: [
    { resource: 'dashboard', action: 'read' },
    { resource: 'widgets', action: 'read' },
    { resource: 'reports', action: 'read' },
  ],
  user: [
    { resource: 'dashboard', action: 'read' },
    { resource: 'dashboard', action: 'update' },
    { resource: 'widgets', action: 'read' },
    { resource: 'widgets', action: 'update' },
    { resource: 'reports', action: 'read' },
    { resource: 'profile', action: 'update' },
    { resource: 'notifications', action: 'update' },
  ],
  manager: [
    { resource: 'dashboard', action: 'read' },
    { resource: 'dashboard', action: 'update' },
    { resource: 'widgets', action: 'read' },
    { resource: 'widgets', action: 'update' },
    { resource: 'widgets', action: 'manage' },
    { resource: 'reports', action: 'read' },
    { resource: 'reports', action: 'update' },
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'update' },
    { resource: 'profile', action: 'update' },
    { resource: 'notifications', action: 'update' },
    { resource: 'application', action: 'update' },
  ],
  admin: [
    { resource: 'dashboard', action: 'read' },
    { resource: 'dashboard', action: 'update' },
    { resource: 'dashboard', action: 'manage' },
    { resource: 'widgets', action: 'read' },
    { resource: 'widgets', action: 'update' },
    { resource: 'widgets', action: 'manage' },
    { resource: 'reports', action: 'read' },
    { resource: 'reports', action: 'update' },
    { resource: 'reports', action: 'manage' },
    { resource: 'users', action: 'read' },
    { resource: 'users', action: 'update' },
    { resource: 'users', action: 'manage' },
    { resource: 'system', action: 'read' },
    { resource: 'system', action: 'update' },
    { resource: 'system', action: 'manage' },
    { resource: 'company', action: 'read' },
    { resource: 'company', action: 'update' },
    { resource: 'company', action: 'manage' },
    { resource: 'profile', action: 'update' },
    { resource: 'notifications', action: 'update' },
    { resource: 'application', action: 'update' },
    { resource: 'backup', action: 'read' },
    { resource: 'backup', action: 'update' },
    { resource: 'backup', action: 'manage' },
  ],
};

/**
 * Check if a role has at least the given level of access
 */
export function hasRoleLevel(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(
  role: UserRole,
  resource: PermissionResource,
  action: PermissionAction
): boolean {
  const permissions = DEFAULT_ROLE_PERMISSIONS[role];
  return permissions.some(p => p.resource === resource && p.action === action);
}

/**
 * Validate if a string is a valid UserRole
 */
export function isValidRole(role: string): role is UserRole {
  return ['admin', 'manager', 'user', 'viewer'].includes(role);
}

/**
 * Validate if a string is a valid ExtendedUserRole
 */
export function isValidExtendedRole(role: string): role is ExtendedUserRole {
  return ['super_admin', 'org_admin', 'brand_manager', 'designer', 'viewer', 'external'].includes(role);
}
