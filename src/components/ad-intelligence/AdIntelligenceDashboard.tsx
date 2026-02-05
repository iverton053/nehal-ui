/**
 * Ad Intelligence Dashboard
 *
 * Comprehensive dashboard for ad intelligence features including
 * anomaly detection, creative fatigue monitoring, and quality score tracking.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle,
  TrendingDown,
  Award,
  RefreshCw,
  Activity,
  BarChart3,
  Zap,
  AlertCircle,
  CheckCircle,
  Clock,
  Target,
  Eye,
  ChevronRight,
  Filter,
  Search,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import { useAdIntelligenceStore } from '../../stores/adIntelligenceStore';
import type { Anomaly, FatigueCampaign, QualityScoreCampaign } from '../../services/adIntelligenceService';

type TabType = 'overview' | 'anomalies' | 'fatigue' | 'quality';

const AdIntelligenceDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [searchQuery, setSearchQuery] = useState('');

  const {
    anomalies,
    anomalyCount,
    fatigueSummary,
    fatigueCampaigns,
    qualityScoreSummary,
    overview,
    loading,
    error,
    filters,
    fetchAnomalies,
    fetchFatigueReport,
    fetchQualityScoreSummary,
    fetchOverview,
    setFilters,
    clearError
  } = useAdIntelligenceStore();

  useEffect(() => {
    fetchOverview();
    fetchAnomalies();
    fetchFatigueReport();
    fetchQualityScoreSummary();
  }, []);

  const handleRefresh = () => {
    fetchOverview();
    fetchAnomalies();
    fetchFatigueReport();
    fetchQualityScoreSummary();
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'anomalies', label: 'Anomalies', icon: AlertTriangle, count: anomalyCount },
    { id: 'fatigue', label: 'Creative Fatigue', icon: TrendingDown, count: fatigueSummary?.fatigued || 0 },
    { id: 'quality', label: 'Quality Score', icon: Award }
  ];

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'high': return 'text-orange-400 bg-orange-500/20 border-orange-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'low': return 'text-blue-400 bg-blue-500/20 border-blue-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getFatigueStatusColor = (status: string) => {
    switch (status) {
      case 'critical': return 'text-red-400 bg-red-500/20';
      case 'fatigued': return 'text-orange-400 bg-orange-500/20';
      case 'warning': return 'text-yellow-400 bg-yellow-500/20';
      case 'healthy': return 'text-green-400 bg-green-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getQualityScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-400';
    if (score >= 6) return 'text-blue-400';
    if (score >= 4) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getAnomalyTypeIcon = (type: string) => {
    switch (type) {
      case 'spend_spike': return <ArrowUpRight className="w-4 h-4" />;
      case 'ctr_drop': return <ArrowDownRight className="w-4 h-4" />;
      case 'conversion_drop': return <TrendingDown className="w-4 h-4" />;
      case 'cpc_increase': return <ArrowUpRight className="w-4 h-4" />;
      case 'impression_drop': return <ArrowDownRight className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  const formatAnomalyType = (type: string) => {
    return type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Anomalies Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              overview?.alerts.critical ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
            }`}>
              {overview?.alerts.critical || 0} Critical
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">{overview?.alerts.total || 0}</h3>
          <p className="text-gray-400 text-sm">Active Anomalies</p>
          <button
            onClick={() => setActiveTab('anomalies')}
            className="mt-3 text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View Details <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>

        {/* Fatigue Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <TrendingDown className="w-5 h-5 text-orange-400" />
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              overview?.creativeFatigue.fatigued ? 'bg-orange-500/20 text-orange-400' : 'bg-green-500/20 text-green-400'
            }`}>
              {overview?.creativeFatigue.fatigued || 0} Fatigued
            </span>
          </div>
          <h3 className="text-2xl font-bold text-white">{overview?.creativeFatigue.total || 0}</h3>
          <p className="text-gray-400 text-sm">Campaigns Monitored</p>
          <button
            onClick={() => setActiveTab('fatigue')}
            className="mt-3 text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View Details <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>

        {/* Quality Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <Award className="w-5 h-5 text-green-400" />
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getQualityScoreColor(overview?.qualityScore.average || 0)} bg-opacity-20`}>
              {overview?.qualityScore.lowScoreCampaigns || 0} Low Score
            </span>
          </div>
          <h3 className={`text-2xl font-bold ${getQualityScoreColor(overview?.qualityScore.average || 0)}`}>
            {overview?.qualityScore.average?.toFixed(1) || '0.0'}
          </h3>
          <p className="text-gray-400 text-sm">Average Quality Score</p>
          <button
            onClick={() => setActiveTab('quality')}
            className="mt-3 text-purple-400 text-sm flex items-center hover:text-purple-300"
          >
            View Details <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </motion.div>
      </div>

      {/* Recent Alerts */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Alerts</h3>
        {overview?.alerts.recentAlerts && overview.alerts.recentAlerts.length > 0 ? (
          <div className="space-y-3">
            {overview.alerts.recentAlerts.map((alert, index) => (
              <div
                key={alert.id || index}
                className={`flex items-center justify-between p-3 rounded-lg border ${getSeverityColor(alert.severity)}`}
              >
                <div className="flex items-center space-x-3">
                  {getAnomalyTypeIcon(alert.type)}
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

      {/* Campaigns Needing Attention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Fatigued Campaigns */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Campaigns Needing Creative Refresh</h3>
          {overview?.creativeFatigue.needsAttention && overview.creativeFatigue.needsAttention.length > 0 ? (
            <div className="space-y-3">
              {overview.creativeFatigue.needsAttention.map((campaign, index) => (
                <div
                  key={campaign.campaignId || index}
                  className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                >
                  <div>
                    <p className="text-white text-sm font-medium">{campaign.campaignName}</p>
                    <p className="text-gray-400 text-xs">Fatigue Score: {campaign.fatigueScore}%</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getFatigueStatusColor(campaign.status)}`}>
                    {campaign.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">All campaigns healthy</p>
            </div>
          )}
        </div>

        {/* Top Quality Score Campaigns */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Top Quality Score Campaigns</h3>
          {overview?.qualityScore.topCampaigns && overview.qualityScore.topCampaigns.length > 0 ? (
            <div className="space-y-3">
              {overview.qualityScore.topCampaigns.map((campaign, index) => (
                <div
                  key={campaign.campaignId || index}
                  className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                >
                  <div>
                    <p className="text-white text-sm font-medium">{campaign.campaignName}</p>
                    <p className="text-gray-400 text-xs">
                      Trend: <span className={campaign.trend === 'improving' ? 'text-green-400' : campaign.trend === 'declining' ? 'text-red-400' : 'text-gray-400'}>
                        {campaign.trend}
                      </span>
                    </p>
                  </div>
                  <span className={`text-xl font-bold ${getQualityScoreColor(campaign.score)}`}>
                    {campaign.score}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-6">
              <BarChart3 className="w-10 h-10 text-gray-400 mx-auto mb-2" />
              <p className="text-gray-400 text-sm">No Google Ads campaigns</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderAnomalies = () => (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex items-center space-x-4 mb-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search anomalies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
          />
        </div>
        <select
          value={filters.anomalySeverity || ''}
          onChange={(e) => {
            setFilters({ anomalySeverity: e.target.value || null });
            fetchAnomalies({ severity: e.target.value || undefined });
          }}
          className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select
          value={filters.anomalyType || ''}
          onChange={(e) => {
            setFilters({ anomalyType: e.target.value || null });
            fetchAnomalies({ type: e.target.value || undefined });
          }}
          className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
        >
          <option value="">All Types</option>
          <option value="spend_spike">Spend Spike</option>
          <option value="ctr_drop">CTR Drop</option>
          <option value="conversion_drop">Conversion Drop</option>
          <option value="cpc_increase">CPC Increase</option>
          <option value="impression_drop">Impression Drop</option>
        </select>
      </div>

      {/* Anomaly List */}
      {loading.anomalies ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : anomalies.length > 0 ? (
        <div className="space-y-3">
          {anomalies
            .filter(a => !searchQuery || a.campaignName.toLowerCase().includes(searchQuery.toLowerCase()))
            .map((anomaly, index) => (
            <motion.div
              key={anomaly.id || index}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`p-4 rounded-xl border ${getSeverityColor(anomaly.severity)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  <div className="mt-1">
                    {getAnomalyTypeIcon(anomaly.type)}
                  </div>
                  <div>
                    <h4 className="text-white font-medium">{anomaly.campaignName}</h4>
                    <p className="text-gray-300 text-sm mt-1">{anomaly.message}</p>
                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-400">
                      <span>{formatAnomalyType(anomaly.type)}</span>
                      <span>Expected: {anomaly.expectedValue?.toFixed(2)}</span>
                      <span>Actual: {anomaly.actualValue?.toFixed(2)}</span>
                      <span>Deviation: {anomaly.deviation?.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs uppercase font-semibold">{anomaly.severity}</span>
                  <p className="text-xs text-gray-400 mt-1">
                    {anomaly.detectedAt ? new Date(anomaly.detectedAt).toLocaleDateString() : ''}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Anomalies Detected</h3>
          <p className="text-gray-400">All campaigns are performing within expected parameters</p>
        </div>
      )}
    </div>
  );

  const renderFatigue = () => (
    <div className="space-y-4">
      {/* Summary Stats */}
      {fatigueSummary && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Healthy', value: fatigueSummary.healthy, color: 'green' },
            { label: 'Warning', value: fatigueSummary.warning, color: 'yellow' },
            { label: 'Fatigued', value: fatigueSummary.fatigued, color: 'orange' },
            { label: 'Critical', value: fatigueSummary.critical, color: 'red' }
          ].map((stat) => (
            <div key={stat.label} className={`bg-${stat.color}-500/10 border border-${stat.color}-500/30 rounded-xl p-4`}>
              <p className={`text-${stat.color}-400 text-sm`}>{stat.label}</p>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Campaign List */}
      {loading.fatigue ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : fatigueCampaigns.length > 0 ? (
        <div className="space-y-3">
          {fatigueCampaigns.map((campaign, index) => (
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
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getFatigueStatusColor(campaign.status)}`}>
                  {campaign.status}
                </span>
              </div>

              {/* Fatigue Score Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-gray-400">Fatigue Score</span>
                  <span className={`font-medium ${
                    campaign.fatigueScore > 70 ? 'text-red-400' :
                    campaign.fatigueScore > 50 ? 'text-orange-400' :
                    campaign.fatigueScore > 30 ? 'text-yellow-400' : 'text-green-400'
                  }`}>{campaign.fatigueScore}%</span>
                </div>
                <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      campaign.fatigueScore > 70 ? 'bg-red-500' :
                      campaign.fatigueScore > 50 ? 'bg-orange-500' :
                      campaign.fatigueScore > 30 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${campaign.fatigueScore}%` }}
                  />
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-4 gap-3 mb-3">
                <div className="text-center">
                  <p className="text-gray-400 text-xs">CTR Trend</p>
                  <p className={`font-medium ${campaign.metrics?.ctrTrend < 0 ? 'text-red-400' : 'text-green-400'}`}>
                    {campaign.metrics?.ctrTrend > 0 ? '+' : ''}{campaign.metrics?.ctrTrend?.toFixed(1)}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Frequency</p>
                  <p className="text-white font-medium">{campaign.metrics?.frequencyScore?.toFixed(1)}</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Engagement</p>
                  <p className={`font-medium ${campaign.metrics?.engagementDecline < 0 ? 'text-red-400' : 'text-green-400'}`}>
                    {campaign.metrics?.engagementDecline?.toFixed(1)}%
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Days Running</p>
                  <p className="text-white font-medium">{campaign.metrics?.daysRunning}</p>
                </div>
              </div>

              {/* Recommendations */}
              {campaign.recommendations && campaign.recommendations.length > 0 && (
                <div className="border-t border-gray-700 pt-3">
                  <p className="text-gray-400 text-xs mb-2">Recommendations:</p>
                  <ul className="space-y-1">
                    {campaign.recommendations.slice(0, 3).map((rec, i) => (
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
          <h3 className="text-xl font-semibold text-white mb-2">No Campaigns to Monitor</h3>
          <p className="text-gray-400">Create campaigns to start fatigue monitoring</p>
        </div>
      )}
    </div>
  );

  const renderQualityScore = () => (
    <div className="space-y-4">
      {/* Summary */}
      {qualityScoreSummary && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-white">Quality Score Summary</h3>
              <p className="text-gray-400 text-sm">Google Ads campaigns only</p>
            </div>
            <div className="text-right">
              <p className={`text-4xl font-bold ${getQualityScoreColor(qualityScoreSummary.averageScore)}`}>
                {qualityScoreSummary.averageScore?.toFixed(1)}
              </p>
              <p className="text-gray-400 text-sm">Average Score</p>
            </div>
          </div>

          {/* Distribution */}
          <div className="grid grid-cols-4 gap-3">
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 text-center">
              <p className="text-green-400 text-2xl font-bold">{qualityScoreSummary.scoreDistribution?.excellent || 0}</p>
              <p className="text-gray-400 text-xs">Excellent (8-10)</p>
            </div>
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-center">
              <p className="text-blue-400 text-2xl font-bold">{qualityScoreSummary.scoreDistribution?.good || 0}</p>
              <p className="text-gray-400 text-xs">Good (6-7)</p>
            </div>
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-center">
              <p className="text-yellow-400 text-2xl font-bold">{qualityScoreSummary.scoreDistribution?.average || 0}</p>
              <p className="text-gray-400 text-xs">Average (4-5)</p>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
              <p className="text-red-400 text-2xl font-bold">{qualityScoreSummary.scoreDistribution?.poor || 0}</p>
              <p className="text-gray-400 text-xs">Poor (1-3)</p>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Scores */}
      {loading.qualityScore ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : qualityScoreSummary?.campaignScores && qualityScoreSummary.campaignScores.length > 0 ? (
        <div className="space-y-3">
          {qualityScoreSummary.campaignScores.map((campaign, index) => (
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
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`text-xs ${
                      campaign.trend === 'improving' ? 'text-green-400' :
                      campaign.trend === 'declining' ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {campaign.trend === 'improving' ? '↑' : campaign.trend === 'declining' ? '↓' : '→'} {campaign.trend}
                    </span>
                  </div>
                </div>
                <div className={`text-4xl font-bold ${getQualityScoreColor(campaign.score)}`}>
                  {campaign.score}
                </div>
              </div>

              {/* Components */}
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Expected CTR', value: campaign.components?.expectedCtr },
                  { label: 'Ad Relevance', value: campaign.components?.adRelevance },
                  { label: 'Landing Page', value: campaign.components?.landingPageExperience }
                ].map((comp) => (
                  <div key={comp.label} className="text-center p-2 bg-gray-800/50 rounded-lg">
                    <p className="text-gray-400 text-xs mb-1">{comp.label}</p>
                    <p className={`text-sm font-medium ${
                      comp.value === 'above_average' ? 'text-green-400' :
                      comp.value === 'below_average' ? 'text-red-400' : 'text-yellow-400'
                    }`}>
                      {comp.value?.replace('_', ' ')}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Quality Score Data</h3>
          <p className="text-gray-400">Connect Google Ads campaigns to track quality scores</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Ad Intelligence</h1>
          <p className="text-gray-400">Monitor anomalies, creative fatigue, and quality scores</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading.overview}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading.overview ? 'animate-spin' : ''}`} />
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
      <div className="flex items-center space-x-2 mb-6 border-b border-gray-700 pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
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
          {activeTab === 'anomalies' && renderAnomalies()}
          {activeTab === 'fatigue' && renderFatigue()}
          {activeTab === 'quality' && renderQualityScore()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default AdIntelligenceDashboard;
