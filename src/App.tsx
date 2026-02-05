import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { useUserStore, useAppStore } from './stores';
import { useNotificationStore } from './stores/notificationStore';
import { cleanupCRMStore } from './stores/crmStore';
import { cleanupPredictiveAnalyticsStore } from './stores/predictiveAnalyticsStore';
import { useRealTimeUpdates } from './hooks/useApiData';
import { dataTrackingService } from './services/dataTracking';
import { useThemeIntegration } from './hooks/useThemeIntegration';
import { useSettingsEffects } from './hooks/useSettingsEffects';
import { analytics } from './services/analytics';
import { router } from './routes';

// Create a client with optimized defaults for caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (was cacheTime)
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

/**
 * AppInitializer
 * Handles app-wide initialization and side effects
 */
function AppInitializer() {
  const { loadFromStorage: loadUser } = useUserStore();
  const { addNotification } = useAppStore();
  const { loadNotifications } = useNotificationStore();
  // const { updates } = useRealTimeUpdates(); // DISABLED to fix hang
  const updates: any[] = []; // Empty array for now

  // Initialize theme integration
  useThemeIntegration();

  // Initialize settings effects
  useSettingsEffects();

  // Track page views on mount
  useEffect(() => {
    analytics.trackPageView(window.location.pathname);
  }, []);

  // Initialize stores on app load - run only once on mount
  useEffect(() => {
    loadUser();
    loadNotifications();

    // Track app start
    dataTrackingService.trackUserAction('app_started', 'app', {
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
    });

    // Cleanup function to prevent memory leaks when app unmounts
    return () => {
      cleanupCRMStore();
      cleanupPredictiveAnalyticsStore();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty deps - run only once

  // Handle real-time updates
  useEffect(() => {
    if (updates.length > 0) {
      const latestUpdate = updates[0];

      switch (latestUpdate.type) {
        case 'notification':
          addNotification(latestUpdate.data);
          break;
        case 'stats_update':
          // Handle stats updates if needed
          break;
        case 'automation_progress':
          // Handle automation progress updates if needed
          break;
        default:
          console.log('Unknown update type:', latestUpdate.type);
      }
    }
  }, [updates, addNotification]);

  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        {/* App-wide initialization */}
        <AppInitializer />

        {/* React Router handles all routing */}
        <RouterProvider router={router} />
      </ErrorBoundary>
    </QueryClientProvider>
  );
}

export default App;