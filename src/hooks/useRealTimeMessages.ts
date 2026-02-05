/**
 * ==================================================================================
 * MIGRATED TO SOCKET.IO - 2026-01-23
 * ==================================================================================
 *
 * These hooks now use Socket.io via communicationService for real-time updates
 * instead of Supabase real-time subscriptions.
 *
 * The Socket.io implementation provides:
 * - Lower latency real-time updates
 * - Better scalability with MongoDB backend
 * - Unified communication architecture
 *
 * ==================================================================================
 */

import { useEffect, useRef, useCallback } from 'react';
import { communicationService } from '../services/communicationService';
import { useCommunicationStore } from '../stores/communicationStore';

/**
 * Custom hook for real-time message subscriptions
 * Uses Socket.io for real-time updates
 *
 * @param conversationId - The conversation to subscribe to
 */
export const useRealTimeMessages = (conversationId: string | null) => {
  const isConnectedRef = useRef(false);
  const unsubscribersRef = useRef<Array<() => void>>([]);
  const { fetchMessages, updateMessageStatus, setTyping, removeTyping, handleIncomingMessage, conversations, activeConversationId } = useCommunicationStore();

  useEffect(() => {
    if (!conversationId) return;

    const setupRealTime = async () => {
      try {
        // Connect to Socket.io if not already connected
        if (!communicationService.isConnected()) {
          await communicationService.connect();
        }
        isConnectedRef.current = true;

        // Join the conversation room
        communicationService.joinConversation(conversationId);
        console.log(`Joined conversation room: ${conversationId}`);

        // Listen for new messages
        const unsubNew = communicationService.on('message:new', (message) => {
          console.log('New message received:', message);
          if (message.conversationId === conversationId) {
            fetchMessages(conversationId);
          }

          // Trigger push notification for messages in non-active conversations
          if (message.conversationId !== activeConversationId) {
            const conversation = conversations.find((c: any) => c.id === message.conversationId);
            if (conversation) {
              handleIncomingMessage(message, conversation.name);
            }
          }
        });
        unsubscribersRef.current.push(unsubNew);

        // Listen for incoming messages (optimistic)
        const unsubIncoming = communicationService.on('message:incoming', (message) => {
          if (message.conversationId === conversationId) {
            fetchMessages(conversationId);
          }
        });
        unsubscribersRef.current.push(unsubIncoming);

        // Listen for message edits
        const unsubEdit = communicationService.on('message:edited', (message) => {
          if (message.conversationId === conversationId) {
            fetchMessages(conversationId);
          }
        });
        unsubscribersRef.current.push(unsubEdit);

        // Listen for message deletes
        const unsubDelete = communicationService.on('message:deleted', (data) => {
          if (data.conversationId === conversationId) {
            fetchMessages(conversationId);
          }
        });
        unsubscribersRef.current.push(unsubDelete);

        // Listen for read receipts
        const unsubRead = communicationService.on('message:read', (data) => {
          if (data.conversationId === conversationId && data.messageIds) {
            data.messageIds.forEach((msgId: string) => {
              updateMessageStatus(msgId, 'read');
            });
          }
        });
        unsubscribersRef.current.push(unsubRead);

        // Listen for typing indicators
        const unsubTyping = communicationService.on('user:typing', (data) => {
          if (data.conversationId === conversationId) {
            if (data.isTyping) {
              setTyping(data.conversationId, data.userId, data.userName);
            } else {
              removeTyping(data.conversationId, data.userId);
            }
          }
        });
        unsubscribersRef.current.push(unsubTyping);

      } catch (error) {
        console.error('Failed to set up real-time messages:', error);
      }
    };

    setupRealTime();

    // Cleanup on unmount or conversation change
    return () => {
      if (conversationId && isConnectedRef.current) {
        console.log(`Leaving conversation room: ${conversationId}`);
        communicationService.leaveConversation(conversationId);
      }
      // Unsubscribe from all listeners
      unsubscribersRef.current.forEach(unsub => unsub());
      unsubscribersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);
};

/**
 * Hook for subscribing to all conversations updates
 * Useful for the conversation list
 */
export const useRealTimeConversations = () => {
  const unsubscribersRef = useRef<Array<() => void>>([]);
  const { fetchConversations, handleIncomingMessage, conversations, activeConversationId } = useCommunicationStore();

  useEffect(() => {
    const setupRealTime = async () => {
      try {
        if (!communicationService.isConnected()) {
          await communicationService.connect();
        }

        // Listen for new conversations
        const unsubNew = communicationService.on('conversation:new', () => {
          console.log('New conversation created');
          fetchConversations();
        });
        unsubscribersRef.current.push(unsubNew);

        // Listen for conversation updates
        const unsubUpdate = communicationService.on('conversation:updated', () => {
          console.log('Conversation updated');
          fetchConversations();
        });
        unsubscribersRef.current.push(unsubUpdate);

        // Listen for conversation deletes
        const unsubDelete = communicationService.on('conversation:deleted', () => {
          console.log('Conversation deleted');
          fetchConversations();
        });
        unsubscribersRef.current.push(unsubDelete);

        // Global listener for new messages - triggers notifications
        const unsubMessage = communicationService.on('message:new', (message) => {
          // Only notify if this message is for a non-active conversation
          if (message.conversationId !== activeConversationId) {
            const conversation = conversations.find((c: any) => c.id === message.conversationId);
            if (conversation) {
              handleIncomingMessage(message, conversation.name);
            }
          }
          // Also refresh conversations to update last message preview
          fetchConversations();
        });
        unsubscribersRef.current.push(unsubMessage);

      } catch (error) {
        console.error('Failed to set up conversations real-time:', error);
      }
    };

    setupRealTime();

    return () => {
      unsubscribersRef.current.forEach(unsub => unsub());
      unsubscribersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

/**
 * Hook for typing indicators using Socket.io
 *
 * @param conversationId - The conversation to track typing in
 * @param userId - Current user's ID
 * @param userName - Current user's name
 */
export const useTypingIndicator = (
  conversationId: string | null,
  userId: string,
  userName: string
) => {
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const { setTyping, removeTyping, typingIndicators } = useCommunicationStore();

  useEffect(() => {
    if (!conversationId || !userId) return;

    const setupTyping = async () => {
      try {
        if (!communicationService.isConnected()) {
          await communicationService.connect();
        }
      } catch (error) {
        console.error('Failed to connect for typing indicator:', error);
      }
    };

    setupTyping();

    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [conversationId, userId, userName]);

  // Function to start typing
  const startTyping = useCallback(() => {
    if (!conversationId) return;

    communicationService.startTyping(conversationId);

    // Auto-stop typing after 3 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      stopTyping();
    }, 3000);
  }, [conversationId]);

  // Function to stop typing
  const stopTyping = useCallback(() => {
    if (!conversationId) return;

    communicationService.stopTyping(conversationId);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
  }, [conversationId]);

  // Get typing users for current conversation
  const typingUsers = conversationId
    ? typingIndicators
        .filter((t) => t.conversationId === conversationId && t.userId !== userId)
        .map((t) => t.userName)
    : [];

  return {
    startTyping,
    stopTyping,
    typingUsers,
    isAnyoneTyping: typingUsers.length > 0,
  };
};

/**
 * Hook for real-time meetings updates
 */
export const useRealTimeMeetings = () => {
  const unsubscribersRef = useRef<Array<() => void>>([]);
  const { fetchMeetings } = useCommunicationStore();

  useEffect(() => {
    const setupRealTime = async () => {
      try {
        if (!communicationService.isConnected()) {
          await communicationService.connect();
        }

        // Listen for new meetings
        const unsubNew = communicationService.on('meeting:new', () => {
          console.log('New meeting created');
          fetchMeetings();
        });
        unsubscribersRef.current.push(unsubNew);

        // Listen for meeting updates
        const unsubUpdate = communicationService.on('meeting:updated', () => {
          console.log('Meeting updated');
          fetchMeetings();
        });
        unsubscribersRef.current.push(unsubUpdate);

        // Listen for meeting status changes
        const unsubStatus = communicationService.on('meeting:status', () => {
          console.log('Meeting status changed');
          fetchMeetings();
        });
        unsubscribersRef.current.push(unsubStatus);

        // Listen for meeting deletes
        const unsubDelete = communicationService.on('meeting:deleted', () => {
          console.log('Meeting deleted');
          fetchMeetings();
        });
        unsubscribersRef.current.push(unsubDelete);

      } catch (error) {
        console.error('Failed to set up meetings real-time:', error);
      }
    };

    setupRealTime();

    return () => {
      unsubscribersRef.current.forEach(unsub => unsub());
      unsubscribersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

/**
 * Hook for real-time check-ins updates
 */
export const useRealTimeCheckIns = () => {
  const { fetchCheckIns } = useCommunicationStore();

  useEffect(() => {
    // Check-ins don't have real-time Socket.io events yet
    // Just fetch on mount for now
    fetchCheckIns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};

/**
 * Hook for real-time security events
 * Security events might use a separate monitoring system
 */
export const useRealTimeSecurityEvents = () => {
  const { fetchSecurityEvents } = useCommunicationStore();

  useEffect(() => {
    // Security events typically come through a separate monitoring system
    // For now, just fetch on mount
    fetchSecurityEvents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
};
