/**
 * Activity Stream Store
 *
 * Manages the visibility, state, and data fetching of the Activity Stream component.
 * Connects to real backend API and WebSocket for real-time updates.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { activityService, Activity, ActivityType } from '../services/activityService';
import { io, Socket } from 'socket.io-client';
import { getAuthToken } from '../utils/authStorage';

export interface ActivityEvent {
  id: string;
  type: 'success' | 'new' | 'ai' | 'task' | 'alert' | 'message';
  icon: string;
  message: string;
  details?: string;
  timestamp: number;
  sectionId?: string;
  actionUrl?: string;
  read?: boolean;
}

interface ActivityStreamState {
  // Visibility
  isVisible: boolean;
  isPaused: boolean;

  // Activities
  activities: ActivityEvent[];
  maxActivities: number;

  // Loading & Error states
  isLoading: boolean;
  error: string | null;
  unreadCount: number;

  // WebSocket
  socket: Socket | null;
  isConnected: boolean;

  // Actions
  toggleVisibility: () => void;
  show: () => void;
  hide: () => void;
  togglePause: () => void;
  addActivity: (activity: Omit<ActivityEvent, 'id' | 'timestamp'>) => void;
  clearActivities: () => void;

  // API Actions
  fetchActivities: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (activityId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;

  // WebSocket Actions
  connectWebSocket: () => void;
  disconnectWebSocket: () => void;
}

// Map activity type to icon
const getIconForType = (type: ActivityType | 'message'): string => {
  const iconMap: Record<ActivityType | 'message', string> = {
    success: 'CheckCircle',
    new: 'Plus',
    ai: 'Sparkles',
    task: 'ListTodo',
    alert: 'AlertTriangle',
    message: 'MessageCircle'
  };
  return iconMap[type] || 'Activity';
};

// Transform API activity to store format
const transformToActivityEvent = (activity: Activity): ActivityEvent => ({
  id: activity.id,
  type: activity.type,
  icon: getIconForType(activity.type),
  message: activity.title,
  details: activity.message,
  timestamp: activity.timestamp || new Date(activity.createdAt).getTime(),
  sectionId: activity.sectionId,
  actionUrl: activity.actionUrl,
  read: activity.read
});

export const useActivityStreamStore = create<ActivityStreamState>()(
  persist(
    (set, get) => ({
      // Initial state
      isVisible: true,
      isPaused: false,
      activities: [],
      maxActivities: 50,
      isLoading: false,
      error: null,
      unreadCount: 0,
      socket: null,
      isConnected: false,

      // Visibility Actions
      toggleVisibility: () => set((state) => ({ isVisible: !state.isVisible })),
      show: () => set({ isVisible: true }),
      hide: () => set({ isVisible: false }),
      togglePause: () => set((state) => ({ isPaused: !state.isPaused })),

      // Add activity locally (used for real-time updates)
      addActivity: (activity) => {
        const newActivity: ActivityEvent = {
          ...activity,
          id: `activity-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
        };

        set((state) => ({
          activities: [newActivity, ...state.activities].slice(0, state.maxActivities),
          unreadCount: state.unreadCount + 1
        }));
      },

      clearActivities: () => set({ activities: [], unreadCount: 0 }),

      // Fetch activities from API
      fetchActivities: async () => {
        set({ isLoading: true, error: null });

        try {
          const { activities } = await activityService.getActivities({ limit: 50 });
          const transformedActivities = activities.map(transformToActivityEvent);

          set({
            activities: transformedActivities,
            isLoading: false,
            error: null
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to fetch activities';
          set({
            isLoading: false,
            error: errorMessage
          });
          console.error('Failed to fetch activities:', error);
        }
      },

      // Fetch unread count
      fetchUnreadCount: async () => {
        try {
          const count = await activityService.getUnreadCount();
          set({ unreadCount: count });
        } catch (error) {
          console.error('Failed to fetch unread count:', error);
        }
      },

      // Mark single activity as read
      markAsRead: async (activityId: string) => {
        try {
          await activityService.markAsRead(activityId);

          set((state) => ({
            activities: state.activities.map(a =>
              a.id === activityId ? { ...a, read: true } : a
            ),
            unreadCount: Math.max(0, state.unreadCount - 1)
          }));
        } catch (error) {
          console.error('Failed to mark activity as read:', error);
        }
      },

      // Mark all activities as read
      markAllAsRead: async () => {
        try {
          await activityService.markAllAsRead();

          set((state) => ({
            activities: state.activities.map(a => ({ ...a, read: true })),
            unreadCount: 0
          }));
        } catch (error) {
          console.error('Failed to mark all activities as read:', error);
        }
      },

      // Connect to WebSocket for real-time updates
      connectWebSocket: () => {
        const { socket: existingSocket } = get();

        // Don't create new socket if one already exists and is connected
        if (existingSocket?.connected) {
          console.log('Activity Stream WebSocket already connected');
          return;
        }

        // Disconnect existing socket if it exists but isn't connected
        if (existingSocket) {
          existingSocket.disconnect();
        }

        const token = getAuthToken();
        if (!token) {
          console.log('Activity Stream: No auth token found, skipping WebSocket connection');
          return;
        }

        const wsUrl = import.meta.env.VITE_WS_URL ||
                      (import.meta.env.PROD ? 'wss://dashboard.ivertonai.com' : 'ws://localhost:3001');

        console.log('Activity Stream: Connecting to WebSocket at', wsUrl);

        const socket = io(wsUrl, {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000
        });

        socket.on('connect', () => {
          set({ isConnected: true });
          console.log('Activity Stream WebSocket connected');
        });

        socket.on('disconnect', (reason) => {
          set({ isConnected: false });
          console.log('Activity Stream WebSocket disconnected:', reason);
        });

        socket.on('connect_error', (error) => {
          console.error('Activity Stream WebSocket connection error:', error.message);
          set({ isConnected: false });
        });

        // Listen for new activities
        socket.on('activity:new', (data: any) => {
          const state = get();
          if (state.isPaused) return;

          const newActivity: ActivityEvent = {
            id: data.id || `activity-${Date.now()}`,
            type: data.type,
            icon: getIconForType(data.type),
            message: data.title,
            details: data.message,
            timestamp: data.timestamp || Date.now(),
            sectionId: data.sectionId,
            actionUrl: data.actionUrl,
            read: false
          };

          set((state) => ({
            activities: [newActivity, ...state.activities].slice(0, state.maxActivities),
            unreadCount: state.unreadCount + 1
          }));
        });

        // Listen for activity updates (read status)
        socket.on('activity:updated', (data: any) => {
          set((state) => ({
            activities: state.activities.map(a =>
              a.id === data.activityId ? { ...a, read: data.read } : a
            )
          }));
        });

        // Listen for all read event
        socket.on('activity:all_read', () => {
          set((state) => ({
            activities: state.activities.map(a => ({ ...a, read: true })),
            unreadCount: 0
          }));
        });

        socket.on('error', (error) => {
          console.error('Activity Stream WebSocket error:', error);
        });

        set({ socket });
      },

      // Disconnect WebSocket
      disconnectWebSocket: () => {
        const { socket } = get();
        if (socket) {
          socket.disconnect();
          set({ socket: null, isConnected: false });
        }
      }
    }),
    {
      name: 'iverton-activity-stream',
      version: 2,
      partialize: (state) => ({
        isVisible: state.isVisible,
        isPaused: state.isPaused
        // Don't persist activities - they should be fetched fresh
      }),
    }
  )
);
