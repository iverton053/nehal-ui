import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { ApiResponse, ApiError, LoadingState } from '../types';
import { getAuthToken } from '../utils/authStorage';

export interface UseApiDataOptions {
  autoFetch?: boolean;
  refetchInterval?: number;
  cacheKey?: string;
  cacheTTL?: number;
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface UseApiDataReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  clear: () => void;
  lastFetch: number | null;
}

const cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

export function useApiData<T>(
  apiCall: () => Promise<ApiResponse<T> | ApiError>,
  options: UseApiDataOptions = {}
): UseApiDataReturn<T> {
  const {
    autoFetch = true,
    refetchInterval,
    cacheKey,
    cacheTTL = 5 * 60 * 1000, // 5 minutes
    onSuccess,
    onError,
    retryAttempts = 3,
    retryDelay = 1000,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetch, setLastFetch] = useState<number | null>(null);

  const retryCountRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout>();
  const abortControllerRef = useRef<AbortController>();

  // Use ref to track latest apiCall to avoid infinite loops
  // This prevents recreating fetchData when apiCall reference changes
  const apiCallRef = useRef(apiCall);
  apiCallRef.current = apiCall;

  // Check cache
  const getCachedData = useCallback((): T | null => {
    if (!cacheKey) return null;
    
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    
    return null;
  }, [cacheKey]);

  // Set cache
  const setCachedData = useCallback((data: T) => {
    if (cacheKey) {
      cache.set(cacheKey, {
        data,
        timestamp: Date.now(),
        ttl: cacheTTL,
      });
    }
  }, [cacheKey, cacheTTL]);

  // Fetch function with retry logic
  // Uses apiCallRef to avoid recreating this function when apiCall changes
  const fetchData = useCallback(async (isRetry = false): Promise<void> => {
    if (!isRetry) {
      retryCountRef.current = 0;
    }

    // Check cache first
    const cachedData = getCachedData();
    if (cachedData && !isRetry) {
      setData(cachedData);
      setError(null);
      return;
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      // Use ref to get latest apiCall without causing dependency changes
      const response = await apiCallRef.current();

      // Check if request was aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      if (response.success) {
        const apiResponse = response as ApiResponse<T>;
        setData(apiResponse.data);
        setError(null);
        setLastFetch(Date.now());
        setCachedData(apiResponse.data);
        onSuccess?.(apiResponse.data);
        retryCountRef.current = 0;
      } else {
        const apiError = response as ApiError;
        throw new Error(apiError.error);
      }
    } catch (err) {
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      const errorMessage = err instanceof Error ? err.message : 'Unknown error';

      // Retry logic
      if (retryCountRef.current < retryAttempts) {
        retryCountRef.current++;
        setTimeout(() => {
          fetchData(true);
        }, retryDelay * retryCountRef.current);
        return;
      }

      setError(errorMessage);
      onError?.(errorMessage);
    } finally {
      if (!abortControllerRef.current?.signal.aborted) {
        setLoading(false);
      }
    }
  }, [getCachedData, setCachedData, onSuccess, onError, retryAttempts, retryDelay]);

  // Refetch function
  const refetch = useCallback(async () => {
    // Clear cache for this key
    if (cacheKey) {
      cache.delete(cacheKey);
    }
    await fetchData();
  }, [fetchData, cacheKey]);

  // Clear function
  const clear = useCallback(() => {
    setData(null);
    setError(null);
    setLastFetch(null);
    if (cacheKey) {
      cache.delete(cacheKey);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, [cacheKey]);

  // Track if we've already done the initial fetch
  const hasFetchedRef = useRef(false);

  // Auto-fetch on mount only (not on every render)
  useEffect(() => {
    if (autoFetch && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchData();
    }

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // Only re-run if autoFetch changes from false to true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFetch]);

  // Set up refetch interval
  useEffect(() => {
    if (refetchInterval && refetchInterval > 0) {
      intervalRef.current = setInterval(() => {
        if (!loading) {
          refetch();
        }
      }, refetchInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [refetchInterval, loading, refetch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    refetch,
    clear,
    lastFetch,
  };
}

// Analytics hook - fetches from backend API
export function useAnalytics(timeRange: '24h' | '7d' | '30d' = '24h') {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const token = getAuthToken();
        const API_URL = '';

        const response = await fetch(`${API_URL}/api/analytics?timeRange=${timeRange}`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (response.ok) {
          const result = await response.json();
          setData(result.data || {});
        } else {
          // Return default empty analytics on error
          setData({
            users: 0,
            sessions: 0,
            pageViews: 0,
            bounceRate: 0,
          });
        }
      } catch (err) {
        setData({
          users: 0,
          sessions: 0,
          pageViews: 0,
          bounceRate: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [timeRange]);

  return { data, loading, error, refetch: () => {} };
}

// Automations hook - fetches from backend API
export function useAutomations() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAutomations = async () => {
      setLoading(true);
      try {
        const token = getAuthToken();
        const API_URL = '';

        const response = await fetch(`${API_URL}/api/automations`, {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (response.ok) {
          const result = await response.json();
          setData(result.data || []);
        } else {
          setData([]);
        }
      } catch (err) {
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAutomations();
  }, []);

  return { data, loading, error, refetch: () => {} };
}

// Real-time data hook (simplified - no mock subscriptions)
export function useRealTimeUpdates() {
  const [updates, setUpdates] = useState<any[]>([]);
  const [isConnected, setIsConnected] = useState(true);

  const clearUpdates = useCallback(() => {
    setUpdates([]);
  }, []);

  return {
    updates,
    isConnected,
    clearUpdates,
  };
}

// Cache management utilities
export const cacheUtils = {
  clear: () => {
    cache.clear();
  },
  
  clearKey: (key: string) => {
    cache.delete(key);
  },
  
  getSize: () => {
    return cache.size;
  },
  
  getKeys: () => {
    return Array.from(cache.keys());
  },
  
  invalidateExpired: () => {
    const now = Date.now();
    for (const [key, value] of cache.entries()) {
      if (now - value.timestamp > value.ttl) {
        cache.delete(key);
      }
    }
  },
};