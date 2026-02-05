/**
 * useArticleShare Hook
 *
 * Shares knowledge base articles to Communication Hub chat.
 * Bridges Knowledge Base and Communication Hub sections.
 * Uses communicationStore for Supabase-based messaging.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { useCommunicationStore } from '../stores/communicationStore';
import { KnowledgeArticle } from '../types/knowledgeBase';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface ArticleShareMessage {
  type: 'article-share';
  articleId: string;
  articleTitle: string;
  articleExcerpt: string;
  articleCategory: string;
  articleUrl?: string;
  sharedBy: string;
  sharedByName: string;
  sharedAt: string;
}

export interface ShareArticleOptions {
  article: KnowledgeArticle;
  recipientType: 'user' | 'channel' | 'team';
  recipientId: string;
  recipientName: string;
  message?: string;
}

export interface ShareArticleResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface ChatRecipient {
  id: string;
  name: string;
  type: 'user' | 'channel' | 'team';
  avatar?: string;
  isOnline?: boolean;
}

export const useArticleShare = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  // Use communication store for Supabase-based messaging
  const conversations = useCommunicationStore((state) => state.conversations);
  const sendMessage = useCommunicationStore((state) => state.sendMessage);

  const [sharing, setSharing] = useState(false);
  const [recentRecipients, setRecentRecipients] = useState<ChatRecipient[]>([]);

  /**
   * Get available chat recipients from store and API
   */
  const getRecipients = useCallback(async (): Promise<ChatRecipient[]> => {
    try {
      const token = getAuthToken();

      // Fetch team members from correct endpoint
      let users: ChatRecipient[] = [];
      try {
        const usersResponse = await fetch('/api/teams', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (usersResponse.ok) {
          const teamsData = await usersResponse.json();
          const teams = teamsData.data || teamsData.teams || teamsData || [];

          // Extract members from teams
          teams.forEach((team: any) => {
            const members = team.members || [];
            members.forEach((member: any) => {
              const user = member.user || member;
              if (user && !users.find(u => u.id === (user._id || user.id))) {
                users.push({
                  id: user._id || user.id,
                  name: user.firstName && user.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user.name || user.email || 'Unknown',
                  type: 'user' as const,
                  avatar: user.avatar || user.profileImage,
                  isOnline: user.isOnline || user.status === 'online',
                });
              }
            });
          });
        }
      } catch (err) {
        console.log('Could not fetch team members');
      }

      // Get channels from communication store conversations
      const channels: ChatRecipient[] = conversations
        .filter(conv => conv.type === 'channel')
        .map(conv => ({
          id: conv.id,
          name: conv.name,
          type: 'channel' as const,
        }));

      // Also get direct message conversations as potential recipients
      const directRecipients: ChatRecipient[] = conversations
        .filter(conv => conv.type === 'direct')
        .map(conv => ({
          id: conv.id,
          name: conv.name,
          type: 'user' as const,
          avatar: conv.avatar,
          isOnline: conv.status === 'online',
        }));

      // Combine all recipients, removing duplicates by id
      const allRecipients = [...users, ...channels, ...directRecipients];
      const uniqueRecipients = allRecipients.reduce((acc, curr) => {
        if (!acc.find(r => r.id === curr.id)) {
          acc.push(curr);
        }
        return acc;
      }, [] as ChatRecipient[]);

      return uniqueRecipients;
    } catch (error) {
      console.error('Error fetching recipients:', error);
      return [];
    }
  }, [conversations]);

  /**
   * Share article to chat using communicationStore
   */
  const shareArticle = useCallback(
    async (options: ShareArticleOptions): Promise<ShareArticleResult> => {
      setSharing(true);

      try {
        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';
        const userAvatar = authUser?.avatar || authUser?.profile_image;

        // Build message text with article info
        const messageText = options.message
          ? `${options.message}\n\n📄 **${options.article.title}**\n${options.article.excerpt}`
          : `📄 **${options.article.title}**\n${options.article.excerpt}\n\n_Shared from Knowledge Base_`;

        // Find or determine the conversation ID
        // For channels, the recipientId is the conversation/channel ID
        // For users, we need to find or create a direct conversation
        let conversationId = options.recipientId;

        if (options.recipientType === 'user') {
          // Look for existing direct conversation with this user
          const existingConv = conversations.find(
            conv => conv.type === 'direct' &&
            conv.participants?.some(p => p.id === options.recipientId)
          );
          if (existingConv) {
            conversationId = existingConv.id;
          }
        }

        // Send message via communication store (Supabase)
        await sendMessage({
          conversationId,
          senderId: userId,
          senderName: userName,
          senderAvatar: userAvatar,
          content: messageText,
          type: 'text', // Article shares are sent as text with formatted content
          replyTo: undefined,
        });

        // Update recent recipients
        setRecentRecipients((prev) => {
          const exists = prev.find((r) => r.id === options.recipientId);
          if (exists) {
            return [exists, ...prev.filter((r) => r.id !== options.recipientId)].slice(0, 5);
          }
          return [
            {
              id: options.recipientId,
              name: options.recipientName,
              type: options.recipientType,
            },
            ...prev,
          ].slice(0, 5);
        });

        // Log activity
        addActivity({
          type: 'message',
          icon: 'Share2',
          message: `Article shared to ${options.recipientType}`,
          details: `${userName} shared "${options.article.title}" with ${options.recipientName}`,
          sectionId: 'communication-hub',
        });

        return {
          success: true,
          messageId: `msg-${Date.now()}`, // Supabase will generate actual ID
        };
      } catch (error: any) {
        console.error('Error sharing article:', error);
        return {
          success: false,
          error: error.message || 'Failed to share article',
        };
      } finally {
        setSharing(false);
      }
    },
    [authUser, conversations, sendMessage, addActivity]
  );

  /**
   * Generate shareable link for article
   */
  const getShareableLink = useCallback(
    (article: KnowledgeArticle): string => {
      const baseUrl = window.location.origin;
      return `${baseUrl}/dashboard/knowledge-base/${article.slug || article.id}`;
    },
    []
  );

  /**
   * Copy article link to clipboard
   */
  const copyArticleLink = useCallback(
    async (article: KnowledgeArticle): Promise<boolean> => {
      try {
        const link = getShareableLink(article);
        await navigator.clipboard.writeText(link);
        return true;
      } catch (error) {
        console.error('Error copying link:', error);
        return false;
      }
    },
    [getShareableLink]
  );

  /**
   * Check if can share articles
   */
  const canShare = useCallback((): boolean => {
    return !!authUser;
  }, [authUser]);

  return {
    // State
    sharing,
    recentRecipients,

    // Actions
    shareArticle,
    getRecipients,
    getShareableLink,
    copyArticleLink,

    // Status
    canShare,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useArticleShare;
