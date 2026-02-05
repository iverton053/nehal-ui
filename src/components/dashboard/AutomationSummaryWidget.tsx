import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Zap,
  CheckCircle,
  XCircle,
  Clock,
  Play,
  Pause,
  RefreshCw,
  ChevronRight,
  Activity,
  TrendingUp,
  AlertTriangle,
  Settings
} from 'lucide-react';
import { translateWorkflowStatus, getStatusColorClass } from '../../utils/workflowStatusTranslator';

interface WorkflowExecution {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'success' | 'error' | 'running' | 'pending';
  startedAt: Date;
  completedAt?: Date;
  executionTime?: number;
  triggeredBy: string;
  itemsProcessed?: number;
}

interface WorkflowStats {
  totalExecutions: number;
  successRate: number;
  averageTime: number;
  activeWorkflows: number;
  failedToday: number;
}

interface AutomationSummaryWidgetProps {
  onViewAll?: () => void;
  onWorkflowClick?: (workflowId: string) => void;
}

const AutomationSummaryWidget: React.FC<AutomationSummaryWidgetProps> = ({
  onViewAll,
  onWorkflowClick
}) => {
  const [executions, setExecutions] = useState<WorkflowExecution[]>([]);
  const [stats, setStats] = useState<WorkflowStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch automation data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);

      // Simulate API call - replace with actual n8n API integration
      await new Promise(resolve => setTimeout(resolve, 500));

      // Sample data
      setExecutions([
        {
          id: 'exec-1',
          workflowId: 'wf-email-welcome',
          workflowName: 'Welcome Email Sequence',
          status: 'success',
          startedAt: new Date(Date.now() - 5 * 60 * 1000),
          completedAt: new Date(),
          executionTime: 2340,
          triggeredBy: 'New subscriber',
          itemsProcessed: 12
        },
        {
          id: 'exec-2',
          workflowId: 'wf-lead-enrichment',
          workflowName: 'Lead Enrichment',
          status: 'running',
          startedAt: new Date(Date.now() - 2 * 60 * 1000),
          triggeredBy: 'CRM webhook'
        },
        {
          id: 'exec-3',
          workflowId: 'wf-social-post',
          workflowName: 'Social Media Scheduler',
          status: 'success',
          startedAt: new Date(Date.now() - 30 * 60 * 1000),
          completedAt: new Date(Date.now() - 28 * 60 * 1000),
          executionTime: 1890,
          triggeredBy: 'Schedule',
          itemsProcessed: 5
        },
        {
          id: 'exec-4',
          workflowId: 'wf-invoice-reminder',
          workflowName: 'Invoice Reminder',
          status: 'error',
          startedAt: new Date(Date.now() - 60 * 60 * 1000),
          completedAt: new Date(Date.now() - 59 * 60 * 1000),
          triggeredBy: 'Daily schedule'
        },
        {
          id: 'exec-5',
          workflowId: 'wf-report-gen',
          workflowName: 'Weekly Report Generator',
          status: 'pending',
          startedAt: new Date(Date.now() - 10 * 60 * 1000),
          triggeredBy: 'Scheduled'
        }
      ]);

      setStats({
        totalExecutions: 156,
        successRate: 94.2,
        averageTime: 3.2,
        activeWorkflows: 12,
        failedToday: 2
      });

      setIsLoading(false);
    };

    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running': return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      case 'pending': return <Clock className="w-4 h-4 text-yellow-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  };

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Automations</h3>
            <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900 text-green-600 dark:text-green-400">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              Live
            </span>
          </div>
          <button className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      {stats && (
        <div className="grid grid-cols-4 gap-3 p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {stats.activeWorkflows}
            </div>
            <div className="text-xs text-gray-500">Active</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-green-500">
              {stats.successRate}%
            </div>
            <div className="text-xs text-gray-500">Success</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900 dark:text-white">
              {stats.averageTime}s
            </div>
            <div className="text-xs text-gray-500">Avg Time</div>
          </div>
          <div className="text-center">
            <div className={`text-lg font-bold ${stats.failedToday > 0 ? 'text-red-500' : 'text-gray-900 dark:text-white'}`}>
              {stats.failedToday}
            </div>
            <div className="text-xs text-gray-500">Failed</div>
          </div>
        </div>
      )}

      {/* Recent Executions */}
      <div className="divide-y divide-gray-100 dark:divide-gray-700">
        {executions.slice(0, 5).map((exec, index) => (
          <motion.div
            key={exec.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => onWorkflowClick?.(exec.workflowId)}
            className="flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
          >
            {getStatusIcon(exec.status)}

            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900 dark:text-white text-sm truncate">
                {exec.workflowName}
              </div>
              <div className="text-xs text-gray-500 truncate">
                {exec.triggeredBy}
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <div className="text-xs text-gray-900 dark:text-white">
                {exec.executionTime ? formatTime(exec.executionTime) : 'Running...'}
              </div>
              <div className="text-xs text-gray-500">
                {formatTimeAgo(exec.startedAt)}
              </div>
            </div>

            {exec.itemsProcessed && (
              <div className="text-xs px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                {exec.itemsProcessed} items
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
        <button
          onClick={onViewAll}
          className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
        >
          <span>View All Automations</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default AutomationSummaryWidget;
