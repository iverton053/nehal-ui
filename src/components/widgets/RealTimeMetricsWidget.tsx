import React from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  Users,
  DollarSign,
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  Eye
} from 'lucide-react';
import { DashboardMetrics } from '../../hooks/useRealTimeDashboard';

interface RealTimeMetricsWidgetProps {
  metrics: DashboardMetrics | null;
  isLoading?: boolean;
  error?: string | null;
  lastUpdated?: Date | null;
}

const RealTimeMetricsWidget: React.FC<RealTimeMetricsWidgetProps> = ({
  metrics,
  isLoading = false,
  error = null,
  lastUpdated = null
}) => {
  if (isLoading) {
    return (
      <div className="p-6 glass-effect rounded-xl">
        <div className="flex items-center space-x-2 mb-4">
          <div className="w-6 h-6 border-2 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
          <h3 className="text-lg font-semibold text-white">Loading Real-Time Metrics...</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-700 rounded mb-2"></div>
              <div className="h-8 bg-gray-600 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 glass-effect rounded-xl">
        <div className="flex items-center space-x-2 mb-4">
          <AlertTriangle className="w-6 h-6 text-red-400" />
          <h3 className="text-lg font-semibold text-white">Real-Time Metrics</h3>
        </div>
        <div className="text-center py-8">
          <p className="text-red-400 mb-2">Failed to load metrics</p>
          <p className="text-sm text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="p-6 glass-effect rounded-xl">
        <div className="flex items-center space-x-2 mb-4">
          <Clock className="w-6 h-6 text-gray-400" />
          <h3 className="text-lg font-semibold text-white">Real-Time Metrics</h3>
        </div>
        <div className="text-center py-8">
          <p className="text-gray-400">No data available</p>
        </div>
      </div>
    );
  }

  const getHealthStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'critical': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getHealthStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'critical': return <AlertTriangle className="w-5 h-5 text-red-400" />;
      default: return <Clock className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="p-6 glass-effect rounded-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Activity className="w-6 h-6 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Real-Time Metrics</h3>
        </div>
        {lastUpdated && (
          <div className="text-xs text-gray-400">
            {lastUpdated.toLocaleTimeString()}
          </div>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-4 bg-gradient-to-br from-blue-600/20 to-blue-800/20 rounded-lg border border-blue-500/30"
        >
          <div className="flex items-center justify-between mb-2">
            <Eye className="w-5 h-5 text-blue-400" />
            <span className="text-xs text-blue-300">Sessions</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">
            {metrics.analytics.totalSessions.toLocaleString()}
          </div>
          <div className="text-xs text-blue-300">
            {metrics.analytics.activeUsers} active
          </div>
        </motion.div>

        {/* Campaigns */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-4 bg-gradient-to-br from-purple-600/20 to-purple-800/20 rounded-lg border border-purple-500/30"
        >
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <span className="text-xs text-purple-300">Campaigns</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">
            {metrics.campaigns.activeCampaigns}
          </div>
          <div className="text-xs text-purple-300">
            ${(metrics.campaigns.totalSpend / 1000).toFixed(1)}k spent
          </div>
        </motion.div>

        {/* Leads */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-4 bg-gradient-to-br from-green-600/20 to-green-800/20 rounded-lg border border-green-500/30"
        >
          <div className="flex items-center justify-between mb-2">
            <Users className="w-5 h-5 text-green-400" />
            <span className="text-xs text-green-300">Leads</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">
            {metrics.leads.newLeadsToday}
          </div>
          <div className="text-xs text-green-300">
            {metrics.leads.conversionRate.toFixed(1)}% rate
          </div>
        </motion.div>

        {/* Financial */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="p-4 bg-gradient-to-br from-yellow-600/20 to-yellow-800/20 rounded-lg border border-yellow-500/30"
        >
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="w-5 h-5 text-yellow-400" />
            <span className="text-xs text-yellow-300">Revenue</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">
            ${(metrics.financial.revenue / 1000).toFixed(1)}k
          </div>
          <div className={`text-xs ${
            metrics.financial.monthlyGrowth >= 0 ? 'text-green-400' : 'text-red-400'
          }`}>
            {metrics.financial.monthlyGrowth >= 0 ? '+' : ''}{metrics.financial.monthlyGrowth.toFixed(1)}%
          </div>
        </motion.div>

        {/* Health Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className={`p-4 bg-gradient-to-br ${
            metrics.health.overallStatus === 'healthy' ? 'from-green-600/20 to-green-800/20 border-green-500/30' :
            metrics.health.overallStatus === 'warning' ? 'from-yellow-600/20 to-yellow-800/20 border-yellow-500/30' :
            'from-red-600/20 to-red-800/20 border-red-500/30'
          } rounded-lg border`}
        >
          <div className="flex items-center justify-between mb-2">
            {getHealthStatusIcon(metrics.health.overallStatus)}
            <span className="text-xs opacity-80">Health</span>
          </div>
          <div className="text-lg font-bold text-white mb-1 capitalize">
            {metrics.health.overallStatus}
          </div>
          <div className={`text-xs ${getHealthStatusColor(metrics.health.overallStatus)}`}>
            {metrics.health.platformsOnline}/{metrics.health.totalPlatforms} online
          </div>
        </motion.div>

        {/* Performance */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="p-4 bg-gradient-to-br from-indigo-600/20 to-indigo-800/20 rounded-lg border border-indigo-500/30"
        >
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <span className="text-xs text-indigo-300">Response</span>
          </div>
          <div className="text-xl font-bold text-white mb-1">
            {metrics.health.avgResponseTime}ms
          </div>
          <div className={`text-xs ${
            metrics.health.avgResponseTime < 200 ? 'text-green-400' :
            metrics.health.avgResponseTime < 500 ? 'text-yellow-400' :
            'text-red-400'
          }`}>
            {metrics.health.avgResponseTime < 200 ? 'Excellent' :
             metrics.health.avgResponseTime < 500 ? 'Good' : 'Slow'}
          </div>
        </motion.div>
      </div>

      {/* Status Footer */}
      <div className="mt-6 pt-4 border-t border-gray-700/50">
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>Status: {metrics.status}</span>
          <span>Updated: {new Date(metrics.timestamp).toLocaleTimeString()}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default RealTimeMetricsWidget;