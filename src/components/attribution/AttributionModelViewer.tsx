/**
 * Attribution Model Viewer
 *
 * Dashboard for viewing and comparing attribution models,
 * analyzing cross-platform conversion paths, and understanding channel impact.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch,
  TrendingUp,
  DollarSign,
  RefreshCw,
  Activity,
  BarChart3,
  PieChart,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  ArrowRight,
  Loader2,
  Info,
  Calendar,
  Target,
  Zap,
  Layers,
  Award
} from 'lucide-react';
import { useAttributionStore } from '../../stores/attributionStore';

type TabType = 'overview' | 'models' | 'paths' | 'insights';

const AttributionModelViewer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const {
    report,
    modelComparison,
    dateRange,
    selectedModel,
    loading,
    error,
    fetchAttributionReport,
    fetchModelComparison,
    setDateRange,
    setSelectedModel,
    clearError
  } = useAttributionStore();

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    fetchAttributionReport();
    fetchModelComparison();
  };

  const handleRefresh = () => {
    loadAllData();
  };

  const handleDateChange = (field: 'startDate' | 'endDate', value: string) => {
    const newRange = { ...dateRange, [field]: value };
    setDateRange(newRange.startDate, newRange.endDate);
    fetchAttributionReport({ startDate: newRange.startDate, endDate: newRange.endDate });
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'models', label: 'Model Comparison', icon: BarChart3 },
    { id: 'paths', label: 'Conversion Paths', icon: GitBranch, count: report?.crossPlatformPaths?.length || 0 },
    { id: 'insights', label: 'Insights', icon: Zap, count: report?.insights?.length || 0 }
  ];

  const models = [
    { id: 'firstTouch', name: 'First Touch', description: '100% credit to first interaction' },
    { id: 'lastTouch', name: 'Last Touch', description: '100% credit to last interaction' },
    { id: 'linear', name: 'Linear', description: 'Equal credit to all touchpoints' },
    { id: 'timeDecay', name: 'Time Decay', description: 'More credit to recent interactions' },
    { id: 'positionBased', name: 'Position Based', description: '40/20/40 to first/middle/last' }
  ];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatPlatformName = (platform: string) => {
    return platform
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      google_ads: 'bg-blue-500',
      facebook_ads: 'bg-indigo-500',
      meta_ads: 'bg-indigo-500',
      tiktok_ads: 'bg-pink-500',
      linkedin_ads: 'bg-sky-500',
      direct: 'bg-green-500',
      organic: 'bg-emerald-500',
      email: 'bg-yellow-500',
      referral: 'bg-purple-500'
    };
    return colors[platform.toLowerCase()] || 'bg-gray-500';
  };

  const getModelValue = (platformData: any, model: string) => {
    return platformData?.[model] || 0;
  };

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <Target className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">{report?.totalConversions || 0}</h3>
          <p className="text-gray-400 text-sm">Total Conversions</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-green-400">
            {formatCurrency(report?.totalRevenue || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Total Revenue</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Layers className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {Object.keys(report?.byPlatform || {}).length}
          </h3>
          <p className="text-gray-400 text-sm">Platforms Tracked</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <GitBranch className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {report?.crossPlatformPaths?.length || 0}
          </h3>
          <p className="text-gray-400 text-sm">Cross-Platform Paths</p>
        </motion.div>
      </div>

      {/* Model Selector */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Attribution Model</h3>
        <div className="grid grid-cols-5 gap-2">
          {models.map((model) => (
            <button
              key={model.id}
              onClick={() => setSelectedModel(model.id)}
              className={`p-3 rounded-lg text-sm transition-colors ${
                selectedModel === model.id
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              <p className="font-medium">{model.name}</p>
              <p className="text-xs opacity-70 mt-1">{model.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Platform Breakdown */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Platform Attribution ({models.find(m => m.id === selectedModel)?.name})</h3>
        {loading.report ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : report?.byPlatform && Object.keys(report.byPlatform).length > 0 ? (
          <div className="space-y-4">
            {Object.entries(report.byPlatform)
              .sort((a, b) => getModelValue(b[1], selectedModel) - getModelValue(a[1], selectedModel))
              .map(([platform, data], index) => {
                const value = getModelValue(data, selectedModel);
                const maxValue = Math.max(...Object.values(report.byPlatform).map(d => getModelValue(d, selectedModel)));
                const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;

                return (
                  <motion.div
                    key={platform}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center space-x-4"
                  >
                    <div className="w-32 flex items-center space-x-2">
                      <div className={`w-3 h-3 rounded-full ${getPlatformColor(platform)}`} />
                      <span className="text-white font-medium text-sm truncate">
                        {formatPlatformName(platform)}
                      </span>
                    </div>
                    <div className="flex-1">
                      <div className="h-6 bg-gray-700 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 0.5, delay: index * 0.05 }}
                          className={`h-full rounded-full ${getPlatformColor(platform)}`}
                        />
                      </div>
                    </div>
                    <div className="w-28 text-right">
                      <span className="text-white font-medium">{formatCurrency(value)}</span>
                    </div>
                    <div className="w-20 text-right">
                      <span className="text-gray-400 text-sm">ROAS: {data.roas?.linear?.toFixed(2) || '0'}x</span>
                    </div>
                  </motion.div>
                );
              })}
          </div>
        ) : (
          <div className="text-center py-8">
            <PieChart className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-400">No attribution data available</p>
          </div>
        )}
      </div>

      {/* Top Insights Preview */}
      {report?.insights && report.insights.length > 0 && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Key Insights</h3>
            <button
              onClick={() => setActiveTab('insights')}
              className="text-purple-400 text-sm flex items-center hover:text-purple-300"
            >
              View All <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
          <div className="space-y-2">
            {report.insights.slice(0, 3).map((insight, index) => (
              <div
                key={index}
                className="flex items-start space-x-3 p-3 bg-gray-800/50 rounded-lg"
              >
                <Zap className="w-5 h-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                <p className="text-gray-300 text-sm">{insight}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderModels = () => (
    <div className="space-y-4">
      {/* Model Description */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
        <h3 className="text-lg font-semibold text-white mb-4">Attribution Models Explained</h3>
        <div className="grid grid-cols-5 gap-3">
          {models.map((model) => (
            <div
              key={model.id}
              className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                selectedModel === model.id
                  ? 'bg-purple-600/20 border-purple-500'
                  : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
              }`}
              onClick={() => setSelectedModel(model.id)}
            >
              <p className={`font-medium mb-1 ${selectedModel === model.id ? 'text-purple-400' : 'text-white'}`}>
                {model.name}
              </p>
              <p className="text-gray-400 text-xs">{model.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Model Comparison Table */}
      {loading.models ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : modelComparison?.platforms && modelComparison.platforms.length > 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Revenue by Model & Platform</h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left py-3 px-4 text-gray-400 font-medium">Platform</th>
                  {models.map((model) => (
                    <th
                      key={model.id}
                      className={`text-right py-3 px-4 font-medium ${
                        selectedModel === model.id ? 'text-purple-400' : 'text-gray-400'
                      }`}
                    >
                      {model.name}
                    </th>
                  ))}
                  <th className="text-right py-3 px-4 text-gray-400 font-medium">Variance</th>
                </tr>
              </thead>
              <tbody>
                {modelComparison.platforms.map((platform, index) => (
                  <motion.tr
                    key={platform.platform}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="border-b border-gray-700/50"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 rounded-full ${getPlatformColor(platform.platform)}`} />
                        <span className="text-white font-medium">{formatPlatformName(platform.platform)}</span>
                      </div>
                    </td>
                    {models.map((model) => (
                      <td
                        key={model.id}
                        className={`text-right py-3 px-4 ${
                          selectedModel === model.id ? 'text-purple-400 font-medium' : 'text-gray-300'
                        }`}
                      >
                        {formatCurrency(platform.values[model.id] || 0)}
                      </td>
                    ))}
                    <td className="text-right py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        platform.difference.max - platform.difference.min > 1000
                          ? 'bg-orange-500/20 text-orange-400'
                          : 'bg-green-500/20 text-green-400'
                      }`}>
                        {formatCurrency(platform.difference.max - platform.difference.min)}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Recommendation */}
          {modelComparison.recommendation && (
            <div className="mt-4 p-4 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <div className="flex items-start space-x-3">
                <Award className="w-5 h-5 text-purple-400 mt-0.5" />
                <div>
                  <p className="text-purple-400 font-medium mb-1">Recommendation</p>
                  <p className="text-gray-300 text-sm">{modelComparison.recommendation}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12">
          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Model Comparison Data</h3>
          <p className="text-gray-400">Record conversions to start comparing attribution models</p>
        </div>
      )}
    </div>
  );

  const renderPaths = () => (
    <div className="space-y-4">
      {/* Path Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-5">
          <GitBranch className="w-8 h-8 text-purple-400 mb-2" />
          <p className="text-2xl font-bold text-white">{report?.crossPlatformPaths?.length || 0}</p>
          <p className="text-gray-400 text-sm">Unique Paths</p>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-5">
          <TrendingUp className="w-8 h-8 text-green-400 mb-2" />
          <p className="text-2xl font-bold text-white">
            {report?.crossPlatformPaths?.reduce((sum, p) => sum + p.count, 0) || 0}
          </p>
          <p className="text-gray-400 text-sm">Total Conversions via Paths</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-5">
          <DollarSign className="w-8 h-8 text-blue-400 mb-2" />
          <p className="text-2xl font-bold text-white">
            {formatCurrency(
              (report?.crossPlatformPaths?.reduce((sum, p) => sum + p.averageValue * p.count, 0) || 0) /
              Math.max(report?.crossPlatformPaths?.reduce((sum, p) => sum + p.count, 0) || 1, 1)
            )}
          </p>
          <p className="text-gray-400 text-sm">Avg Path Value</p>
        </div>
      </div>

      {/* Conversion Paths */}
      {loading.report ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : report?.crossPlatformPaths && report.crossPlatformPaths.length > 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Cross-Platform Conversion Paths</h3>
          <div className="space-y-4">
            {report.crossPlatformPaths.map((pathData, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-4 bg-gray-800/50 rounded-lg"
              >
                {/* Path Visualization */}
                <div className="flex items-center flex-wrap gap-2 mb-3">
                  {pathData.path.map((platform, i) => (
                    <React.Fragment key={i}>
                      <div className="flex items-center space-x-2 px-3 py-1.5 bg-gray-700 rounded-lg">
                        <div className={`w-2 h-2 rounded-full ${getPlatformColor(platform)}`} />
                        <span className="text-white text-sm font-medium">
                          {formatPlatformName(platform)}
                        </span>
                      </div>
                      {i < pathData.path.length - 1 && (
                        <ArrowRight className="w-4 h-4 text-gray-500" />
                      )}
                    </React.Fragment>
                  ))}
                </div>

                {/* Path Stats */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-6">
                    <div>
                      <p className="text-gray-400 text-xs">Conversions</p>
                      <p className="text-white font-medium">{pathData.count}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Avg Value</p>
                      <p className="text-green-400 font-medium">{formatCurrency(pathData.averageValue)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400 text-xs">Total Value</p>
                      <p className="text-white font-medium">{formatCurrency(pathData.count * pathData.averageValue)}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-gray-400 text-sm">{pathData.path.length} touchpoints</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <GitBranch className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Cross-Platform Paths</h3>
          <p className="text-gray-400">Customers are converting through single channels</p>
        </div>
      )}
    </div>
  );

  const renderInsights = () => (
    <div className="space-y-4">
      {loading.report ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : report?.insights && report.insights.length > 0 ? (
        <>
          <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Attribution Insights</h3>
                <p className="text-gray-400 text-sm">AI-generated analysis of your attribution data</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {report.insights.map((insight, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-dark-card border border-dark-border rounded-xl p-5"
              >
                <div className="flex items-start space-x-4">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500/20 flex-shrink-0">
                    <span className="text-purple-400 font-bold text-sm">{index + 1}</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-white">{insight}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <Zap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Insights Available</h3>
          <p className="text-gray-400">Generate conversions to receive attribution insights</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Attribution Models</h1>
          <p className="text-gray-400">Analyze cross-channel attribution and conversion paths</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Date Range */}
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <input
              type="date"
              value={dateRange.startDate}
              onChange={(e) => handleDateChange('startDate', e.target.value)}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
            />
            <span className="text-gray-400">to</span>
            <input
              type="date"
              value={dateRange.endDate}
              onChange={(e) => handleDateChange('endDate', e.target.value)}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
            />
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading.report || loading.models}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${(loading.report || loading.models) ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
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
          {activeTab === 'models' && renderModels()}
          {activeTab === 'paths' && renderPaths()}
          {activeTab === 'insights' && renderInsights()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default AttributionModelViewer;
