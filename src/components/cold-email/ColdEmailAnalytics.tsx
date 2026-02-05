// ============================================
// COLD EMAIL ANALYTICS COMPONENT
// Analytics and metrics for cold email campaigns
// ============================================

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Send,
  AlertTriangle,
  CheckCircle,
  Mail,
  Users,
  Shield,
  Inbox,
  Activity,
  Clock,
  RefreshCw,
  Download
} from 'lucide-react';
import { useColdEmailStore } from '../../stores/coldEmailStore';

const ColdEmailAnalytics: React.FC = () => {
  const {
    campaigns,
    inboxes,
    capacity,
    triggerBounceCheck
  } = useColdEmailStore();

  const [isCheckingBounces, setIsCheckingBounces] = useState(false);
  const [bounceCheckResult, setBounceCheckResult] = useState<{ success: boolean; bouncesFound?: number } | null>(null);

  // Calculate aggregate metrics
  const metrics = useMemo(() => {
    const totals = {
      sent: 0,
      delivered: 0,
      bounced: 0,
      replied: 0,
      pending: 0,
      failed: 0
    };

    campaigns.forEach(campaign => {
      totals.sent += campaign.progress.sent;
      totals.delivered += campaign.progress.delivered;
      totals.bounced += campaign.progress.bounced;
      totals.replied += campaign.progress.replied;
      totals.pending += campaign.progress.pending;
      totals.failed += campaign.progress.failed;
    });

    const deliveryRate = totals.sent > 0 ? ((totals.delivered / totals.sent) * 100).toFixed(1) : '0';
    const bounceRate = totals.sent > 0 ? ((totals.bounced / totals.sent) * 100).toFixed(1) : '0';
    const replyRate = totals.sent > 0 ? ((totals.replied / totals.sent) * 100).toFixed(1) : '0';

    return {
      ...totals,
      deliveryRate,
      bounceRate,
      replyRate
    };
  }, [campaigns]);

  // Inbox health metrics
  const inboxMetrics = useMemo(() => {
    const activeInboxes = inboxes.filter(i => i.isActive && i.isConnected);
    const healthyInboxes = activeInboxes.filter(i => i.health.status === 'healthy');
    const warningInboxes = activeInboxes.filter(i => i.health.status === 'warning');
    const pausedInboxes = activeInboxes.filter(i => i.health.status === 'paused');
    const warmingInboxes = inboxes.filter(i => i.warmup.status === 'warming');
    const fullyWarmInboxes = inboxes.filter(i => i.warmup.status === 'warm');

    const avgBounceRate = activeInboxes.length > 0
      ? activeInboxes.reduce((sum, i) => sum + i.health.bounceRate, 0) / activeInboxes.length
      : 0;

    return {
      total: inboxes.length,
      active: activeInboxes.length,
      healthy: healthyInboxes.length,
      warning: warningInboxes.length,
      paused: pausedInboxes.length,
      warming: warmingInboxes.length,
      fullyWarm: fullyWarmInboxes.length,
      avgBounceRate: (avgBounceRate * 100).toFixed(2)
    };
  }, [inboxes]);

  // Campaign status breakdown
  const campaignStatus = useMemo(() => {
    return {
      draft: campaigns.filter(c => c.status === 'draft').length,
      running: campaigns.filter(c => c.status === 'running').length,
      paused: campaigns.filter(c => c.status === 'paused').length,
      completed: campaigns.filter(c => c.status === 'completed').length
    };
  }, [campaigns]);

  const handleBounceCheck = async () => {
    setIsCheckingBounces(true);
    const result = await triggerBounceCheck();
    setBounceCheckResult(result);
    setIsCheckingBounces(false);
    setTimeout(() => setBounceCheckResult(null), 5000);
  };

  const statCards = [
    {
      title: 'Total Sent',
      value: metrics.sent.toLocaleString(),
      icon: Send,
      color: 'blue',
      trend: null
    },
    {
      title: 'Delivered',
      value: metrics.delivered.toLocaleString(),
      subValue: `${metrics.deliveryRate}% rate`,
      icon: CheckCircle,
      color: 'green',
      trend: parseFloat(metrics.deliveryRate) >= 95 ? 'up' : 'down'
    },
    {
      title: 'Bounced',
      value: metrics.bounced.toLocaleString(),
      subValue: `${metrics.bounceRate}% rate`,
      icon: AlertTriangle,
      color: parseFloat(metrics.bounceRate) > 5 ? 'red' : 'yellow',
      trend: parseFloat(metrics.bounceRate) <= 5 ? 'up' : 'down'
    },
    {
      title: 'Replied',
      value: metrics.replied.toLocaleString(),
      subValue: `${metrics.replyRate}% rate`,
      icon: Mail,
      color: 'purple',
      trend: parseFloat(metrics.replyRate) >= 2 ? 'up' : null
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      blue: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
      green: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
      purple: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' },
      yellow: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
      red: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' }
    };
    return colors[color] || colors.blue;
  };

  return (
    <div className="space-y-6">
      {/* Bounce Check Result Toast */}
      {bounceCheckResult && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg ${
            bounceCheckResult.success ? 'bg-green-500/20 border border-green-500/30 text-green-400' : 'bg-red-500/20 border border-red-500/30 text-red-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {bounceCheckResult.success ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
            {bounceCheckResult.success
              ? `Bounce check complete. Found ${bounceCheckResult.bouncesFound || 0} bounces.`
              : 'Bounce check failed'}
          </div>
        </motion.div>
      )}

      {/* Overall Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => {
          const colorClasses = getColorClasses(stat.color);
          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border ${colorClasses.border}`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{stat.title}</p>
                  <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
                  {stat.subValue && (
                    <p className="text-sm text-gray-500 mt-1">{stat.subValue}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {stat.trend && (
                    stat.trend === 'up'
                      ? <TrendingUp className="w-4 h-4 text-green-400" />
                      : <TrendingDown className="w-4 h-4 text-red-400" />
                  )}
                  <div className={`p-3 rounded-lg ${colorClasses.bg}`}>
                    <stat.icon className={`w-6 h-6 ${colorClasses.text}`} />
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Inbox Health Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-purple-400" />
            Inbox Health Overview
          </h3>
          <button
            onClick={handleBounceCheck}
            disabled={isCheckingBounces}
            className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isCheckingBounces ? 'animate-spin' : ''}`} />
            Check Bounces
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-700/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-gray-400 text-sm">Healthy</span>
            </div>
            <p className="text-2xl font-bold text-green-400">{inboxMetrics.healthy}</p>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <span className="text-gray-400 text-sm">Warning</span>
            </div>
            <p className="text-2xl font-bold text-yellow-400">{inboxMetrics.warning}</p>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-gray-400 text-sm">Paused</span>
            </div>
            <p className="text-2xl font-bold text-red-400">{inboxMetrics.paused}</p>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-gray-400 text-sm">Avg Bounce Rate</span>
            </div>
            <p className={`text-2xl font-bold ${
              parseFloat(inboxMetrics.avgBounceRate) > 5 ? 'text-red-400' :
              parseFloat(inboxMetrics.avgBounceRate) > 3 ? 'text-yellow-400' : 'text-green-400'
            }`}>
              {inboxMetrics.avgBounceRate}%
            </p>
          </div>
        </div>

        {/* Warmup Status */}
        <div className="mt-6 pt-6 border-t border-gray-700">
          <h4 className="text-sm font-medium text-gray-400 mb-4">Warmup Status</h4>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gray-700/30 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-blue-400">{inboxes.filter(i => i.warmup.status === 'new').length}</p>
              <p className="text-xs text-gray-400">New</p>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-yellow-400">{inboxMetrics.warming}</p>
              <p className="text-xs text-gray-400">Warming Up</p>
            </div>
            <div className="bg-gray-700/30 rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-green-400">{inboxMetrics.fullyWarm}</p>
              <p className="text-xs text-gray-400">Fully Warm</p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Campaign Status */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-6">
          <Activity className="w-5 h-5 text-purple-400" />
          Campaign Status Breakdown
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-700/30 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Draft</span>
              <span className="text-2xl font-bold text-gray-400">{campaignStatus.draft}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-gray-500 h-2 rounded-full"
                style={{ width: `${campaigns.length > 0 ? (campaignStatus.draft / campaigns.length) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Running</span>
              <span className="text-2xl font-bold text-green-400">{campaignStatus.running}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full"
                style={{ width: `${campaigns.length > 0 ? (campaignStatus.running / campaigns.length) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Paused</span>
              <span className="text-2xl font-bold text-yellow-400">{campaignStatus.paused}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-yellow-500 h-2 rounded-full"
                style={{ width: `${campaigns.length > 0 ? (campaignStatus.paused / campaigns.length) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-gray-400 text-sm">Completed</span>
              <span className="text-2xl font-bold text-blue-400">{campaignStatus.completed}</span>
            </div>
            <div className="w-full bg-gray-700 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full"
                style={{ width: `${campaigns.length > 0 ? (campaignStatus.completed / campaigns.length) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Capacity Usage */}
      {capacity && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
        >
          <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-6">
            <Inbox className="w-5 h-5 text-purple-400" />
            Inbox Capacity Details
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                  <th className="pb-3 font-medium">Inbox</th>
                  <th className="pb-3 font-medium">Provider</th>
                  <th className="pb-3 font-medium">Daily Limit</th>
                  <th className="pb-3 font-medium">Sent Today</th>
                  <th className="pb-3 font-medium">Remaining</th>
                  <th className="pb-3 font-medium">Warmup</th>
                  <th className="pb-3 font-medium">Health</th>
                </tr>
              </thead>
              <tbody>
                {capacity.inboxes.map((inbox, index) => (
                  <tr key={index} className="border-b border-gray-700/50">
                    <td className="py-3 text-white">{inbox.email}</td>
                    <td className="py-3 text-gray-400 capitalize">{inbox.provider}</td>
                    <td className="py-3 text-white">{inbox.dailyLimit}</td>
                    <td className="py-3 text-white">{inbox.sentToday}</td>
                    <td className="py-3">
                      <span className={inbox.remaining <= 5 ? 'text-red-400' : inbox.remaining <= 20 ? 'text-yellow-400' : 'text-green-400'}>
                        {inbox.remaining}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        inbox.warmupStatus === 'warm' ? 'bg-green-500/20 text-green-400' :
                        inbox.warmupStatus === 'warming' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-gray-500/20 text-gray-400'
                      }`}>
                        {inbox.warmupStatus}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-1 rounded text-xs ${
                        inbox.healthStatus === 'healthy' ? 'bg-green-500/20 text-green-400' :
                        inbox.healthStatus === 'warning' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {inbox.healthStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Safety Guidelines */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <h3 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
          <Shield className="w-5 h-5 text-purple-400" />
          Safety Guidelines
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-white font-medium mb-2">Bounce Rate Thresholds</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-gray-300">0-2%: Excellent - keep it up!</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-yellow-500" />
                <span className="text-gray-300">2-5%: Warning - verify your list</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-gray-300">{'>'}5%: Critical - campaigns auto-pause</span>
              </li>
            </ul>
          </div>
          <div className="bg-gray-700/30 rounded-lg p-4">
            <h4 className="text-white font-medium mb-2">Auto-Pause Triggers</h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                <span>Bounce rate exceeds configured limit</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <span>Any spam complaint received</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                <span>Reply contains stop words (unsubscribe, stop, etc.)</span>
              </li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default ColdEmailAnalytics;
