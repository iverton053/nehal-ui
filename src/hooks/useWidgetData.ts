import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';

export interface WidgetConfiguration {
  id: string;
  type: string;
  userId: string;
  title: string;
  size: 'small' | 'medium' | 'large' | 'xl';
  position: { x: number; y: number; width: number; height: number };
  settings: Record<string, any>;
  dataSource?: string;
  refreshInterval?: number;
  isVisible: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WidgetData {
  widgetId: string;
  type: string;
  data: any;
  metadata: {
    lastUpdated: Date;
    nextUpdate?: Date;
    dataSource: string;
    cacheHit: boolean;
    processingTime: number;
  };
  status: 'success' | 'loading' | 'error' | 'stale';
  error?: string;
}

interface UseWidgetDataOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
  enableRealTime?: boolean;
}

interface UseWidgetDataReturn {
  data: WidgetData | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
  configure: (config: Partial<WidgetConfiguration>) => Promise<void>;
  isConnected: boolean;
}

export const useWidgetData = (
  widgetId: string,
  widgetType: string,
  config: Record<string, any> = {},
  options: UseWidgetDataOptions = {}
): UseWidgetDataReturn => {
  const {
    autoRefresh = true,
    refreshInterval = 300000, // 5 minutes
    enableRealTime = true
  } = options;

  const [data, setData] = useState<WidgetData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchWidgetData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const token = getAuthToken();
      const params = new URLSearchParams({
        widgetId,
        config: JSON.stringify(config),
        timeRange: '7d'
      });

      const response = await fetch(`/api/widgets/${widgetType}/data?${params}`, {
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
        const widgetData = {
          ...result.data,
          metadata: {
            ...result.data.metadata,
            lastUpdated: new Date(result.data.metadata.lastUpdated)
          }
        };

        setData(widgetData);
        setLastUpdated(new Date());
        setError(null);
      } else {
        throw new Error(result.message || 'Failed to fetch widget data');
      }
    } catch (err) {
      console.error(`Failed to fetch widget data for ${widgetType}:`, err);
      setError(err instanceof Error ? err.message : 'Failed to fetch widget data');
    } finally {
      setIsLoading(false);
    }
  }, [widgetId, widgetType, config]);

  const configureWidget = useCallback(async (widgetConfig: Partial<WidgetConfiguration>) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/widgets/${widgetId}/configure`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(widgetConfig)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        // Refresh data after configuration
        await fetchWidgetData();
      } else {
        throw new Error(result.message || 'Failed to configure widget');
      }
    } catch (err) {
      console.error(`Failed to configure widget ${widgetId}:`, err);
      setError(err instanceof Error ? err.message : 'Failed to configure widget');
    }
  }, [widgetId, fetchWidgetData]);

  const setupRealTimeConnection = useCallback(() => {
    if (!enableRealTime) return;

    const token = getAuthToken();
    if (!token) {
      console.warn('No auth token available for real-time connection');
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
      console.log('Widget real-time connection established');
      setIsConnected(true);
      // Subscribe to widget updates
      socket.emit('dashboard:widget:subscribe', widgetId);
    });

    socket.on('disconnect', () => {
      console.log('Widget real-time connection lost');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Widget connection error:', err);
      setIsConnected(false);
    });

    socket.on('dashboard:widget:update', (updateData) => {
      if (updateData.widgetId === widgetId) {
        console.log('Received real-time widget update:', updateData);
        setData(updateData.data);
        setLastUpdated(new Date());
      }
    });

    socket.on('dashboard:widget:subscribed', (subscriptionData) => {
      if (subscriptionData.widgetId === widgetId) {
        console.log('Successfully subscribed to widget updates');
      }
    });

    socket.connect();
  }, [widgetId, enableRealTime]);

  const setupAutoRefresh = useCallback(() => {
    if (!autoRefresh || refreshInterval <= 0) return;

    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {
      fetchWidgetData().then(() => {
        setupAutoRefresh(); // Schedule next refresh
      });
    }, refreshInterval);
  }, [autoRefresh, refreshInterval, fetchWidgetData]);

  const refresh = useCallback(async () => {
    await fetchWidgetData();
  }, [fetchWidgetData]);

  // Initialize widget data and connections
  useEffect(() => {
    fetchWidgetData();
    setupRealTimeConnection();
    setupAutoRefresh();

    return () => {
      if (socketRef.current) {
        socketRef.current.emit('dashboard:widget:unsubscribe', widgetId);
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }
    };
  }, [widgetId, widgetType, setupRealTimeConnection, setupAutoRefresh, fetchWidgetData]);

  // Update auto-refresh when interval changes
  useEffect(() => {
    setupAutoRefresh();
  }, [setupAutoRefresh]);

  return {
    data,
    isLoading,
    error,
    lastUpdated,
    refresh,
    configure: configureWidget,
    isConnected
  };
};

// Hook for managing multiple widgets
interface UseWidgetManagerReturn {
  widgets: WidgetConfiguration[];
  refreshAllWidgets: () => Promise<void>;
  addWidget: (config: Partial<WidgetConfiguration>) => Promise<void>;
  removeWidget: (widgetId: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

export const useWidgetManager = (): UseWidgetManagerReturn => {
  const [widgets, setWidgets] = useState<WidgetConfiguration[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWidgets = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const token = getAuthToken();
      const response = await fetch('/api/widgets/user/configurations', {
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
        setWidgets(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch widgets');
      }
    } catch (err) {
      console.error('Failed to fetch widget configurations:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch widgets');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshAllWidgets = useCallback(async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/widgets/user/refresh', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      console.log('All widgets refresh initiated');
    } catch (err) {
      console.error('Failed to refresh all widgets:', err);
      setError(err instanceof Error ? err.message : 'Failed to refresh widgets');
    }
  }, []);

  const addWidget = useCallback(async (config: Partial<WidgetConfiguration>) => {
    try {
      const widgetId = config.id || `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const token = getAuthToken();

      const response = await fetch(`/api/widgets/${widgetId}/configure`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      if (result.success) {
        await fetchWidgets(); // Refresh widget list
      } else {
        throw new Error(result.message || 'Failed to add widget');
      }
    } catch (err) {
      console.error('Failed to add widget:', err);
      setError(err instanceof Error ? err.message : 'Failed to add widget');
    }
  }, [fetchWidgets]);

  const removeWidget = useCallback(async (widgetId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/widgets/${widgetId}`, {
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
        await fetchWidgets(); // Refresh widget list
      } else {
        throw new Error(result.message || 'Failed to remove widget');
      }
    } catch (err) {
      console.error('Failed to remove widget:', err);
      setError(err instanceof Error ? err.message : 'Failed to remove widget');
    }
  }, [fetchWidgets]);

  useEffect(() => {
    fetchWidgets();
  }, [fetchWidgets]);

  return {
    widgets,
    refreshAllWidgets,
    addWidget,
    removeWidget,
    isLoading,
    error
  };
};