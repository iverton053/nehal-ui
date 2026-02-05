/**
 * useMessagingIntegration Hook
 *
 * This hook provides a complete messaging integration layer that wraps:
 * - Communication store
 * - Real-time subscriptions
 * - File upload service
 * - Typing indicators
 * - Authentication
 *
 * Simply replace the component's useState with this hook!
 */

import { useEffect, useState, useMemo, useRef } from 'react';
import { useCommunicationStore } from '../stores/communicationStore';
import {
  useRealTimeMessages,
  useRealTimeConversations,
  useTypingIndicator,
} from './useRealTimeMessages';
import { uploadMessageAttachment, type UploadedFile } from '../services/fileUploadService';
import { useCustomAuthStore } from '../stores/customAuthStore';

export interface UseMessagingIntegrationReturn {
  // Conversations
  conversations: any[];
  activeConversationId: string | null;
  setActiveConversation: (id: string | null) => void;
  createConversation: (data: any) => Promise<string>;
  markAsRead: (conversationId: string) => Promise<void>;
  pinConversation: (conversationId: string) => Promise<void>;

  // Messages
  messages: any[];
  sendMessage: (content: string, type?: 'text' | 'image' | 'file', replyToId?: string) => Promise<void>;
  sendFileAttachment: (file: File) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  searchMessages: (query: string) => Promise<any[]>;

  // Typing
  startTyping: () => void;
  stopTyping: () => void;
  typingUsers: string[];
  isAnyoneTyping: boolean;

  // Current User
  currentUser: { id: string; name: string; email: string } | null;

  // State
  isLoading: boolean;
  error: string | undefined;
  clearError: () => void;

  // File Upload
  uploadProgress: { fileName: string; progress: number; status: string } | null;
}

export const useMessagingIntegration = (): UseMessagingIntegrationReturn => {
  // Current user state
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [uploadProgress, setUploadProgress] = useState<any>(null);

  // Get store state and actions
  const {
    conversations: storeConversations,
    messages: storeMessages,
    activeConversationId,
    isLoading,
    error,
    fetchConversations,
    fetchMessages,
    sendMessage: storeSendMessage,
    setActiveConversation: storeSetActiveConversation,
    createConversation: storeCreateConversation,
    deleteMessage: storeDeleteMessage,
    searchMessages: storeSearchMessages,
    markAsRead: storeMarkAsRead,
    pinConversation: storePinConversation,
    clearError,
  } = useCommunicationStore();

  // Real-time hooks
  useRealTimeConversations(); // Auto-sync conversations
  useRealTimeMessages(activeConversationId); // Auto-sync messages

  // Get current user from MongoDB auth store
  const authUser = useCustomAuthStore(state => state.user);

  useEffect(() => {
    if (authUser) {
      setCurrentUser({
        id: authUser.id,
        name: authUser.full_name || authUser.username || 'Unknown User',
        email: authUser.email || '',
      });
    } else {
      setCurrentUser(null);
    }
  }, [authUser]);

  // Typing indicator
  const { startTyping, stopTyping, typingUsers, isAnyoneTyping } = useTypingIndicator(
    activeConversationId,
    currentUser?.id || '',
    currentUser?.name || ''
  );

  // Track if initial fetch has been done to prevent infinite loops
  const hasFetchedConversations = useRef(false);
  const lastFetchedConversationId = useRef<string | null>(null);

  // Fetch conversations on mount - only once
  // IMPORTANT: Do NOT include fetchConversations in deps - it's not a stable reference
  useEffect(() => {
    if (hasFetchedConversations.current) return;
    hasFetchedConversations.current = true;
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch messages when conversation changes
  // IMPORTANT: Do NOT include fetchMessages in deps - it's not a stable reference
  useEffect(() => {
    if (activeConversationId && activeConversationId !== lastFetchedConversationId.current) {
      lastFetchedConversationId.current = activeConversationId;
      fetchMessages(activeConversationId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversationId]);

  // Convert store data to component format
  const conversations = storeConversations;

  // Memoize messages transformation to prevent unnecessary recalculations
  const rawMessages = activeConversationId ? storeMessages[activeConversationId] : null;
  const messages = useMemo(() => {
    if (!rawMessages) return [];
    return rawMessages.map(msg => ({
      ...msg,
      sender: {
        id: msg.senderId,
        name: msg.senderName,
        avatar: msg.senderAvatar,
        role: 'team' as const,
      },
      readBy: [],
      replyTo: msg.replyTo ? {
        messageId: msg.replyTo,
        content: '',
        senderName: '',
      } : undefined,
      isEncrypted: false,
      attachments: msg.fileUrl ? [{
        id: msg.id,
        name: msg.fileName || 'file',
        type: msg.type,
        size: msg.fileSize?.toString() || '0',
        url: msg.fileUrl,
      }] : [],
    }));
  }, [rawMessages]);

  // Helper: Send message
  const sendMessage = async (content: string, type: 'text' | 'image' | 'file' = 'text', replyToId?: string) => {
    if (!activeConversationId || !currentUser || !content.trim()) return;

    try {
      await storeSendMessage({
        conversationId: activeConversationId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderAvatar: undefined,
        content,
        type,
        replyTo: replyToId,
      });

      stopTyping();
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  };

  // Helper: Send file attachment
  const sendFileAttachment = async (file: File) => {
    if (!activeConversationId || !currentUser) return;

    try {
      setUploadProgress({
        fileName: file.name,
        progress: 0,
        status: 'uploading',
      });

      const uploaded: UploadedFile = await uploadMessageAttachment(
        activeConversationId,
        file,
        (progress) => {
          setUploadProgress(progress);
        }
      );

      // Send message with file
      await storeSendMessage({
        conversationId: activeConversationId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        content: `Shared ${uploaded.fileName}`,
        type: file.type.startsWith('image/') ? 'image' : 'file',
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
      });

      setUploadProgress({
        fileName: file.name,
        progress: 100,
        status: 'success',
      });

      // Clear progress after 2 seconds
      setTimeout(() => setUploadProgress(null), 2000);
    } catch (error) {
      console.error('File upload failed:', error);
      setUploadProgress({
        fileName: file.name,
        progress: 0,
        status: 'error',
      });
      throw error;
    }
  };

  // Helper: Create conversation
  const createConversation = async (data: any) => {
    try {
      const conversationId = await storeCreateConversation({
        type: data.type || 'direct',
        name: data.name,
        participants: data.participants || [],
        lastMessage: '',
        unreadCount: 0,
        isEncrypted: true,
        status: 'offline',
      });

      return conversationId;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      throw error;
    }
  };

  return {
    // Conversations
    conversations,
    activeConversationId,
    setActiveConversation: storeSetActiveConversation,
    createConversation,
    markAsRead: storeMarkAsRead,
    pinConversation: storePinConversation,

    // Messages
    messages,
    sendMessage,
    sendFileAttachment,
    deleteMessage: storeDeleteMessage,
    searchMessages: storeSearchMessages,

    // Typing
    startTyping,
    stopTyping,
    typingUsers,
    isAnyoneTyping,

    // Current User
    currentUser,

    // State
    isLoading,
    error,
    clearError,

    // File Upload
    uploadProgress,
  };
};
