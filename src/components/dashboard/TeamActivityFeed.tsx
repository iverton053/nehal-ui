import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  User,
  CheckCircle,
  FileText,
  Mail,
  MessageSquare,
  DollarSign,
  Calendar,
  Users,
  Clock,
  Filter,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export interface TeamActivity {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  action: string;
  actionType: 'task' | 'client' | 'email' | 'meeting' | 'invoice' | 'content' | 'comment' | 'system';
  targetType?: string;
  targetName?: string;
  targetId?: string;
  metadata?: Record<string, any>;
  timestamp: Date;
}

interface TeamActivityFeedProps {
  activities?: TeamActivity[];
  maxItems?: number;
  showFilters?: boolean;
  onActivityClick?: (activity: TeamActivity) => void;
}

const TeamActivityFeed: React.FC<TeamActivityFeedProps> = ({
  activities: propActivities,
  maxItems = 20,
  showFilters = true,
  onActivityClick
}) => {
  const [activities, setActivities] = useState<TeamActivity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<TeamActivity[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAll, setShowAll] = useState(false);

  // Load activities
  useEffect(() => {
    if (propActivities) {
      setActivities(propActivities);
    } else {
      // Generate sample activities for demo
      setActivities(generateSampleActivities());
    }
  }, [propActivities]);

  // Apply filters
  useEffect(() => {
    let filtered = [...activities];

    if (selectedFilter !== 'all') {
      filtered = filtered.filter(a => a.actionType === selectedFilter);
    }

    filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    setFilteredActivities(filtered.slice(0, showAll ? undefined : maxItems));
  }, [activities, selectedFilter, maxItems, showAll]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  const getActionIcon = (actionType: string) => {
    switch (actionType) {
      case 'task': return <CheckCircle className="w-4 h-4" />;
      case 'client': return <Users className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      case 'meeting': return <Calendar className="w-4 h-4" />;
      case 'invoice': return <DollarSign className="w-4 h-4" />;
      case 'content': return <FileText className="w-4 h-4" />;
      case 'comment': return <MessageSquare className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getActionColor = (actionType: string) => {
    switch (actionType) {
      case 'task': return 'text-green-500 bg-green-500/10';
      case 'client': return 'text-blue-500 bg-blue-500/10';
      case 'email': return 'text-purple-500 bg-purple-500/10';
      case 'meeting': return 'text-yellow-500 bg-yellow-500/10';
      case 'invoice': return 'text-emerald-500 bg-emerald-500/10';
      case 'content': return 'text-pink-500 bg-pink-500/10';
      case 'comment': return 'text-indigo-500 bg-indigo-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const filters = [
    { value: 'all', label: 'All Activity' },
    { value: 'task', label: 'Tasks' },
    { value: 'client', label: 'Clients' },
    { value: 'email', label: 'Emails' },
    { value: 'meeting', label: 'Meetings' },
    { value: 'invoice', label: 'Invoices' },
    { value: 'content', label: 'Content' }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Team Activity</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400">
              Live
            </span>
          </div>
          <button
            onClick={handleRefresh}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex gap-2 flex-wrap">
            {filters.map(filter => (
              <button
                key={filter.value}
                onClick={() => setSelectedFilter(filter.value)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                  selectedFilter === filter.value
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Activity List */}
      <div className="max-h-96 overflow-y-auto">
        <AnimatePresence>
          {filteredActivities.map((activity, index) => (
            <motion.div
              key={activity.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onActivityClick?.(activity)}
              className="flex items-start gap-3 p-4 border-b border-gray-100 dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
            >
              {/* Avatar */}
              <div className="flex-shrink-0">
                {activity.userAvatar ? (
                  <img
                    src={activity.userAvatar}
                    alt={activity.userName}
                    loading="lazy"
                    className="w-8 h-8 rounded-full"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                    <User className="w-4 h-4 text-gray-500" />
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-gray-900 dark:text-white">
                    {activity.userName}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {activity.action}
                  </span>
                  {activity.targetName && (
                    <span className="font-medium text-blue-600 dark:text-blue-400 truncate">
                      {activity.targetName}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs ${getActionColor(activity.actionType)}`}>
                    {getActionIcon(activity.actionType)}
                    {activity.actionType}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <Clock className="w-3 h-3" />
                    {formatDistanceToNow(activity.timestamp, { addSuffix: true })}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredActivities.length === 0 && (
          <div className="p-8 text-center text-gray-500 dark:text-gray-400">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No activity found</p>
          </div>
        )}
      </div>

      {/* Show More */}
      {activities.length > maxItems && !showAll && (
        <div className="p-3 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={() => setShowAll(true)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
          >
            <span>Show all {activities.length} activities</span>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

// Generate sample activities for demo
function generateSampleActivities(): TeamActivity[] {
  const users = [
    { id: '1', name: 'Sarah Johnson' },
    { id: '2', name: 'Mike Chen' },
    { id: '3', name: 'Emily Davis' },
    { id: '4', name: 'Alex Kim' }
  ];

  const actions = [
    { action: 'completed task', type: 'task', target: 'Client onboarding checklist' },
    { action: 'sent email to', type: 'email', target: 'ABC Corp' },
    { action: 'scheduled meeting with', type: 'meeting', target: 'XYZ Inc' },
    { action: 'created invoice for', type: 'invoice', target: 'Tech Startup Ltd' },
    { action: 'published content for', type: 'content', target: 'Social media campaign' },
    { action: 'added comment on', type: 'comment', target: 'Project proposal' },
    { action: 'updated client', type: 'client', target: 'New Client Inc' }
  ];

  return Array.from({ length: 15 }, (_, i) => {
    const user = users[Math.floor(Math.random() * users.length)];
    const actionData = actions[Math.floor(Math.random() * actions.length)];

    return {
      id: `activity-${i}`,
      userId: user.id,
      userName: user.name,
      action: actionData.action,
      actionType: actionData.type as TeamActivity['actionType'],
      targetName: actionData.target,
      targetId: `target-${i}`,
      timestamp: new Date(Date.now() - Math.random() * 24 * 60 * 60 * 1000)
    };
  });
}

export default TeamActivityFeed;
