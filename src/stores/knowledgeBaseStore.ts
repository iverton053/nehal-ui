import { create } from 'zustand';
import { knowledgeBaseService } from '../services/knowledgeBaseService';
import type {
  KnowledgeArticle,
  KnowledgeFolder,
  KnowledgeBaseFilters,
  KnowledgeBaseState,
  KnowledgeBaseAnalytics,
  ArticleCategory,
  ArticleVisibility,
  ArticleStatus,
  DEFAULT_KNOWLEDGE_BASE_SETTINGS
} from '../types/knowledgeBase';

interface KnowledgeBaseStore extends KnowledgeBaseState {
  // Pagination
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };

  // Analytics
  analytics: KnowledgeBaseAnalytics | null;

  // Tags
  allTags: { tag: string; count: number }[];

  // Actions - Articles
  loadArticles: (filters?: KnowledgeBaseFilters, page?: number) => Promise<void>;
  loadArticle: (idOrSlug: string) => Promise<void>;
  createArticle: (data: {
    title: string;
    content: string;
    excerpt?: string;
    category: ArticleCategory;
    visibility?: ArticleVisibility;
    status?: ArticleStatus;
    tags?: string[];
    clientId?: string;
    folderId?: string;
    relatedArticles?: string[];
    reviewIntervalDays?: number;
    featuredImage?: string;
  }) => Promise<KnowledgeArticle>;
  updateArticle: (id: string, data: Partial<{
    title: string;
    content: string;
    excerpt?: string;
    category: ArticleCategory;
    visibility?: ArticleVisibility;
    status?: ArticleStatus;
    tags?: string[];
    clientId?: string;
    folderId?: string;
    relatedArticles?: string[];
    reviewIntervalDays?: number;
    featuredImage?: string;
    changes?: string;
  }>) => Promise<void>;
  deleteArticle: (id: string, hardDelete?: boolean) => Promise<void>;
  markHelpful: (id: string, helpful: boolean) => Promise<void>;
  addComment: (articleId: string, content: string, parentId?: string) => Promise<void>;
  markReviewed: (id: string) => Promise<void>;

  // Actions - Folders
  loadFolders: () => Promise<void>;
  createFolder: (data: {
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    parentId?: string;
    visibility?: ArticleVisibility;
    order?: number;
  }) => Promise<KnowledgeFolder>;
  updateFolder: (id: string, data: Partial<{
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    parentId?: string;
    visibility?: ArticleVisibility;
    order?: number;
  }>) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;

  // Actions - Search & Filter
  searchArticles: (query: string) => Promise<void>;
  setFilters: (filters: KnowledgeBaseFilters) => void;
  clearFilters: () => void;
  setView: (view: 'grid' | 'list' | 'tree') => void;

  // Actions - Analytics & Data
  loadAnalytics: () => Promise<void>;
  loadTags: () => Promise<void>;
  loadRecentArticles: () => Promise<void>;
  loadPopularArticles: () => Promise<void>;
  loadArticlesNeedingReview: () => Promise<void>;

  // Actions - Editor
  setEditing: (editing: boolean) => void;
  setHasUnsavedChanges: (hasChanges: boolean) => void;
  setCurrentArticle: (article: KnowledgeArticle | undefined) => void;
  setCurrentFolder: (folder: KnowledgeFolder | undefined) => void;

  // Actions - Error handling
  clearError: () => void;
}

export const useKnowledgeBaseStore = create<KnowledgeBaseStore>((set, get) => ({
  // Initial state
  articles: [],
  folders: [],
  currentArticle: undefined,
  currentFolder: undefined,
  filters: {},
  searchResults: [],
  view: 'list',
  isLoading: false,
  isSaving: false,
  error: undefined,
  settings: {
    defaultVisibility: 'team',
    defaultReviewInterval: 90,
    enableComments: true,
    enableVersioning: true,
    enableHelpfulVotes: true,
    requireApprovalForPublish: false,
    autoGenerateTableOfContents: true,
    maxAttachmentSize: 25,
    allowedAttachmentTypes: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'png', 'jpg', 'jpeg', 'gif', 'svg', 'mp4', 'webm']
  },
  isEditing: false,
  hasUnsavedChanges: false,
  recentArticles: [],
  articlesNeedingReview: [],
  popularArticles: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  },
  analytics: null,
  allTags: [],

  // Actions - Articles
  loadArticles: async (filters, page = 1) => {
    set({ isLoading: true, error: undefined });
    try {
      const currentFilters = filters || get().filters;
      const response = await knowledgeBaseService.getArticles(currentFilters, page);
      set({
        articles: response.data,
        pagination: response.pagination,
        filters: currentFilters,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to load articles',
        isLoading: false
      });
    }
  },

  loadArticle: async (idOrSlug) => {
    set({ isLoading: true, error: undefined });
    try {
      const article = await knowledgeBaseService.getArticle(idOrSlug);
      set({
        currentArticle: article,
        isLoading: false
      });
    } catch (error: any) {
      set({
        error: error.message || 'Failed to load article',
        isLoading: false
      });
    }
  },

  createArticle: async (data) => {
    set({ isSaving: true, error: undefined });
    try {
      const article = await knowledgeBaseService.createArticle(data);
      set(state => ({
        articles: [article, ...state.articles],
        currentArticle: article,
        isSaving: false,
        hasUnsavedChanges: false
      }));
      return article;
    } catch (error: any) {
      set({
        error: error.message || 'Failed to create article',
        isSaving: false
      });
      throw error;
    }
  },

  updateArticle: async (id, data) => {
    set({ isSaving: true, error: undefined });
    try {
      const updated = await knowledgeBaseService.updateArticle(id, data);
      set(state => ({
        articles: state.articles.map(a => a.id === id ? updated : a),
        currentArticle: state.currentArticle?.id === id ? updated : state.currentArticle,
        isSaving: false,
        hasUnsavedChanges: false
      }));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to update article',
        isSaving: false
      });
      throw error;
    }
  },

  deleteArticle: async (id, hardDelete = false) => {
    set({ isLoading: true, error: undefined });
    try {
      await knowledgeBaseService.deleteArticle(id, hardDelete);
      set(state => ({
        articles: state.articles.filter(a => a.id !== id),
        currentArticle: state.currentArticle?.id === id ? undefined : state.currentArticle,
        isLoading: false
      }));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to delete article',
        isLoading: false
      });
      throw error;
    }
  },

  markHelpful: async (id, helpful) => {
    try {
      const result = await knowledgeBaseService.markArticleHelpful(id, helpful);
      set(state => ({
        articles: state.articles.map(a =>
          a.id === id ? { ...a, helpfulCount: result.helpfulCount, notHelpfulCount: result.notHelpfulCount } : a
        ),
        currentArticle: state.currentArticle?.id === id
          ? { ...state.currentArticle, helpfulCount: result.helpfulCount, notHelpfulCount: result.notHelpfulCount }
          : state.currentArticle
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to mark article' });
    }
  },

  addComment: async (articleId, content, parentId) => {
    try {
      const comments = await knowledgeBaseService.addComment(articleId, content, parentId);
      set(state => ({
        currentArticle: state.currentArticle?.id === articleId
          ? { ...state.currentArticle, comments }
          : state.currentArticle
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to add comment' });
      throw error;
    }
  },

  markReviewed: async (id) => {
    try {
      const result = await knowledgeBaseService.markArticleReviewed(id);
      set(state => ({
        articles: state.articles.map(a =>
          a.id === id ? { ...a, lastReviewedAt: result.lastReviewedAt, nextReviewDate: result.nextReviewDate, status: 'published' as const } : a
        ),
        currentArticle: state.currentArticle?.id === id
          ? { ...state.currentArticle, lastReviewedAt: result.lastReviewedAt, nextReviewDate: result.nextReviewDate, status: 'published' as const }
          : state.currentArticle,
        articlesNeedingReview: state.articlesNeedingReview.filter(a => a.id !== id)
      }));
    } catch (error: any) {
      set({ error: error.message || 'Failed to mark as reviewed' });
      throw error;
    }
  },

  // Actions - Folders
  loadFolders: async () => {
    try {
      const folders = await knowledgeBaseService.getFolders();
      set({ folders });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load folders' });
    }
  },

  createFolder: async (data) => {
    set({ isSaving: true, error: undefined });
    try {
      const folder = await knowledgeBaseService.createFolder(data);
      set(state => ({
        folders: [...state.folders, folder],
        isSaving: false
      }));
      return folder;
    } catch (error: any) {
      set({
        error: error.message || 'Failed to create folder',
        isSaving: false
      });
      throw error;
    }
  },

  updateFolder: async (id, data) => {
    set({ isSaving: true, error: undefined });
    try {
      const updated = await knowledgeBaseService.updateFolder(id, data);
      set(state => ({
        folders: state.folders.map(f => f.id === id ? updated : f),
        currentFolder: state.currentFolder?.id === id ? updated : state.currentFolder,
        isSaving: false
      }));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to update folder',
        isSaving: false
      });
      throw error;
    }
  },

  deleteFolder: async (id) => {
    set({ isLoading: true, error: undefined });
    try {
      await knowledgeBaseService.deleteFolder(id);
      set(state => ({
        folders: state.folders.filter(f => f.id !== id),
        currentFolder: state.currentFolder?.id === id ? undefined : state.currentFolder,
        isLoading: false
      }));
    } catch (error: any) {
      set({
        error: error.message || 'Failed to delete folder',
        isLoading: false
      });
      throw error;
    }
  },

  // Actions - Search & Filter
  searchArticles: async (query) => {
    if (!query.trim()) {
      set({ searchResults: [] });
      return;
    }
    set({ isLoading: true });
    try {
      const results = await knowledgeBaseService.searchArticles(query);
      set({ searchResults: results, isLoading: false });
    } catch (error: any) {
      set({ searchResults: [], isLoading: false });
    }
  },

  setFilters: (filters) => {
    set({ filters });
    get().loadArticles(filters);
  },

  clearFilters: () => {
    set({ filters: {} });
    get().loadArticles({});
  },

  setView: (view) => {
    set({ view });
  },

  // Actions - Analytics & Data
  loadAnalytics: async () => {
    try {
      const analytics = await knowledgeBaseService.getAnalytics();
      set({ analytics });
    } catch (error: any) {
      set({ error: error.message || 'Failed to load analytics' });
    }
  },

  loadTags: async () => {
    try {
      const tags = await knowledgeBaseService.getTags();
      set({ allTags: tags });
    } catch (error) {
      // Silent fail for tags
    }
  },

  loadRecentArticles: async () => {
    try {
      const articles = await knowledgeBaseService.getRecentArticles();
      set({ recentArticles: articles });
    } catch (error) {
      // Silent fail
    }
  },

  loadPopularArticles: async () => {
    try {
      const articles = await knowledgeBaseService.getPopularArticles();
      set({ popularArticles: articles });
    } catch (error) {
      // Silent fail
    }
  },

  loadArticlesNeedingReview: async () => {
    try {
      const articles = await knowledgeBaseService.getArticlesNeedingReview();
      set({ articlesNeedingReview: articles });
    } catch (error) {
      // Silent fail
    }
  },

  // Actions - Editor
  setEditing: (editing) => {
    set({ isEditing: editing });
  },

  setHasUnsavedChanges: (hasChanges) => {
    set({ hasUnsavedChanges: hasChanges });
  },

  setCurrentArticle: (article) => {
    set({ currentArticle: article, isEditing: false, hasUnsavedChanges: false });
  },

  setCurrentFolder: (folder) => {
    set({ currentFolder: folder });
    if (folder) {
      get().loadArticles({ folderId: folder.id });
    }
  },

  // Actions - Error handling
  clearError: () => {
    set({ error: undefined });
  }
}));

export default useKnowledgeBaseStore;
