// ============================================
// COLD EMAIL DASHBOARD
// Main dashboard for cold email outreach system
// ============================================

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Inbox,
  Users,
  TrendingUp,
  Send,
  AlertTriangle,
  CheckCircle,
  Clock,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Settings,
  BarChart3,
  Zap,
  Shield,
  Activity,
  Thermometer,
  Play,
  Pause,
  ArrowUpRight,
  AlertCircle
} from 'lucide-react';
import { useColdEmailStore } from '../../stores/coldEmailStore';
import { useTabState } from '../../hooks/useSectionState';
import { useAuthContext } from '../../hooks/useAuthContext';
import ConnectedInboxes from './ConnectedInboxes';
import ColdCampaignManager from './ColdCampaignManager';
import ColdEmailAnalytics from './ColdEmailAnalytics';

const ColdEmailDashboard: React.FC = () => {
  const {
    inboxes,
    campaigns,
    capacity,
    config,
    isLoading,
    error,
    loadInboxes,
    loadCampaigns,
    loadCapacity,
    loadConfig,
    clearError,
    getTotalCapacity,
    getRemainingCapacity,
    getActiveInboxes,
    getWarmingInboxes,
    getHealthyInboxes,
    getRunningCampaigns
  } = useColdEmailStore();

  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useTabState('cold-email-dashboard', 'overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { teamId, clientId } = useAuthContext();

  // Load data on mount
  useEffect(() => {
    loadConfig();
    loadInboxes();
    loadCampaigns();
    loadCapacity();
  }, []);

  // Handle tab from URL params
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['overview', 'inboxes', 'campaigns', 'analytics'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      loadInboxes(),
      loadCampaigns(),
      loadCapacity()
    ]);
    setIsRefreshing(false);
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Calculate stats
  const activeInboxes = getActiveInboxes();
  const warmingInboxes = getWarmingInboxes();
  const healthyInboxes = getHealthyInboxes();
  const runningCampaigns = getRunningCampaigns();
  const totalCapacity = getTotalCapacity();
  const remainingCapacity = getRemainingCapacity();
  const usedCapacity = totalCapacity - remainingCapacity;
  const capacityPercentage = totalCapacity > 0 ? Math.round((usedCapacity / totalCapacity) * 100) : 0;

  // Stats cards data
  const statsCards = [
    {
      title: 'Connected Inboxes',
      value: activeInboxes.length,
      subValue: `${warmingInboxes.length} warming up`,
      icon: Inbox,
      color: 'blue',
      trend: healthyInboxes.length === activeInboxes.length ? 'up' : 'down'
    },
    {
      title: 'Daily Capacity',
      value: remainingCapacity,
      subValue: `of ${totalCapacity} remaining`,
      icon: Send,
      color: 'green',
      trend: remainingCapacity > totalCapacity * 0.3 ? 'up' : 'down'
    },
    {
      title: 'Active Campaigns',
      value: runningCampaigns.length,
      subValue: `${campaigns.length} total`,
      icon: Zap,
      color: 'purple',
      trend: 'neutral'
    },
    {
      title: 'Health Status',
      value: `${healthyInboxes.length}/${activeInboxes.length}`,
      subValue: 'healthy inboxes',
      icon: Shield,
      color: healthyInboxes.length === activeInboxes.length ? 'green' : 'yellow',
      trend: healthyInboxes.length === activeInboxes.length ? 'up' : 'down'
    }
  ];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'inboxes', label: 'Inboxes', icon: Inbox },
    { id: 'campaigns', label: 'Campaigns', icon: Mail },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp }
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

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => {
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
                  <p className="text-sm text-gray-500 mt-1">{stat.subValue}</p>
                </div>
                <div className={`p-3 rounded-lg ${colorClasses.bg}`}>
                  <stat.icon className={`w-6 h-6 ${colorClasses.text}`} />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Capacity Progress */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Today's Sending Capacity</h3>
          <span className="text-sm text-gray-400">{capacityPercentage}% used</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-4">
          <div
            className={`h-4 rounded-full transition-all duration-500 ${
              capacityPercentage > 80 ? 'bg-red-500' :
              capacityPercentage > 50 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${capacityPercentage}%` }}
          />
        </div>
        <div className="flex justify-between mt-2 text-sm">
          <span className="text-gray-400">{usedCapacity} emails sent</span>
          <span className="text-gray-400">{remainingCapacity} remaining</span>
        </div>
      </motion.div>

      {/* Quick Actions + Inbox Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleTabChange('inboxes')}
              className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-left"
            >
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Plus className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-white font-medium">Connect Inbox</p>
                <p className="text-xs text-gray-400">Gmail or Outlook</p>
              </div>
            </button>
            <button
              onClick={() => handleTabChange('campaigns')}
              className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-left"
            >
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Mail className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-white font-medium">New Campaign</p>
                <p className="text-xs text-gray-400">Start outreach</p>
              </div>
            </button>
            <button
              onClick={() => handleTabChange('analytics')}
              className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-left"
            >
              <div className="p-2 bg-green-500/20 rounded-lg">
                <BarChart3 className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-white font-medium">View Analytics</p>
                <p className="text-xs text-gray-400">Performance data</p>
              </div>
            </button>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors text-left disabled:opacity-50"
            >
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <RefreshCw className={`w-5 h-5 text-yellow-400 ${isRefreshing ? 'animate-spin' : ''}`} />
              </div>
              <div>
                <p className="text-white font-medium">Refresh Data</p>
                <p className="text-xs text-gray-400">Update stats</p>
              </div>
            </button>
          </div>
        </motion.div>

        {/* Inbox Status */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Inbox Status</h3>
            <button
              onClick={() => handleTabChange('inboxes')}
              className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              View all <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
          {activeInboxes.length === 0 ? (
            <div className="text-center py-8">
              <Inbox className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400">No inboxes connected</p>
              <button
                onClick={() => handleTabChange('inboxes')}
                className="mt-3 text-purple-400 hover:text-purple-300 text-sm"
              >
                Connect your first inbox
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeInboxes.slice(0, 4).map((inbox) => (
                <div
                  key={inbox.id}
                  className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      inbox.health.status === 'healthy' ? 'bg-green-500' :
                      inbox.health.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <div>
                      <p className="text-white text-sm font-medium">{inbox.email}</p>
                      <p className="text-xs text-gray-400">
                        {inbox.warmup.status === 'warming' ? (
                          <span className="text-yellow-400">Day {inbox.warmup.currentDay} of warmup</span>
                        ) : inbox.warmup.status === 'warm' ? (
                          <span className="text-green-400">Fully warmed</span>
                        ) : (
                          <span className="text-gray-400">New inbox</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-white">{inbox.limits.sentToday}/{inbox.limits.dailyLimit}</p>
                    <p className="text-xs text-gray-400">sent today</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Active Campaigns */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700/50"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Active Campaigns</h3>
          <button
            onClick={() => handleTabChange('campaigns')}
            className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
          >
            View all <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
        {runningCampaigns.length === 0 ? (
          <div className="text-center py-8">
            <Mail className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No active campaigns</p>
            <button
              onClick={() => handleTabChange('campaigns')}
              className="mt-3 text-purple-400 hover:text-purple-300 text-sm"
            >
              Create your first campaign
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                  <th className="pb-3 font-medium">Campaign</th>
                  <th className="pb-3 font-medium">Progress</th>
                  <th className="pb-3 font-medium">Sent</th>
                  <th className="pb-3 font-medium">Bounced</th>
                  <th className="pb-3 font-medium">Replied</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {runningCampaigns.slice(0, 5).map((campaign) => {
                  const progress = campaign.progress;
                  const progressPercent = progress.total > 0
                    ? Math.round((progress.sent / progress.total) * 100)
                    : 0;
                  return (
                    <tr key={campaign.id} className="border-b border-gray-700/50">
                      <td className="py-3">
                        <p className="text-white font-medium">{campaign.name}</p>
                        <p className="text-xs text-gray-400">{campaign.subject}</p>
                      </td>
                      <td className="py-3">
                        <div className="w-24 bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-purple-500 h-2 rounded-full"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-400">{progressPercent}%</span>
                      </td>
                      <td className="py-3 text-white">{progress.sent}</td>
                      <td className="py-3 text-red-400">{progress.bounced}</td>
                      <td className="py-3 text-green-400">{progress.replied}</td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-500/20 text-green-400 rounded text-xs">
                          <Activity className="w-3 h-3" />
                          Running
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Warnings/Alerts */}
      {inboxes.some(i => i.health.status !== 'healthy') && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="text-yellow-400 font-medium">Attention Required</h4>
              <p className="text-sm text-yellow-300/80 mt-1">
                Some of your inboxes need attention. Check the Inboxes tab to review and resolve issues.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'inboxes':
        return <ConnectedInboxes />;
      case 'campaigns':
        return <ColdCampaignManager />;
      case 'analytics':
        return <ColdEmailAnalytics />;
      default:
        return renderOverview();
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Mail className="w-8 h-8 text-purple-400" />
              Cold Email Outreach
            </h1>
            <p className="text-gray-400 mt-1">
              Manage your cold email campaigns with safety guardrails
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-6 bg-red-500/10 border border-red-500/30 rounded-xl p-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <p className="text-red-400">{error}</p>
              </div>
              <button
                onClick={clearError}
                className="text-red-400 hover:text-red-300"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Provider Status */}
      {config && (
        <div className="mb-6 flex items-center gap-4">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
            config.gmail ? 'bg-green-500/20 text-green-400' : 'bg-gray-700/50 text-gray-400'
          }`}>
            <Mail className="w-4 h-4" />
            <span className="text-sm">Gmail {config.gmail ? 'Enabled' : 'Disabled'}</span>
          </div>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${
            config.outlook ? 'bg-green-500/20 text-green-400' : 'bg-gray-700/50 text-gray-400'
          }`}>
            <Mail className="w-4 h-4" />
            <span className="text-sm">Outlook {config.outlook ? 'Enabled' : 'Disabled'}</span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-700">
        <nav className="flex gap-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-purple-500 text-purple-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >
          {isLoading && activeTab === 'overview' ? (
            <div className="flex items-center justify-center py-20">
              <RefreshCw className="w-8 h-8 text-purple-400 animate-spin" />
            </div>
          ) : (
            renderContent()
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default ColdEmailDashboard;
