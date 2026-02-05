/**
 * useSocketRealTime Hook
 *
 * Real-time updates using Socket.io instead of Supabase
 * Replaces useRealTimeMessages.ts for Communication Hub
 */

import { useEffect, useRef, useCallback } from 'react';
import { communicationService } from '../services/communicationService';
import { useCommunicationStore } from '../stores/communicationStore';

interface UseSocketRealTimeOptions {
  conversationId?: string | null;
  onNewMessage?: (message: any) => void;
  onTyping?: (data: { userId: string; userName: string; isTyping: boolean }) => void;
  onPresence?: (data: { userId: string; status: string }) => void;
  autoConnect?: boolean;
}

/**
 * Hook for real-time communication updates via Socket.io
 * Replaces Supabase real-time subscriptions
 */
export const useSocketRealTime = (options: UseSocketRealTimeOptions = {}) => {
  const {
    conversationId,
    onNewMessage,
    onTyping,
    onPresence,
    autoConnect = true,
  } = options;

  const isConnectedRef = useRef(false);
  const unsubscribersRef = useRef<Array<() => void>>([]);

  const {
    fetchMessages,
    setTyping,
    removeTyping,
  } = useCommunicationStore();

  // Connect to Socket.io
  const connect = useCallback(async () => {
    if (isConnectedRef.current) return;

    try {
      await communicationService.connect();
      isConnectedRef.current = true;
      console.log('Socket.io connected for real-time updates');
    } catch (error) {
      console.error('Failed to connect to Socket.io:', error);
    }
  }, []);

  // Disconnect from Socket.io
  const disconnect = useCallback(() => {
    if (!isConnectedRef.current) return;

    // Unsubscribe from all events
    unsubscribersRef.current.forEach(unsub => unsub());
    unsubscribersRef.current = [];

    communicationService.disconnect();
    isConnectedRef.current = false;
    console.log('Socket.io disconnected');
  }, []);

  // Join a conversation room
  const joinConversation = useCallback((convId: string) => {
    if (!isConnectedRef.current || !convId) return;
    communicationService.joinConversation(convId);
  }, []);

  // Leave a conversation room
  const leaveConversation = useCallback((convId: string) => {
    if (!isConnectedRef.current || !convId) return;
    communicationService.leaveConversation(convId);
  }, []);

  // Send typing indicator
  const startTyping = useCallback((convId?: string) => {
    const targetConvId = convId || conversationId;
    if (!isConnectedRef.current || !targetConvId) return;
    communicationService.startTyping(targetConvId);
  }, [conversationId]);

  // Stop typing indicator
  const stopTyping = useCallback((convId?: string) => {
    const targetConvId = convId || conversationId;
    if (!isConnectedRef.current || !targetConvId) return;
    communicationService.stopTyping(targetConvId);
  }, [conversationId]);

  // Update presence status
  const updatePresence = useCallback((status: 'online' | 'away' | 'busy' | 'offline') => {
    if (!isConnectedRef.current) return;
    communicationService.updatePresence(status);
  }, []);

  // Set up event listeners
  useEffect(() => {
    if (!autoConnect) return;

    const setupListeners = async () => {
      await connect();

      // Listen for new messages
      const unsubMessage = communicationService.on('message:new', (message) => {
        console.log('Real-time message received:', message);
        onNewMessage?.(message);

        // Refresh messages for the conversation
        if (message.conversationId) {
          fetchMessages(message.conversationId);
        }
      });
      unsubscribersRef.current.push(unsubMessage);

      // Listen for incoming messages (optimistic updates)
      const unsubIncoming = communicationService.on('message:incoming', (message) => {
        console.log('Incoming message:', message);
        onNewMessage?.(message);
      });
      unsubscribersRef.current.push(unsubIncoming);

      // Listen for message edits
      const unsubEdit = communicationService.on('message:edited', (message) => {
        console.log('Message edited:', message);
        if (message.conversationId) {
          fetchMessages(message.conversationId);
        }
      });
      unsubscribersRef.current.push(unsubEdit);

      // Listen for message deletes
      const unsubDelete = communicationService.on('message:deleted', (data) => {
        console.log('Message deleted:', data);
        if (data.conversationId) {
          fetchMessages(data.conversationId);
        }
      });
      unsubscribersRef.current.push(unsubDelete);

      // Listen for typing indicators
      const unsubTyping = communicationService.on('user:typing', (data) => {
        console.log('Typing indicator:', data);
        onTyping?.(data);

        if (data.isTyping) {
          setTyping(data.conversationId, data.userId, data.userName);
        } else {
          removeTyping(data.conversationId, data.userId);
        }
      });
      unsubscribersRef.current.push(unsubTyping);

      // Listen for presence updates
      const unsubPresence = communicationService.on('user:presence', (data) => {
        console.log('Presence update:', data);
        onPresence?.(data);
      });
      unsubscribersRef.current.push(unsubPresence);

      // Listen for reactions
      const unsubReaction = communicationService.on('message:reaction', (data) => {
        console.log('Reaction update:', data);
        // Reactions are handled inline, no need to refetch
      });
      unsubscribersRef.current.push(unsubReaction);
    };

    setupListeners();

    // Update presence to online when connected
    updatePresence('online');

    return () => {
      // Update presence to offline when disconnecting
      updatePresence('offline');
      disconnect();
    };
  }, [autoConnect, connect, disconnect, fetchMessages, onNewMessage, onPresence, onTyping, setTyping, removeTyping, updatePresence]);

  // Join/leave conversation when conversationId changes
  useEffect(() => {
    if (!conversationId || !isConnectedRef.current) return;

    joinConversation(conversationId);

    return () => {
      leaveConversation(conversationId);
    };
  }, [conversationId, joinConversation, leaveConversation]);

  return {
    isConnected: isConnectedRef.current,
    connect,
    disconnect,
    joinConversation,
    leaveConversation,
    startTyping,
    stopTyping,
    updatePresence,
  };
};

/**
 * Hook for meeting real-time updates
 */
export const useMeetingRealTime = (meetingId?: string | null) => {
  const isConnectedRef = useRef(false);

  useEffect(() => {
    if (!meetingId) return;

    const setupMeetingListeners = async () => {
      try {
        await communicationService.connect();
        isConnectedRef.current = true;

        communicationService.joinMeeting(meetingId);

        // Listen for meeting updates
        communicationService.on('meeting:updated', (meeting) => {
          console.log('Meeting updated:', meeting);
        });

        communicationService.on('meeting:userJoined', (data) => {
          console.log('User joined meeting:', data);
        });

        communicationService.on('meeting:userLeft', (data) => {
          console.log('User left meeting:', data);
        });

      } catch (error) {
        console.error('Failed to connect to meeting:', error);
      }
    };

    setupMeetingListeners();

    return () => {
      if (meetingId && isConnectedRef.current) {
        communicationService.leaveMeeting(meetingId);
      }
    };
  }, [meetingId]);

  return {
    isConnected: isConnectedRef.current,
  };
};

export default useSocketRealTime;
