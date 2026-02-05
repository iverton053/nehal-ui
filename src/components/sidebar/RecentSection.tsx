/**
 * RecentSection
 *
 * Displays recently visited navigation items for quick access.
 * Auto-populated based on navigation history.
 */

import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Icon from '../Icon';
import { useNavigationStore } from '../../stores/navigationStore';

interface RecentSectionProps {
  isCollapsed: boolean;
  activeSection: string;
}

// Helper function to format relative time
const formatRelativeTime = (timestamp: number): string => {
  const now = Date.now();
  const diff = now - timestamp;

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

const RecentSection: React.FC<RecentSectionProps> = ({ isCollapsed, activeSection }) => {
  const navigate = useNavigate();
  const { recentItems, addToRecent } = useNavigationStore();

  // Don't render if no recent items
  if (recentItems.length === 0) {
    return null;
  }

  // Only show top 2 recent items
  const displayItems = recentItems.slice(0, 2);

  const handleNavigation = (item: { id: string; label: string; icon: string }) => {
    // Only navigate if not already on this section
    if (activeSection === item.id) return;
    // Only call navigate - DashboardLayout will sync the state from URL
    // DO NOT call setActiveSection here to prevent race condition/flickering
    navigate(`/dashboard/${item.id}`);
    // Re-add to recent to bump it to top
    addToRecent(item);
  };

  return (
    <div className="px-4 py-3 border-b border-gray-700/50" data-tour="recent-section">
      {/* Section Header */}
      {!isCollapsed && (
        <div className="flex items-center space-x-2 mb-2 px-2">
          <Clock className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Recent
          </span>
        </div>
      )}

      {/* Recent Items */}
      <div className="space-y-1">
        {displayItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: isCollapsed ? 0 : 2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleNavigation(item)}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-lg transition-all group relative ${
              activeSection === item.id
                ? 'bg-purple-600/20 text-white border-l-2 border-purple-500'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
            }`}
            title={isCollapsed ? item.label : undefined}
          >
            <div className={`flex items-center ${isCollapsed ? '' : 'space-x-2.5'}`}>
              <Icon
                name={item.icon}
                className={`w-4 h-4 flex-shrink-0 ${
                  activeSection === item.id ? 'text-purple-400' : 'text-gray-400'
                }`}
              />
              {!isCollapsed && (
                <span className="text-sm truncate">{item.label}</span>
              )}
            </div>

            {/* Timestamp - only show when not collapsed */}
            {!isCollapsed && (
              <span className="text-xs text-gray-500">
                {formatRelativeTime(item.visitedAt)}
              </span>
            )}

            {/* Tooltip for collapsed state */}
            {isCollapsed && (
              <div
                className="absolute left-full ml-2 px-2 py-1 bg-gray-800 text-white text-sm rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50"
              >
                {item.label}
              </div>
            )}
          </motion.button>
        ))}
      </div>
    </div>
  );
};

export default RecentSection;
