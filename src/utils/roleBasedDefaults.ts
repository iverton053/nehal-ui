// ============================================
// ROLE-BASED DASHBOARD DEFAULTS
// Configure dashboard widgets and layouts per user role
// ============================================

/**
 * Dashboard-specific roles for widget and layout configuration.
 * Note: This is distinct from the auth UserRole type in types/roles.ts
 * which is used for permission-based access control.
 */
export type DashboardRole = 'owner' | 'admin' | 'manager' | 'sales-rep' | 'content-creator' | 'analyst' | 'client';

export interface DashboardWidget {
  id: string;
  type: string;
  title: string;
  size: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  position: { row: number; col: number };
  visible: boolean;
  config?: Record<string, any>;
}

export interface DashboardLayout {
  columns: number;
  widgets: DashboardWidget[];
  quickActions: string[];
  primaryMetrics: string[];
  sidebarSections: string[];
}

// Widget definitions
const WIDGETS = {
  dailyFocus: { type: 'daily-focus', title: 'Daily Focus', size: 'md' as const },
  teamActivity: { type: 'team-activity', title: 'Team Activity', size: 'md' as const },
  clientHealth: { type: 'client-health', title: 'Client Health', size: 'sm' as const },
  revenue: { type: 'revenue', title: 'Revenue Overview', size: 'lg' as const },
  tasks: { type: 'tasks', title: 'My Tasks', size: 'md' as const },
  calendar: { type: 'calendar', title: 'Calendar', size: 'md' as const },
  notifications: { type: 'notifications', title: 'Notifications', size: 'sm' as const },
  automations: { type: 'automations', title: 'Automation Status', size: 'md' as const },
  analytics: { type: 'analytics', title: 'Analytics', size: 'lg' as const },
  contentCalendar: { type: 'content-calendar', title: 'Content Calendar', size: 'lg' as const },
  socialMedia: { type: 'social-media', title: 'Social Media', size: 'md' as const },
  emails: { type: 'emails', title: 'Email Campaigns', size: 'md' as const },
  leads: { type: 'leads', title: 'Leads Pipeline', size: 'lg' as const },
  clients: { type: 'clients', title: 'Clients', size: 'md' as const },
  invoices: { type: 'invoices', title: 'Invoices', size: 'sm' as const },
  goals: { type: 'goals', title: 'Goal Progress', size: 'md' as const },
  teamPerformance: { type: 'team-performance', title: 'Team Performance', size: 'lg' as const }
};

// Role-specific dashboard configurations
const roleConfigs: Record<DashboardRole, DashboardLayout> = {
  owner: {
    columns: 4,
    widgets: [
      { ...WIDGETS.dailyFocus, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.revenue, id: 'w2', position: { row: 0, col: 1 }, visible: true },
      { ...WIDGETS.teamPerformance, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.clientHealth, id: 'w4', position: { row: 1, col: 2 }, visible: true },
      { ...WIDGETS.automations, id: 'w5', position: { row: 2, col: 0 }, visible: true },
      { ...WIDGETS.goals, id: 'w6', position: { row: 2, col: 2 }, visible: true }
    ],
    quickActions: ['create-client', 'send-invoice', 'schedule-meeting', 'view-reports'],
    primaryMetrics: ['revenue', 'clients', 'team-productivity', 'client-satisfaction'],
    sidebarSections: ['overview', 'clients', 'team', 'finances', 'reports']
  },

  admin: {
    columns: 4,
    widgets: [
      { ...WIDGETS.dailyFocus, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.teamActivity, id: 'w2', position: { row: 0, col: 1 }, visible: true },
      { ...WIDGETS.automations, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.notifications, id: 'w4', position: { row: 1, col: 2 }, visible: true },
      { ...WIDGETS.analytics, id: 'w5', position: { row: 2, col: 0 }, visible: true }
    ],
    quickActions: ['manage-users', 'configure-automations', 'view-logs', 'system-settings'],
    primaryMetrics: ['system-health', 'active-users', 'automation-runs', 'storage-usage'],
    sidebarSections: ['overview', 'users', 'automations', 'settings', 'logs']
  },

  manager: {
    columns: 3,
    widgets: [
      { ...WIDGETS.dailyFocus, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.teamActivity, id: 'w2', position: { row: 0, col: 1 }, visible: true },
      { ...WIDGETS.clients, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.tasks, id: 'w4', position: { row: 1, col: 1 }, visible: true },
      { ...WIDGETS.goals, id: 'w5', position: { row: 2, col: 0 }, visible: true },
      { ...WIDGETS.calendar, id: 'w6', position: { row: 2, col: 1 }, visible: true }
    ],
    quickActions: ['assign-task', 'schedule-meeting', 'create-report', 'message-team'],
    primaryMetrics: ['team-tasks', 'client-projects', 'deadlines', 'team-capacity'],
    sidebarSections: ['overview', 'team', 'clients', 'projects', 'calendar']
  },

  'sales-rep': {
    columns: 3,
    widgets: [
      { ...WIDGETS.leads, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.tasks, id: 'w2', position: { row: 0, col: 2 }, visible: true },
      { ...WIDGETS.calendar, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.emails, id: 'w4', position: { row: 1, col: 1 }, visible: true },
      { ...WIDGETS.goals, id: 'w5', position: { row: 2, col: 0 }, visible: true }
    ],
    quickActions: ['add-lead', 'send-email', 'schedule-call', 'create-proposal'],
    primaryMetrics: ['leads', 'meetings-scheduled', 'deals-closed', 'quota-progress'],
    sidebarSections: ['pipeline', 'leads', 'contacts', 'calendar', 'emails']
  },

  'content-creator': {
    columns: 3,
    widgets: [
      { ...WIDGETS.contentCalendar, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.tasks, id: 'w2', position: { row: 0, col: 2 }, visible: true },
      { ...WIDGETS.socialMedia, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.analytics, id: 'w4', position: { row: 1, col: 1 }, visible: true }
    ],
    quickActions: ['create-post', 'schedule-content', 'view-analytics', 'upload-media'],
    primaryMetrics: ['posts-scheduled', 'engagement-rate', 'content-approved', 'reach'],
    sidebarSections: ['content-calendar', 'social-media', 'assets', 'analytics']
  },

  analyst: {
    columns: 4,
    widgets: [
      { ...WIDGETS.analytics, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.revenue, id: 'w2', position: { row: 0, col: 2 }, visible: true },
      { ...WIDGETS.clientHealth, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.goals, id: 'w4', position: { row: 1, col: 1 }, visible: true },
      { ...WIDGETS.teamPerformance, id: 'w5', position: { row: 2, col: 0 }, visible: true }
    ],
    quickActions: ['create-report', 'export-data', 'view-trends', 'set-alerts'],
    primaryMetrics: ['kpis', 'trends', 'forecasts', 'anomalies'],
    sidebarSections: ['analytics', 'reports', 'dashboards', 'data-exports']
  },

  client: {
    columns: 2,
    widgets: [
      { ...WIDGETS.tasks, id: 'w1', position: { row: 0, col: 0 }, visible: true },
      { ...WIDGETS.notifications, id: 'w2', position: { row: 0, col: 1 }, visible: true },
      { ...WIDGETS.invoices, id: 'w3', position: { row: 1, col: 0 }, visible: true },
      { ...WIDGETS.calendar, id: 'w4', position: { row: 1, col: 1 }, visible: true }
    ],
    quickActions: ['view-project', 'approve-content', 'view-invoice', 'schedule-meeting'],
    primaryMetrics: ['project-progress', 'pending-approvals', 'upcoming-meetings'],
    sidebarSections: ['projects', 'approvals', 'invoices', 'files', 'messages']
  }
};

/**
 * Get dashboard configuration for a specific role
 */
export function getDashboardConfig(role: DashboardRole): DashboardLayout {
  return roleConfigs[role] || roleConfigs['client'];
}

/**
 * Get visible widgets for a role
 */
export function getVisibleWidgets(role: DashboardRole): DashboardWidget[] {
  const config = getDashboardConfig(role);
  return config.widgets.filter(w => w.visible);
}

/**
 * Get quick actions for a role
 */
export function getQuickActions(role: DashboardRole): string[] {
  return getDashboardConfig(role).quickActions;
}

/**
 * Get primary metrics for a role
 */
export function getPrimaryMetrics(role: DashboardRole): string[] {
  return getDashboardConfig(role).primaryMetrics;
}

/**
 * Get sidebar sections for a role
 */
export function getSidebarSections(role: DashboardRole): string[] {
  return getDashboardConfig(role).sidebarSections;
}

/**
 * Check if a role can access a specific feature
 */
export function canAccessFeature(role: DashboardRole, feature: string): boolean {
  const featurePermissions: Record<string, DashboardRole[]> = {
    'team-management': ['owner', 'admin', 'manager'],
    'billing': ['owner', 'admin'],
    'automations': ['owner', 'admin', 'manager'],
    'analytics': ['owner', 'admin', 'manager', 'analyst'],
    'content-creation': ['owner', 'admin', 'manager', 'content-creator'],
    'client-portal': ['owner', 'admin', 'manager', 'client'],
    'leads': ['owner', 'admin', 'manager', 'sales-rep'],
    'reports': ['owner', 'admin', 'manager', 'analyst']
  };

  return featurePermissions[feature]?.includes(role) ?? false;
}

export default getDashboardConfig;
