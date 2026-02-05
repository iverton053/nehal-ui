import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  FileText,
  Key,
  Code,
  TrendingUp,
  BarChart3,
  Target,
  Zap,
  Sparkles
} from 'lucide-react';
// SEO Tool Components
import SEOAuditTool from './tools/SEOAuditTool';
import KeywordResearchTool from './tools/KeywordResearchTool';
import RankingTrackerTool from './tools/RankingTrackerTool';
import ContentGapTool from './tools/ContentGapTool';
import MetaTagGeneratorTool from './tools/MetaTagGeneratorTool';
import SEOContentOptimizerTool from './tools/SEOContentOptimizerTool';
import { useTabState } from '../../hooks/useSectionState';

type SEOTab = 'overview' | 'audit' | 'content-optimizer' | 'keywords' | 'rankings' | 'content-gap' | 'meta-tags';

interface SEOStats {
  averageScore: number;
  totalKeywords: number;
  rankedKeywords: number;
  issuesFound: number;
  issuesResolved: number;
}

const SEODashboard: React.FC = () => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<SEOTab>('seo-dashboard', 'overview');

  // Mock stats - in production, fetch from your API
  const stats: SEOStats = {
    averageScore: 78,
    totalKeywords: 156,
    rankedKeywords: 89,
    issuesFound: 23,
    issuesResolved: 18
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'audit', label: 'Site Audit', icon: FileText },
    { id: 'content-optimizer', label: 'Content Optimizer', icon: Sparkles, premium: true },
    { id: 'keywords', label: 'Keyword Research', icon: Key },
    { id: 'rankings', label: 'Rank Tracker', icon: TrendingUp },
    { id: 'content-gap', label: 'Content Gap', icon: Target },
    { id: 'meta-tags', label: 'Meta Generator', icon: Code }
  ];

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 80) return 'from-green-600/20 to-green-800/10 border-green-500/30';
    if (score >= 60) return 'from-yellow-600/20 to-yellow-800/10 border-yellow-500/30';
    if (score >= 40) return 'from-orange-600/20 to-orange-800/10 border-orange-500/30';
    return 'from-red-600/20 to-red-800/10 border-red-500/30';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <div className="p-2 bg-gradient-to-br from-green-600/20 to-emerald-600/20 rounded-xl border border-green-500/30">
            <Search className="w-6 h-6 text-green-400" />
          </div>
          SEO Tools
        </h2>
        <p className="text-gray-400 mt-1">Comprehensive SEO analysis and optimization suite</p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex space-x-1 overflow-x-auto pb-2 border-b border-gray-700/50">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as SEOTab)}
            className={`flex items-center gap-2 px-4 py-3 rounded-t-lg whitespace-nowrap transition-all relative ${
              activeTab === tab.id
                ? tab.premium
                  ? 'bg-gradient-to-b from-violet-600/20 to-transparent text-violet-400 border-b-2 border-violet-500'
                  : 'bg-gradient-to-b from-green-600/20 to-transparent text-green-400 border-b-2 border-green-500'
                : 'text-gray-400 hover:text-gray-300 hover:bg-gray-800/50'
            }`}
          >
            <tab.icon className={`w-4 h-4 ${tab.premium && activeTab === tab.id ? 'text-violet-400' : ''}`} />
            <span className="text-sm font-medium">{tab.label}</span>
            {tab.premium && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-full uppercase tracking-wide">
                AI
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className={`glass-effect rounded-xl p-4 bg-gradient-to-br ${getScoreBgColor(stats.averageScore)} border`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">SEO Score</p>
                    <p className={`text-2xl font-bold ${getScoreColor(stats.averageScore)}`}>{stats.averageScore}</p>
                  </div>
                  <Zap className={`w-8 h-8 ${getScoreColor(stats.averageScore)}`} />
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-blue-600/20 to-blue-800/10 border border-blue-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Keywords</p>
                    <p className="text-2xl font-bold text-blue-400">{stats.totalKeywords}</p>
                  </div>
                  <Key className="w-8 h-8 text-blue-400" />
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-purple-600/20 to-purple-800/10 border border-purple-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Ranked</p>
                    <p className="text-2xl font-bold text-purple-400">{stats.rankedKeywords}</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-purple-400" />
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-orange-600/20 to-orange-800/10 border border-orange-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Issues</p>
                    <p className="text-2xl font-bold text-orange-400">{stats.issuesFound}</p>
                  </div>
                  <FileText className="w-8 h-8 text-orange-400" />
                </div>
              </div>

              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-emerald-600/20 to-emerald-800/10 border border-emerald-500/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Resolved</p>
                    <p className="text-2xl font-bold text-emerald-400">{stats.issuesResolved}</p>
                  </div>
                  <Target className="w-8 h-8 text-emerald-400" />
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="glass-effect rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {tabs.slice(1).map((tool) => (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTab(tool.id as SEOTab)}
                    className="p-4 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700/50 hover:border-green-500/30 rounded-xl transition-all group"
                  >
                    <div className="p-3 bg-green-600/20 rounded-lg w-fit mx-auto mb-3 group-hover:bg-green-600/30 transition-colors">
                      <tool.icon className="w-6 h-6 text-green-400" />
                    </div>
                    <p className="text-sm text-white font-medium text-center">{tool.label}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Recent Activity Placeholder */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Audits</h3>
                <div className="space-y-3">
                  {[1, 2, 3].map((_, i) => (
                    <div key={i} className="p-3 bg-gray-800/30 rounded-lg flex items-center justify-between">
                      <div>
                        <p className="text-white text-sm font-medium">example{i + 1}.com</p>
                        <p className="text-gray-500 text-xs">Completed {i + 1} day{i > 0 ? 's' : ''} ago</p>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                        i === 0 ? 'bg-green-600/20 text-green-400' :
                        i === 1 ? 'bg-yellow-600/20 text-yellow-400' :
                        'bg-orange-600/20 text-orange-400'
                      }`}>
                        Score: {85 - i * 10}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Top Ranking Keywords</h3>
                <div className="space-y-3">
                  {['marketing automation', 'seo tools', 'digital marketing'].map((keyword, i) => (
                    <div key={i} className="p-3 bg-gray-800/30 rounded-lg flex items-center justify-between">
                      <div>
                        <p className="text-white text-sm font-medium">{keyword}</p>
                        <p className="text-gray-500 text-xs">Volume: {(5000 - i * 1000).toLocaleString()}/mo</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-green-400 text-sm font-medium">#{i + 1}</span>
                        <TrendingUp className="w-4 h-4 text-green-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'audit' && (
          <motion.div
            key="audit"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <SEOAuditTool />
          </motion.div>
        )}

        {activeTab === 'content-optimizer' && (
          <motion.div
            key="content-optimizer"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <SEOContentOptimizerTool />
          </motion.div>
        )}

        {activeTab === 'keywords' && (
          <motion.div
            key="keywords"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <KeywordResearchTool />
          </motion.div>
        )}

        {activeTab === 'rankings' && (
          <motion.div
            key="rankings"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <RankingTrackerTool />
          </motion.div>
        )}

        {activeTab === 'content-gap' && (
          <motion.div
            key="content-gap"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <ContentGapTool />
          </motion.div>
        )}

        {activeTab === 'meta-tags' && (
          <motion.div
            key="meta-tags"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <MetaTagGeneratorTool />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SEODashboard;
