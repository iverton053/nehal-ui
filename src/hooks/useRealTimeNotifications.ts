/**
 * ==================================================================================
 * MIGRATED TO MONGODB - 2026-01-23
 * ==================================================================================
 *
 * This hook now uses the backend API (MongoDB) and Socket.io for real-time updates
 * instead of Supabase.
 *
 * Backend routes: /api/notifications
 *
 * ==================================================================================
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import api from '../services/api';
import { communicationService } from '../services/communicationService';

interface Notification {
  id: string;
  _id?: string;
  client_portal_id?: string;
  portalId?: string;
  user_id?: string;
  userId?: string;
  title: string;
  message: string;
  notification_type: 'info' | 'success' | 'warning' | 'error' | 'update';
  type?: 'info' | 'success' | 'warning' | 'error' | 'update';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  is_read: boolean;
  isRead?: boolean;
  read_at?: string;
  readAt?: string;
  action_url?: string;
  actionUrl?: string;
  action_label?: string;
  actionLabel?: string;
  metadata?: Record<string, any>;
  expires_at?: string;
  expiresAt?: string;
  created_at?: string;
  createdAt?: string;
}

interface UseRealTimeNotificationsOptions {
  portalId: string;
  userId?: string;
  maxNotifications?: number;
}

// Normalize notification from backend
const normalizeNotification = (n: any): Notification => ({
  id: n._id || n.id,
  client_portal_id: n.portalId || n.client_portal_id,
  user_id: n.userId || n.user_id,
  title: n.title,
  message: n.message || n.body || '',
  notification_type: n.type || n.notification_type || 'info',
  priority: n.priority || 'medium',
  is_read: n.isRead ?? n.is_read ?? false,
  read_at: n.readAt || n.read_at,
  action_url: n.actionUrl || n.action_url,
  action_label: n.actionLabel || n.action_label,
  metadata: n.metadata || n.data || {},
  expires_at: n.expiresAt || n.expires_at,
  created_at: n.createdAt || n.created_at,
});

export const useRealTimeNotifications = ({
  portalId,
  userId,
  maxNotifications = 50
}: UseRealTimeNotificationsOptions) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const unsubscribersRef = useRef<Array<() => void>>([]);

  // Load notifications from backend
  const loadNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const params: Record<string, any> = {
        limit: maxNotifications,
      };

      if (portalId) params.portalId = portalId;
      if (userId) params.userId = userId;

      const response = await api.get('/notifications', { params });

      if (response.data.success || response.data.notifications) {
        const rawNotifications = response.data.notifications || response.data.data || [];
        const validNotifications = rawNotifications
          .map(normalizeNotification)
          .filter((notification: Notification) => {
            // Filter out expired notifications
            if (notification.expires_at && new Date(notification.expires_at) < new Date()) {
              return false;
            }
            return true;
          });

        setNotifications(validNotifications);
        setUnreadCount(validNotifications.filter((n: Notification) => !n.is_read).length);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
      setError('Failed to load notifications');
    } finally {
      setIsLoading(false);
    }
  }, [portalId, userId, maxNotifications]);

  // Set up real-time subscription via Socket.io
  useEffect(() => {
    const setupRealTime = async () => {
      try {
        if (!communicationService.isConnected()) {
          await communicationService.connect();
        }

        // Listen for new notifications
        const unsubNew = communicationService.on('notification:new', (notification: any) => {
          const normalized = normalizeNotification(notification);

          // Check if this notification is for this portal/user
          if (portalId && normalized.client_portal_id !== portalId) return;
          if (userId && normalized.user_id && normalized.user_id !== userId) return;

          setNotifications(prev => {
            const updated = [normalized, ...prev].slice(0, maxNotifications);
            return updated;
          });

          if (!normalized.is_read) {
            setUnreadCount(prev => prev + 1);
          }

          // Show browser notification for high/urgent priority
          if (['high', 'urgent'].includes(normalized.priority) && 'Notification' in window) {
            showBrowserNotification(normalized);
          }
        });
        unsubscribersRef.current.push(unsubNew);

        // Listen for notification updates
        const unsubUpdate = communicationService.on('notification:updated', (notification: any) => {
          const normalized = normalizeNotification(notification);

          setNotifications(prev =>
            prev.map(n => n.id === normalized.id ? normalized : n)
          );

          // Recalculate unread count
          setNotifications(prev => {
            setUnreadCount(prev.filter(n => !n.is_read).length);
            return prev;
          });
        });
        unsubscribersRef.current.push(unsubUpdate);

        // Listen for notification deletions
        const unsubDelete = communicationService.on('notification:deleted', (data: any) => {
          const deletedId = data.id || data._id;

          setNotifications(prev => {
            const notification = prev.find(n => n.id === deletedId);
            if (notification && !notification.is_read) {
              setUnreadCount(count => Math.max(0, count - 1));
            }
            return prev.filter(n => n.id !== deletedId);
          });
        });
        unsubscribersRef.current.push(unsubDelete);

      } catch (err) {
        console.error('Failed to setup real-time notifications:', err);
      }
    };

    setupRealTime();

    return () => {
      unsubscribersRef.current.forEach(unsub => unsub());
      unsubscribersRef.current = [];
    };
  }, [portalId, userId, maxNotifications]);

  // Load initial notifications
  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const showBrowserNotification = (notification: Notification) => {
    if (Notification.permission === 'granted') {
      const browserNotification = new Notification(notification.title, {
        body: notification.message,
        icon: '/favicon.ico',
        tag: notification.id,
        requireInteraction: notification.priority === 'urgent'
      });

      browserNotification.onclick = () => {
        window.focus();
        if (notification.action_url) {
          window.location.href = notification.action_url;
        }
        browserNotification.close();
      };

      // Auto-close after 5 seconds for non-urgent notifications
      if (notification.priority !== 'urgent') {
        setTimeout(() => browserNotification.close(), 5000);
      }
    }
  };

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await api.put(`/notifications/${notificationId}/read`);

      // Update local state
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === notificationId
            ? { ...notification, is_read: true, read_at: new Date().toISOString() }
            : notification
        )
      );

      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const params: Record<string, any> = {};
      if (portalId) params.portalId = portalId;
      if (userId) params.userId = userId;

      await api.put('/notifications/read-all', params);

      // Update local state
      setNotifications(prev =>
        prev.map(notification => ({
          ...notification,
          is_read: true,
          read_at: notification.read_at || new Date().toISOString()
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  }, [portalId, userId]);

  const dismissNotification = useCallback(async (notificationId: string) => {
    try {
      await api.delete(`/notifications/${notificationId}`);

      // Update local state immediately
      setNotifications(prev => {
        const notification = prev.find(n => n.id === notificationId);
        if (notification && !notification.is_read) {
          setUnreadCount(count => Math.max(0, count - 1));
        }
        return prev.filter(n => n.id !== notificationId);
      });
    } catch (err) {
      console.error('Error dismissing notification:', err);
    }
  }, []);

  const requestBrowserNotificationPermission = useCallback(async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return Notification.permission === 'granted';
  }, []);

  const createNotification = useCallback(async (notificationData: {
    title: string;
    message: string;
    notification_type?: 'info' | 'success' | 'warning' | 'error' | 'update';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    action_url?: string;
    action_label?: string;
    metadata?: Record<string, any>;
    expires_at?: string;
  }) => {
    try {
      await api.post('/notifications', {
        portalId,
        userId,
        title: notificationData.title,
        message: notificationData.message,
        type: notificationData.notification_type || 'info',
        priority: notificationData.priority || 'medium',
        actionUrl: notificationData.action_url,
        actionLabel: notificationData.action_label,
        metadata: notificationData.metadata,
        expiresAt: notificationData.expires_at,
      });

      // Notification will be added via real-time subscription
    } catch (err) {
      console.error('Error creating notification:', err);
      throw err;
    }
  }, [portalId, userId]);

  return {
    notifications,
    unreadCount,
    isLoading,
    error,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    createNotification,
    requestBrowserNotificationPermission,
    refresh: loadNotifications
  };
};
