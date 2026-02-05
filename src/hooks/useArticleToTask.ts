/**
 * useArticleToTask Hook
 *
 * Links knowledge base articles to tasks as reference resources.
 * Articles are stored directly on the Task document in MongoDB.
 *
 * Bridges Knowledge Base and Task Management sections.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { KnowledgeArticle } from '../types/knowledgeBase';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface TaskForLinking {
  _id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  linkedArticles?: ArticleLink[];
  projectId?: {
    _id: string;
    name: string;
  };
  clientId?: {
    _id: string;
    client_name: string;
  };
}

export interface ArticleLink {
  articleId: string;
  articleTitle: string;
  articleCategory: string;
  linkedAt: string;
  linkedBy: string;
  linkedByName: string;
}

export interface LinkArticleOptions {
  article: KnowledgeArticle;
  taskId: string;
  taskTitle: string;
}

export interface LinkArticleResult {
  success: boolean;
  error?: string;
}

export const useArticleToTask = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [linking, setLinking] = useState(false);

  /**
   * Get tasks that can be linked to
   */
  const getTasks = useCallback(async (): Promise<TaskForLinking[]> => {
    try {
      const token = getAuthToken();

      const response = await fetch('/api/tasks', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      const tasks = data.data || data.tasks || data || [];

      // Filter to only non-completed tasks
      return tasks
        .filter((t: any) => t.status !== 'done' && t.status !== 'completed')
        .map((t: any) => ({
          _id: t._id || t.id,
          title: t.title || t.name,
          description: t.description,
          status: t.status,
          priority: t.priority,
          linkedArticles: t.linkedArticles || [],
          projectId: t.projectId,
          clientId: t.clientId,
        }));
    } catch (error) {
      console.error('Error fetching tasks:', error);
      return [];
    }
  }, []);

  /**
   * Get article links for a specific task
   */
  const getArticleLinks = useCallback(async (taskId: string): Promise<ArticleLink[]> => {
    try {
      const token = getAuthToken();

      const response = await fetch(`/api/tasks/${taskId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return [];
      }

      const data = await response.json();
      const task = data.data || data.task || data;
      return task.linkedArticles || [];
    } catch (error) {
      console.error('Error getting article links:', error);
      return [];
    }
  }, []);

  /**
   * Link article to task
   */
  const linkArticleToTask = useCallback(
    async (options: LinkArticleOptions): Promise<LinkArticleResult> => {
      setLinking(true);

      try {
        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        const token = getAuthToken();

        // Update task via API to add linked article
        const response = await fetch(`/api/tasks/${options.taskId}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            linkedArticles: [{
              articleId: options.article.id,
              articleTitle: options.article.title,
              articleCategory: options.article.category,
              linkedByName: userName,
            }],
            addLinkedArticle: true,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to link article');
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Link2',
          message: `Article linked to task`,
          details: `${userName} linked "${options.article.title}" to "${options.taskTitle}"`,
          sectionId: 'tasks',
        });

        return { success: true };
      } catch (error: any) {
        console.error('Error linking article:', error);
        return {
          success: false,
          error: error.message || 'Failed to link article',
        };
      } finally {
        setLinking(false);
      }
    },
    [authUser, addActivity]
  );

  /**
   * Unlink article from task
   */
  const unlinkArticleFromTask = useCallback(
    async (taskId: string, articleId: string): Promise<LinkArticleResult> => {
      try {
        const token = getAuthToken();

        const response = await fetch(`/api/tasks/${taskId}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            removeLinkedArticle: articleId,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error || 'Failed to unlink article');
        }

        return { success: true };
      } catch (error: any) {
        console.error('Error unlinking article:', error);
        return {
          success: false,
          error: error.message || 'Failed to unlink article',
        };
      }
    },
    []
  );

  /**
   * Check if article is linked to task
   */
  const isLinked = useCallback(
    async (taskId: string, articleId: string): Promise<boolean> => {
      const links = await getArticleLinks(taskId);
      return links.some((l) => l.articleId === articleId);
    },
    [getArticleLinks]
  );

  /**
   * Check if can link articles
   */
  const canLink = useCallback((): boolean => {
    return !!authUser;
  }, [authUser]);

  /**
   * Get all tasks that have a specific article linked
   */
  const getTasksWithArticle = useCallback(
    async (articleId: string): Promise<TaskForLinking[]> => {
      const tasks = await getTasks();
      return tasks.filter((task) =>
        task.linkedArticles?.some((link) => link.articleId === articleId)
      );
    },
    [getTasks]
  );

  return {
    // State
    linking,

    // Actions
    linkArticleToTask,
    unlinkArticleFromTask,
    getTasks,
    getArticleLinks,
    getTasksWithArticle,

    // Checks
    isLinked,
    canLink,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useArticleToTask;
