/**
 * DashboardLayout
 *
 * Wrapper component that syncs React Router params with the dashboard state.
 * This enables URL-based navigation while maintaining backwards compatibility
 * with the existing activeSection state management.
 */

import { useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import Dashboard from '../components/Dashboard';
import AuthGuard from '../components/auth/AuthGuard';
import { SecurityProvider } from '../contexts/SecurityContext';
import { ToastProvider } from '../contexts/ToastContext';
import ErrorBoundary from '../components/ErrorBoundary';
import SecurityMonitor from '../components/security/SecurityMonitor';
import ToastNotifications from '../components/notifications/ToastNotifications';
import EditClientModal from '../components/client/EditClientModal';
// ClientOnboardingWizard removed - onboarding now handled in CRM section
import CookieConsentBanner from '../components/compliance/CookieConsentBanner';
import SkipLink from '../components/common/SkipLink';
import { useAppStore } from '../stores';
// import { useRealTimeUpdates } from '../hooks/useApiData'; // DISABLED to fix hang
import { isValidSection, DashboardSection } from './index';
import { consentManager } from '../services/consentManager';

const DashboardLayout = () => {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { activeSection, setActiveSection } = useAppStore();
  // const { isConnected } = useRealTimeUpdates(); // DISABLED to fix hang
  const isConnected = true; // Assume connected for now

  // Track if we're currently syncing to prevent feedback loops
  const isSyncingFromUrl = useRef(false);
  // Track activeSection in a ref to avoid re-running URL->state effect when state changes
  const activeSectionRef = useRef(activeSection);

  // Keep ref in sync with state
  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  /**
   * Sync URL section param to app state on mount and URL changes
   * This is the PRIMARY sync direction - URL is the source of truth
   * NOTE: We use activeSectionRef instead of activeSection in dependencies
   * to prevent this effect from running when activeSection changes (which would
   * incorrectly revert state changes made by other components)
   */
  useEffect(() => {
    if (section && isValidSection(section)) {
      // URL has a valid section, update app state
      if (activeSectionRef.current !== section) {
        isSyncingFromUrl.current = true;
        setActiveSection(section);
        // Reset sync flag after a tick to allow React to process the state change
        requestAnimationFrame(() => {
          isSyncingFromUrl.current = false;
        });
      }
    } else if (!section && location.pathname === '/dashboard') {
      // At /dashboard without section, redirect to overview
      navigate('/dashboard/overview', { replace: true });
    } else if (location.pathname === '/' || location.pathname === '') {
      // At root, redirect to dashboard overview
      navigate('/dashboard/overview', { replace: true });
    }
  }, [section, location.pathname, setActiveSection, navigate]);

  /**
   * Sync app state changes back to URL
   * This handles programmatic state changes (e.g., from custom events or internal navigation)
   * SKIP if the state change came from URL sync (prevents feedback loop)
   */
  useEffect(() => {
    // Skip if we're syncing from URL - prevents the flickering feedback loop
    if (isSyncingFromUrl.current) return;

    // Listen for section changes from app state
    const expectedPath = `/dashboard/${activeSection}`;

    if (location.pathname !== expectedPath && isValidSection(activeSection)) {
      // App state changed independently, update URL to match
      navigate(expectedPath, { replace: false });
    }
  }, [activeSection, location.pathname, navigate]);

  /**
   * Handle browser back/forward navigation
   */
  useEffect(() => {
    const handlePopState = () => {
      const pathSection = window.location.pathname.split('/dashboard/')[1]?.split('/')[0];
      if (pathSection && isValidSection(pathSection)) {
        setActiveSection(pathSection as DashboardSection);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [setActiveSection]);

  /**
   * Initialize consent manager on app startup
   * This enables analytics/marketing scripts if user previously consented
   */
  useEffect(() => {
    consentManager.initialize();
  }, []);

  return (
    <ToastProvider position="bottom-right">
      <SecurityProvider
        config={{
          csrfProtection: true,
          strictMode: true,
          sessionTimeout: 2 * 60 * 60 * 1000, // 2 hours
          requireSecureConnection: window.location.protocol === 'https:',
        }}
      >
        <ErrorBoundary>
          <AuthGuard>
            {/* Skip Link for keyboard navigation */}
            <SkipLink targetId="main-content" />

            <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
              <Dashboard />

              {/* Connection status indicator */}
              {!isConnected && (
                <div className="fixed bottom-4 right-4 bg-warning text-white px-4 py-2 rounded-lg shadow-theme z-50">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-yellow-300 rounded-full animate-pulse"></div>
                    <span className="text-sm">Reconnecting...</span>
                  </div>
                </div>
              )}

              {/* Security Monitor */}
              <SecurityMonitor />

              {/* Toast Notifications */}
              <ToastNotifications />

              {/* Edit Client Modal */}
              <EditClientModal />

              {/* GDPR Cookie Consent Banner */}
              <CookieConsentBanner />
            </div>
          </AuthGuard>
        </ErrorBoundary>
      </SecurityProvider>
    </ToastProvider>
  );
};

export default DashboardLayout;
