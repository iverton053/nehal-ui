/**
 * PinnedSection
 *
 * Displays user's pinned/favorite navigation items for quick access.
 * Appears at the top of the sidebar when items are pinned.
 */

import { motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Icon from '../Icon';
import { useNavigationStore } from '../../stores/navigationStore';

interface PinnedSectionProps {
  isCollapsed: boolean;
  activeSection: string;
}

const PinnedSection: React.FC<PinnedSectionProps> = ({ isCollapsed, activeSection }) => {
  const navigate = useNavigate();
  const { pinnedItems, unpinItem } = useNavigationStore();

  // Don't render if no pinned items
  if (pinnedItems.length === 0) {
    return null;
  }

  const handleNavigation = (itemId: string) => {
    // Only navigate if not already on this section
    if (activeSection === itemId) return;
    // Only call navigate - DashboardLayout will sync the state from URL
    // DO NOT call setActiveSection here to prevent race condition/flickering
    navigate(`/dashboard/${itemId}`);
  };

  const handleUnpin = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation();
    unpinItem(itemId);
  };

  return (
    <div className="px-4 py-3 border-b border-gray-700/50" data-tour="pinned-section">
      {/* Section Header */}
      {!isCollapsed && (
        <div className="flex items-center space-x-2 mb-2 px-2">
          <Star className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
            Pinned
          </span>
        </div>
      )}

      {/* Pinned Items */}
      <div className="space-y-1">
        {pinnedItems.map((item) => (
          <motion.button
            key={item.id}
            whileHover={{ x: isCollapsed ? 0 : 2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleNavigation(item.id)}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-2 rounded-lg transition-all group relative ${
              activeSection === item.id
                ? 'bg-purple-600/30 text-white border-l-2 border-purple-500'
                : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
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
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </div>

            {/* Unpin button - only show on hover when not collapsed */}
            {!isCollapsed && (
              <button
                onClick={(e) => handleUnpin(e, item.id)}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-600/50 rounded transition-all"
                title="Unpin"
              >
                <X className="w-3 h-3 text-gray-400 hover:text-white" />
              </button>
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

export default PinnedSection;
