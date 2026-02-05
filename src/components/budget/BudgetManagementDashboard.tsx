/**
 * Budget Management Dashboard
 *
 * Comprehensive dashboard for budget management including
 * pacing monitoring, alerts, spending history, and recommendations.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Bell,
  RefreshCw,
  Activity,
  BarChart3,
  Settings,
  CheckCircle,
  Clock,
  Target,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  AlertCircle,
  Zap,
  Calendar,
  PieChart,
  Sliders
} from 'lucide-react';
import { useBudgetStore } from '../../stores/budgetStore';
import type {
  PacingCampaign,
  PacingAlert,
  CampaignBudgetStatus,
  BudgetRecommendation
} from '../../services/budgetService';

type TabType = 'overview' | 'pacing' | 'alerts' | 'history' | 'recommendations';

const BudgetManagementDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [editingThresholds, setEditingThresholds] = useState(false);
  const [thresholdValues, setThresholdValues] = useState({
    warning: 70,
    critical: 90,
    overBudget: 100
  });

  const {
    pacingCampaigns,
    pacingSummary,
    pacingAlerts,
    budgetOverview,
    campaignBudgets,
    thresholds,
    spendingHistory,
    recommendations,
    loading,
    error,
    fetchPacingReport,
    fetchPacingSummary,
    fetchPacingAlerts,
    fetchBudgetOverview,
    fetchCampaignBudgets,
    fetchThresholds,
    fetchSpendingHistory,
    fetchRecommendations,
    updateThresholds,
    triggerBudgetCheck,
    clearError
  } = useBudgetStore();

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (thresholds) {
      setThresholdValues({
        warning: thresholds.warning,
        critical: thresholds.critical,
        overBudget: thresholds.overBudget
      });
    }
  }, [thresholds]);

  const loadAllData = () => {
    fetchPacingReport();
    fetchPacingSummary();
    fetchPacingAlerts();
    fetchBudgetOverview();
    fetchCampaignBudgets();
    fetchThresholds();
    fetchSpendingHistory();
    fetchRecommendations();
  };

  const handleRefresh = () => {
    loadAllData();
  };

  const handleSaveThresholds = async () => {
    const success = await updateThresholds(thresholdValues);
    if (success) {
      setEditingThresholds(false);
    }
  };

  const handleRunBudgetCheck = async () => {
    const alertsTriggered = await triggerBudgetCheck();
    if (alertsTriggered > 0) {
      fetchPacingAlerts();
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'pacing', label: 'Pacing', icon: TrendingUp, count: pacingCampaigns.filter(c => c.status !== 'on_track').length },
    { id: 'alerts', label: 'Alerts', icon: Bell, count: pacingAlerts.length },
    { id: 'history', label: 'History', icon: Calendar },
    { id: 'recommendations', label: 'Recommendations', icon: Zap, count: recommendations.length }
  ];

  const getPacingStatusColor = (status: string) => {
    switch (status) {
      case 'on_track': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'underspending': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      case 'overspending': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'at_risk': return 'text-red-400 bg-red-500/20 border-red-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getBudgetStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-400 bg-green-500/20';
      case 'warning': return 'text-yellow-400 bg-yellow-500/20';
      case 'critical': return 'text-orange-400 bg-orange-500/20';
      case 'over_budget': return 'text-red-400 bg-red-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getRecommendationPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-500/20';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20';
      case 'low': return 'text-blue-400 bg-blue-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Budget Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {formatCurrency(budgetOverview?.totalDailyBudget || pacingSummary?.totalBudget || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Total Daily Budget</p>
        </motion.div>

        {/* Total Spend Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              (budgetOverview?.utilizationPercentage || pacingSummary?.overallPace || 0) > 100
                ? 'bg-red-500/20 text-red-400'
                : 'bg-green-500/20 text-green-400'
            }`}>
              {(budgetOverview?.utilizationPercentage || pacingSummary?.overallPace || 0).toFixed(0)}%
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {formatCurrency(budgetOverview?.totalSpend || pacingSummary?.totalSpend || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Total Spend Today</p>
        </motion.div>

        {/* Alerts Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              pacingAlerts.filter(a => a.severity === 'critical').length > 0
                ? 'bg-red-500/20 text-red-400'
                : 'bg-green-500/20 text-green-400'
            }`}>
              {pacingAlerts.filter(a => a.severity === 'critical').length} Critical
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">{budgetOverview?.alertsCount || pacingAlerts.length}</h3>
          <p className="text-gray-400 text-sm">Active Alerts</p>
          <button
            onClick={() => setActiveTab('alerts')}
            className="mt-3 text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View Alerts <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>

        {/* Campaigns Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Target className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">{budgetOverview?.campaignsCount || pacingCampaigns.length}</h3>
          <p className="text-gray-400 text-sm">Active Campaigns</p>
          <button
            onClick={() => setActiveTab('pacing')}
            className="mt-3 text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View Pacing <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>
      </div>

      {/* Status Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pacing Status */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Pacing Status</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'On Track', value: pacingSummary?.campaignsOnTrack || 0, color: 'green' },
              { label: 'Underspending', value: pacingSummary?.campaignsUnderspending || 0, color: 'blue' },
              { label: 'Overspending', value: pacingSummary?.campaignsOverspending || 0, color: 'orange' },
              { label: 'At Risk', value: pacingSummary?.campaignsAtRisk || 0, color: 'red' }
            ].map((stat) => (
              <div key={stat.label} className={`bg-${stat.color}-500/10 border border-${stat.color}-500/30 rounded-lg p-3 text-center`}>
                <p className={`text-${stat.color}-400 text-2xl font-bold`}>{stat.value}</p>
                <p className="text-gray-400 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Budget Health */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Budget Health</h3>
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Healthy', value: budgetOverview?.statusBreakdown?.healthy || 0, color: 'green' },
              { label: 'Warning', value: budgetOverview?.statusBreakdown?.warning || 0, color: 'yellow' },
              { label: 'Critical', value: budgetOverview?.statusBreakdown?.critical || 0, color: 'orange' },
              { label: 'Over Budget', value: budgetOverview?.statusBreakdown?.overBudget || 0, color: 'red' }
            ].map((stat) => (
              <div key={stat.label} className={`bg-${stat.color}-500/10 border border-${stat.color}-500/30 rounded-lg p-3 text-center`}>
                <p className={`text-${stat.color}-400 text-2xl font-bold`}>{stat.value}</p>
                <p className="text-gray-400 text-xs">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Alerts & Top Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Alerts */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Recent Alerts</h3>
            <button
              onClick={handleRunBudgetCheck}
              className="text-purple-400 text-sm hover:text-purple-300"
            >
              Run Check
            </button>
          </div>
          {pacingAlerts.length > 0 ? (
            <div className="space-y-3">
              {pacingAlerts.slice(0, 5).map((alert, index) => (
                <div
                  key={alert.id || index}
                  className={`flex items-center justify-between p-3 rounded-lg border ${getAlertSeverityColor(alert.severity)}`}
                >
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="w-4 h-4" />
                    <div>
                      <p className="text-white text-sm font-medium">{alert.campaignName}</p>
                      <p className="text-gray-400 text-xs">{alert.message}</p>
                    </div>
                  </div>
                  <span className="text-xs uppercase font-medium">{alert.severity}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-gray-400">No active alerts</p>
            </div>
          )}
        </div>

        {/* Top Recommendations */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Top Recommendations</h3>
          {recommendations.length > 0 ? (
            <div className="space-y-3">
              {recommendations.slice(0, 5).map((rec, index) => (
                <div
                  key={rec.campaignId || index}
                  className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                >
                  <div className="flex items-center space-x-3">
                    <Zap className="w-4 h-4 text-purple-400" />
                    <div>
                      <p className="text-white text-sm font-medium">{rec.campaignName}</p>
                      <p className="text-gray-400 text-xs">{rec.message}</p>
                    </div>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRecommendationPriorityColor(rec.priority)}`}>
                    {rec.priority}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
              <p className="text-gray-400">No recommendations at this time</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderPacing = () => (
    <div className="space-y-4">
      {/* Pacing Summary Bar */}
      {pacingSummary && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Overall Pacing</h3>
              <p className="text-gray-400 text-sm">
                {formatCurrency(pacingSummary.totalSpend)} of {formatCurrency(pacingSummary.totalBudget)} spent
              </p>
            </div>
            <div className="text-right">
              <p className={`text-3xl font-bold ${
                pacingSummary.overallPace > 110 ? 'text-red-400' :
                pacingSummary.overallPace > 100 ? 'text-orange-400' :
                pacingSummary.overallPace > 90 ? 'text-green-400' :
                pacingSummary.overallPace > 70 ? 'text-yellow-400' : 'text-blue-400'
              }`}>
                {pacingSummary.overallPace.toFixed(0)}%
              </p>
              <p className="text-gray-400 text-sm">Overall Pace</p>
            </div>
          </div>
          <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                pacingSummary.overallPace > 110 ? 'bg-red-500' :
                pacingSummary.overallPace > 100 ? 'bg-orange-500' :
                pacingSummary.overallPace > 90 ? 'bg-green-500' :
                pacingSummary.overallPace > 70 ? 'bg-yellow-500' : 'bg-blue-500'
              }`}
              style={{ width: `${Math.min(pacingSummary.overallPace, 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Campaign List */}
      {loading.pacing ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : pacingCampaigns.length > 0 ? (
        <div className="space-y-3">
          {pacingCampaigns.map((campaign, index) => (
            <motion.div
              key={campaign.campaignId || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="text-white font-medium">{campaign.campaignName}</h4>
                  <p className="text-gray-400 text-sm">{campaign.platform}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getPacingStatusColor(campaign.status)}`}>
                  {campaign.status.replace('_', ' ')}
                </span>
              </div>

              {/* Budget Progress */}
              <div className="mb-4">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-gray-400">
                    {formatCurrency(campaign.currentSpend)} / {formatCurrency(campaign.dailyBudget)}
                  </span>
                  <span className={`font-medium ${
                    campaign.pacePercentage > 110 ? 'text-red-400' :
                    campaign.pacePercentage > 100 ? 'text-orange-400' :
                    campaign.pacePercentage > 90 ? 'text-green-400' : 'text-yellow-400'
                  }`}>
                    {campaign.pacePercentage.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      campaign.pacePercentage > 110 ? 'bg-red-500' :
                      campaign.pacePercentage > 100 ? 'bg-orange-500' :
                      campaign.pacePercentage > 90 ? 'bg-green-500' : 'bg-yellow-500'
                    }`}
                    style={{ width: `${Math.min(campaign.pacePercentage, 100)}%` }}
                  />
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-4 gap-3 mb-3">
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Daily Budget</p>
                  <p className="text-white font-medium">{formatCurrency(campaign.dailyBudget)}</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Current Spend</p>
                  <p className="text-white font-medium">{formatCurrency(campaign.currentSpend)}</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Projected Spend</p>
                  <p className={`font-medium ${
                    campaign.projectedSpend > campaign.dailyBudget ? 'text-red-400' : 'text-green-400'
                  }`}>
                    {formatCurrency(campaign.projectedSpend)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Days Remaining</p>
                  <p className="text-white font-medium">{campaign.daysRemaining}</p>
                </div>
              </div>

              {/* Recommendations */}
              {campaign.recommendations && campaign.recommendations.length > 0 && (
                <div className="border-t border-gray-700 pt-3">
                  <p className="text-gray-400 text-xs mb-2">Recommendations:</p>
                  <ul className="space-y-1">
                    {campaign.recommendations.slice(0, 2).map((rec, i) => (
                      <li key={i} className="text-sm text-gray-300 flex items-start">
                        <Zap className="w-3 h-3 text-purple-400 mr-2 mt-1 flex-shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Campaigns</h3>
          <p className="text-gray-400">Create campaigns to start pacing monitoring</p>
        </div>
      )}
    </div>
  );

  const renderAlerts = () => (
    <div className="space-y-4">
      {/* Threshold Settings */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-white">Alert Thresholds</h3>
            <p className="text-gray-400 text-sm">Configure when alerts are triggered</p>
          </div>
          {editingThresholds ? (
            <div className="flex space-x-2">
              <button
                onClick={() => setEditingThresholds(false)}
                className="px-3 py-1 text-gray-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveThresholds}
                disabled={loading.updating}
                className="px-4 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
              >
                {loading.updating ? 'Saving...' : 'Save'}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setEditingThresholds(true)}
              className="flex items-center space-x-2 text-purple-400 hover:text-purple-300"
            >
              <Settings className="w-4 h-4" />
              <span>Edit</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { key: 'warning', label: 'Warning', color: 'yellow', description: 'Budget usage above this triggers warning' },
            { key: 'critical', label: 'Critical', color: 'orange', description: 'Budget usage above this triggers critical alert' },
            { key: 'overBudget', label: 'Over Budget', color: 'red', description: 'Budget usage above this triggers over budget alert' }
          ].map((threshold) => (
            <div key={threshold.key} className={`bg-${threshold.color}-500/10 border border-${threshold.color}-500/30 rounded-lg p-4`}>
              <p className={`text-${threshold.color}-400 font-medium mb-1`}>{threshold.label}</p>
              {editingThresholds ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="number"
                    value={thresholdValues[threshold.key as keyof typeof thresholdValues]}
                    onChange={(e) => setThresholdValues(prev => ({
                      ...prev,
                      [threshold.key]: parseInt(e.target.value) || 0
                    }))}
                    className="w-20 px-2 py-1 bg-gray-800 border border-gray-600 rounded text-white text-center"
                    min="0"
                    max="200"
                  />
                  <span className="text-gray-400">%</span>
                </div>
              ) : (
                <p className="text-2xl font-bold text-white">{thresholds?.[threshold.key as keyof typeof thresholds] || thresholdValues[threshold.key as keyof typeof thresholdValues]}%</p>
              )}
              <p className="text-gray-400 text-xs mt-1">{threshold.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Campaign Budget Status */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">Campaign Budget Status</h3>
        {loading.overview ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : campaignBudgets.length > 0 ? (
          <div className="space-y-3">
            {campaignBudgets.map((campaign, index) => (
              <div
                key={campaign.id || index}
                className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="flex-1">
                    <p className="text-white font-medium">{campaign.name}</p>
                    <p className="text-gray-400 text-xs">{campaign.platform} • {campaign.campaignStatus}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-medium">{formatCurrency(campaign.currentSpend)} / {formatCurrency(campaign.dailyBudget)}</p>
                    <p className="text-gray-400 text-xs">{formatCurrency(campaign.remaining)} remaining</p>
                  </div>
                  <div className="w-24">
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          campaign.percentageUsed > 100 ? 'bg-red-500' :
                          campaign.percentageUsed > 90 ? 'bg-orange-500' :
                          campaign.percentageUsed > 70 ? 'bg-yellow-500' : 'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(campaign.percentageUsed, 100)}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 text-center mt-1">{campaign.percentageUsed.toFixed(0)}%</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getBudgetStatusColor(campaign.budgetStatus)}`}>
                    {campaign.budgetStatus.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Target className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-400">No campaign budgets to display</p>
          </div>
        )}
      </div>

      {/* Alert List */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Active Alerts</h3>
          <button
            onClick={handleRunBudgetCheck}
            disabled={loading.updating}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading.updating ? 'animate-spin' : ''}`} />
            <span>Run Budget Check</span>
          </button>
        </div>

        {loading.alerts ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : pacingAlerts.length > 0 ? (
          <div className="space-y-3">
            {pacingAlerts.map((alert, index) => (
              <motion.div
                key={alert.id || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 rounded-xl border ${getAlertSeverityColor(alert.severity)}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="w-5 h-5 mt-0.5" />
                    <div>
                      <h4 className="text-white font-medium">{alert.campaignName}</h4>
                      <p className="text-gray-300 text-sm mt-1">{alert.message}</p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                        <span>Type: {alert.type.replace('_', ' ')}</span>
                        <span>{new Date(alert.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs uppercase font-semibold">{alert.severity}</span>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No Active Alerts</h3>
            <p className="text-gray-400">All campaigns are within budget thresholds</p>
          </div>
        )}
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-4">
      {/* History Summary */}
      {spendingHistory && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Spending Summary</h3>
              <p className="text-gray-400 text-sm">Last {spendingHistory.days} days</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-white">{formatCurrency(spendingHistory.totalSpend)}</p>
              <p className="text-gray-400 text-sm">Total Spend</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4 text-center">
              <p className="text-purple-400 text-2xl font-bold">{formatCurrency(spendingHistory.totalBudget)}</p>
              <p className="text-gray-400 text-sm">Total Budget</p>
            </div>
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 text-center">
              <p className="text-green-400 text-2xl font-bold">
                {((spendingHistory.totalSpend / spendingHistory.totalBudget) * 100).toFixed(1)}%
              </p>
              <p className="text-gray-400 text-sm">Overall Utilization</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4 text-center">
              <p className="text-blue-400 text-2xl font-bold">
                {formatCurrency(spendingHistory.totalSpend / spendingHistory.days)}
              </p>
              <p className="text-gray-400 text-sm">Avg Daily Spend</p>
            </div>
          </div>
        </div>
      )}

      {/* Daily History */}
      {loading.history ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : spendingHistory?.history && spendingHistory.history.length > 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Daily Breakdown</h3>
          <div className="space-y-2">
            {spendingHistory.history.map((day, index) => (
              <motion.div
                key={day.date || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.03 }}
                className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-20">
                    <p className="text-white font-medium">{new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="w-48">
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          day.utilization > 100 ? 'bg-red-500' :
                          day.utilization > 90 ? 'bg-orange-500' :
                          day.utilization > 70 ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.min(day.utilization, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-6">
                  <div className="text-right">
                    <p className="text-white font-medium">{formatCurrency(day.spend)}</p>
                    <p className="text-gray-400 text-xs">Spend</p>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-400">{formatCurrency(day.budget)}</p>
                    <p className="text-gray-400 text-xs">Budget</p>
                  </div>
                  <div className="w-16 text-right">
                    <span className={`font-medium ${
                      day.utilization > 100 ? 'text-red-400' :
                      day.utilization > 90 ? 'text-orange-400' :
                      day.utilization > 70 ? 'text-green-400' : 'text-blue-400'
                    }`}>
                      {day.utilization.toFixed(0)}%
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Spending History</h3>
          <p className="text-gray-400">Spending history will appear once campaigns start running</p>
        </div>
      )}
    </div>
  );

  const renderRecommendations = () => (
    <div className="space-y-4">
      {/* Recommendation Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Increase Budget', count: recommendations.filter(r => r.type === 'increase_budget').length, color: 'green', icon: ArrowUpRight },
          { label: 'Decrease Budget', count: recommendations.filter(r => r.type === 'decrease_budget').length, color: 'red', icon: ArrowDownRight },
          { label: 'Review Targeting', count: recommendations.filter(r => r.type === 'review_targeting').length, color: 'yellow', icon: Target }
        ].map((stat) => (
          <div key={stat.label} className={`bg-${stat.color}-500/10 border border-${stat.color}-500/30 rounded-xl p-5`}>
            <div className="flex items-center justify-between mb-2">
              <stat.icon className={`w-6 h-6 text-${stat.color}-400`} />
              <span className={`text-2xl font-bold text-${stat.color}-400`}>{stat.count}</span>
            </div>
            <p className="text-gray-400 text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Recommendation List */}
      {loading.recommendations ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : recommendations.length > 0 ? (
        <div className="space-y-3">
          {recommendations.map((rec, index) => (
            <motion.div
              key={rec.campaignId || index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start space-x-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    rec.type === 'increase_budget' ? 'bg-green-500/20' :
                    rec.type === 'decrease_budget' ? 'bg-red-500/20' : 'bg-yellow-500/20'
                  }`}>
                    {rec.type === 'increase_budget' ? (
                      <ArrowUpRight className="w-5 h-5 text-green-400" />
                    ) : rec.type === 'decrease_budget' ? (
                      <ArrowDownRight className="w-5 h-5 text-red-400" />
                    ) : (
                      <Target className="w-5 h-5 text-yellow-400" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-white font-medium">{rec.campaignName}</h4>
                    <p className="text-gray-300 text-sm mt-1">{rec.message}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRecommendationPriorityColor(rec.priority)}`}>
                  {rec.priority} priority
                </span>
              </div>

              {/* Suggested Action */}
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-xs mb-2">Suggested Action:</p>
                <div className="grid grid-cols-2 gap-4">
                  {rec.suggestedAction.currentBudget !== undefined && (
                    <div>
                      <p className="text-gray-400 text-xs">Current Budget</p>
                      <p className="text-white font-medium">{formatCurrency(rec.suggestedAction.currentBudget)}</p>
                    </div>
                  )}
                  {rec.suggestedAction.suggestedBudget !== undefined && (
                    <div>
                      <p className="text-gray-400 text-xs">Suggested Budget</p>
                      <p className={`font-medium ${
                        rec.type === 'increase_budget' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {formatCurrency(rec.suggestedAction.suggestedBudget)}
                      </p>
                    </div>
                  )}
                  {rec.suggestedAction.currentSpend !== undefined && (
                    <div>
                      <p className="text-gray-400 text-xs">Current Spend</p>
                      <p className="text-white font-medium">{formatCurrency(rec.suggestedAction.currentSpend)}</p>
                    </div>
                  )}
                  {rec.suggestedAction.targetSpend !== undefined && (
                    <div>
                      <p className="text-gray-400 text-xs">Target Spend</p>
                      <p className="text-green-400 font-medium">{formatCurrency(rec.suggestedAction.targetSpend)}</p>
                    </div>
                  )}
                </div>
                <p className="text-gray-300 text-sm mt-3 border-t border-gray-700 pt-3">
                  <span className="text-purple-400">Reason:</span> {rec.suggestedAction.reason}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Recommendations</h3>
          <p className="text-gray-400">All campaigns are performing optimally</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Budget Management</h1>
          <p className="text-gray-400">Monitor pacing, alerts, spending history, and recommendations</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading.pacing || loading.overview}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${(loading.pacing || loading.overview) ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-lg flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-400">{error}</span>
            </div>
            <button onClick={clearError} className="text-red-400 hover:text-red-300">
              &times;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex items-center space-x-2 mb-6 border-b border-gray-700 pb-4 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-white/20' : 'bg-gray-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'pacing' && renderPacing()}
          {activeTab === 'alerts' && renderAlerts()}
          {activeTab === 'history' && renderHistory()}
          {activeTab === 'recommendations' && renderRecommendations()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default BudgetManagementDashboard;
