import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Heart,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Activity,
  DollarSign,
  Mail,
  Calendar,
  MessageSquare,
  ArrowUpRight,
  ArrowDownRight,
  Minus
} from 'lucide-react';

export interface ClientHealthMetrics {
  // Engagement metrics (0-100)
  emailOpenRate: number;
  responseRate: number;
  meetingAttendance: number;

  // Financial metrics
  paymentOnTime: number; // percentage
  revenueGrowth: number; // percentage change
  invoicesPaid: number;
  invoicesTotal: number;

  // Activity metrics
  lastContactDays: number;
  activeProjects: number;
  completedTasks: number;
  pendingTasks: number;

  // Satisfaction (if available)
  satisfactionScore?: number; // 1-5
  npsScore?: number; // -100 to 100
}

interface ClientHealthScoreProps {
  clientId: string;
  clientName: string;
  metrics: ClientHealthMetrics;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const ClientHealthScore: React.FC<ClientHealthScoreProps> = ({
  clientId,
  clientName,
  metrics,
  showDetails = true,
  size = 'md'
}) => {
  // Calculate overall health score (0-100)
  const healthScore = useMemo(() => {
    const weights = {
      engagement: 0.25,
      financial: 0.30,
      activity: 0.25,
      satisfaction: 0.20
    };

    // Engagement score
    const engagementScore = (
      (metrics.emailOpenRate * 0.3) +
      (metrics.responseRate * 0.4) +
      (metrics.meetingAttendance * 0.3)
    );

    // Financial score
    const financialScore = (
      (metrics.paymentOnTime * 0.5) +
      (Math.min(100, Math.max(0, 50 + metrics.revenueGrowth)) * 0.3) +
      ((metrics.invoicesPaid / Math.max(1, metrics.invoicesTotal)) * 100 * 0.2)
    );

    // Activity score (penalize inactivity)
    const activityPenalty = Math.min(100, metrics.lastContactDays * 2);
    const taskCompletion = metrics.completedTasks / Math.max(1, metrics.completedTasks + metrics.pendingTasks) * 100;
    const activityScore = Math.max(0, 100 - activityPenalty + (taskCompletion * 0.5));

    // Satisfaction score
    let satisfactionScore = 70; // default
    if (metrics.satisfactionScore) {
      satisfactionScore = (metrics.satisfactionScore / 5) * 100;
    } else if (metrics.npsScore !== undefined) {
      satisfactionScore = ((metrics.npsScore + 100) / 200) * 100;
    }

    const totalScore = (
      (engagementScore * weights.engagement) +
      (financialScore * weights.financial) +
      (activityScore * weights.activity) +
      (satisfactionScore * weights.satisfaction)
    );

    return Math.round(Math.min(100, Math.max(0, totalScore)));
  }, [metrics]);

  // Determine health status
  const getHealthStatus = (score: number) => {
    if (score >= 80) return { label: 'Excellent', color: 'green', icon: CheckCircle };
    if (score >= 60) return { label: 'Good', color: 'blue', icon: TrendingUp };
    if (score >= 40) return { label: 'Needs Attention', color: 'yellow', icon: AlertTriangle };
    return { label: 'At Risk', color: 'red', icon: TrendingDown };
  };

  const status = getHealthStatus(healthScore);
  const StatusIcon = status.icon;

  // Individual metric scores
  const metricBreakdown = [
    {
      label: 'Engagement',
      value: Math.round((metrics.emailOpenRate + metrics.responseRate + metrics.meetingAttendance) / 3),
      icon: MessageSquare,
      trend: metrics.responseRate > 50 ? 'up' : 'down'
    },
    {
      label: 'Financials',
      value: Math.round(metrics.paymentOnTime),
      icon: DollarSign,
      trend: metrics.revenueGrowth > 0 ? 'up' : metrics.revenueGrowth < 0 ? 'down' : 'neutral'
    },
    {
      label: 'Activity',
      value: Math.round(100 - Math.min(100, metrics.lastContactDays * 2)),
      icon: Activity,
      trend: metrics.lastContactDays < 7 ? 'up' : 'down'
    },
    {
      label: 'Satisfaction',
      value: metrics.satisfactionScore ? Math.round((metrics.satisfactionScore / 5) * 100) : 70,
      icon: Heart,
      trend: (metrics.satisfactionScore || 3.5) > 3.5 ? 'up' : 'down'
    }
  ];

  const sizeClasses = {
    sm: { container: 'p-3', score: 'text-2xl', ring: 'w-16 h-16' },
    md: { container: 'p-4', score: 'text-3xl', ring: 'w-20 h-20' },
    lg: { container: 'p-6', score: 'text-4xl', ring: 'w-24 h-24' }
  };

  const getColorClass = (color: string) => {
    switch (color) {
      case 'green': return 'text-green-500 bg-green-500';
      case 'blue': return 'text-blue-500 bg-blue-500';
      case 'yellow': return 'text-yellow-500 bg-yellow-500';
      case 'red': return 'text-red-500 bg-red-500';
      default: return 'text-gray-500 bg-gray-500';
    }
  };

  const colorClass = getColorClass(status.color);

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 ${sizeClasses[size].container}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Heart className={`w-5 h-5 ${colorClass.split(' ')[0]}`} />
          <span className="font-semibold text-gray-900 dark:text-white">
            {showDetails ? 'Client Health' : clientName}
          </span>
        </div>
        <span className={`text-xs px-2 py-1 rounded-full ${colorClass.split(' ')[0]} ${colorClass.split(' ')[1]}/10`}>
          {status.label}
        </span>
      </div>

      {/* Main Score */}
      <div className="flex items-center gap-6">
        {/* Circular Progress */}
        <div className={`relative ${sizeClasses[size].ring}`}>
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="50%"
              cy="50%"
              r="45%"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-gray-200 dark:text-gray-700"
            />
            <motion.circle
              cx="50%"
              cy="50%"
              r="45%"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              className={colorClass.split(' ')[0]}
              initial={{ strokeDasharray: '0 100' }}
              animate={{ strokeDasharray: `${healthScore} ${100 - healthScore}` }}
              transition={{ duration: 1, ease: 'easeOut' }}
              style={{ pathLength: healthScore / 100 }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`${sizeClasses[size].score} font-bold text-gray-900 dark:text-white`}>
              {healthScore}
            </span>
          </div>
        </div>

        {/* Quick Stats */}
        {showDetails && (
          <div className="flex-1 grid grid-cols-2 gap-2">
            {metricBreakdown.map((metric, index) => {
              const MetricIcon = metric.icon;
              const TrendIcon = metric.trend === 'up' ? ArrowUpRight :
                               metric.trend === 'down' ? ArrowDownRight : Minus;
              const trendColor = metric.trend === 'up' ? 'text-green-500' :
                                metric.trend === 'down' ? 'text-red-500' : 'text-gray-500';

              return (
                <div
                  key={index}
                  className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50"
                >
                  <MetricIcon className="w-4 h-4 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {metric.label}
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {metric.value}%
                      </span>
                      <TrendIcon className={`w-3 h-3 ${trendColor}`} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recommendations */}
      {showDetails && healthScore < 70 && (
        <div className="mt-4 p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-medium text-yellow-800 dark:text-yellow-200">
                Recommended Actions:
              </span>
              <ul className="mt-1 text-yellow-700 dark:text-yellow-300 space-y-1">
                {metrics.lastContactDays > 14 && (
                  <li>• Schedule a check-in call (last contact: {metrics.lastContactDays} days ago)</li>
                )}
                {metrics.paymentOnTime < 80 && (
                  <li>• Follow up on pending invoices</li>
                )}
                {metrics.responseRate < 40 && (
                  <li>• Improve communication frequency</li>
                )}
                {metrics.pendingTasks > metrics.completedTasks && (
                  <li>• Review and prioritize pending tasks</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Utility function to calculate health score from raw data
export function calculateClientHealth(data: {
  emails?: { sent: number; opened: number; replied: number };
  meetings?: { scheduled: number; attended: number };
  invoices?: { total: number; paid: number; onTime: number };
  revenue?: { current: number; previous: number };
  lastContact?: Date;
  tasks?: { completed: number; pending: number };
  satisfaction?: number;
}): ClientHealthMetrics {
  return {
    emailOpenRate: data.emails
      ? (data.emails.opened / Math.max(1, data.emails.sent)) * 100
      : 50,
    responseRate: data.emails
      ? (data.emails.replied / Math.max(1, data.emails.sent)) * 100
      : 50,
    meetingAttendance: data.meetings
      ? (data.meetings.attended / Math.max(1, data.meetings.scheduled)) * 100
      : 80,
    paymentOnTime: data.invoices
      ? (data.invoices.onTime / Math.max(1, data.invoices.total)) * 100
      : 90,
    revenueGrowth: data.revenue
      ? ((data.revenue.current - data.revenue.previous) / Math.max(1, data.revenue.previous)) * 100
      : 0,
    invoicesPaid: data.invoices?.paid || 0,
    invoicesTotal: data.invoices?.total || 0,
    lastContactDays: data.lastContact
      ? Math.floor((Date.now() - data.lastContact.getTime()) / (1000 * 60 * 60 * 24))
      : 7,
    activeProjects: 1,
    completedTasks: data.tasks?.completed || 0,
    pendingTasks: data.tasks?.pending || 0,
    satisfactionScore: data.satisfaction
  };
}

export default ClientHealthScore;
