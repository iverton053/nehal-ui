import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Target,
  CheckCircle,
  Clock,
  Calendar,
  TrendingUp,
  AlertCircle,
  Zap,
  Users,
  Mail,
  FileText,
  ArrowRight,
  RefreshCw,
  Star,
  Bell
} from 'lucide-react';
import { format, isToday, isTomorrow, isPast, addDays } from 'date-fns';
import { useNotificationStore } from '../../stores/notificationStore';
import { useCustomAuthStore } from '../../stores/customAuthStore';
import { useAuthContext } from '../../hooks/useAuthContext';

interface DailyFocusItem {
  id: string;
  type: 'task' | 'meeting' | 'reminder' | 'deadline' | 'goal';
  title: string;
  description?: string;
  priority: 'high' | 'medium' | 'low';
  dueTime?: string;
  completed: boolean;
  clientName?: string;
}

interface DailyMetric {
  label: string;
  value: number | string;
  change?: number;
  icon: React.ReactNode;
}

const DailyFocusPanel: React.FC = () => {
  const { userName } = useAuthContext();
  const { notifications } = useNotificationStore();

  // Tasks will be populated from notifications until a dedicated task system is implemented
  const tasks = notifications
    .filter(n => n.type === 'task' || n.type === 'reminder')
    .map(n => ({
      id: n.id,
      title: n.title,
      description: n.message,
      status: n.read ? 'completed' : 'pending',
      dueDate: n.createdAt,
      priority: n.priority || 'medium'
    }));

  const [focusItems, setFocusItems] = useState<DailyFocusItem[]>([]);
  const [dailyMetrics, setDailyMetrics] = useState<DailyMetric[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');

  // Set greeting based on time of day
  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) {
      setGreeting('Good morning');
    } else if (hour < 17) {
      setGreeting('Good afternoon');
    } else {
      setGreeting('Good evening');
    }
  }, []);

  // Load focus items from tasks and other sources
  useEffect(() => {
    const loadFocusItems = () => {
      const todayItems: DailyFocusItem[] = [];

      // Convert tasks to focus items
      if (tasks && tasks.length > 0) {
        const todayTasks = tasks.filter(task => {
          if (!task.dueDate) return false;
          const dueDate = new Date(task.dueDate);
          return isToday(dueDate) || (isPast(dueDate) && task.status !== 'completed');
        });

        todayTasks.forEach(task => {
          todayItems.push({
            id: task.id,
            type: 'task',
            title: task.title,
            description: task.description,
            priority: task.priority || 'medium',
            dueTime: task.dueDate ? format(new Date(task.dueDate), 'HH:mm') : undefined,
            completed: task.status === 'completed',
            clientName: task.clientId
          });
        });
      }

      // Add sample focus items if none exist
      if (todayItems.length === 0) {
        todayItems.push(
          {
            id: 'focus-1',
            type: 'task',
            title: 'Review client proposals',
            description: 'Review and finalize Q1 marketing proposals',
            priority: 'high',
            dueTime: '10:00',
            completed: false
          },
          {
            id: 'focus-2',
            type: 'deadline',
            title: 'Campaign launch deadline',
            description: 'Social media campaign for XYZ Corp',
            priority: 'high',
            dueTime: '14:00',
            completed: false,
            clientName: 'XYZ Corp'
          },
          {
            id: 'focus-3',
            type: 'meeting',
            title: 'Weekly team standup',
            priority: 'medium',
            dueTime: '09:30',
            completed: true
          },
          {
            id: 'focus-4',
            type: 'reminder',
            title: 'Send invoice to ABC Inc',
            priority: 'medium',
            completed: false,
            clientName: 'ABC Inc'
          }
        );
      }

      // Sort by priority and completion
      todayItems.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      });

      setFocusItems(todayItems);
    };

    loadFocusItems();
  }, [tasks]);

  // Load daily metrics
  useEffect(() => {
    setDailyMetrics([
      {
        label: 'Tasks Due',
        value: focusItems.filter(i => !i.completed).length,
        icon: <Target className="w-4 h-4" />
      },
      {
        label: 'Completed',
        value: focusItems.filter(i => i.completed).length,
        icon: <CheckCircle className="w-4 h-4" />
      },
      {
        label: 'Notifications',
        value: notifications?.filter(n => !n.read).length || 0,
        icon: <Bell className="w-4 h-4" />
      },
      {
        label: 'Focus Score',
        value: '85%',
        change: 5,
        icon: <Star className="w-4 h-4" />
      }
    ]);
  }, [focusItems, notifications]);

  const handleToggleComplete = (itemId: string) => {
    setFocusItems(items =>
      items.map(item =>
        item.id === itemId ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate refresh
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-500 bg-red-500/10';
      case 'medium': return 'text-yellow-500 bg-yellow-500/10';
      case 'low': return 'text-green-500 bg-green-500/10';
      default: return 'text-gray-500 bg-gray-500/10';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'task': return <FileText className="w-4 h-4" />;
      case 'meeting': return <Users className="w-4 h-4" />;
      case 'reminder': return <Bell className="w-4 h-4" />;
      case 'deadline': return <AlertCircle className="w-4 h-4" />;
      case 'goal': return <Target className="w-4 h-4" />;
      default: return <Zap className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sun className="w-6 h-6" />
            <div>
              <h2 className="text-lg font-semibold">
                {greeting}{userName ? `, ${userName.split(' ')[0]}` : ''}!
              </h2>
              <p className="text-sm text-blue-100">
                {format(new Date(), 'EEEE, MMMM d, yyyy')}
              </p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
            disabled={isRefreshing}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-4 gap-3 p-4 border-b border-gray-200 dark:border-gray-700">
        {dailyMetrics.map((metric, index) => (
          <div
            key={index}
            className="text-center p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
          >
            <div className="flex justify-center text-gray-500 dark:text-gray-400 mb-1">
              {metric.icon}
            </div>
            <div className="text-xl font-bold text-gray-900 dark:text-white">
              {metric.value}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {metric.label}
              {metric.change && (
                <span className={`ml-1 ${metric.change > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {metric.change > 0 ? '+' : ''}{metric.change}%
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Focus Items */}
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-blue-500" />
            Today's Focus
          </h3>
          <span className="text-xs text-gray-500">
            {focusItems.filter(i => !i.completed).length} remaining
          </span>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          <AnimatePresence>
            {focusItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${
                  item.completed
                    ? 'bg-gray-50 dark:bg-gray-700/30 border-gray-200 dark:border-gray-700 opacity-60'
                    : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:border-blue-500'
                }`}
              >
                <button
                  onClick={() => handleToggleComplete(item.id)}
                  className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    item.completed
                      ? 'bg-green-500 border-green-500 text-white'
                      : 'border-gray-300 dark:border-gray-500 hover:border-blue-500'
                  }`}
                >
                  {item.completed && <CheckCircle className="w-3 h-3" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-gray-500 ${item.completed ? 'line-through' : ''}`}>
                      {getTypeIcon(item.type)}
                    </span>
                    <span className={`font-medium text-gray-900 dark:text-white truncate ${
                      item.completed ? 'line-through' : ''
                    }`}>
                      {item.title}
                    </span>
                  </div>
                  {item.clientName && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {item.clientName}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  {item.dueTime && (
                    <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {item.dueTime}
                    </span>
                  )}
                  <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(item.priority)}`}>
                    {item.priority}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {focusItems.length === 0 && (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
              <p className="font-medium">All caught up!</p>
              <p className="text-sm">No pending items for today</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
        <div className="flex gap-2">
          <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-blue-500 transition-colors">
            <Mail className="w-4 h-4" />
            Emails
          </button>
          <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-blue-500 transition-colors">
            <Calendar className="w-4 h-4" />
            Calendar
          </button>
          <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors">
            <Zap className="w-4 h-4" />
            Quick Add
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyFocusPanel;
