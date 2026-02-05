import { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';
import Icon from './Icon';
import QuickStatsCard from './widgets/QuickStatsCard';
import CommandBar from './CommandBar';
import WelcomeModal from './onboarding/WelcomeModal';
import GuidedTour from './onboarding/GuidedTour';
import { dashboardTourSteps } from '../config/tourSteps';
import { SectionErrorBoundary, DashboardErrorBoundary, LoadingSpinner } from './common';
import { KeyboardShortcutsHelp } from './ui';

// Lazy-loaded components for better performance
const HistoryCenter = lazy(() => import('./HistoryCenter'));
const Analytics = lazy(() => import('./Analytics'));
const EnhancedReports = lazy(() => import('./EnhancedReports'));
const Settings = lazy(() => import('./Settings'));
const TeamManagement = lazy(() => import('../pages/TeamManagementPage'));
const PortalManagement = lazy(() => import('./client-portal/PortalManagement'));
const FinancialSection = lazy(() => import('./financial/FinancialSection'));
const PredictiveAnalytics = lazy(() => import('./PredictiveAnalytics'));
const EnhancedAdCampaignManager = lazy(() => import('./ad-campaign/EnhancedAdCampaignManager'));
const EnhancedCRMManager = lazy(() => import('./crm/EnhancedCRMManager'));
const IntegrationsMarketplace = lazy(() => import('./integrations/IntegrationsMarketplace'));
const EmailMarketingDashboard = lazy(() => import('./email-marketing/EmailMarketingDashboard'));
const SocialMediaDashboard = lazy(() => import('./social-media/SocialMediaDashboard'));
const AutomationDashboard = lazy(() => import('./automation/AutomationDashboard'));
const OverviewDashboard = lazy(() => import('./overview/OverviewDashboard'));
const CommunicationHub = lazy(() => import('./communication/CommunicationHub'));
const FileManager = lazy(() => import('./file-manager/FileManager'));
const NotesBoard = lazy(() => import('./notes/NotesBoard'));
const BrandAssetsPage = lazy(() => import('./brand-assets/BrandAssetsPage'));
const ApprovalBoard = lazy(() => import('./content-approval/ApprovalBoard'));
const WorkflowHub = lazy(() => import('./dashboard/WorkflowHub'));
const SEODashboard = lazy(() => import('./seo/SEODashboard'));
const AnalyticsDashboard = lazy(() => import('./analytics/AnalyticsDashboard'));
const HorizontalNavigatorDemo = lazy(() => import('./demos/HorizontalNavigatorDemo'));
const AIScriptGenerator = lazy(() => import('./content-generation/AIScriptGenerator'));
const BlogPostGenerator = lazy(() => import('./content-generation/BlogPostGenerator'));
const LandingPageCopyGenerator = lazy(() => import('./content-generation/LandingPageCopyGenerator'));
const AdCopyGenerator = lazy(() => import('./content-generation/AdCopyGenerator'));
const ContentRepurposer = lazy(() => import('./content-generation/ContentRepurposer'));
const AIContentStudio = lazy(() => import('./ai-content-studio/AIContentStudio'));
const TaskManagement = lazy(() => import('./tasks/TaskManagement'));
// ClientOnboardingDashboard removed - now using CRM Onboarding tab
// TimeTrackingDashboard removed - now using Financial section's Time Tracking tab
const KnowledgeBasePage = lazy(() => import('./knowledge-base/KnowledgeBasePage'));
const ColdEmailDashboard = lazy(() => import('./cold-email/ColdEmailDashboard'));

import { useUserStore, useAppStore } from '../stores';
import { isSectionAllowedOnMobile } from '../utils/constants';
import MobileRestrictionBanner from './mobile/MobileRestrictionBanner';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { markWelcomeSeen, getPrivacyPreferences } from '../services/userPreferencesService';
import { useAICopilotStore } from '../stores/aiCopilotStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import AICopilotPanel from './AICopilotPanel';
import ActivityStream from './ActivityStream';
import { useAnalytics, useAutomations } from '../hooks/useApiData';
import { useRealTimeDashboard } from '../hooks/useRealTimeDashboard';
import RealTimeMetricsWidget from './widgets/RealTimeMetricsWidget';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

interface EnhancedDashboardProps {
  clientData?: any;
}

// Helper component to wrap lazy components with Suspense and SectionErrorBoundary
interface LazyWrapperProps {
  children: React.ReactNode;
  sectionName: string;
  onNavigateBack?: () => void;
}

const LazyWrapper = ({ children, sectionName, onNavigateBack }: LazyWrapperProps) => (
  <SectionErrorBoundary
    sectionName={sectionName}
    onNavigateBack={onNavigateBack}
  >
    <Suspense fallback={<LoadingSpinner size="lg" text={`Loading ${sectionName}...`} className="min-h-[400px]" />}>
      {children}
    </Suspense>
  </SectionErrorBoundary>
);

const EnhancedDashboard = ({ clientData: propClientData }: EnhancedDashboardProps) => {
  const { user, updateMetrics } = useUserStore();
  const { user: authUser, isAuthenticated, getUserDisplayName } = useCustomAuthStore();
  const {
    activeSection,
    setActiveSection,
    commandPaletteOpen,
    setCommandPaletteOpen,
    getUnreadCount,
    isLoading,
    error,
  } = useAppStore();
  const { isPanelOpen: isAICopilotOpen, isMinimized: isAICopilotMinimized, togglePanel: toggleAICopilot, closePanel: closeAICopilot } = useAICopilotStore();
  const { isVisible: isActivityStreamVisible, toggleVisibility: toggleActivityStream } = useActivityStreamStore();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);

  // Tour steps imported from config/tourSteps.ts
  const tourSteps = dashboardTourSteps;

  // Fetch data using hooks
  const { data: analytics, loading: analyticsLoading } = useAnalytics('24h');
  const { loading: automationsLoading } = useAutomations();

  // Real-time dashboard data - DISABLED to fix dashboard hang issue
  // TODO: Re-enable once WebSocket stability is improved
  // const {
  //   metrics: _realTimeMetrics,
  //   alerts: _realTimeAlerts,
  //   isConnected: _dashboardConnected,
  //   isLoading: _dashboardLoading,
  //   error: _dashboardError,
  //   lastUpdated: _dashboardLastUpdated,
  //   forceRefresh: _refreshDashboard
  // } = useRealTimeDashboard({
  //   autoConnect: true,
  //   updateInterval: 30000
  // });

  // Update current time every second for real-time display
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now);
    };
    
    // Update immediately
    updateTime();
    
    // Then update every second for real-time clock display
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Mobile detection
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile && !sidebarCollapsed) {
        setSidebarCollapsed(true);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [sidebarCollapsed]);

  // Mobile restriction: redirect to communication hub if on non-allowed section
  useEffect(() => {
    if (isMobile && !isSectionAllowedOnMobile(activeSection)) {
      setActiveSection('communication');
    }
  }, [isMobile, activeSection, setActiveSection]);

  // Initialize keyboard shortcuts hook - connects shortcuts to actual actions
  useKeyboardShortcuts({
    onOpenCommandPalette: () => setCommandPaletteOpen(true),
    onOpenKeyboardShortcuts: () => setShowKeyboardShortcuts(true),
  });

  // Listen for custom event from UserMenu and handle Escape key for closing modals
  useEffect(() => {
    const handleOpenKeyboardShortcuts = () => {
      setShowKeyboardShortcuts(true);
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setShowKeyboardShortcuts(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    window.addEventListener('open-keyboard-shortcuts', handleOpenKeyboardShortcuts);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      window.removeEventListener('open-keyboard-shortcuts', handleOpenKeyboardShortcuts);
    };
  }, [setCommandPaletteOpen]);

  // Update metrics when analytics data changes
  useEffect(() => {
    if (analytics?.summary) {
      updateMetrics({
        active_automations: analytics.summary.totalSessions || user?.metrics.active_automations || 0,
        // You can update other metrics based on analytics data
      });
    }
  }, [analytics, updateMetrics, user?.metrics.active_automations]);


  // Show welcome modal for first-time users
  useEffect(() => {
    const checkWelcomeStatus = async () => {
      // First check localStorage
      const localHasSeenWelcome = localStorage.getItem('iverton_welcome_seen');
      if (localHasSeenWelcome) {
        return; // Already seen locally
      }

      // If authenticated, check backend preferences
      if (isAuthenticated && authUser) {
        try {
          const backendPrefs = await getPrivacyPreferences();
          if (backendPrefs?.hasSeenWelcome) {
            // User has already seen welcome (stored in their account)
            // Also set localStorage to avoid re-checking
            localStorage.setItem('iverton_welcome_seen', 'true');
            return;
          }
        } catch (error) {
          console.warn('Failed to check backend preferences:', error);
        }

        // Show welcome modal with a small delay
        const timer = setTimeout(() => {
          setShowWelcomeModal(true);
        }, 500);
        return () => clearTimeout(timer);
      }
    };

    checkWelcomeStatus();
  }, [isAuthenticated, authUser]);

  // Listen for navigation events from child components (e.g., getting started cards)
  useEffect(() => {
    const handleNavigate = (event: CustomEvent) => {
      if (event.detail) {
        setActiveSection(event.detail);
      }
    };
    window.addEventListener('navigate-section', handleNavigate as EventListener);
    return () => window.removeEventListener('navigate-section', handleNavigate as EventListener);
  }, [setActiveSection]);

  // Auth check disabled for local development
  // if (!isAuthenticated || !authUser) {
  //   return null; // This should be handled by App.tsx
  // }

  // Use userStore.user if available (synced from auth), otherwise build from authUser
  const clientData = useMemo(() => {
    if (propClientData) return propClientData;
    if (user) return user;
    // Fallback to auth user if userStore hasn't synced yet
    if (authUser) {
      return {
        id: authUser.id,
        username: authUser.username,
        client_name: authUser.full_name || authUser.username,
        company: authUser.company || 'Iverton AI',
      };
    }
    // Default fallback for local development
    return {
      id: 'dev-user',
      username: 'Developer',
      client_name: 'Dev User',
      company: 'Iverton AI',
    };
  }, [propClientData, user, authUser]);
  const unreadNotifications = useMemo(() => getUnreadCount(), [getUnreadCount]);

  // Helper function to render section content - fixes flickering by ensuring single child in AnimatePresence
  const renderSectionContent = () => {
    switch (activeSection) {
      case 'overview':
        return (
          <LazyWrapper sectionName="Overview Dashboard" onNavigateBack={() => setActiveSection('overview')}>
            <OverviewDashboard />
          </LazyWrapper>
        );
      case 'workflow-hub':
        return (
          <LazyWrapper sectionName="Workflow Hub" onNavigateBack={() => setActiveSection('overview')}>
            <WorkflowHub />
          </LazyWrapper>
        );
      case 'history':
        return (
          <LazyWrapper sectionName="History Center" onNavigateBack={() => setActiveSection('overview')}>
            <HistoryCenter />
          </LazyWrapper>
        );
      case 'analytics':
        return (
          <LazyWrapper sectionName="Analytics Dashboard" onNavigateBack={() => setActiveSection('overview')}>
            <AnalyticsDashboard />
          </LazyWrapper>
        );
      case 'reports':
        return (
          <LazyWrapper sectionName="Reports" onNavigateBack={() => setActiveSection('overview')}>
            <EnhancedReports />
          </LazyWrapper>
        );
      case 'team':
        return (
          <LazyWrapper sectionName="Team Management" onNavigateBack={() => setActiveSection('overview')}>
            <TeamManagement />
          </LazyWrapper>
        );
      case 'financial':
        return (
          <LazyWrapper sectionName="Financials" onNavigateBack={() => setActiveSection('overview')}>
            <FinancialSection />
          </LazyWrapper>
        );
      case 'portals':
        return (
          <LazyWrapper sectionName="Portal Management" onNavigateBack={() => setActiveSection('overview')}>
            <PortalManagement />
          </LazyWrapper>
        );
      case 'predictive':
        return (
          <LazyWrapper sectionName="Predictive Analytics" onNavigateBack={() => setActiveSection('overview')}>
            <PredictiveAnalytics />
          </LazyWrapper>
        );
      case 'campaigns':
        return (
          <LazyWrapper sectionName="Campaign Manager" onNavigateBack={() => setActiveSection('overview')}>
            <EnhancedAdCampaignManager />
          </LazyWrapper>
        );
      case 'crm':
        return (
          <LazyWrapper sectionName="CRM" onNavigateBack={() => setActiveSection('overview')}>
            <EnhancedCRMManager />
          </LazyWrapper>
        );
      case 'integrations':
        return (
          <LazyWrapper sectionName="Integrations" onNavigateBack={() => setActiveSection('overview')}>
            <IntegrationsMarketplace />
          </LazyWrapper>
        );
      case 'email-marketing':
        return (
          <LazyWrapper sectionName="Email Campaigns" onNavigateBack={() => setActiveSection('overview')}>
            <EmailMarketingDashboard />
          </LazyWrapper>
        );
      case 'cold-email':
        return (
          <LazyWrapper sectionName="Cold Email Outreach" onNavigateBack={() => setActiveSection('overview')}>
            <ColdEmailDashboard />
          </LazyWrapper>
        );
      case 'social-media':
        return (
          <LazyWrapper sectionName="Social Media" onNavigateBack={() => setActiveSection('overview')}>
            <SocialMediaDashboard />
          </LazyWrapper>
        );
      case 'seo':
        return (
          <LazyWrapper sectionName="SEO Tools" onNavigateBack={() => setActiveSection('overview')}>
            <SEODashboard />
          </LazyWrapper>
        );
      case 'communication':
        return (
          <LazyWrapper sectionName="Communication Hub" onNavigateBack={() => setActiveSection('overview')}>
            <CommunicationHub />
          </LazyWrapper>
        );
      case 'file-manager':
        return (
          <LazyWrapper sectionName="File Manager" onNavigateBack={() => setActiveSection('overview')}>
            <FileManager />
          </LazyWrapper>
        );
      case 'brand-assets':
        return (
          <LazyWrapper sectionName="Brand Assets" onNavigateBack={() => setActiveSection('overview')}>
            <BrandAssetsPage />
          </LazyWrapper>
        );
      case 'content-approval':
        return (
          <LazyWrapper sectionName="Content Approval" onNavigateBack={() => setActiveSection('overview')}>
            <div className="p-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <h1 className="text-3xl font-bold text-white mb-2">Content Approval Workflow</h1>
                <p className="text-gray-400">Streamline your content approval process from creation to publication</p>
              </motion.div>
              <ApprovalBoard />
            </div>
          </LazyWrapper>
        );
      case 'notes':
        return (
          <LazyWrapper sectionName="Notes Board" onNavigateBack={() => setActiveSection('overview')}>
            <NotesBoard />
          </LazyWrapper>
        );
      case 'knowledge-base':
        return (
          <LazyWrapper sectionName="Knowledge Base" onNavigateBack={() => setActiveSection('overview')}>
            <KnowledgeBasePage />
          </LazyWrapper>
        );
      case 'settings':
        return (
          <LazyWrapper sectionName="Settings" onNavigateBack={() => setActiveSection('overview')}>
            <Settings />
          </LazyWrapper>
        );
      case 'widget-navigator-demo':
        return (
          <LazyWrapper sectionName="Widget Navigator" onNavigateBack={() => setActiveSection('overview')}>
            <HorizontalNavigatorDemo />
          </LazyWrapper>
        );
      case 'tasks':
        return (
          <LazyWrapper sectionName="Task Management" onNavigateBack={() => setActiveSection('overview')}>
            <TaskManagement />
          </LazyWrapper>
        );
      // time-tracking case removed - now handled within Financial section
      // client-onboarding case removed - now handled within CRM section
      case 'automations':
        return (
          <LazyWrapper sectionName="Automations" onNavigateBack={() => setActiveSection('overview')}>
            <AutomationDashboard />
          </LazyWrapper>
        );
      case 'ai-script-generator':
        return (
          <LazyWrapper sectionName="AI Script Generator" onNavigateBack={() => setActiveSection('overview')}>
            <AIScriptGenerator />
          </LazyWrapper>
        );
      case 'blog-post-generator':
        return (
          <LazyWrapper sectionName="Blog Post Generator" onNavigateBack={() => setActiveSection('overview')}>
            <BlogPostGenerator />
          </LazyWrapper>
        );
      case 'landing-page-copy-generator':
        return (
          <LazyWrapper sectionName="Landing Page Copy" onNavigateBack={() => setActiveSection('overview')}>
            <LandingPageCopyGenerator />
          </LazyWrapper>
        );
      case 'ad-copy-generator':
        return (
          <LazyWrapper sectionName="Ad Copy Generator" onNavigateBack={() => setActiveSection('overview')}>
            <AdCopyGenerator />
          </LazyWrapper>
        );
      case 'content-repurposer':
        return (
          <LazyWrapper sectionName="Content Repurposer" onNavigateBack={() => setActiveSection('overview')}>
            <ContentRepurposer />
          </LazyWrapper>
        );
      case 'ai-content-studio':
        return (
          <LazyWrapper sectionName="AI Content Studio" onNavigateBack={() => setActiveSection('overview')}>
            <AIContentStudio onBack={() => setActiveSection('overview')} />
          </LazyWrapper>
        );
      default:
        return (
          <LazyWrapper sectionName="Overview Dashboard" onNavigateBack={() => setActiveSection('overview')}>
            <OverviewDashboard />
          </LazyWrapper>
        );
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 relative">
      {/* Background Effects - Static gradients to prevent flickering */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 -left-1/4 w-[800px] h-[800px] bg-gradient-to-r from-purple-600/15 via-violet-600/10 to-fuchsia-600/12 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 -right-1/4 w-[600px] h-[600px] bg-gradient-to-r from-blue-600/10 via-indigo-600/15 to-purple-600/12 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-gradient-to-r from-violet-600/8 to-purple-600/12 rounded-full blur-2xl"></div>
      </div>

      {/* Mobile Menu Button */}
      {isMobile && (
        <button
          onClick={() => setShowMobileSidebar(!showMobileSidebar)}
          className="fixed top-4 left-4 z-50 p-3 bg-purple-600 text-white rounded-xl shadow-lg hover:bg-purple-700 transition-colors lg:hidden"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      )}

      {/* Mobile Sidebar Overlay */}
      {isMobile && showMobileSidebar && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

      {/* Fixed Sidebar */}
      <div className={`${
        isMobile 
          ? `fixed top-0 left-0 h-screen z-50 transform transition-transform duration-300 ${
              showMobileSidebar ? 'translate-x-0' : '-translate-x-full'
            } w-64`
          : `${sidebarCollapsed ? 'w-20' : 'w-64'} transition-[width] duration-300 fixed top-0 left-0 h-screen z-40`
      }`}>
        <Sidebar
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          clientData={clientData}
          isCollapsed={!isMobile && sidebarCollapsed}
          onToggleCollapse={isMobile ? undefined : setSidebarCollapsed}
          isMobile={isMobile}
          onMobileNavigate={() => setShowMobileSidebar(false)}
        />
      </div>

      {/* Main Content with Left Margin */}
      <div className={`${
        isMobile
          ? 'ml-0'
          : sidebarCollapsed ? 'ml-20' : 'ml-64'
      } ${isAICopilotOpen && !isMobile ? (isAICopilotMinimized ? 'mr-16' : 'mr-80') : ''} transition-[margin] duration-300 min-h-screen flex flex-col relative`}>
        <div className={`${isMobile ? 'mt-16' : ''}`}>
          <TopHeader
            activeSection={activeSection}
            currentTime={currentTime}
            setShowCommandPalette={setCommandPaletteOpen}
            setActiveSection={setActiveSection}
            notifications={unreadNotifications}
            clientData={clientData}
            isMobile={isMobile}
          />
        </div>

        <main
            id="main-content"
            tabIndex={-1}
            className={`flex-1 p-2 sm:p-4 lg:p-6 overflow-auto focus:outline-none ${isActivityStreamVisible ? 'pb-16' : ''}`}
            role="main"
            aria-label="Main content area"
            data-tour="main-content"
          >
          <div className="max-w-7xl mx-auto">
            {/* Mobile Restriction Banner */}
            {isMobile && (
              <MobileRestrictionBanner
                activeSection={activeSection}
                onNavigate={setActiveSection}
              />
            )}
            {/* Render section content with single motion.div to prevent flickering */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15, ease: "easeOut" }}
              >
                {renderSectionContent()}
              </motion.div>
            </AnimatePresence>

          </div>
        </main>
      </div>

      {/* Modals */}
      <WelcomeModal
        isOpen={showWelcomeModal}
        onClose={async () => {
          setShowWelcomeModal(false);
          // Save to localStorage
          localStorage.setItem('iverton_welcome_seen', 'true');
          // Also save to backend (persists across devices/logins)
          if (isAuthenticated) {
            await markWelcomeSeen();
          }
        }}
        userName={getUserDisplayName ? getUserDisplayName() : (authUser?.full_name || authUser?.username || 'there')}
        planName="Starter"
        onAddClient={() => {
          window.location.href = '/dashboard/crm?tab=onboarding';
        }}
        onTakeTour={() => {
          setActiveSection('overview');
          // Ensure sidebar is expanded for the tour
          if (sidebarCollapsed) {
            setSidebarCollapsed(false);
          }
          // Small delay to let the sidebar expand before starting tour
          setTimeout(() => setShowTour(true), 300);
        }}
      />

      <GuidedTour
        isActive={showTour}
        onClose={() => setShowTour(false)}
        onComplete={() => {
          setShowTour(false);
          localStorage.setItem('iverton_tour_completed', 'true');
        }}
        steps={tourSteps}
      />

      <CommandBar
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      <KeyboardShortcutsHelp
        isOpen={showKeyboardShortcuts}
        onClose={() => setShowKeyboardShortcuts(false)}
      />

      {/* Activity Stream */}
      <ActivityStream
        isVisible={isActivityStreamVisible}
        onToggle={toggleActivityStream}
        sidebarCollapsed={sidebarCollapsed}
        isAICopilotOpen={isAICopilotOpen}
        isAICopilotMinimized={isAICopilotMinimized}
      />

      {/* AI Copilot Panel */}
      <AICopilotPanel
        isOpen={isAICopilotOpen}
        onClose={closeAICopilot}
        onToggle={toggleAICopilot}
      />
    </div>
  );
};

// Wrap the entire dashboard with root-level error boundary
const Dashboard = (props: EnhancedDashboardProps) => (
  <DashboardErrorBoundary>
    <EnhancedDashboard {...props} />
  </DashboardErrorBoundary>
);

export default Dashboard;