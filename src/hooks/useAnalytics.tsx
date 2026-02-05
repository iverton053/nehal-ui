import { useEffect, useRef, useCallback, useState } from 'react';
import { apiClient } from '../services/api';
import { consentManager, CookiePreferences } from '../services/consentManager';

interface AnalyticsEvent {
  eventType: string;
  pagePath?: string;
  widgetType?: string;
  sessionId: string;
  visitorId: string;
  duration?: number;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  referrer?: string;
}

interface UseAnalyticsOptions {
  portalId: string;
  userId?: string;
  enabled?: boolean;
}

// Generate a unique visitor ID that persists across sessions
const getVisitorId = (): string => {
  let visitorId = localStorage.getItem('portal_visitor_id');
  if (!visitorId) {
    visitorId = `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('portal_visitor_id', visitorId);
  }
  return visitorId;
};

// Generate a session ID that changes per browser session
const getSessionId = (): string => {
  let sessionId = sessionStorage.getItem('portal_session_id');
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    sessionStorage.setItem('portal_session_id', sessionId);
  }
  return sessionId;
};

// API helper for analytics
const analyticsApi = {
  async recordEvents(portalId: string, userId: string | undefined, events: AnalyticsEvent[]) {
    const response = await apiClient.post('/portal-analytics/events', {
      portalId,
      userId,
      events
    });
    return response.data;
  },

  async getSummary(portalId: string, period?: string) {
    const response = await apiClient.get(`/portal-analytics/${portalId}/summary`, {
      params: { period }
    });
    return response.data;
  },

  async getRealtime(portalId: string) {
    const response = await apiClient.get(`/portal-analytics/${portalId}/realtime`);
    return response.data;
  }
};

export const useAnalytics = ({ portalId, userId, enabled = true }: UseAnalyticsOptions) => {
  const sessionStartTime = useRef<number>(Date.now());
  const currentPageStartTime = useRef<number>(Date.now());
  const currentPage = useRef<string>(window.location.pathname);
  const eventQueue = useRef<AnalyticsEvent[]>([]);
  const isFlushingQueue = useRef<boolean>(false);

  // Track consent state - analytics only works if consent is given
  const [analyticsConsent, setAnalyticsConsent] = useState<boolean>(() =>
    consentManager.isAllowed('analytics')
  );

  // Computed enabled state: must be enabled AND have analytics consent
  const isTrackingEnabled = enabled && analyticsConsent;

  // Subscribe to consent changes
  useEffect(() => {
    const unsubscribe = consentManager.subscribe((preferences: CookiePreferences) => {
      const newConsent = preferences.analytics;
      setAnalyticsConsent(newConsent);

      if (!newConsent) {
        // Clear the event queue when consent is revoked
        eventQueue.current = [];
        console.log('[Analytics] Tracking disabled - user revoked consent');
      } else {
        console.log('[Analytics] Tracking enabled - user granted consent');
      }
    });

    return unsubscribe;
  }, []);

  // Initialize analytics session
  useEffect(() => {
    if (!isTrackingEnabled || !portalId) return;

    // Track session start
    trackEvent('session_start', {
      pagePath: window.location.pathname,
      referrer: document.referrer
    });

    // Track page view
    trackPageView(window.location.pathname);

    // Set up periodic flush of events
    const flushInterval = setInterval(() => {
      flushEventQueue();
    }, 10000); // Flush every 10 seconds

    // Flush events before page unload
    const handleBeforeUnload = () => {
      if (!isTrackingEnabled) return;

      trackEvent('session_end', {
        metadata: { session_duration: Date.now() - sessionStartTime.current }
      });
      flushEventQueue(true); // Synchronous flush
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // Track page visibility changes
    const handleVisibilityChange = () => {
      if (!isTrackingEnabled) return;

      if (document.visibilityState === 'hidden') {
        trackEvent('page_hidden', {
          pagePath: currentPage.current,
          duration: Date.now() - currentPageStartTime.current
        });
      } else {
        trackEvent('page_visible', {
          pagePath: currentPage.current
        });
        currentPageStartTime.current = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(flushInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      // Final flush
      if (isTrackingEnabled) {
        flushEventQueue(true);
      }
    };
  }, [portalId, isTrackingEnabled]);

  const trackEvent = useCallback((eventType: string, data: Partial<AnalyticsEvent> = {}) => {
    // Check consent before tracking
    if (!isTrackingEnabled || !portalId) {
      return;
    }

    const event: AnalyticsEvent = {
      eventType,
      sessionId: getSessionId(),
      visitorId: getVisitorId(),
      ipAddress: '', // Will be filled by backend
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      ...data
    };

    // Add to queue for batch processing
    eventQueue.current.push(event);
  }, [isTrackingEnabled, portalId]);

  const trackPageView = useCallback((pagePath: string) => {
    if (!isTrackingEnabled) return;

    // Track time spent on previous page
    if (currentPage.current && currentPage.current !== pagePath) {
      trackEvent('page_view_end', {
        pagePath: currentPage.current,
        duration: Date.now() - currentPageStartTime.current
      });
    }

    // Track new page view
    currentPage.current = pagePath;
    currentPageStartTime.current = Date.now();

    trackEvent('page_view', {
      pagePath
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackWidgetView = useCallback((widgetType: string, metadata?: Record<string, any>) => {
    if (!isTrackingEnabled) return;

    trackEvent('widget_view', {
      widgetType,
      pagePath: currentPage.current,
      metadata
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackWidgetInteraction = useCallback((widgetType: string, action: string, metadata?: Record<string, any>) => {
    if (!isTrackingEnabled) return;

    trackEvent('widget_interaction', {
      widgetType,
      pagePath: currentPage.current,
      metadata: {
        action,
        ...metadata
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackDownload = useCallback((fileName: string, fileType: string, fileSize?: number) => {
    if (!isTrackingEnabled) return;

    trackEvent('download', {
      pagePath: currentPage.current,
      metadata: {
        file_name: fileName,
        file_type: fileType,
        file_size: fileSize
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackSearch = useCallback((query: string, resultsCount?: number) => {
    if (!isTrackingEnabled) return;

    trackEvent('search', {
      pagePath: currentPage.current,
      metadata: {
        query,
        results_count: resultsCount
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackError = useCallback((errorType: string, errorMessage: string, metadata?: Record<string, any>) => {
    // Error tracking may be allowed even without full analytics consent
    // as it's often considered necessary for app functionality
    if (!enabled || !portalId) return;

    trackEvent('error', {
      pagePath: currentPage.current,
      metadata: {
        error_type: errorType,
        error_message: errorMessage,
        ...metadata
      }
    });
  }, [enabled, portalId, trackEvent]);

  const trackCustomEvent = useCallback((eventName: string, metadata?: Record<string, any>) => {
    if (!isTrackingEnabled) return;

    trackEvent('custom_event', {
      pagePath: currentPage.current,
      metadata: {
        event_name: eventName,
        ...metadata
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  const flushEventQueue = useCallback(async (synchronous = false) => {
    if (isFlushingQueue.current || eventQueue.current.length === 0) return;

    // Don't flush if consent was revoked
    if (!consentManager.isAllowed('analytics')) {
      eventQueue.current = [];
      return;
    }

    isFlushingQueue.current = true;
    const events = [...eventQueue.current];
    eventQueue.current = [];

    try {
      if (synchronous) {
        // Use sendBeacon for synchronous requests during page unload
        const data = JSON.stringify({
          portalId,
          userId,
          events
        });
        navigator.sendBeacon('/api/portal-analytics/events', data);
      } else {
        // Send to backend API (MongoDB)
        await analyticsApi.recordEvents(portalId, userId, events);
      }
    } catch (error) {
      console.error('Error flushing analytics queue:', error);
      // Re-queue events on failure (only if consent still granted)
      if (consentManager.isAllowed('analytics')) {
        eventQueue.current.unshift(...events);
      }
    } finally {
      isFlushingQueue.current = false;
    }
  }, [portalId, userId]);

  // Performance tracking utilities
  const measurePerformance = useCallback((name: string, fn: () => void | Promise<void>) => {
    if (!isTrackingEnabled) {
      // Still run the function, just don't track
      return fn();
    }

    const start = performance.now();

    const finish = () => {
      const duration = performance.now() - start;
      trackEvent('performance', {
        pagePath: currentPage.current,
        metadata: {
          measurement_name: name,
          duration: Math.round(duration)
        }
      });
    };

    try {
      const result = fn();
      if (result instanceof Promise) {
        return result.finally(finish);
      } else {
        finish();
        return result;
      }
    } catch (error) {
      finish();
      throw error;
    }
  }, [isTrackingEnabled, trackEvent]);

  // A/B testing utilities
  const trackConversion = useCallback((conversionType: string, value?: number, metadata?: Record<string, any>) => {
    if (!isTrackingEnabled) return;

    trackEvent('conversion', {
      pagePath: currentPage.current,
      metadata: {
        conversion_type: conversionType,
        value,
        ...metadata
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  // User behavior tracking
  const trackUserAction = useCallback((action: string, target?: string, metadata?: Record<string, any>) => {
    if (!isTrackingEnabled) return;

    trackEvent('user_action', {
      pagePath: currentPage.current,
      metadata: {
        action,
        target,
        timestamp: Date.now(),
        ...metadata
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  // Heat map data (simplified)
  const trackClick = useCallback((x: number, y: number, element?: string) => {
    if (!isTrackingEnabled) return;

    trackEvent('click', {
      pagePath: currentPage.current,
      metadata: {
        x,
        y,
        element,
        viewport_width: window.innerWidth,
        viewport_height: window.innerHeight
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  const trackScroll = useCallback((scrollDepth: number) => {
    if (!isTrackingEnabled) return;

    trackEvent('scroll', {
      pagePath: currentPage.current,
      metadata: {
        scroll_depth: Math.round(scrollDepth),
        page_height: document.documentElement.scrollHeight,
        viewport_height: window.innerHeight
      }
    });
  }, [isTrackingEnabled, trackEvent]);

  return {
    // Core tracking functions
    trackEvent,
    trackPageView,
    trackWidgetView,
    trackWidgetInteraction,
    trackDownload,
    trackSearch,
    trackError,
    trackCustomEvent,

    // Performance tracking
    measurePerformance,

    // Conversion tracking
    trackConversion,

    // User behavior
    trackUserAction,
    trackClick,
    trackScroll,

    // Utilities
    flushEventQueue,

    // Session info
    sessionId: getSessionId(),
    visitorId: getVisitorId(),

    // Consent status
    isTrackingEnabled,
    analyticsConsent,
  };
};

// Analytics context provider for easier access
import { createContext, useContext } from 'react';

interface AnalyticsContextType {
  trackEvent: (eventType: string, data?: Partial<AnalyticsEvent>) => void;
  trackPageView: (pagePath: string) => void;
  trackWidgetView: (widgetType: string, metadata?: Record<string, any>) => void;
  trackWidgetInteraction: (widgetType: string, action: string, metadata?: Record<string, any>) => void;
  trackDownload: (fileName: string, fileType: string, fileSize?: number) => void;
  trackSearch: (query: string, resultsCount?: number) => void;
  trackError: (errorType: string, errorMessage: string, metadata?: Record<string, any>) => void;
  trackCustomEvent: (eventName: string, metadata?: Record<string, any>) => void;
  measurePerformance: (name: string, fn: () => void | Promise<void>) => void | Promise<void>;
  trackConversion: (conversionType: string, value?: number, metadata?: Record<string, any>) => void;
  trackUserAction: (action: string, target?: string, metadata?: Record<string, any>) => void;
  trackClick: (x: number, y: number, element?: string) => void;
  trackScroll: (scrollDepth: number) => void;
  isTrackingEnabled: boolean;
  analyticsConsent: boolean;
}

const AnalyticsContext = createContext<AnalyticsContextType | null>(null);

export const useAnalyticsContext = () => {
  const context = useContext(AnalyticsContext);
  if (!context) {
    throw new Error('useAnalyticsContext must be used within an AnalyticsProvider');
  }
  return context;
};

export const AnalyticsProvider: React.FC<{
  children: React.ReactNode;
  portalId: string;
  userId?: string;
  enabled?: boolean;
}> = ({ children, portalId, userId, enabled = true }) => {
  const analytics = useAnalytics({ portalId, userId, enabled });

  return (
    <AnalyticsContext.Provider value={analytics}>
      {children}
    </AnalyticsContext.Provider>
  );
};
