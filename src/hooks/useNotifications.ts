import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface NotificationTemplate {
  id: string;
  name: string;
  type: 'email' | 'sms' | 'push' | 'in_app' | 'webhook';
  subject?: string;
  content: string;
  variables: string[];
  priority: 'low' | 'medium' | 'high' | 'urgent';
  retryConfig: {
    maxRetries: number;
    backoffMultiplier: number;
    initialDelay: number;
  };
}

export interface NotificationRule {
  id: string;
  name: string;
  trigger: {
    event: string;
    conditions: Record<string, any>;
  };
  actions: Array<{
    type: 'email' | 'sms' | 'push' | 'in_app' | 'webhook' | 'slack';
    templateId?: string;
    recipients: string[];
    channels: string[];
    data: Record<string, any>;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    delayMinutes?: number;
  }>;
  isActive: boolean;
  cooldownPeriod?: number;
  maxFrequency?: number;
}

export interface NotificationMetrics {
  totalSent: number;
  totalDelivered: number;
  totalFailed: number;
  deliveryRate: number;
  avgDeliveryTime: number;
  channelBreakdown: Record<string, {
    sent: number;
    delivered: number;
    failed: number;
    rate: number;
  }>;
  recentActivity: Array<{
    id: string;
    notificationId: string;
    channel: string;
    recipient: string;
    status: 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced';
    attempts: number;
    lastAttempt?: Date;
    deliveredAt?: Date;
    error?: string;
    metadata: Record<string, any>;
  }>;
}

export interface NotificationRequest {
  event: string;
  data: Record<string, any>;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  channels?: string[];
}

interface UseNotificationsOptions {
  enableRealTime?: boolean;
  autoRefreshMetrics?: boolean;
  refreshInterval?: number;
}

interface UseNotificationsReturn {
  metrics: NotificationMetrics | null;
  templates: NotificationTemplate[];
  rules: NotificationRule[];
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;
  sendNotification: (request: NotificationRequest) => Promise<void>;
  processNotification: (request: NotificationRequest) => Promise<void>;
  refreshMetrics: () => Promise<void>;
  addTemplate: (template: Omit<NotificationTemplate, 'id'>) => Promise<void>;
  addRule: (rule: Omit<NotificationRule, 'id'>) => Promise<void>;
  updateRule: (ruleId: string, updates: Partial<NotificationRule>) => Promise<void>;
  deleteRule: (ruleId: string) => Promise<void>;
  testNotification: (event: string, data?: Record<string, any>) => Promise<void>;
}

export const useNotifications = (
  options: UseNotificationsOptions = {}
): UseNotificationsReturn => {
  const {
    enableRealTime = true,
    autoRefreshMetrics = true,
    refreshInterval = 30000 // 30 seconds
  } = options;

  const [metrics, setMetrics] = useState<NotificationMetrics | null>(null);
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [rules, setRules] = useState<NotificationRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchMetrics = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/notifications/metrics', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setMetrics(result.data);
        setError(null);
      } else {
        throw new Error(result.message || 'Failed to fetch notification metrics');
      }
    } catch (err) {
      console.error('Failed to fetch notification metrics:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch metrics');
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/notifications/templates', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setTemplates(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch notification templates');
      }
    } catch (err) {
      console.error('Failed to fetch notification templates:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch templates');
    }
  }, []);

  const fetchRules = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/notifications/rules', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success && result.data) {
        setRules(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch notification rules');
      }
    } catch (err) {
      console.error('Failed to fetch notification rules:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch rules');
    }
  }, []);

  const refreshData = useCallback(async () => {
    setIsLoading(true);
    try {
      await Promise.all([
        fetchMetrics(),
        fetchTemplates(),
        fetchRules()
      ]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchMetrics, fetchTemplates, fetchRules]);

  const sendNotification = useCallback(async (request: NotificationRequest) => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/notifications/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || 'Failed to send notification');
      }

      // Refresh metrics after sending
      setTimeout(fetchMetrics, 1000);

    } catch (err) {
      console.error('Failed to send notification:', err);
      throw err;
    }
  }, [fetchMetrics]);

  const processNotification = useCallback(async (request: NotificationRequest) => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/notifications/process', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || 'Failed to process notification');
      }

      // Refresh metrics after processing
      setTimeout(fetchMetrics, 1000);

    } catch (err) {
      console.error('Failed to process notification:', err);
      throw err;
    }
  }, [fetchMetrics]);

  const addTemplate = useCallback(async (templateData: Omit<NotificationTemplate, 'id'>) => {
    try {
      const token = getAuthToken();
      const template = {
        ...templateData,
        id: `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const response = await fetch('/api/notifications/templates', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(template)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchTemplates();
      } else {
        throw new Error(result.message || 'Failed to add template');
      }
    } catch (err) {
      console.error('Failed to add notification template:', err);
      throw err;
    }
  }, [fetchTemplates]);

  const addRule = useCallback(async (ruleData: Omit<NotificationRule, 'id'>) => {
    try {
      const token = getAuthToken();
      const rule = {
        ...ruleData,
        id: `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      const response = await fetch('/api/notifications/rules', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(rule)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchRules();
      } else {
        throw new Error(result.message || 'Failed to add rule');
      }
    } catch (err) {
      console.error('Failed to add notification rule:', err);
      throw err;
    }
  }, [fetchRules]);

  const updateRule = useCallback(async (ruleId: string, updates: Partial<NotificationRule>) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/notifications/rules/${ruleId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchRules();
      } else {
        throw new Error(result.message || 'Failed to update rule');
      }
    } catch (err) {
      console.error('Failed to update notification rule:', err);
      throw err;
    }
  }, [fetchRules]);

  const deleteRule = useCallback(async (ruleId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/notifications/rules/${ruleId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchRules();
      } else {
        throw new Error(result.message || 'Failed to delete rule');
      }
    } catch (err) {
      console.error('Failed to delete notification rule:', err);
      throw err;
    }
  }, [fetchRules]);

  const testNotification = useCallback(async (event: string, data: Record<string, any> = {}) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/notifications/test/${event}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ data })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (!result.success) {
        throw new Error(result.message || 'Failed to send test notification');
      }

      // Refresh metrics after test
      setTimeout(fetchMetrics, 1000);

    } catch (err) {
      console.error('Failed to send test notification:', err);
      throw err;
    }
  }, [fetchMetrics]);

  const setupRealTimeConnection = useCallback(() => {
    if (!enableRealTime) return;

    const token = getAuthToken();
    if (!token) {
      console.warn('No auth token available for real-time notifications');
      return;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    socketRef.current = io('', {
      auth: { token },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      autoConnect: false
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Notification real-time connection established');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('Notification real-time connection lost');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Notification connection error:', err);
      setIsConnected(false);
    });

    socket.on('notifications:new', (data) => {
      console.log('New notification sent:', data);
      // Refresh metrics after new notification
      setTimeout(fetchMetrics, 500);
    });

    socket.on('notifications:delivered', (data) => {
      console.log('Notification delivered:', data);
      // Refresh metrics after delivery
      setTimeout(fetchMetrics, 500);
    });

    socket.connect();
  }, [enableRealTime, fetchMetrics]);

  const setupAutoRefresh = useCallback(() => {
    if (!autoRefreshMetrics || refreshInterval <= 0) return;

    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {
      fetchMetrics().then(() => {
        setupAutoRefresh(); // Schedule next refresh
      });
    }, refreshInterval);
  }, [autoRefreshMetrics, refreshInterval, fetchMetrics]);

  const refreshMetrics = useCallback(async () => {
    await fetchMetrics();
  }, [fetchMetrics]);

  // Initialize data and connections
  useEffect(() => {
    refreshData();
    setupRealTimeConnection();
    setupAutoRefresh();

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
    };
  }, [refreshData, setupRealTimeConnection, setupAutoRefresh]);

  // Update auto-refresh when interval changes
  useEffect(() => {
    setupAutoRefresh();
  }, [setupAutoRefresh]);

  return {
    metrics,
    templates,
    rules,
    isLoading,
    error,
    isConnected,
    sendNotification,
    processNotification,
    refreshMetrics,
    addTemplate,
    addRule,
    updateRule,
    deleteRule,
    testNotification
  };
};