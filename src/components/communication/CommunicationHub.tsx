import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Calendar,
  Search,
  Settings,
  Send,
  Loader2,
  Shield
} from 'lucide-react';
import { EnhancedBadge, StatusIndicator } from '../ui/EnhancedVisualHierarchy';
import { useOverviewStore } from '../../stores';
import { useCommunicationStore } from '../../stores/communicationStore';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { useCRMStore } from '../../stores/crmStore';
import { useCommunicationBridge } from '../../hooks/useCommunicationBridge';
import { useTabState } from '../../hooks/useSectionState';

// Lazy load heavy components to prevent blocking
const InPlatformMessaging = lazy(() => import('./InPlatformMessaging'));
const MeetingScheduler = lazy(() => import('./MeetingScheduler'));
const ChatPermissionManager = lazy(() => import('./ChatPermissionManager'));
// ClientCommunicationLog hidden - automation feature not ready for production

// Loading fallback component
const TabLoadingFallback = () => (
  <div className="flex items-center justify-center py-16">
    <div className="text-center">
      <Loader2 className="w-8 h-8 text-purple-500 animate-spin mx-auto mb-3" />
      <p className="text-gray-400 text-sm">Loading...</p>
    </div>
  </div>
);

interface CommunicationHubProps {
  clientData?: any;
}

const CommunicationHub: React.FC<CommunicationHubProps> = ({ clientData }) => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'messaging' | 'meetings' | 'permissions'>('communication-hub', 'messaging');

  // Get real data from communication store
  const {
    conversations,
    meetings,
    clientCommunicationLogs,
    fetchConversations,
    fetchMeetings,
    fetchClientCommunicationLogs,
  } = useCommunicationStore();

  // Get admin status and pending clients count from bridge
  const { isAdmin, pendingClientsCount } = useCommunicationBridge();

  // Get team and CRM loading functions
  const { loadTeams, teams } = useTeamManagementStore();
  const { loadContacts, contacts: crmContacts } = useCRMStore();

  // Track if data has been fetched to prevent re-fetching
  const [hasFetched, setHasFetched] = useState(false);

  // Fetch data on mount - only once
  // IMPORTANT: Do NOT include fetch functions in dependency array - they are not stable references
  // and will cause infinite re-render loops
  useEffect(() => {
    if (hasFetched) return;

    // Use setTimeout to prevent blocking the main thread on mount
    const timeoutId = setTimeout(() => {
      fetchConversations();
      fetchMeetings();
      fetchClientCommunicationLogs({ limit: 50 });

      // Also load team and CRM data for contacts if not already loaded
      if (!teams || teams.length === 0) {
        loadTeams();
      }
      if (!crmContacts || crmContacts.length === 0) {
        loadContacts();
      }

      setHasFetched(true);
    }, 100);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasFetched]);

  // Calculate real metrics from store data
  const metrics = useMemo(() => {
    const now = new Date();
    const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Unread messages count
    const unreadMessages = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);

    // Total active conversations
    const totalConversations = conversations.length;

    // Upcoming meetings (scheduled/confirmed within next week)
    const upcomingMeetings = meetings.filter(m =>
      (m.status === 'scheduled' || m.status === 'in-progress') &&
      new Date(m.startTime) <= weekFromNow
    ).length;

    // Meetings this week
    const meetingsThisWeek = meetings.filter(m => {
      const meetingDate = new Date(m.startTime);
      return meetingDate >= now && meetingDate <= weekFromNow;
    }).length;

    // Completed meetings
    const completedMeetings = meetings.filter(m => m.status === 'completed').length;

    // Automation metrics - communications from last 7 days
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const recentAutomatedComms = clientCommunicationLogs.filter(log =>
      new Date(log.createdAt) >= sevenDaysAgo
    ).length;

    // Pending approvals count - these need user attention
    const pendingApprovals = clientCommunicationLogs.filter(log =>
      log.status === 'pending_approval'
    ).length;

    // Urgent communications that need attention (includes pending approvals and urgent priority)
    const urgentComms = clientCommunicationLogs.filter(log =>
      log.status === 'pending_approval' ||
      (log.priority === 'urgent' && !['sent', 'delivered', 'read', 'rejected'].includes(log.status))
    ).length;

    // Failed communications
    const failedComms = clientCommunicationLogs.filter(log =>
      log.status === 'failed'
    ).length;

    return {
      unreadMessages,
      totalConversations,
      upcomingMeetings,
      meetingsThisWeek,
      completedMeetings,
      recentAutomatedComms,
      urgentComms,
      pendingApprovals,
      failedComms,
    };
  }, [conversations, meetings, clientCommunicationLogs]);

  // Overview store integration
  const updateCommunication = useOverviewStore(state => state.updateCommunication);

  // Update overview store when communication metrics change (debounced to prevent loops)
  useEffect(() => {
    // Only update if we have fetched data
    if (!hasFetched) return;

    const timeoutId = setTimeout(() => {
      updateCommunication({
        unreadMessages: metrics.unreadMessages,
        upcomingMeetings: metrics.upcomingMeetings,
        activeCheckIns: 0,
        totalConversations: metrics.totalConversations,
        completedMeetings: metrics.completedMeetings,
        checkInResponseRate: 0,
      });
    }, 200);

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.unreadMessages, metrics.upcomingMeetings, metrics.totalConversations, metrics.completedMeetings, hasFetched]);

  const tabs = useMemo(() => {
    const baseTabs = [
      {
        id: 'messaging' as const,
        label: 'Messages',
        icon: MessageCircle,
        count: metrics.unreadMessages,
        color: 'blue'
      },
      {
        id: 'meetings' as const,
        label: 'Meetings',
        icon: Calendar,
        count: metrics.upcomingMeetings,
        color: 'purple'
      },
      // Automation tab hidden - not ready for production
      // {
      //   id: 'automation' as const,
      //   label: 'Automation',
      //   icon: Zap,
      //   count: metrics.pendingApprovals > 0 ? metrics.pendingApprovals : metrics.failedComms,
      //   color: metrics.pendingApprovals > 0 ? 'yellow' : 'green'
      // }
    ];

    // Add permissions tab for admin users
    if (isAdmin) {
      baseTabs.push({
        id: 'permissions' as const,
        label: 'Permissions',
        icon: Shield,
        count: pendingClientsCount,
        color: pendingClientsCount > 0 ? 'yellow' : 'gray'
      });
    }

    return baseTabs;
  }, [metrics, isAdmin, pendingClientsCount]);

  // Callback handlers - wrapped in useCallback to prevent child component re-renders
  // Note: Empty deps are intentional - we access store functions via closure
  // which are stable at the module level
  const handleUnreadChange = useCallback(() => {
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMeetingChange = useCallback(() => {
    fetchMeetings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Callback for automation tab refresh - not used (automation hidden)
  // const handleAutomationChange = useCallback(() => {
  //   fetchClientCommunicationLogs({ limit: 50 });
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  const renderTabContent = () => {
    try {
      switch (activeTab) {
        case 'messaging':
          return (
            <Suspense fallback={<TabLoadingFallback />}>
              <InPlatformMessaging onUnreadChange={handleUnreadChange} />
            </Suspense>
          );
        case 'meetings':
          return (
            <Suspense fallback={<TabLoadingFallback />}>
              <MeetingScheduler onMeetingChange={handleMeetingChange} />
            </Suspense>
          );
        // Automation tab hidden - not ready for production
        // case 'automation':
        //   return (
        //     <Suspense fallback={<TabLoadingFallback />}>
        //       <ClientCommunicationLog
        //         showFilters={true}
        //         showAnalytics={true}
        //         limit={30}
        //       />
        //     </Suspense>
        //   );
        case 'permissions':
          return (
            <Suspense fallback={<TabLoadingFallback />}>
              <ChatPermissionManager />
            </Suspense>
          );
        default:
          return (
            <div className="text-center py-8">
              <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-white font-medium mb-2">Communication Hub</h3>
              <p className="text-gray-400 text-sm">Select a tab to get started</p>
            </div>
          );
      }
    } catch (error) {
      console.error('Error rendering tab content:', error);
      return (
        <div className="text-center py-8">
          <MessageCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-2">Error Loading Content</h3>
          <p className="text-red-400 text-sm">Failed to load {activeTab} content</p>
        </div>
      );
    }
  };

  // Mobile detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className={`${isMobile ? 'p-4' : 'p-6'} space-y-4 md:space-y-6 max-w-7xl mx-auto`}>
      {/* Header */}
      <div className={`flex ${isMobile ? 'flex-col space-y-3' : 'items-center justify-between'}`}>
        <div>
          <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} font-bold text-white mb-1`}>Communication Hub</h1>
          {!isMobile && <p className="text-gray-400">Manage team communication and client meetings</p>}
        </div>
        <div className="flex items-center space-x-3">
          <StatusIndicator status="active" label="Online" />
          <EnhancedBadge variant="success" animate glow>
            Connected
          </EnhancedBadge>
        </div>
      </div>

      {/* Quick Stats - Enhanced Cards */}
      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveTab('messaging')}
          className={`relative overflow-hidden rounded-xl ${isMobile ? 'p-4' : 'p-6'} cursor-pointer transition-all duration-300 ${
            activeTab === 'messaging'
              ? 'bg-gradient-to-br from-blue-500/20 via-blue-600/10 to-transparent border-2 border-blue-500/50 shadow-lg shadow-blue-500/10'
              : 'bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/40 border border-gray-700/50 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/5'
          }`}
        >
          {/* Subtle glow effect */}
          <div className={`absolute inset-0 bg-gradient-to-br from-blue-500/5 to-transparent pointer-events-none ${activeTab === 'messaging' ? 'opacity-100' : 'opacity-0'} transition-opacity`} />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className={`${isMobile ? 'p-2.5' : 'p-3'} rounded-xl bg-gradient-to-br from-blue-500/30 to-blue-600/20 text-blue-400 relative shadow-inner`}>
                <MessageCircle className={isMobile ? 'w-5 h-5' : 'w-6 h-6'} />
                {metrics.unreadMessages > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -top-1.5 -right-1.5 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full px-1.5 min-w-[20px] text-center font-bold shadow-lg"
                  >
                    {metrics.unreadMessages > 99 ? '99+' : metrics.unreadMessages}
                  </motion.span>
                )}
              </div>
              {metrics.unreadMessages > 0 && (
                <EnhancedBadge variant="blue" size="sm" animate>{metrics.unreadMessages} unread</EnhancedBadge>
              )}
            </div>
            <h3 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white mb-1`}>{metrics.totalConversations}</h3>
            <p className="text-gray-400 text-sm">Active Conversations</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setActiveTab('meetings')}
          className={`relative overflow-hidden rounded-xl ${isMobile ? 'p-4' : 'p-6'} cursor-pointer transition-all duration-300 ${
            activeTab === 'meetings'
              ? 'bg-gradient-to-br from-purple-500/20 via-purple-600/10 to-transparent border-2 border-purple-500/50 shadow-lg shadow-purple-500/10'
              : 'bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/40 border border-gray-700/50 hover:border-purple-500/30 hover:shadow-lg hover:shadow-purple-500/5'
          }`}
        >
          {/* Subtle glow effect */}
          <div className={`absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent pointer-events-none ${activeTab === 'meetings' ? 'opacity-100' : 'opacity-0'} transition-opacity`} />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-3">
              <div className={`${isMobile ? 'p-2.5' : 'p-3'} rounded-xl bg-gradient-to-br from-purple-500/30 to-purple-600/20 text-purple-400 shadow-inner`}>
                <Calendar className={isMobile ? 'w-5 h-5' : 'w-6 h-6'} />
              </div>
              {metrics.upcomingMeetings > 0 && (
                <EnhancedBadge variant="purple" size="sm">{metrics.upcomingMeetings} upcoming</EnhancedBadge>
              )}
            </div>
            <h3 className={`${isMobile ? 'text-xl' : 'text-2xl'} font-bold text-white mb-1`}>{metrics.meetingsThisWeek}</h3>
            <p className="text-gray-400 text-sm">Meetings This Week</p>
          </div>
        </motion.div>

        {/* Automation stats card hidden - not ready for production */}
      </div>

      {/* Main Content Area - Enhanced */}
      <div className="relative overflow-hidden rounded-xl border border-gray-700/50 min-h-[500px] flex flex-col bg-gradient-to-br from-gray-800/90 via-gray-800/70 to-gray-900/60 backdrop-blur-xl">
        {/* Decorative background pattern */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-900/10 via-transparent to-transparent pointer-events-none" />

        {/* Tab Navigation - Enhanced */}
        <div className={`relative z-10 flex items-center justify-between ${isMobile ? 'p-4' : 'px-6 py-4'} border-b border-gray-700/50 bg-gray-900/30`}>
          <div className="flex space-x-1 bg-gray-800/50 p-1 rounded-xl">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const colorClasses = {
                blue: isActive ? 'bg-blue-500/20 text-blue-400 border-blue-500/40' : '',
                purple: isActive ? 'bg-purple-500/20 text-purple-400 border-purple-500/40' : '',
                green: isActive ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : '',
                yellow: isActive ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : '',
                gray: isActive ? 'bg-gray-500/20 text-gray-300 border-gray-500/40' : '',
              };

              return (
                <motion.button
                  key={tab.id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center space-x-2 ${isMobile ? 'px-3 py-2.5 min-h-[44px]' : 'px-4 py-2.5'} rounded-lg font-medium transition-all duration-200 ${
                    isActive
                      ? `${colorClasses[tab.color as keyof typeof colorClasses]} border shadow-sm`
                      : 'text-gray-400 hover:text-white hover:bg-gray-700/40'
                  }`}
                >
                  <tab.icon className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
                  <span className={isMobile ? 'text-sm' : ''}>{tab.label}</span>
                  {tab.count > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={`text-white text-xs rounded-full px-2 py-0.5 ml-1 min-w-[20px] text-center font-semibold shadow-sm ${
                        tab.id === 'messaging' ? 'bg-gradient-to-r from-red-500 to-red-600' :
                        tab.id === 'permissions' && tab.count > 0 ? 'bg-gradient-to-r from-amber-500 to-amber-600' :
                        tab.id === 'automation' && metrics.pendingApprovals > 0 ? 'bg-gradient-to-r from-amber-500 to-amber-600' :
                        'bg-gradient-to-r from-purple-500 to-purple-600'
                      }`}
                    >
                      {tab.count > 99 ? '99+' : tab.count}
                    </motion.span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              const searchInput = document.querySelector('input[placeholder="Search conversations..."]') as HTMLInputElement;
              if (searchInput) {
                setActiveTab('messaging');
                setTimeout(() => {
                  searchInput.focus();
                }, 100);
              }
            }}
            className={`${isMobile ? 'p-3 min-w-[44px] min-h-[44px]' : 'p-2.5'} text-gray-400 hover:text-white bg-gray-800/50 hover:bg-gray-700/50 rounded-lg transition-colors`}
            title="Search"
          >
            <Search className={isMobile ? 'w-5 h-5' : 'w-4 h-4'} />
          </motion.button>
        </div>

        {/* Tab Content - Enhanced */}
        <div className={`relative z-10 ${isMobile ? 'p-4' : 'p-6'} flex-1`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full"
            >
              {renderTabContent()}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default CommunicationHub;
