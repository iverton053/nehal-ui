import axios from 'axios';
import { customAuthService } from './customAuth';
import type {
  KnowledgeArticle,
  KnowledgeFolder,
  KnowledgeBaseFilters,
  KnowledgeBaseAnalytics,
  ArticleComment
} from '../types/knowledgeBase';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

// Create axios instance with auth interceptor
const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/knowledge-base`
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface ArticleCreateData {
  title: string;
  content: string;
  excerpt?: string;
  category: KnowledgeArticle['category'];
  visibility?: KnowledgeArticle['visibility'];
  status?: KnowledgeArticle['status'];
  tags?: string[];
  clientId?: string;
  folderId?: string;
  relatedArticles?: string[];
  reviewIntervalDays?: number;
  featuredImage?: string;
  sections?: KnowledgeArticle['sections'];
}

interface ArticleUpdateData extends Partial<ArticleCreateData> {
  changes?: string; // Description of changes for versioning
}

class KnowledgeBaseService {
  // ================ ARTICLES ================

  async getArticles(
    filters?: KnowledgeBaseFilters,
    page = 1,
    limit = 20,
    sortBy = 'updatedAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedResponse<KnowledgeArticle>> {
    try {
      const params: any = { page, limit, sortBy, sortOrder };

      if (filters) {
        if (filters.category?.length) params.category = filters.category;
        if (filters.visibility?.length) params.visibility = filters.visibility;
        if (filters.status?.length) params.status = filters.status;
        if (filters.tags?.length) params.tags = filters.tags;
        if (filters.clientId) params.clientId = filters.clientId;
        if (filters.folderId) params.folderId = filters.folderId;
        if (filters.searchQuery) params.search = filters.searchQuery;
        if (filters.needsReview) params.needsReview = 'true';
      }

      const response = await apiClient.get('/articles', { params });

      if (response.data.success) {
        return {
          data: response.data.data.articles,
          pagination: response.data.data.pagination
        };
      }

      throw new Error(response.data.error || 'Failed to fetch articles');
    } catch (error: any) {
      console.error('Error fetching articles:', error);
      throw error;
    }
  }

  async getArticle(idOrSlug: string, incrementView = true): Promise<KnowledgeArticle> {
    try {
      const response = await apiClient.get(`/articles/${idOrSlug}`, {
        params: { incrementView }
      });

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Article not found');
    } catch (error: any) {
      console.error('Error fetching article:', error);
      throw error;
    }
  }

  async createArticle(data: ArticleCreateData): Promise<KnowledgeArticle> {
    try {
      const response = await apiClient.post('/articles', data);

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create article');
    } catch (error: any) {
      console.error('Error creating article:', error);
      throw error;
    }
  }

  async updateArticle(id: string, data: ArticleUpdateData): Promise<KnowledgeArticle> {
    try {
      const response = await apiClient.put(`/articles/${id}`, data);

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update article');
    } catch (error: any) {
      console.error('Error updating article:', error);
      throw error;
    }
  }

  async deleteArticle(id: string, hardDelete = false): Promise<void> {
    try {
      const response = await apiClient.delete(`/articles/${id}`, {
        params: { hard: hardDelete }
      });

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete article');
      }
    } catch (error: any) {
      console.error('Error deleting article:', error);
      throw error;
    }
  }

  async markArticleHelpful(id: string, helpful: boolean): Promise<{ helpfulCount: number; notHelpfulCount: number }> {
    try {
      const response = await apiClient.post(`/articles/${id}/helpful`, { helpful });

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to mark article');
    } catch (error: any) {
      console.error('Error marking article helpful:', error);
      throw error;
    }
  }

  async addComment(articleId: string, content: string, parentId?: string): Promise<ArticleComment[]> {
    try {
      const response = await apiClient.post(`/articles/${articleId}/comments`, {
        content,
        parentId
      });

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to add comment');
    } catch (error: any) {
      console.error('Error adding comment:', error);
      throw error;
    }
  }

  async markArticleReviewed(id: string): Promise<{ lastReviewedAt: Date; nextReviewDate: Date }> {
    try {
      const response = await apiClient.post(`/articles/${id}/review`);

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to mark as reviewed');
    } catch (error: any) {
      console.error('Error marking article reviewed:', error);
      throw error;
    }
  }

  // ================ FOLDERS ================

  async getFolders(): Promise<KnowledgeFolder[]> {
    try {
      const response = await apiClient.get('/folders');

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch folders');
    } catch (error: any) {
      console.error('Error fetching folders:', error);
      throw error;
    }
  }

  async createFolder(data: {
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    parentId?: string;
    visibility?: KnowledgeFolder['visibility'];
    order?: number;
  }): Promise<KnowledgeFolder> {
    try {
      const response = await apiClient.post('/folders', data);

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to create folder');
    } catch (error: any) {
      console.error('Error creating folder:', error);
      throw error;
    }
  }

  async updateFolder(id: string, data: Partial<{
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    parentId?: string;
    visibility?: KnowledgeFolder['visibility'];
    order?: number;
  }>): Promise<KnowledgeFolder> {
    try {
      const response = await apiClient.put(`/folders/${id}`, data);

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to update folder');
    } catch (error: any) {
      console.error('Error updating folder:', error);
      throw error;
    }
  }

  async deleteFolder(id: string): Promise<void> {
    try {
      const response = await apiClient.delete(`/folders/${id}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete folder');
      }
    } catch (error: any) {
      console.error('Error deleting folder:', error);
      throw error;
    }
  }

  // ================ SEARCH & ANALYTICS ================

  async searchArticles(query: string, limit = 10): Promise<KnowledgeArticle[]> {
    try {
      const response = await apiClient.get('/search', {
        params: { q: query, limit }
      });

      if (response.data.success) {
        return response.data.data;
      }

      return [];
    } catch (error: any) {
      console.error('Error searching articles:', error);
      return [];
    }
  }

  async getTags(): Promise<{ tag: string; count: number }[]> {
    try {
      const response = await apiClient.get('/tags');

      if (response.data.success) {
        return response.data.data;
      }

      return [];
    } catch (error: any) {
      console.error('Error fetching tags:', error);
      return [];
    }
  }

  async getAnalytics(): Promise<KnowledgeBaseAnalytics> {
    try {
      const response = await apiClient.get('/analytics');

      if (response.data.success) {
        return response.data.data;
      }

      throw new Error(response.data.error || 'Failed to fetch analytics');
    } catch (error: any) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  }

  // ================ RECENT & POPULAR ================

  async getRecentArticles(limit = 5): Promise<KnowledgeArticle[]> {
    try {
      const response = await this.getArticles(
        { status: ['published'] as any },
        1,
        limit,
        'updatedAt',
        'desc'
      );
      return response.data;
    } catch (error) {
      return [];
    }
  }

  async getPopularArticles(limit = 5): Promise<KnowledgeArticle[]> {
    try {
      const response = await this.getArticles(
        { status: ['published'] as any },
        1,
        limit,
        'viewCount',
        'desc'
      );
      return response.data;
    } catch (error) {
      return [];
    }
  }

  async getArticlesNeedingReview(limit = 10): Promise<KnowledgeArticle[]> {
    try {
      const response = await this.getArticles(
        { needsReview: true } as any,
        1,
        limit,
        'nextReviewDate',
        'asc'
      );
      return response.data;
    } catch (error) {
      return [];
    }
  }
}

export const knowledgeBaseService = new KnowledgeBaseService();
export default knowledgeBaseService;
