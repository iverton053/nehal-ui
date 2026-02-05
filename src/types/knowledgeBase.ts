// Knowledge Base Types for Agency SOPs, Playbooks, and Documentation

export type ArticleCategory = 'sop' | 'playbook' | 'guide' | 'template' | 'reference' | 'onboarding' | 'troubleshooting';

export type ArticleVisibility = 'team' | 'client' | 'private' | 'public';

export type ArticleStatus = 'draft' | 'published' | 'archived' | 'needs_review';

export interface ArticleSection {
  id: string;
  title: string;
  content: string;
  order: number;
}

export interface ArticleVersion {
  version: number;
  changes: string;
  updatedBy: string;
  updatedByName?: string;
  updatedAt: Date;
  content?: string; // Full content at this version for rollback
}

export interface ArticleAttachment {
  id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  uploadedBy: string;
  uploadedAt: Date;
}

export interface ArticleComment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: Date;
  updatedAt?: Date;
  isResolved?: boolean;
  parentId?: string; // For threaded comments
}

export interface KnowledgeArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string; // Short description
  content: string; // Rich text/markdown content
  sections?: ArticleSection[]; // Optional structured sections

  // Categorization
  category: ArticleCategory;
  tags: string[];

  // Access Control
  visibility: ArticleVisibility;
  clientId?: string; // For client-specific docs
  clientName?: string;
  teamId?: string;

  // Status & Review
  status: ArticleStatus;
  lastReviewedAt?: Date;
  lastReviewedBy?: string;
  nextReviewDate?: Date;
  reviewIntervalDays: number; // SOP freshness reminder (default 90 days)

  // Relationships
  relatedArticles: string[]; // Article IDs
  parentArticleId?: string; // For sub-articles
  childArticles?: string[];

  // Media & Attachments
  featuredImage?: string;
  attachments: ArticleAttachment[];

  // Collaboration
  contributors: string[]; // User IDs
  contributorNames?: string[];
  comments: ArticleComment[];

  // Versioning
  version: number;
  changelog: ArticleVersion[];

  // Metrics
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  createdByName?: string;
  lastEditedBy?: string;
  lastEditedByName?: string;

  // Search
  searchableContent?: string; // Stripped text for full-text search

  // Table of Contents (auto-generated from headers)
  tableOfContents?: {
    id: string;
    title: string;
    level: number;
  }[];
}

export interface KnowledgeFolder {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  parentId?: string;
  order: number;
  articleCount: number;
  visibility: ArticleVisibility;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
}

export interface KnowledgeBaseFilters {
  category?: ArticleCategory[];
  visibility?: ArticleVisibility[];
  status?: ArticleStatus[];
  tags?: string[];
  clientId?: string;
  folderId?: string;
  createdBy?: string;
  needsReview?: boolean;
  dateRange?: {
    start: Date;
    end: Date;
  };
  searchQuery?: string;
}

export interface KnowledgeBaseSettings {
  defaultVisibility: ArticleVisibility;
  defaultReviewInterval: number; // days
  enableComments: boolean;
  enableVersioning: boolean;
  enableHelpfulVotes: boolean;
  requireApprovalForPublish: boolean;
  autoGenerateTableOfContents: boolean;
  maxAttachmentSize: number; // MB
  allowedAttachmentTypes: string[];
}

export interface KnowledgeBaseState {
  articles: KnowledgeArticle[];
  folders: KnowledgeFolder[];
  currentArticle?: KnowledgeArticle;
  currentFolder?: KnowledgeFolder;

  filters: KnowledgeBaseFilters;
  searchResults: KnowledgeArticle[];

  view: 'grid' | 'list' | 'tree';
  isLoading: boolean;
  isSaving: boolean;
  error?: string;

  settings: KnowledgeBaseSettings;

  // Editor state
  isEditing: boolean;
  hasUnsavedChanges: boolean;

  // Recently accessed
  recentArticles: KnowledgeArticle[];

  // Needs review
  articlesNeedingReview: KnowledgeArticle[];

  // Popular articles
  popularArticles: KnowledgeArticle[];
}

export interface KnowledgeBaseAnalytics {
  totalArticles: number;
  articlesByCategory: Record<ArticleCategory, number>;
  articlesByStatus: Record<ArticleStatus, number>;
  articlesByVisibility: Record<ArticleVisibility, number>;

  totalViews: number;
  totalContributors: number;

  mostViewedArticles: Array<{
    id: string;
    title: string;
    viewCount: number;
  }>;

  mostHelpfulArticles: Array<{
    id: string;
    title: string;
    helpfulCount: number;
    helpfulPercentage: number;
  }>;

  articlesNeedingReview: number;
  articlesUpdatedThisMonth: number;

  topContributors: Array<{
    userId: string;
    userName: string;
    articleCount: number;
    editCount: number;
  }>;

  tagCloud: Array<{
    tag: string;
    count: number;
  }>;

  activityTimeline: Array<{
    date: string;
    created: number;
    updated: number;
    viewed: number;
  }>;
}

// Category metadata
export const CATEGORY_INFO: Record<ArticleCategory, { label: string; icon: string; color: string; description: string }> = {
  sop: {
    label: 'Standard Operating Procedure',
    icon: 'ClipboardList',
    color: '#3B82F6', // Blue
    description: 'Step-by-step procedures for routine operations'
  },
  playbook: {
    label: 'Playbook',
    icon: 'BookOpen',
    color: '#8B5CF6', // Purple
    description: 'Strategic guides for handling specific scenarios'
  },
  guide: {
    label: 'Guide',
    icon: 'Map',
    color: '#10B981', // Green
    description: 'How-to guides and tutorials'
  },
  template: {
    label: 'Template',
    icon: 'FileText',
    color: '#F59E0B', // Yellow
    description: 'Reusable document templates'
  },
  reference: {
    label: 'Reference',
    icon: 'Library',
    color: '#6366F1', // Indigo
    description: 'Quick reference materials and cheat sheets'
  },
  onboarding: {
    label: 'Onboarding',
    icon: 'UserPlus',
    color: '#EC4899', // Pink
    description: 'New team member and client onboarding materials'
  },
  troubleshooting: {
    label: 'Troubleshooting',
    icon: 'Wrench',
    color: '#EF4444', // Red
    description: 'Problem-solving guides and FAQs'
  }
};

// Status metadata
export const STATUS_INFO: Record<ArticleStatus, { label: string; color: string }> = {
  draft: { label: 'Draft', color: '#6B7280' },
  published: { label: 'Published', color: '#10B981' },
  archived: { label: 'Archived', color: '#9CA3AF' },
  needs_review: { label: 'Needs Review', color: '#F59E0B' }
};

// Visibility metadata
export const VISIBILITY_INFO: Record<ArticleVisibility, { label: string; icon: string; description: string }> = {
  private: { label: 'Private', icon: 'Lock', description: 'Only visible to you' },
  team: { label: 'Team', icon: 'Users', description: 'Visible to all team members' },
  client: { label: 'Client', icon: 'Building', description: 'Visible to specific client' },
  public: { label: 'Public', icon: 'Globe', description: 'Visible to everyone' }
};

// Default settings
export const DEFAULT_KNOWLEDGE_BASE_SETTINGS: KnowledgeBaseSettings = {
  defaultVisibility: 'team',
  defaultReviewInterval: 90,
  enableComments: true,
  enableVersioning: true,
  enableHelpfulVotes: true,
  requireApprovalForPublish: false,
  autoGenerateTableOfContents: true,
  maxAttachmentSize: 25, // MB
  allowedAttachmentTypes: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'mp4', 'webm']
};
