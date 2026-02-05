import React from 'react';
import { motion } from 'framer-motion';
import Icon from './Icon';
import { sidebarItems } from '../utils/constants';
import { useNotificationStore } from '../stores/notificationStore';
import { useAgencyStore } from '../stores/agencyStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useAICopilotStore } from '../stores/aiCopilotStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import NotificationPanel from './notifications/NotificationPanel';
import SearchBar from './header/SearchBar';
import NewButton from './header/NewButton';
import UserMenu from './header/UserMenu';
import { Loader2, Sparkles, Activity } from 'lucide-react';

interface TopHeaderProps {
  activeSection?: string;
  currentTime?: Date;
  setShowCommandPalette?: (show: boolean) => void;
  setActiveSection?: (section: string) => void;
  notifications?: number;
  clientData?: any;
  isMobile?: boolean;
}

const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  currentTime = new Date(),
  setShowCommandPalette,
  setActiveSection,
  notifications,
  clientData,
  isMobile = false
}) => {
  const { unreadCount, isPanelOpen, togglePanel, closePanel } = useNotificationStore();
  const { selectedClientId, clients } = useAgencyStore();
  const { selectedClient: comprehensiveSelectedClient, isLoading: comprehensiveLoading } = useComprehensiveClientStore();
  const { isPanelOpen: isAICopilotOpen, togglePanel: toggleAICopilot, unreadInsightCount } = useAICopilotStore();
  const { isVisible: isActivityStreamVisible, toggleVisibility: toggleActivityStream } = useActivityStreamStore();

  const selectedClient = comprehensiveSelectedClient || clients.find(client => client.id === selectedClientId);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500';
      case 'paused':
        return 'bg-yellow-500';
      case 'prospect':
        return 'bg-blue-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getClientInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className={`glass-effect border-b border-white/20 ${isMobile ? 'px-4 py-3' : 'px-6 py-4'} premium-shadow sticky top-0 z-50`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          {/* Section Title */}
          <div>
            <h2 className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-white capitalize flex items-center space-x-2`}>
              <Icon name={sidebarItems.find(item => item.id === activeSection)?.icon || 'Home'} className="w-7 h-7 text-purple-400" />
              <span>{activeSection}</span>
            </h2>
            <p className="text-gray-400 text-sm mt-0.5">
              {currentTime.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric'
              })} • {currentTime.toLocaleTimeString('en-US', {
                hour12: false,
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>

          {/* Client Name Display (read-only) */}
          {selectedClient && !isMobile && (
            <div className="flex items-center gap-3 px-4 py-2.5 bg-gradient-to-r from-gray-800/80 to-gray-800/60 border border-gray-700/50 rounded-xl">
              {/* Client Avatar */}
              <div className="relative">
                {comprehensiveLoading ? (
                  <div className="w-9 h-9 rounded-lg bg-purple-600/20 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                  </div>
                ) : (
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                    {getClientInitials(selectedClient.name)}
                  </div>
                )}
                {/* Status Indicator */}
                <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${getStatusColor(selectedClient.status)} rounded-full border-2 border-gray-800`} />
              </div>

              {/* Client Name */}
              <span className="text-white font-medium text-sm max-w-[180px] truncate">
                {comprehensiveLoading ? 'Loading...' : selectedClient.name}
              </span>
            </div>
          )}

          {/* Mobile Client Name Display (read-only) */}
          {selectedClient && isMobile && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800/60 border border-gray-700/50 rounded-lg">
              <div className="relative">
                <div className="w-7 h-7 rounded-md bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white font-semibold text-xs">
                  {getClientInitials(selectedClient.name)}
                </div>
                <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 ${getStatusColor(selectedClient.status)} rounded-full border-2 border-gray-800`} />
              </div>
              <span className="text-white text-sm font-medium max-w-[100px] truncate">
                {selectedClient.name}
              </span>
            </div>
          )}
        </div>

        <div className={`flex items-center ${isMobile ? 'space-x-2' : 'space-x-3'}`}>
          {/* Search Bar */}
          <div data-tour="header-search">
            <SearchBar onOpenSearch={() => setShowCommandPalette?.(true)} isMobile={isMobile} />
          </div>

          {/* New Button */}
          <div data-tour="new-button">
            <NewButton isMobile={isMobile} />
          </div>

          {/* AI Copilot Toggle */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleAICopilot}
            className={`p-2 rounded-xl transition-colors relative ${
              isAICopilotOpen
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
            }`}
            aria-label={`AI Assist${unreadInsightCount > 0 ? `, ${unreadInsightCount} new insights` : ''}`}
            aria-expanded={isAICopilotOpen}
            title="AI Assist"
            data-tour="ai-copilot-button"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            {unreadInsightCount > 0 && (
              <div
                className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-white text-[10px] font-bold">{Math.min(unreadInsightCount, 9)}</span>
              </div>
            )}
          </motion.button>

          {/* Activity Stream Toggle */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={toggleActivityStream}
            className={`p-2 rounded-xl transition-colors ${
              isActivityStreamVisible
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
            }`}
            aria-label={isActivityStreamVisible ? 'Hide Activity Stream' : 'Show Activity Stream'}
            aria-pressed={isActivityStreamVisible}
            title={isActivityStreamVisible ? 'Hide Activity Stream' : 'Show Activity Stream'}
          >
            <Activity className="w-5 h-5" aria-hidden="true" />
          </motion.button>

          {/* Quick Notes */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveSection?.('notes')}
            className={`p-2 rounded-xl transition-colors ${
              activeSection === 'notes'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
            }`}
            aria-label="Open Sticky Notes"
            aria-pressed={activeSection === 'notes'}
          >
            <Icon name="StickyNote" className="w-5 h-5" aria-hidden="true" />
          </motion.button>

          {/* Notifications */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={togglePanel}
            className={`p-2 rounded-xl transition-colors relative ${
              isPanelOpen
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
            }`}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={isPanelOpen}
            aria-haspopup="true"
          >
            <Icon name="Bell" className="w-5 h-5" aria-hidden="true" />
            {unreadCount > 0 && (
              <div
                className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
                aria-hidden="true"
              >
                <span className="text-white text-xs font-bold">{Math.min(unreadCount, 99)}</span>
              </div>
            )}
          </motion.button>

          {/* User Menu */}
          <UserMenu isMobile={isMobile} />
        </div>
      </div>
      
      {/* Notification Panel */}
      <NotificationPanel isOpen={isPanelOpen} onClose={closePanel} />
    </motion.header>
  );
};

export default TopHeader;