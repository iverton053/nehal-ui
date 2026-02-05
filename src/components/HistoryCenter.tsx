import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, subDays, subHours, startOfDay, formatDistance, isWithinInterval } from 'date-fns';
import { useTabState } from '../hooks/useSectionState';
import {
  Activity,
  Clock,
  Filter,
  Search,
  RefreshCw,
  Calendar,
  Users,
  Globe,
  Smartphone,
  Monitor,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronRight,
  GitCompare,
  History as HistoryIcon,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  Settings,
  Database,
  Lock,
  Zap,
  Brain,
  Mail,
  MessageCircle,
  Edit,
  Trash2,
  Plus,
  Minus,
  ArrowUpDown,
  BarChart3,
  TrendingUp,
  Save,
  X,
  Layers,
  Target,
  Shield,
  PlayCircle,
  PauseCircle,
  SkipBack,
  SkipForward,
  Download,
  TrendingDown
} from 'lucide-react';

import { useHistoryStore } from '../stores/historyStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import ExportDropdown, { ExportFormat } from './ui/ExportDropdown';

interface ActivityEntry {
  id: string;
  timestamp: number;
  type: 'automation' | 'workflow' | 'client' | 'content' | 'marketing' | 'system' | 'user_action' | 'ai_generation' | 'note' | 'file' | 'settings' | 'auth' | 'integration';
  action: string;
  category: string;
  title: string;
  description: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  deviceType?: 'desktop' | 'mobile' | 'tablet';
  browser?: string;
  os?: string;
  location?: {
    country?: string;
    city?: string;
  };
  resource?: {
    type: string;
    id: string;
    name: string;
  };
  changes?: Array<{
    field: string;
    oldValue: any;
    newValue: any;
    operation: 'create' | 'update' | 'delete';
  }>;
  metadata?: Record<string, any>;
  status: 'success' | 'warning' | 'error' | 'info';
  impact?: 'low' | 'medium' | 'high' | 'critical';
  duration?: number;
  tags?: string[];
  relatedActivities?: string[];
}

interface FilterPreset {
  id: string;
  name: string;
  filters: ActivityFilters;
  isDefault?: boolean;
}

interface ActivityFilters {
  dateRange: { start: number; end: number };
  types: string[];
  users: string[];
  status: string[];
  impact: string[];
  searchTerm: string;
  resources: string[];
  tags: string[];
  deviceTypes: string[];
  locations: string[];
}

interface ComparisonPeriod {
  label: string;
  start: number;
  end: number;
}

const HistoryCenter: React.FC = () => {
  const {
    historyEntries,
    timeSeriesData,
    isLoading,
    error,
    selectedDateRange,
    loadHistoryData,
    trackAutomationEvent,
    trackClientActivity,
    trackAIGeneration,
    trackUserAction,
    trackNoteActivity,
    getComprehensiveMetrics,
    exportData,
    clearError
  } = useHistoryStore();

  const { user } = useCustomAuthStore();

  // State - use persisted tab state
  const [activeTab, setActiveTab] = useTabState<'timeline' | 'audit' | 'analytics' | 'compare' | 'compliance'>('history-center', 'timeline');
  const [viewMode, setViewMode] = useState<'list' | 'timeline' | 'heatmap' | 'table'>('list');
  const [isRealTime, setIsRealTime] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<ActivityEntry | null>(null);
  const [expandedActivities, setExpandedActivities] = useState<Set<string>>(new Set());
  const [comparisonMode, setComparisonMode] = useState(false);
  const [showComparisonConfig, setShowComparisonConfig] = useState(false);
  const [comparisonPeriods, setComparisonPeriods] = useState<ComparisonPeriod[]>([
    {
      label: 'Current Period',
      start: subDays(new Date(), 30).getTime(),
      end: new Date().getTime()
    },
    {
      label: 'Previous Period',
      start: subDays(new Date(), 60).getTime(),
      end: subDays(new Date(), 30).getTime()
    }
  ]);

  // Filters
  const [filters, setFilters] = useState<ActivityFilters>({
    dateRange: {
      start: subDays(new Date(), 30).getTime(),
      end: new Date().getTime()
    },
    types: [],
    users: [],
    status: [],
    impact: [],
    searchTerm: '',
    resources: [],
    tags: [],
    deviceTypes: [],
    locations: []
  });

  // Filter Presets
  const [filterPresets, setFilterPresets] = useState<FilterPreset[]>([
    {
      id: 'all',
      name: 'All Activities',
      filters: {
        dateRange: { start: subDays(new Date(), 30).getTime(), end: new Date().getTime() },
        types: [],
        users: [],
        status: [],
        impact: [],
        searchTerm: '',
        resources: [],
        tags: [],
        deviceTypes: [],
        locations: []
      },
      isDefault: true
    },
    {
      id: 'errors',
      name: 'Errors & Warnings',
      filters: {
        dateRange: { start: subDays(new Date(), 7).getTime(), end: new Date().getTime() },
        types: [],
        users: [],
        status: ['error', 'warning'],
        impact: [],
        searchTerm: '',
        resources: [],
        tags: [],
        deviceTypes: [],
        locations: []
      }
    },
    {
      id: 'critical',
      name: 'Critical Actions',
      filters: {
        dateRange: { start: subDays(new Date(), 7).getTime(), end: new Date().getTime() },
        types: [],
        users: [],
        status: [],
        impact: ['high', 'critical'],
        searchTerm: '',
        resources: [],
        tags: [],
        deviceTypes: [],
        locations: []
      }
    },
    {
      id: 'my-activity',
      name: 'My Activity',
      filters: {
        dateRange: { start: subDays(new Date(), 7).getTime(), end: new Date().getTime() },
        types: [],
        users: [user?.id || ''],
        status: [],
        impact: [],
        searchTerm: '',
        resources: [],
        tags: [],
        deviceTypes: [],
        locations: []
      }
    }
  ]);

  const [selectedPreset, setSelectedPreset] = useState<string>('all');

  // Helper function to map type to category
  const getTypeCategory = (type: string): string => {
    const categoryMap: Record<string, string> = {
      'automation': 'Automation',
      'client_activity': 'Client Management',
      'ai_generation': 'AI Generation',
      'note_activity': 'Notes',
      'file_operation': 'File Management',
      'settings_change': 'Settings',
      'auth_event': 'Authentication',
      'email_marketing': 'Email Marketing',
      'content_approval': 'Content Approval',
      'system': 'System',
      'system_event': 'System',
      'user_action': 'User Activity',
      'widget_data': 'Widget',
      'integration': 'Integration'
    };
    return categoryMap[type] || 'General';
  };

  // Helper function to generate title from action
  const getActionTitle = (action: string, type: string): string => {
    const formattedAction = action
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
    return formattedAction;
  };

  // Convert historyEntries to ActivityEntry format
  const activities: ActivityEntry[] = useMemo(() => {
    // Map history entries to activity entries
    const mappedEntries: ActivityEntry[] = historyEntries.map(entry => ({
      id: entry.id,
      timestamp: entry.timestamp,
      type: (entry.type === 'client_activity' ? 'client' :
             entry.type === 'note_activity' ? 'note' :
             entry.type === 'file_operation' ? 'file' :
             entry.type === 'settings_change' ? 'settings' :
             entry.type === 'auth_event' ? 'auth' :
             entry.type === 'system_event' ? 'system' :
             entry.type) as ActivityEntry['type'],
      action: entry.action || 'action',
      category: entry.category || getTypeCategory(entry.type),
      title: entry.title || getActionTitle(entry.action || '', entry.type),
      description: entry.description || `${entry.action?.replace(/_/g, ' ') || 'Activity'} performed`,
      userId: entry.userId || 'unknown',
      userName: entry.userName || user?.name || 'Unknown User',
      userEmail: entry.userEmail || user?.email,
      sessionId: entry.sessionId,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      deviceType: entry.deviceType || 'desktop',
      browser: entry.browser,
      os: entry.os,
      location: entry.location,
      resource: entry.resource || (entry.data?.resourceId ? {
        type: entry.type,
        id: entry.data.resourceId || entry.entityId || entry.id,
        name: entry.data.resourceName || entry.data.name || 'Resource'
      } : undefined),
      changes: entry.changes,
      metadata: entry.metadata || entry.data,
      status: entry.status || 'info',
      impact: entry.impact || 'low',
      duration: entry.duration,
      tags: entry.tags || [entry.type, entry.action?.split('_')[0] || 'activity']
    }));

    // Sort by timestamp (most recent first)
    return mappedEntries.sort((a, b) => b.timestamp - a.timestamp);
  }, [historyEntries, user]);

  // Apply filters
  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      // Date range filter
      if (!isWithinInterval(activity.timestamp, {
        start: filters.dateRange.start,
        end: filters.dateRange.end
      })) {
        return false;
      }

      // Type filter
      if (filters.types.length > 0 && !filters.types.includes(activity.type)) {
        return false;
      }

      // User filter
      if (filters.users.length > 0 && !filters.users.includes(activity.userId)) {
        return false;
      }

      // Status filter
      if (filters.status.length > 0 && !filters.status.includes(activity.status)) {
        return false;
      }

      // Impact filter
      if (filters.impact.length > 0 && activity.impact && !filters.impact.includes(activity.impact)) {
        return false;
      }

      // Resource filter
      if (filters.resources.length > 0 && activity.resource && !filters.resources.includes(activity.resource.type)) {
        return false;
      }

      // Device type filter
      if (filters.deviceTypes.length > 0 && activity.deviceType && !filters.deviceTypes.includes(activity.deviceType)) {
        return false;
      }

      // Tag filter
      if (filters.tags.length > 0) {
        const hasMatchingTag = activity.tags?.some(tag => filters.tags.includes(tag));
        if (!hasMatchingTag) return false;
      }

      // Search term filter
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        const matchesSearch =
          activity.title.toLowerCase().includes(searchLower) ||
          activity.description.toLowerCase().includes(searchLower) ||
          activity.action.toLowerCase().includes(searchLower) ||
          activity.category.toLowerCase().includes(searchLower) ||
          activity.userName?.toLowerCase().includes(searchLower) ||
          activity.userEmail?.toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;
      }

      return true;
    });
  }, [activities, filters]);

  // Calculate analytics
  const analytics = useMemo(() => {
    const total = filteredActivities.length;
    const byType = filteredActivities.reduce((acc, activity) => {
      acc[activity.type] = (acc[activity.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byStatus = filteredActivities.reduce((acc, activity) => {
      acc[activity.status] = (acc[activity.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const byImpact = filteredActivities.reduce((acc, activity) => {
      if (activity.impact) {
        acc[activity.impact] = (acc[activity.impact] || 0) + 1;
      }
      return acc;
    }, {} as Record<string, number>);

    const byUser = filteredActivities.reduce((acc, activity) => {
      const userName = activity.userName || 'Unknown';
      acc[userName] = (acc[userName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const avgDuration = filteredActivities
      .filter(a => a.duration)
      .reduce((sum, a) => sum + (a.duration || 0), 0) / filteredActivities.filter(a => a.duration).length;

    return {
      total,
      byType,
      byStatus,
      byImpact,
      byUser,
      avgDuration: avgDuration || 0,
      successRate: ((byStatus.success || 0) / total) * 100,
      errorRate: ((byStatus.error || 0) / total) * 100
    };
  }, [filteredActivities]);

  // Real-time updates
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isRealTime) {
      interval = setInterval(() => {
        loadHistoryData(filters.dateRange);
      }, 5000); // Refresh every 5 seconds
    }
    return () => clearInterval(interval);
  }, [isRealTime, filters.dateRange, loadHistoryData]);

  // Helper functions
  const getActivityIcon = (type: string, status: string) => {
    const iconMap: Record<string, any> = {
      automation: status === 'success' ? Zap : status === 'error' ? AlertTriangle : Zap,
      workflow: Settings,
      client: Users,
      content: FileText,
      marketing: Target,
      system: Database,
      user_action: Activity,
      ai_generation: Brain,
      note: FileText,
      file: FileText,
      settings: Settings,
      auth: Lock,
      integration: Globe
    };
    return iconMap[type] || Activity;
  };

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      success: 'text-green-400 bg-green-400/20',
      warning: 'text-yellow-400 bg-yellow-400/20',
      error: 'text-red-400 bg-red-400/20',
      info: 'text-blue-400 bg-blue-400/20'
    };
    return colorMap[status] || 'text-gray-400 bg-gray-400/20';
  };

  const getImpactBadge = (impact?: string) => {
    if (!impact) return null;
    const badgeMap: Record<string, string> = {
      low: 'bg-gray-600/20 text-gray-400',
      medium: 'bg-yellow-600/20 text-yellow-400',
      high: 'bg-orange-600/20 text-orange-400',
      critical: 'bg-red-600/20 text-red-400'
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${badgeMap[impact]}`}>
        {impact.toUpperCase()}
      </span>
    );
  };

  const toggleActivityExpansion = (activityId: string) => {
    setExpandedActivities(prev => {
      const newSet = new Set(prev);
      if (newSet.has(activityId)) {
        newSet.delete(activityId);
      } else {
        newSet.add(activityId);
      }
      return newSet;
    });
  };

  const applyPreset = (presetId: string) => {
    const preset = filterPresets.find(p => p.id === presetId);
    if (preset) {
      setFilters(preset.filters);
      setSelectedPreset(presetId);
    }
  };

  const handleExport = async (exportFormat: ExportFormat) => {
    const formatExtensions = {
      pdf: 'pdf',
      csv: 'csv',
      xlsx: 'xlsx',
      json: 'json'
    };
    await exportData({
      format: exportFormat,
      dateRange: filters.dateRange,
      metrics: ['activities'],
      data: {
        activities: filteredActivities
      },
      filename: `history_export_${format(new Date(), 'yyyy-MM-dd')}.${formatExtensions[exportFormat]}`
    });
  };

  // Get unique values for filters
  const uniqueUsers = useMemo(() => {
    const users = new Set(activities.map(a => a.userName || 'Unknown'));
    return Array.from(users);
  }, [activities]);

  const uniqueTypes = useMemo(() => {
    const types = new Set(activities.map(a => a.type));
    return Array.from(types);
  }, [activities]);

  const uniqueResources = useMemo(() => {
    const resources = new Set(activities.filter(a => a.resource).map(a => a.resource!.type));
    return Array.from(resources);
  }, [activities]);

  const uniqueTags = useMemo(() => {
    const tags = new Set(activities.flatMap(a => a.tags || []));
    return Array.from(tags);
  }, [activities]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center space-x-3">
            <HistoryIcon className="w-8 h-8 text-purple-400" />
            <span>History Center</span>
          </h1>
          <p className="text-gray-400">
            Complete audit trail and activity history across all platform features
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {/* Real-time toggle */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsRealTime(!isRealTime)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
              isRealTime
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isRealTime ? 'animate-spin' : ''}`} />
            <span>Live</span>
          </motion.button>

          {/* Filters button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            <Filter className="w-4 h-4" />
            <span>Filters</span>
            {(filters.types.length > 0 || filters.users.length > 0 || filters.status.length > 0) && (
              <span className="px-2 py-0.5 bg-white/20 rounded-full text-xs">
                {filters.types.length + filters.users.length + filters.status.length}
              </span>
            )}
          </motion.button>

          {/* Export dropdown */}
          <ExportDropdown
            onExport={handleExport}
            disabled={isLoading}
            formats={['pdf', 'xlsx', 'csv', 'json']}
            variant="hover"
            buttonClassName="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white"
          />
        </div>
      </motion.div>

      {/* Filter Presets */}
      <div className="flex flex-wrap gap-2">
        {filterPresets.map(preset => (
          <motion.button
            key={preset.id}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => applyPreset(preset.id)}
            className={`px-4 py-2 rounded-lg text-sm transition-all ${
              selectedPreset === preset.id
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            {preset.name}
          </motion.button>
        ))}
      </div>

      {/* Advanced Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-effect rounded-2xl p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Advanced Filters</h3>
              <button
                onClick={() => {
                  setFilters({
                    dateRange: { start: subDays(new Date(), 30).getTime(), end: new Date().getTime() },
                    types: [],
                    users: [],
                    status: [],
                    impact: [],
                    searchTerm: '',
                    resources: [],
                    tags: [],
                    deviceTypes: [],
                    locations: []
                  });
                }}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Clear all
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Date Range */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Date Range</label>
                <select
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  onChange={(e) => {
                    const value = e.target.value;
                    let start: number;
                    const end = new Date().getTime();

                    switch (value) {
                      case '1h':
                        start = subHours(new Date(), 1).getTime();
                        break;
                      case '24h':
                        start = subDays(new Date(), 1).getTime();
                        break;
                      case '7d':
                        start = subDays(new Date(), 7).getTime();
                        break;
                      case '30d':
                        start = subDays(new Date(), 30).getTime();
                        break;
                      case '90d':
                        start = subDays(new Date(), 90).getTime();
                        break;
                      default:
                        start = subDays(new Date(), 30).getTime();
                    }

                    setFilters({ ...filters, dateRange: { start, end } });
                  }}
                >
                  <option value="1h">Last Hour</option>
                  <option value="24h">Last 24 Hours</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d" selected>Last 30 Days</option>
                  <option value="90d">Last 90 Days</option>
                </select>
              </div>

              {/* Activity Type */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Activity Type</label>
                <select
                  multiple
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 max-h-32 overflow-y-auto"
                  value={filters.types}
                  onChange={(e) => {
                    const selected = Array.from(e.target.selectedOptions, option => option.value);
                    setFilters({ ...filters, types: selected });
                  }}
                >
                  {uniqueTypes.map(type => (
                    <option key={type} value={type}>
                      {type.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <div className="space-y-2">
                  {['success', 'warning', 'error', 'info'].map(status => (
                    <label key={status} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.status.includes(status)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters({ ...filters, status: [...filters.status, status] });
                          } else {
                            setFilters({ ...filters, status: filters.status.filter(s => s !== status) });
                          }
                        }}
                        className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm text-gray-300 capitalize">{status}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Impact */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Impact Level</label>
                <div className="space-y-2">
                  {['low', 'medium', 'high', 'critical'].map(impact => (
                    <label key={impact} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.impact.includes(impact)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFilters({ ...filters, impact: [...filters.impact, impact] });
                          } else {
                            setFilters({ ...filters, impact: filters.impact.filter(i => i !== impact) });
                          }
                        }}
                        className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm text-gray-300 capitalize">{impact}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Search */}
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.searchTerm}
                  onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
                  placeholder="Search by title, description, user, or action..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Display */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-600/20 border border-red-500/30 rounded-lg p-4 flex items-center justify-between"
        >
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <p className="text-red-300">{error}</p>
          </div>
          <button
            onClick={clearError}
            className="text-red-300 hover:text-red-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-5 h-5 text-purple-400" />
            <span className="text-2xl font-bold text-white">{analytics.total}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">Total Activities</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-2xl font-bold text-white">{analytics.successRate.toFixed(1)}%</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">Success Rate</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <XCircle className="w-5 h-5 text-red-400" />
            <span className="text-2xl font-bold text-white">{analytics.byStatus.error || 0}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">Errors</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-2xl font-bold text-white">{Object.keys(analytics.byUser).length}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">Active Users</h3>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-effect rounded-2xl p-6"
        >
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-5 h-5 text-orange-400" />
            <span className="text-2xl font-bold text-white">{analytics.avgDuration.toFixed(0)}ms</span>
          </div>
          <h3 className="text-sm font-medium text-gray-400">Avg Duration</h3>
        </motion.div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 bg-gray-800/50 p-1 rounded-xl overflow-x-auto">
        {[
          { id: 'timeline', label: 'Timeline', icon: Clock },
          { id: 'audit', label: 'Audit Trail', icon: Shield },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
          { id: 'compare', label: 'Compare', icon: GitCompare },
          { id: 'compliance', label: 'Compliance', icon: Lock }
        ].map(tab => (
          <motion.button
            key={tab.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 px-4 py-3 rounded-lg transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-300 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-6"
        >
          {(activeTab === 'timeline' || activeTab === 'audit') && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <h3 className="text-xl font-semibold text-white">
                    {activeTab === 'timeline' ? 'Activity Timeline' : 'Complete Audit Trail'}
                  </h3>
                  <span className="text-sm text-gray-400">
                    {filteredActivities.length} activities found
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {/* View mode selector */}
                  <div className="flex bg-gray-800 rounded-lg p-1">
                    {(['list', 'timeline', 'table'] as const).map(mode => (
                      <button
                        key={mode}
                        onClick={() => setViewMode(mode)}
                        className={`px-3 py-1 rounded text-sm transition-colors ${
                          viewMode === mode
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Activity Views */}
              {filteredActivities.length > 0 ? (
                <>
                  {/* List View (default) */}
                  {viewMode === 'list' && (
                    <div className="space-y-3 max-h-[600px] overflow-y-auto">
                      {filteredActivities.map((activity, index) => {
                        const ActivityIcon = getActivityIcon(activity.type, activity.status);
                        const isExpanded = expandedActivities.has(activity.id);

                        return (
                          <motion.div
                            key={activity.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.02 }}
                            className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30 hover:border-gray-600/50 transition-all"
                          >
                        <div className="flex items-start space-x-4">
                          {/* Icon */}
                          <div className={`p-2 rounded-lg ${getStatusColor(activity.status)}`}>
                            <ActivityIcon className="w-4 h-4" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex-1">
                                <div className="flex items-center space-x-3 mb-1">
                                  <h4 className="text-white font-medium">{activity.title}</h4>
                                  {getImpactBadge(activity.impact)}
                                  <span className={`px-2 py-0.5 text-xs rounded-full ${getStatusColor(activity.status)}`}>
                                    {activity.status}
                                  </span>
                                </div>
                                <p className="text-gray-400 text-sm">{activity.description}</p>
                              </div>

                              <div className="flex items-center space-x-2 ml-4">
                                <span className="text-sm text-gray-500">
                                  {formatDistance(activity.timestamp, new Date(), { addSuffix: true })}
                                </span>
                                <button
                                  onClick={() => toggleActivityExpansion(activity.id)}
                                  className="text-gray-400 hover:text-white transition-colors"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Basic metadata */}
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <div className="flex items-center space-x-1">
                                <Users className="w-3 h-3" />
                                <span>{activity.userName || 'Unknown'}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <Activity className="w-3 h-3" />
                                <span className="capitalize">{activity.type.replace('_', ' ')}</span>
                              </div>
                              {activity.deviceType && (
                                <div className="flex items-center space-x-1">
                                  {activity.deviceType === 'desktop' && <Monitor className="w-3 h-3" />}
                                  {activity.deviceType === 'mobile' && <Smartphone className="w-3 h-3" />}
                                  {activity.deviceType === 'tablet' && <Monitor className="w-3 h-3" />}
                                  <span className="capitalize">{activity.deviceType}</span>
                                </div>
                              )}
                              {activity.duration && (
                                <div className="flex items-center space-x-1">
                                  <Clock className="w-3 h-3" />
                                  <span>{activity.duration.toFixed(0)}ms</span>
                                </div>
                              )}
                            </div>

                            {/* Expanded details */}
                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="mt-4 pt-4 border-t border-gray-700/50 space-y-4"
                                >
                                  {/* Technical Details */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                                    <div className="space-y-2">
                                      <h5 className="font-medium text-gray-300">Session Information</h5>
                                      {activity.sessionId && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Session ID:</span>
                                          <span className="text-white font-mono text-xs">{activity.sessionId}</span>
                                        </div>
                                      )}
                                      {activity.ipAddress && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">IP Address:</span>
                                          <span className="text-white">{activity.ipAddress}</span>
                                        </div>
                                      )}
                                      {activity.userEmail && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">User Email:</span>
                                          <span className="text-white">{activity.userEmail}</span>
                                        </div>
                                      )}
                                    </div>

                                    <div className="space-y-2">
                                      <h5 className="font-medium text-gray-300">Environment</h5>
                                      {activity.browser && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Browser:</span>
                                          <span className="text-white">{activity.browser}</span>
                                        </div>
                                      )}
                                      {activity.os && (
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">OS:</span>
                                          <span className="text-white">{activity.os}</span>
                                        </div>
                                      )}
                                      <div className="flex justify-between">
                                        <span className="text-gray-400">Timestamp:</span>
                                        <span className="text-white">{format(activity.timestamp, 'MMM dd, yyyy HH:mm:ss')}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Resource Info */}
                                  {activity.resource && (
                                    <div className="space-y-2">
                                      <h5 className="font-medium text-gray-300">Resource</h5>
                                      <div className="grid grid-cols-3 gap-4 text-sm">
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Type:</span>
                                          <span className="text-white capitalize">{activity.resource.type}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">Name:</span>
                                          <span className="text-white">{activity.resource.name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                          <span className="text-gray-400">ID:</span>
                                          <span className="text-white font-mono text-xs">{activity.resource.id}</span>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {/* Changes */}
                                  {activity.changes && activity.changes.length > 0 && (
                                    <div className="space-y-2">
                                      <h5 className="font-medium text-gray-300">Changes Made</h5>
                                      <div className="space-y-3">
                                        {activity.changes.map((change, idx) => (
                                          <div key={idx} className="p-3 bg-gray-900/50 rounded-lg">
                                            <div className="flex items-center justify-between mb-2">
                                              <span className="font-medium text-white">{change.field}</span>
                                              <span className={`px-2 py-0.5 text-xs rounded-full ${
                                                change.operation === 'create' ? 'bg-green-600/20 text-green-400' :
                                                change.operation === 'update' ? 'bg-blue-600/20 text-blue-400' :
                                                'bg-red-600/20 text-red-400'
                                              }`}>
                                                {change.operation}
                                              </span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                              <div>
                                                <span className="text-gray-400">Old Value:</span>
                                                <div className="mt-1 p-2 bg-red-600/10 rounded text-red-400 font-mono text-xs break-all">
                                                  {JSON.stringify(change.oldValue)}
                                                </div>
                                              </div>
                                              <div>
                                                <span className="text-gray-400">New Value:</span>
                                                <div className="mt-1 p-2 bg-green-600/10 rounded text-green-400 font-mono text-xs break-all">
                                                  {JSON.stringify(change.newValue)}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Tags */}
                                  {activity.tags && activity.tags.length > 0 && (
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm text-gray-400">Tags:</span>
                                      <div className="flex flex-wrap gap-2">
                                        {activity.tags.map(tag => (
                                          <span key={tag} className="px-2 py-1 bg-gray-700/50 text-gray-300 text-xs rounded">
                                            {tag}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Metadata */}
                                  {activity.metadata && Object.keys(activity.metadata).length > 0 && (
                                    <div className="space-y-2">
                                      <h5 className="font-medium text-gray-300">Additional Metadata</h5>
                                      <div className="p-3 bg-gray-900/50 rounded-lg">
                                        <pre className="text-xs text-gray-400 font-mono whitespace-pre-wrap">
                                          {JSON.stringify(activity.metadata, null, 2)}
                                        </pre>
                                      </div>
                                    </div>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </motion.div>
                    );
                      })}
                    </div>
                  )}

                  {/* Timeline View */}
                  {viewMode === 'timeline' && (
                    <div className="relative max-h-[600px] overflow-y-auto">
                      <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-indigo-500 to-purple-500"></div>
                      <div className="space-y-6 pl-16">
                        {filteredActivities.map((activity, index) => {
                          const ActivityIcon = getActivityIcon(activity.type, activity.status);
                          const isNewDay = index === 0 ||
                            format(new Date(activity.timestamp), 'yyyy-MM-dd') !==
                            format(new Date(filteredActivities[index - 1].timestamp), 'yyyy-MM-dd');

                          return (
                            <div key={activity.id}>
                              {isNewDay && (
                                <div className="flex items-center space-x-4 mb-4 -ml-16">
                                  <div className="w-16 flex justify-center">
                                    <div className="w-3 h-3 bg-purple-500 rounded-full ring-4 ring-purple-500/20"></div>
                                  </div>
                                  <span className="text-sm font-medium text-purple-400">
                                    {format(new Date(activity.timestamp), 'EEEE, MMMM d, yyyy')}
                                  </span>
                                </div>
                              )}
                              <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.02 }}
                                className="relative"
                              >
                                <div className="absolute -left-16 w-16 flex justify-center">
                                  <div className={`w-2 h-2 rounded-full ${
                                    activity.status === 'success' ? 'bg-green-400' :
                                    activity.status === 'error' ? 'bg-red-400' :
                                    activity.status === 'warning' ? 'bg-yellow-400' : 'bg-blue-400'
                                  }`}></div>
                                </div>
                                <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30 hover:border-gray-600/50 transition-all">
                                  <div className="flex items-center space-x-3 mb-2">
                                    <div className={`p-1.5 rounded-lg ${getStatusColor(activity.status)}`}>
                                      <ActivityIcon className="w-3 h-3" />
                                    </div>
                                    <span className="text-white font-medium">{activity.title}</span>
                                    <span className="text-xs text-gray-500">
                                      {format(new Date(activity.timestamp), 'HH:mm:ss')}
                                    </span>
                                  </div>
                                  <p className="text-gray-400 text-sm">{activity.description}</p>
                                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-500">
                                    <span>{activity.userName || 'System'}</span>
                                    <span className="capitalize">{activity.type.replace('_', ' ')}</span>
                                  </div>
                                </div>
                              </motion.div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Table View */}
                  {viewMode === 'table' && (
                    <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                      <table className="w-full">
                        <thead className="bg-gray-800/50 sticky top-0">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Time</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Type</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Action</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">User</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">Impact</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700/50">
                          {filteredActivities.map((activity) => {
                            const ActivityIcon = getActivityIcon(activity.type, activity.status);
                            return (
                              <tr key={activity.id} className="hover:bg-gray-800/30 transition-colors">
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="text-sm text-white">{format(new Date(activity.timestamp), 'MMM dd, HH:mm')}</div>
                                  <div className="text-xs text-gray-500">{format(new Date(activity.timestamp), 'yyyy')}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="flex items-center space-x-2">
                                    <ActivityIcon className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-300 capitalize">{activity.type.replace('_', ' ')}</span>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="text-sm text-white font-medium">{activity.title}</div>
                                  <div className="text-xs text-gray-500 truncate max-w-xs">{activity.description}</div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className="text-sm text-gray-300">{activity.userName || 'System'}</span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(activity.status)}`}>
                                    {activity.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  {getImpactBadge(activity.impact)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center py-12">
                  <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">No activities found</h3>
                  <p className="text-gray-500">Try adjusting your filters or date range</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'analytics' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Activity by Type */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Activities by Type</h3>
                <div className="space-y-3">
                  {Object.entries(analytics.byType)
                    .sort(([, a], [, b]) => b - a)
                    .map(([type, count]) => {
                      const percentage = (count / analytics.total) * 100;
                      return (
                        <div key={type} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-300 capitalize">{type.replace('_', ' ')}</span>
                            <span className="text-white font-medium">
                              {count} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className="bg-purple-600 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </motion.div>

              {/* Activity by User */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Top Active Users</h3>
                <div className="space-y-3">
                  {Object.entries(analytics.byUser)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10)
                    .map(([userName, count], index) => {
                      const percentage = (count / analytics.total) * 100;
                      return (
                        <div key={userName} className="flex items-center space-x-3">
                          <div className="w-8 text-right text-gray-500 text-sm">{index + 1}</div>
                          <div className="flex-1">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-300">{userName}</span>
                              <span className="text-white font-medium">{count}</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </motion.div>

              {/* Status Distribution */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Status Distribution</h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(analytics.byStatus).map(([status, count]) => {
                    const iconMap: Record<string, any> = {
                      success: CheckCircle,
                      warning: AlertTriangle,
                      error: XCircle,
                      info: Info
                    };
                    const colorMap: Record<string, string> = {
                      success: 'text-green-400 bg-green-400/20',
                      warning: 'text-yellow-400 bg-yellow-400/20',
                      error: 'text-red-400 bg-red-400/20',
                      info: 'text-blue-400 bg-blue-400/20'
                    };
                    const StatusIcon = iconMap[status];

                    return (
                      <div key={status} className="p-4 bg-gray-800/30 rounded-xl">
                        <div className="flex items-center space-x-3 mb-2">
                          <div className={`p-2 rounded-lg ${colorMap[status]}`}>
                            <StatusIcon className="w-4 h-4" />
                          </div>
                          <span className="text-white font-bold text-2xl">{count}</span>
                        </div>
                        <div className="text-sm text-gray-400 capitalize">{status}</div>
                        <div className="text-xs text-gray-500 mt-1">
                          {((count / analytics.total) * 100).toFixed(1)}% of total
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>

              {/* Impact Distribution */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-effect rounded-2xl p-6"
              >
                <h3 className="text-xl font-semibold text-white mb-6">Impact Level Distribution</h3>
                <div className="space-y-3">
                  {Object.entries(analytics.byImpact)
                    .sort(([, a], [, b]) => b - a)
                    .map(([impact, count]) => {
                      const percentage = (count / analytics.total) * 100;
                      const colorMap: Record<string, string> = {
                        low: 'bg-gray-600',
                        medium: 'bg-yellow-600',
                        high: 'bg-orange-600',
                        critical: 'bg-red-600'
                      };

                      return (
                        <div key={impact} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-300 capitalize">{impact}</span>
                            <span className="text-white font-medium">
                              {count} ({percentage.toFixed(1)}%)
                            </span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className={`${colorMap[impact]} h-2 rounded-full transition-all duration-500`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </motion.div>
            </div>
          )}

          {activeTab === 'compare' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Period Comparison</h3>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowComparisonConfig(!showComparisonConfig)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Settings className="w-4 h-4" />
                  <span>{showComparisonConfig ? 'Hide Config' : 'Configure'}</span>
                </motion.button>
              </div>

              {/* Comparison Configuration Panel */}
              <AnimatePresence>
                {showComparisonConfig && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6 p-4 bg-gray-800/50 rounded-xl border border-gray-700/50"
                  >
                    <h4 className="text-sm font-medium text-gray-300 mb-4">Configure Comparison Periods</h4>
                    <div className="space-y-4">
                      {comparisonPeriods.map((period, index) => (
                        <div key={index} className="flex items-center space-x-4">
                          <input
                            type="text"
                            value={period.label}
                            onChange={(e) => {
                              const newPeriods = [...comparisonPeriods];
                              newPeriods[index] = { ...period, label: e.target.value };
                              setComparisonPeriods(newPeriods);
                            }}
                            className="flex-1 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                            placeholder="Period label"
                          />
                          <input
                            type="date"
                            value={format(new Date(period.start), 'yyyy-MM-dd')}
                            onChange={(e) => {
                              const newPeriods = [...comparisonPeriods];
                              newPeriods[index] = { ...period, start: new Date(e.target.value).getTime() };
                              setComparisonPeriods(newPeriods);
                            }}
                            className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                          />
                          <span className="text-gray-500">to</span>
                          <input
                            type="date"
                            value={format(new Date(period.end), 'yyyy-MM-dd')}
                            onChange={(e) => {
                              const newPeriods = [...comparisonPeriods];
                              newPeriods[index] = { ...period, end: new Date(e.target.value).getTime() };
                              setComparisonPeriods(newPeriods);
                            }}
                            className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:border-purple-500"
                          />
                          {comparisonPeriods.length > 1 && (
                            <button
                              onClick={() => setComparisonPeriods(comparisonPeriods.filter((_, i) => i !== index))}
                              className="p-2 text-red-400 hover:text-red-300 hover:bg-red-600/20 rounded-lg transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        onClick={() => setComparisonPeriods([...comparisonPeriods, {
                          label: `Period ${comparisonPeriods.length + 1}`,
                          start: subDays(new Date(), 30 * (comparisonPeriods.length + 1)).getTime(),
                          end: subDays(new Date(), 30 * comparisonPeriods.length).getTime()
                        }])}
                        className="flex items-center space-x-2 px-4 py-2 text-purple-400 hover:text-purple-300 hover:bg-purple-600/20 rounded-lg transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Period</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Comparison Results */}
              {comparisonPeriods.length >= 2 ? (
                <div className="space-y-6">
                  {/* Comparison Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {comparisonPeriods.map((period, index) => {
                      const periodActivities = activities.filter(a =>
                        a.timestamp >= period.start && a.timestamp <= period.end
                      );
                      const successRate = periodActivities.length > 0
                        ? (periodActivities.filter(a => a.status === 'success').length / periodActivities.length * 100)
                        : 0;

                      return (
                        <div key={index} className="p-4 bg-gray-800/30 rounded-xl border border-gray-700/30">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-medium text-white">{period.label}</h4>
                            <span className="text-xs text-gray-500">
                              {format(new Date(period.start), 'MMM dd')} - {format(new Date(period.end), 'MMM dd, yyyy')}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-2xl font-bold text-white">{periodActivities.length}</p>
                              <p className="text-sm text-gray-400">Total Activities</p>
                            </div>
                            <div>
                              <p className="text-2xl font-bold text-green-400">{successRate.toFixed(1)}%</p>
                              <p className="text-sm text-gray-400">Success Rate</p>
                            </div>
                          </div>
                          <div className="mt-3 pt-3 border-t border-gray-700/50">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Errors</span>
                              <span className="text-red-400">{periodActivities.filter(a => a.status === 'error').length}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Warnings</span>
                              <span className="text-yellow-400">{periodActivities.filter(a => a.status === 'warning').length}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Period Difference */}
                  {comparisonPeriods.length >= 2 && (
                    <div className="p-4 bg-gradient-to-r from-purple-600/10 to-indigo-600/10 rounded-xl border border-purple-500/20">
                      <h4 className="font-medium text-white mb-3 flex items-center space-x-2">
                        <TrendingUp className="w-4 h-4 text-purple-400" />
                        <span>Period Comparison</span>
                      </h4>
                      {(() => {
                        const period1Activities = activities.filter(a =>
                          a.timestamp >= comparisonPeriods[0].start && a.timestamp <= comparisonPeriods[0].end
                        );
                        const period2Activities = activities.filter(a =>
                          a.timestamp >= comparisonPeriods[1].start && a.timestamp <= comparisonPeriods[1].end
                        );
                        const diff = period1Activities.length - period2Activities.length;
                        const percentChange = period2Activities.length > 0
                          ? ((diff / period2Activities.length) * 100)
                          : 0;

                        return (
                          <div className="flex items-center space-x-4">
                            <div className={`flex items-center space-x-2 ${diff >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {diff >= 0 ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                              <span className="text-2xl font-bold">{diff >= 0 ? '+' : ''}{diff}</span>
                            </div>
                            <div>
                              <p className="text-white">
                                {Math.abs(percentChange).toFixed(1)}% {diff >= 0 ? 'increase' : 'decrease'}
                              </p>
                              <p className="text-sm text-gray-400">
                                compared to {comparisonPeriods[1].label}
                              </p>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <GitCompare className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-400 mb-2">Compare time periods</h3>
                  <p className="text-gray-500 mb-4">
                    Add at least two periods above to compare activity metrics
                  </p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'compliance' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Compliance Overview */}
              <div className="glass-effect rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6 flex items-center space-x-2">
                  <Shield className="w-6 h-6 text-green-400" />
                  <span>Compliance Status</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* GDPR */}
                  <div className="p-6 bg-green-600/10 rounded-xl border border-green-600/30">
                    <div className="flex items-center space-x-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                      <h4 className="text-lg font-semibold text-white">GDPR Compliant</h4>
                    </div>
                    <p className="text-sm text-gray-400 mb-4">
                      Full audit trail and data retention policies in place
                    </p>
                    <ul className="space-y-2 text-sm text-gray-300">
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span>User consent tracking</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span>Data export capabilities</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-400" />
                        <span>Audit log retention</span>
                      </li>
                    </ul>
                  </div>

                  {/* SOC 2 */}
                  <div className="p-6 bg-blue-600/10 rounded-xl border border-blue-600/30">
                    <div className="flex items-center space-x-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-blue-400" />
                      <h4 className="text-lg font-semibold text-white">SOC 2 Ready</h4>
                    </div>
                    <p className="text-sm text-gray-400 mb-4">
                      Comprehensive security and availability controls
                    </p>
                    <ul className="space-y-2 text-sm text-gray-300">
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-blue-400" />
                        <span>Activity monitoring</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-blue-400" />
                        <span>Change tracking</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-blue-400" />
                        <span>Access logs</span>
                      </li>
                    </ul>
                  </div>

                  {/* HIPAA */}
                  <div className="p-6 bg-purple-600/10 rounded-xl border border-purple-600/30">
                    <div className="flex items-center space-x-3 mb-4">
                      <CheckCircle className="w-6 h-6 text-purple-400" />
                      <h4 className="text-lg font-semibold text-white">HIPAA Ready</h4>
                    </div>
                    <p className="text-sm text-gray-400 mb-4">
                      Healthcare data protection and audit requirements
                    </p>
                    <ul className="space-y-2 text-sm text-gray-300">
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-purple-400" />
                        <span>PHI access tracking</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-purple-400" />
                        <span>Audit log encryption</span>
                      </li>
                      <li className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-purple-400" />
                        <span>Data breach detection</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Audit Report Generation */}
              <div className="glass-effect rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Generate Compliance Reports</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { name: 'GDPR Audit Report', type: 'gdpr', description: 'Full GDPR compliance audit trail' },
                    { name: 'SOC 2 Activity Report', type: 'soc2', description: 'Security and availability audit' },
                    { name: 'Access Log Report', type: 'access', description: 'Complete user access history' },
                    { name: 'Change Log Report', type: 'changes', description: 'All system and data changes' },
                    { name: 'Security Incident Report', type: 'security', description: 'Security-related activities' },
                    { name: 'Custom Compliance Report', type: 'custom', description: 'Build your own compliance report' }
                  ].map((report, index) => (
                    <motion.div
                      key={report.type}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                      className="p-4 bg-gray-800/30 rounded-xl border border-gray-700/30 hover:border-purple-500/30 transition-all cursor-pointer"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <FileText className="w-5 h-5 text-purple-400" />
                        <Lock className="w-4 h-4 text-gray-500" />
                      </div>
                      <h4 className="font-medium text-white mb-2">{report.name}</h4>
                      <p className="text-sm text-gray-400 mb-4">{report.description}</p>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleExport('pdf')}
                        className="w-full flex items-center justify-center space-x-2 py-2 bg-purple-600/20 hover:bg-purple-600/30 text-purple-400 rounded-lg transition-colors text-sm"
                      >
                        <Download className="w-4 h-4" />
                        <span>Generate PDF</span>
                      </motion.button>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Data Retention Policy */}
              <div className="glass-effect rounded-2xl p-6">
                <h3 className="text-xl font-semibold text-white mb-6">Data Retention Policy</h3>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-800/30 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-300">Audit Log Retention</span>
                      <span className="text-white font-medium">2 years</span>
                    </div>
                    <p className="text-sm text-gray-500">
                      All activity logs are retained for 2 years as per compliance requirements
                    </p>
                  </div>

                  <div className="p-4 bg-gray-800/30 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-300">Backup Retention</span>
                      <span className="text-white font-medium">7 years</span>
                    </div>
                    <p className="text-sm text-gray-500">
                      System backups are retained for 7 years for disaster recovery
                    </p>
                  </div>

                  <div className="p-4 bg-gray-800/30 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-gray-300">User Data Deletion</span>
                      <span className="text-white font-medium">30 days</span>
                    </div>
                    <p className="text-sm text-gray-500">
                      User data deletion requests are processed within 30 days
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default React.memo(HistoryCenter);
