/**
 * Landing Page Analyzer Tool
 *
 * Dashboard for analyzing landing page performance and optimization.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Zap,
  RefreshCw,
  Activity,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Smartphone,
  Monitor,
  Clock,
  Target,
  ChevronRight,
  Loader2,
  AlertCircle,
  Award,
  Gauge,
  FlaskConical,
  ExternalLink
} from 'lucide-react';
import { useLandingPageAnalyzerStore } from '../../stores/landingPageAnalyzerStore';

type TabType = 'overview' | 'pages' | 'recommendations' | 'ab-tests';

const LandingPageAnalyzerTool: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const {
    summary,
    analyses,
    selectedAnalysis,
    recommendations,
    abSuggestions,
    loading,
    error,
    fetchSummary,
    fetchAnalyses,
    fetchCampaignAnalysis,
    refreshAnalysis,
    fetchRecommendations,
    fetchABSuggestions,
    clearSelectedAnalysis,
    clearError
  } = useLandingPageAnalyzerStore();

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = () => {
    fetchSummary();
    fetchAnalyses();
    fetchRecommendations();
    fetchABSuggestions();
  };

  const handleRefresh = () => {
    clearSelectedAnalysis();
    loadAllData();
  };

  const handleSelectCampaign = async (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    await fetchCampaignAnalysis(campaignId);
  };

  const handleRefreshAnalysis = async (campaignId: string) => {
    await refreshAnalysis(campaignId);
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'pages', label: 'Pages', icon: Globe, count: analyses.length },
    { id: 'recommendations', label: 'Recommendations', icon: Zap, count: recommendations?.totalRecommendations || 0 },
    { id: 'ab-tests', label: 'A/B Test Ideas', icon: FlaskConical, count: abSuggestions?.totalSuggestions || 0 }
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-500/20 border-green-500/30';
    if (score >= 60) return 'bg-yellow-500/20 border-yellow-500/30';
    if (score >= 40) return 'bg-orange-500/20 border-orange-500/30';
    return 'bg-red-500/20 border-red-500/30';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-500/20';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20';
      case 'low': return 'text-blue-400 bg-blue-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const formatPlatformName = (platform: string) => {
    return platform.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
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
              <Globe className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">{summary?.totalPages || 0}</h3>
          <p className="text-gray-400 text-sm">Landing Pages Analyzed</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <Gauge className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <h3 className={`text-2xl font-bold ${getScoreColor(summary?.averageScore || 0)}`}>
            {summary?.averageScore || 0}
          </h3>
          <p className="text-gray-400 text-sm">Average Score</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-green-400">
            {(summary?.byStatus?.excellent || 0) + (summary?.byStatus?.good || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Pages Performing Well</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-orange-400">
            {(summary?.byStatus?.needs_improvement || 0) + (summary?.byStatus?.poor || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Need Attention</p>
        </motion.div>
      </div>

      {/* Status Distribution */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-5">
        <h3 className="text-lg font-semibold text-white mb-4">Page Health Distribution</h3>
        <div className="grid grid-cols-4 gap-4">
          {[
            { key: 'excellent', label: 'Excellent', color: 'green' },
            { key: 'good', label: 'Good', color: 'blue' },
            { key: 'needs_improvement', label: 'Needs Work', color: 'yellow' },
            { key: 'poor', label: 'Poor', color: 'red' }
          ].map((item) => (
            <div key={item.key} className={`bg-${item.color}-500/10 border border-${item.color}-500/30 rounded-lg p-4 text-center`}>
              <p className={`text-${item.color}-400 text-3xl font-bold`}>
                {summary?.byStatus?.[item.key as keyof typeof summary.byStatus] || 0}
              </p>
              <p className="text-gray-400 text-sm">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Top Performers & Needs Attention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Performers */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <div className="flex items-center space-x-2 mb-4">
            <Award className="w-5 h-5 text-green-400" />
            <h3 className="text-lg font-semibold text-white">Top Performers</h3>
          </div>
          {summary?.topPerformers && summary.topPerformers.length > 0 ? (
            <div className="space-y-3">
              {summary.topPerformers.map((page, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="text-white font-medium">{page.campaignName}</p>
                    <p className="text-gray-400 text-xs truncate max-w-[200px]">{page.url}</p>
                  </div>
                  <span className={`text-xl font-bold ${getScoreColor(page.score)}`}>{page.score}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-center py-4">No data available</p>
          )}
        </div>

        {/* Needs Attention */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <div className="flex items-center space-x-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-orange-400" />
            <h3 className="text-lg font-semibold text-white">Needs Attention</h3>
          </div>
          {summary?.needsAttention && summary.needsAttention.length > 0 ? (
            <div className="space-y-3">
              {summary.needsAttention.map((page, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="text-white font-medium">{page.campaignName}</p>
                    <p className="text-orange-400 text-xs">{page.topIssue}</p>
                  </div>
                  <span className={`text-xl font-bold ${getScoreColor(page.score)}`}>{page.score}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-2" />
              <p className="text-gray-400">All pages are performing well!</p>
            </div>
          )}
        </div>
      </div>

      {/* Overall Recommendations */}
      {summary?.overallRecommendations && summary.overallRecommendations.length > 0 && (
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-3">Overall Recommendations</h3>
          <ul className="space-y-2">
            {summary.overallRecommendations.map((rec, index) => (
              <li key={index} className="flex items-start space-x-2">
                <Zap className="w-4 h-4 text-purple-400 mt-1 flex-shrink-0" />
                <span className="text-gray-300">{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  const renderPages = () => (
    <div className="space-y-4">
      {loading.analyses ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : analyses.length > 0 ? (
        <div className="space-y-4">
          {analyses.map((analysis, index) => (
            <motion.div
              key={analysis._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-white font-medium">{analysis.campaignName}</h4>
                    <span className="text-gray-500 text-sm">• {formatPlatformName(analysis.platform)}</span>
                  </div>
                  <a
                    href={analysis.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-400 text-sm flex items-center hover:text-purple-300"
                  >
                    {analysis.url.substring(0, 50)}...
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                </div>
                <div className="flex items-center space-x-4">
                  <div className={`px-4 py-2 rounded-lg border ${getScoreBgColor(analysis.metrics.score)}`}>
                    <p className={`text-2xl font-bold ${getScoreColor(analysis.metrics.score)}`}>
                      {analysis.metrics.score}
                    </p>
                    <p className="text-gray-400 text-xs">Score</p>
                  </div>
                  <button
                    onClick={() => handleRefreshAnalysis(analysis.campaignId)}
                    disabled={loading.refreshing}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading.refreshing ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-6 gap-3 mb-4">
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <Clock className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className="text-white font-medium">{analysis.metrics.loadTime.toFixed(1)}s</p>
                  <p className="text-gray-400 text-xs">Load Time</p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <Smartphone className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className={`font-medium ${getScoreColor(analysis.metrics.mobileScore)}`}>
                    {analysis.metrics.mobileScore}
                  </p>
                  <p className="text-gray-400 text-xs">Mobile</p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <Monitor className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className={`font-medium ${getScoreColor(analysis.metrics.desktopScore)}`}>
                    {analysis.metrics.desktopScore}
                  </p>
                  <p className="text-gray-400 text-xs">Desktop</p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <Globe className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className={`font-medium ${getScoreColor(analysis.metrics.seoScore)}`}>
                    {analysis.metrics.seoScore}
                  </p>
                  <p className="text-gray-400 text-xs">SEO</p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <Target className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className="text-white font-medium">{analysis.conversionElements.ctaCount}</p>
                  <p className="text-gray-400 text-xs">CTAs</p>
                </div>
                <div className="text-center p-2 bg-gray-800/50 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-gray-400 mx-auto mb-1" />
                  <p className={`font-medium ${analysis.conversionElements.hasTrustBadges ? 'text-green-400' : 'text-red-400'}`}>
                    {analysis.conversionElements.hasTrustBadges ? 'Yes' : 'No'}
                  </p>
                  <p className="text-gray-400 text-xs">Trust</p>
                </div>
              </div>

              {/* Recommendations Preview */}
              {analysis.recommendations && analysis.recommendations.length > 0 && (
                <div className="border-t border-gray-700 pt-4">
                  <p className="text-gray-400 text-xs mb-2">Top Recommendations:</p>
                  <div className="space-y-2">
                    {analysis.recommendations.slice(0, 2).map((rec, i) => (
                      <div key={i} className="flex items-center space-x-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(rec.priority)}`}>
                          {rec.priority}
                        </span>
                        <span className="text-gray-300 text-sm">{rec.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Globe className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Landing Pages</h3>
          <p className="text-gray-400">Create campaigns with landing pages to start analysis</p>
        </div>
      )}
    </div>
  );

  const renderRecommendations = () => (
    <div className="space-y-4">
      {loading.recommendations ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : recommendations?.byCategory && Object.keys(recommendations.byCategory).length > 0 ? (
        <>
          <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">Total Recommendations</h3>
                <p className="text-gray-400 text-sm">Across {recommendations.totalPages} pages</p>
              </div>
              <p className="text-3xl font-bold text-purple-400">{recommendations.totalRecommendations}</p>
            </div>
          </div>

          {Object.entries(recommendations.byCategory).map(([category, items], catIndex) => (
            <motion.div
              key={category}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: catIndex * 0.1 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <h3 className="text-lg font-semibold text-white capitalize mb-4">{category}</h3>
              <div className="space-y-3">
                {items.map((item, index) => (
                  <div key={index} className="p-3 bg-gray-800/50 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-white font-medium">{item.recommendation.title}</p>
                        <p className="text-gray-400 text-sm">{item.campaignName}</p>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(item.recommendation.priority)}`}>
                        {item.recommendation.priority}
                      </span>
                    </div>
                    <p className="text-gray-300 text-sm mb-2">{item.recommendation.description}</p>
                    <div className="flex items-center space-x-4 text-xs">
                      <span className="text-green-400">Impact: {item.recommendation.impact}</span>
                      <span className="text-blue-400">Effort: {item.recommendation.effort}</span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </>
      ) : (
        <div className="text-center py-12">
          <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Recommendations</h3>
          <p className="text-gray-400">All landing pages are optimized</p>
        </div>
      )}
    </div>
  );

  const renderABTests = () => (
    <div className="space-y-4">
      {loading.abSuggestions ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : abSuggestions?.suggestions && abSuggestions.suggestions.length > 0 ? (
        <>
          <div className="bg-dark-card border border-dark-border rounded-xl p-5 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white">A/B Test Opportunities</h3>
                <p className="text-gray-400 text-sm">Sorted by expected conversion lift</p>
              </div>
              <p className="text-3xl font-bold text-purple-400">{abSuggestions.totalSuggestions}</p>
            </div>
          </div>

          <div className="space-y-4">
            {abSuggestions.suggestions.map((suggestion, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-dark-card border border-dark-border rounded-xl p-5"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <FlaskConical className="w-5 h-5 text-purple-400" />
                      <h4 className="text-white font-medium">{suggestion.element}</h4>
                    </div>
                    <p className="text-gray-400 text-sm">{suggestion.campaignName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold text-lg">{suggestion.expectedLift}</p>
                    <p className="text-gray-400 text-xs">Expected Lift</p>
                  </div>
                </div>

                <div className="p-3 bg-gray-800/50 rounded-lg mb-3">
                  <p className="text-gray-400 text-xs mb-1">Hypothesis:</p>
                  <p className="text-gray-300">{suggestion.hypothesis}</p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="px-2 py-1 rounded bg-purple-500/20 text-purple-400 text-xs">
                    {suggestion.testType}
                  </span>
                  <span className={`text-sm ${getScoreColor(suggestion.pageScore)}`}>
                    Page Score: {suggestion.pageScore}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <FlaskConical className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No A/B Test Suggestions</h3>
          <p className="text-gray-400">Pages are performing optimally</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Landing Page Analyzer</h1>
          <p className="text-gray-400">Analyze and optimize landing page performance</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={loading.summary || loading.analyses}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${(loading.summary || loading.analyses) ? 'animate-spin' : ''}`} />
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
            <button onClick={clearError} className="text-red-400 hover:text-red-300">&times;</button>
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
          {activeTab === 'pages' && renderPages()}
          {activeTab === 'recommendations' && renderRecommendations()}
          {activeTab === 'ab-tests' && renderABTests()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default LandingPageAnalyzerTool;
