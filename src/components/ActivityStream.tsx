/**
 * ActivityStream
 *
 * A live, animated ticker showing real-time activities across the dashboard.
 * Displays campaigns, leads, AI suggestions, tasks, and alerts with color coding.
 * Connects to real backend API and receives real-time updates via WebSocket.
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Filter,
  X,
  Mail,
  Users,
  Target,
  Sparkles,
  CheckSquare,
  AlertCircle,
  Zap,
  TrendingUp,
  Clock,
  CheckCircle,
  Plus,
  ListTodo,
  Loader2,
  RefreshCw,
  WifiOff,
  MessageCircle
} from 'lucide-react';
import { useActivityStreamStore, ActivityEvent } from '../stores/activityStreamStore';
import { useAppStore } from '../stores/appStore';

interface ActivityStreamProps {
  isVisible?: boolean;
  onToggle?: () => void;
  sidebarCollapsed?: boolean;
  isAICopilotOpen?: boolean;
  isAICopilotMinimized?: boolean;
}

const ActivityStream: React.FC<ActivityStreamProps> = ({
  isVisible = true,
  onToggle,
  sidebarCollapsed = false,
  isAICopilotOpen = false,
  isAICopilotMinimized = false,
}) => {
  const {
    activities,
    isPaused,
    isLoading,
    error,
    isConnected,
    togglePause,
    fetchActivities,
    connectWebSocket,
    disconnectWebSocket
  } = useActivityStreamStore();

  const { setActiveSection } = useAppStore();

  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch activities and connect WebSocket on mount
  useEffect(() => {
    fetchActivities();
    connectWebSocket();

    return () => {
      disconnectWebSocket();
    };
  }, [fetchActivities, connectWebSocket, disconnectWebSocket]);

  // Format relative time
  const formatRelativeTime = useCallback((timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));

    if (minutes < 1) return 'now';
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  }, []);

  // Get type styling
  const getTypeStyles = useCallback((type: string) => {
    switch (type) {
      case 'success':
        return {
          bg: 'bg-green-500/20',
          border: 'border-green-500/30',
          text: 'text-green-400',
          dot: 'bg-green-400',
        };
      case 'new':
        return {
          bg: 'bg-blue-500/20',
          border: 'border-blue-500/30',
          text: 'text-blue-400',
          dot: 'bg-blue-400',
        };
      case 'ai':
        return {
          bg: 'bg-purple-500/20',
          border: 'border-purple-500/30',
          text: 'text-purple-400',
          dot: 'bg-purple-400',
        };
      case 'task':
        return {
          bg: 'bg-yellow-500/20',
          border: 'border-yellow-500/30',
          text: 'text-yellow-400',
          dot: 'bg-yellow-400',
        };
      case 'alert':
        return {
          bg: 'bg-red-500/20',
          border: 'border-red-500/30',
          text: 'text-red-400',
          dot: 'bg-red-400',
        };
      case 'message':
        return {
          bg: 'bg-cyan-500/20',
          border: 'border-cyan-500/30',
          text: 'text-cyan-400',
          dot: 'bg-cyan-400',
        };
      default:
        return {
          bg: 'bg-gray-500/20',
          border: 'border-gray-500/30',
          text: 'text-gray-400',
          dot: 'bg-gray-400',
        };
    }
  }, []);

  // Icon mapping
  const iconComponents: Record<string, React.ReactNode> = useMemo(() => ({
    Mail: <Mail className="w-3.5 h-3.5" />,
    Users: <Users className="w-3.5 h-3.5" />,
    Target: <Target className="w-3.5 h-3.5" />,
    Sparkles: <Sparkles className="w-3.5 h-3.5" />,
    CheckSquare: <CheckSquare className="w-3.5 h-3.5" />,
    AlertCircle: <AlertCircle className="w-3.5 h-3.5" />,
    AlertTriangle: <AlertCircle className="w-3.5 h-3.5" />,
    Zap: <Zap className="w-3.5 h-3.5" />,
    TrendingUp: <TrendingUp className="w-3.5 h-3.5" />,
    CheckCircle: <CheckCircle className="w-3.5 h-3.5" />,
    Plus: <Plus className="w-3.5 h-3.5" />,
    ListTodo: <ListTodo className="w-3.5 h-3.5" />,
    MessageCircle: <MessageCircle className="w-3.5 h-3.5" />,
  }), []);

  // Get icon component
  const getIcon = useCallback((iconName: string) => {
    return iconComponents[iconName] || <Zap className="w-3.5 h-3.5" />;
  }, [iconComponents]);

  // Filter activities with memoization
  const filteredActivities = useMemo(() => {
    if (!activeFilter) return activities;
    return activities.filter((a) => a.type === activeFilter);
  }, [activities, activeFilter]);

  // Scroll handlers
  const scrollLeft = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -300, behavior: 'smooth' });
    }
  }, []);

  const scrollRight = useCallback(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 300, behavior: 'smooth' });
    }
  }, []);

  // Handle activity click - navigate to section if available
  const handleActivityClick = useCallback((activity: ActivityEvent) => {
    if (activity.sectionId) {
      setActiveSection(activity.sectionId);
    } else if (activity.actionUrl) {
      window.location.href = activity.actionUrl;
    }
  }, [setActiveSection]);

  // Handle View All click
  const handleViewAll = useCallback(() => {
    setActiveSection('history');
  }, [setActiveSection]);

  // Handle retry on error
  const handleRetry = useCallback(() => {
    fetchActivities();
    connectWebSocket();
  }, [fetchActivities, connectWebSocket]);

  const filterOptions = useMemo(() => [
    { value: 'success', label: 'Success', color: 'bg-green-400' },
    { value: 'new', label: 'New', color: 'bg-blue-400' },
    { value: 'ai', label: 'AI', color: 'bg-purple-400' },
    { value: 'task', label: 'Tasks', color: 'bg-yellow-400' },
    { value: 'alert', label: 'Alerts', color: 'bg-red-400' },
    { value: 'message', label: 'Messages', color: 'bg-cyan-400' },
  ], []);

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 50, opacity: 0 }}
      transition={{ duration: 0.2 }}
      className={`fixed bottom-0 z-[45] bg-gray-900/95 border-t border-gray-700 backdrop-blur-sm transition-all duration-300 ${
        sidebarCollapsed ? 'left-20' : 'left-64'
      } ${isAICopilotOpen ? (isAICopilotMinimized ? 'right-16' : 'right-80') : 'right-0'}`}
      role="region"
      aria-label="Activity stream"
      aria-live="polite"
    >
      <div className="flex items-center h-12 px-4">
        {/* Left Controls */}
        <div className="flex items-center space-x-2 mr-4">
          <button
            onClick={scrollLeft}
            className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
            title="Scroll left"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4 text-gray-400" />
          </button>

          <button
            onClick={togglePause}
            className={`p-1.5 rounded-lg transition-colors ${
              isPaused ? 'bg-purple-600 text-white' : 'hover:bg-gray-700 text-gray-400'
            }`}
            title={isPaused ? 'Resume' : 'Pause'}
            aria-label={isPaused ? 'Resume activity stream' : 'Pause activity stream'}
            aria-pressed={isPaused}
          >
            {isPaused ? (
              <Play className="w-4 h-4" />
            ) : (
              <Pause className="w-4 h-4" />
            )}
          </button>

          <div className="relative">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-1.5 rounded-lg transition-colors ${
                activeFilter || showFilters
                  ? 'bg-purple-600 text-white'
                  : 'hover:bg-gray-700 text-gray-400'
              }`}
              title="Filter"
              aria-label="Filter activities"
              aria-expanded={showFilters}
              aria-haspopup="true"
            >
              <Filter className="w-4 h-4" />
            </button>

            {/* Filter Dropdown */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-full left-0 mb-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl p-2 min-w-[140px]"
                  role="menu"
                  aria-label="Activity filters"
                >
                  <button
                    onClick={() => {
                      setActiveFilter(null);
                      setShowFilters(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      !activeFilter
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                    role="menuitem"
                  >
                    All Activity
                  </button>
                  {filterOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setActiveFilter(option.value);
                        setShowFilters(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors flex items-center ${
                        activeFilter === option.value
                          ? 'bg-purple-600 text-white'
                          : 'text-gray-300 hover:bg-gray-700'
                      }`}
                      role="menuitem"
                    >
                      <span className={`w-2 h-2 rounded-full ${option.color} mr-2`} aria-hidden="true" />
                      {option.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Connection status indicator */}
          {!isConnected && (
            <div className="flex items-center text-yellow-500" title="Disconnected - real-time updates paused">
              <WifiOff className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Activity Items */}
        <div
          ref={scrollContainerRef}
          className="flex-1 flex items-center space-x-3 overflow-x-auto scrollbar-hide"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {/* Loading State */}
          {isLoading && activities.length === 0 && (
            <div className="flex items-center text-gray-400 text-sm">
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Loading activities...
            </div>
          )}

          {/* Error State */}
          {error && activities.length === 0 && (
            <div className="flex items-center text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 mr-2" />
              {error}
              <button
                onClick={handleRetry}
                className="ml-2 p-1 hover:bg-gray-700 rounded transition-colors"
                title="Retry"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Activities */}
          <AnimatePresence mode="popLayout">
            {filteredActivities.map((activity, index) => {
              const styles = getTypeStyles(activity.type);
              return (
                <motion.button
                  key={activity.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.02 }}
                  onClick={() => handleActivityClick(activity)}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg border ${styles.bg} ${styles.border} whitespace-nowrap hover:border-opacity-60 transition-colors shrink-0 ${
                    activity.read ? 'opacity-60' : ''
                  }`}
                  aria-label={`${activity.message}, ${formatRelativeTime(activity.timestamp)} ago`}
                >
                  <span className={`w-2 h-2 rounded-full ${styles.dot}`} aria-hidden="true" />
                  <span className={styles.text} aria-hidden="true">{getIcon(activity.icon)}</span>
                  <span className="text-gray-200 text-sm max-w-[300px] truncate">
                    {activity.message}
                  </span>
                  {activity.details && (
                    <span className="text-gray-400 text-xs max-w-[150px] truncate hidden md:inline">
                      {activity.details}
                    </span>
                  )}
                  <span className="text-gray-500 text-xs flex items-center" aria-hidden="true">
                    <Clock className="w-3 h-3 mr-0.5" />
                    {formatRelativeTime(activity.timestamp)}
                  </span>
                </motion.button>
              );
            })}
          </AnimatePresence>

          {/* Empty State */}
          {!isLoading && !error && filteredActivities.length === 0 && (
            <div className="text-gray-500 text-sm">No activities to show</div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center space-x-2 ml-4">
          <button
            onClick={scrollRight}
            className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
            title="Scroll right"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>

          <button
            onClick={handleViewAll}
            className="px-3 py-1.5 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            aria-label="View all activities"
          >
            View All
          </button>

          {onToggle && (
            <button
              onClick={onToggle}
              className="p-1.5 hover:bg-gray-700 rounded-lg transition-colors"
              title="Close activity stream"
              aria-label="Close activity stream"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default ActivityStream;
