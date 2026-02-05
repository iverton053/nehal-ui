export interface Automation {
  id: number;
  name: string;
  status: 'running' | 'completed' | 'paused' | 'scheduled';
  progress: number;
  lastRun: string;
}

export interface SidebarItem {
  id: string;
  label: string;
  icon: string;
  badge?: string | number;
  color?: string;
  quickAccess?: boolean;
  isSubmenu?: boolean;
  subItems?: SidebarItem[];
}

export interface SidebarSection {
  id: string;
  label: string;
  icon?: string;
  items: SidebarItem[];
  isCollapsible?: boolean;
  defaultExpanded?: boolean;
}

export interface ColorClasses {
  purple: string;
  green: string;
  blue: string;
  orange: string;
  cyan?: string;
  violet?: string;
  gray?: string;
  [key: string]: string | undefined;
}

export interface StatusColors {
  running: string;
  completed: string;
  paused: string;
  scheduled: string;
}

export interface ClientData {
  username: string;
  client_name: string;
  company: string;
  active_automations: number;
  success_rate: number;
  completed_today: number;
  time_saved: number;
  available_categories: string[];
  widgets: string[];
}

export const mockAutomations: Automation[] = [];


export interface SidebarSubItem {
  id: string;
  label: string;
  icon: string;
  badge?: string | number;
  description?: string;
}

export interface ExpandedSidebarItem extends SidebarItem {
  subItems?: SidebarSubItem[];
  category?: 'core' | 'business' | 'marketing' | 'tools';
  badge?: string | number;
  color?: string;
  quickAccess?: boolean;
}

export const sidebarSections: SidebarSection[] = [
  // Dashboard - Top-level items (non-collapsible)
  {
    id: 'dashboard',
    label: 'Dashboard',
    items: [
      { id: 'overview', label: 'Overview', icon: 'Home', color: 'purple' },
      { id: 'workflow-hub', label: 'Workflow Hub', icon: 'GitBranch', color: 'purple' }
    ],
    isCollapsible: false
  },
  // Marketing Section - Client-facing services
  {
    id: 'marketing',
    label: 'Marketing',
    icon: 'Megaphone',
    items: [
      { id: 'campaigns', label: 'Ad Campaigns', icon: 'Target', color: 'blue' },
      { id: 'email-marketing', label: 'Email Marketing', icon: 'Mail', color: 'blue' },
      { id: 'cold-email', label: 'Cold Email', icon: 'Send', color: 'blue' },
      { id: 'social-media', label: 'Social Media', icon: 'Hash', color: 'blue' },
      { id: 'seo', label: 'SEO Tools', icon: 'Search', color: 'blue' }
    ],
    isCollapsible: true,
    defaultExpanded: true // Marketing expanded by default
  },
  // Business & CRM - Agency operations
  {
    id: 'business-crm',
    label: 'Business & CRM',
    icon: 'Briefcase',
    items: [
      { id: 'crm', label: 'CRM', icon: 'UserCheck', color: 'green' },
      { id: 'portals', label: 'Client Portals', icon: 'ExternalLink', color: 'green' },
      { id: 'financial', label: 'Financial', icon: 'CreditCard', color: 'green' },
      { id: 'team', label: 'Team Management', icon: 'Users2', color: 'green' }
    ],
    isCollapsible: true,
    defaultExpanded: false
  },
  // Content Studio - All content creation and management
  {
    id: 'content-studio',
    label: 'Content Studio',
    icon: 'Sparkles',
    items: [
      // AI Generators as a submenu
      {
        id: 'ai-generators',
        label: 'AI Generators',
        icon: 'Bot',
        color: 'orange',
        isSubmenu: true,
        subItems: [
          { id: 'ad-copy-generator', label: 'Ad Copy', icon: 'Target', color: 'orange' },
          { id: 'ai-script-generator', label: 'Video Scripts', icon: 'Clapperboard', color: 'orange' },
          { id: 'blog-post-generator', label: 'Blog Posts', icon: 'PenTool', color: 'orange' },
          { id: 'landing-page-copy-generator', label: 'Landing Page Copy', icon: 'Presentation', color: 'orange' },
          { id: 'content-repurposer', label: 'Repurposer', icon: 'RefreshCw', color: 'orange' }
        ]
      },
      // Content management
      { id: 'content-approval', label: 'Content Approval', icon: 'CheckCircle2', badge: '3', color: 'orange' },
      { id: 'file-manager', label: 'File Manager', icon: 'FolderOpen', color: 'orange' },
      { id: 'brand-assets', label: 'Brand Assets', icon: 'Palette', color: 'orange' },
      { id: 'knowledge-base', label: 'Knowledge Base', icon: 'BookOpen', color: 'orange' }
    ],
    isCollapsible: true,
    defaultExpanded: false
  },
  // Insights & Reports - Analytics and data
  {
    id: 'insights',
    label: 'Insights & Reports',
    icon: 'LineChart',
    items: [
      { id: 'analytics', label: 'Analytics', icon: 'BarChart3', color: 'cyan' },
      { id: 'reports', label: 'Reports', icon: 'FileBarChart', color: 'cyan' }
    ],
    isCollapsible: true,
    defaultExpanded: false
  },
  // Workspace - Day-to-day tools
  {
    id: 'workspace',
    label: 'Workspace',
    icon: 'LayoutGrid',
    items: [
      { id: 'tasks', label: 'Task Management', icon: 'ClipboardList', color: 'violet' },
      { id: 'communication', label: 'Communication Hub', icon: 'MessageCircle', color: 'violet' },
      { id: 'integrations', label: 'Integrations', icon: 'Puzzle', color: 'violet' }
    ],
    isCollapsible: true,
    defaultExpanded: false
  },
  // System - Settings and history (non-collapsible, at bottom)
  {
    id: 'system',
    label: 'System',
    items: [
      { id: 'history', label: 'History', icon: 'History', color: 'gray' },
      { id: 'settings', label: 'Settings', icon: 'Settings', color: 'gray' }
    ],
    isCollapsible: false
  }
];

// Keep backward compatibility
export const sidebarItems: SidebarItem[] = sidebarSections.flatMap(section => section.items);

export const quickAccessItems = sidebarItems.filter(item => item.quickAccess);

// Mobile-allowed sections (Option 3: Communication Hub + Tasks + Settings)
// These are the only sections accessible on mobile devices
export const mobileAllowedSections = ['communication', 'tasks', 'settings'] as const;
export type MobileAllowedSection = typeof mobileAllowedSections[number];

// Helper to check if a section is allowed on mobile
export const isSectionAllowedOnMobile = (sectionId: string): boolean => {
  return mobileAllowedSections.includes(sectionId as MobileAllowedSection);
};

// Mobile-filtered sidebar sections
export const getMobileSidebarSections = (): SidebarSection[] => {
  return [
    {
      id: 'mobile-workspace',
      label: 'Mobile',
      items: [
        { id: 'communication', label: 'Communication Hub', icon: 'MessageCircle', color: 'violet' },
        { id: 'tasks', label: 'Tasks', icon: 'ClipboardList', color: 'violet' },
        { id: 'settings', label: 'Settings', icon: 'Settings', color: 'gray' }
      ],
      isCollapsible: false
    }
  ];
};

// Communication Hub specific exports
export interface CommunicationStats {
  unreadMessages: number;
  upcomingMeetings: number;
  pendingCheckIns: number;
  responseRate: number;
}

export const mockCommunicationStats: CommunicationStats = {
  unreadMessages: 0,
  upcomingMeetings: 0,
  pendingCheckIns: 0,
  responseRate: 0
};

export const colorClasses: Record<string, string> = {
  purple: 'bg-purple-600/20 border-purple-500/30 text-purple-400',
  green: 'bg-green-600/20 border-green-500/30 text-green-400',
  blue: 'bg-blue-600/20 border-blue-500/30 text-blue-400',
  orange: 'bg-orange-600/20 border-orange-500/30 text-orange-400',
  cyan: 'bg-cyan-600/20 border-cyan-500/30 text-cyan-400',
  violet: 'bg-violet-600/20 border-violet-500/30 text-violet-400',
  gray: 'bg-gray-600/20 border-gray-500/30 text-gray-400'
};

export const statusColors: StatusColors = {
  running: 'text-green-400',
  completed: 'text-blue-400', 
  paused: 'text-yellow-400',
  scheduled: 'text-gray-400'
};

export const defaultClientData: ClientData = {
  username: '',
  client_name: '',
  company: '',
  active_automations: 0,
  success_rate: 0,
  completed_today: 0,
  time_saved: 0,
  available_categories: [],
  widgets: []
};