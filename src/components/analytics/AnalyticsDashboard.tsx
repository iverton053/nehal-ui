import React, { useState, useEffect, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import {
  BarChart3,
  TrendingUp,
  Eye,
  Activity,
  Zap,
  Users,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  RefreshCw,
  Cpu,
  Sparkles,
  Globe
} from 'lucide-react';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { SelectClientEmptyState } from '../common';
import { useTabState } from '../../hooks/useSectionState';

// Google Analytics components
import GoogleAnalyticsIntegration from '../integrations/GoogleAnalyticsIntegration';
import {
  GATrafficOverviewWidget,
  GATrafficSourcesWidget,
  GATopPagesWidget,
  GADeviceBreakdownWidget,
  GAGeographicWidget,
  GAPerformanceWidget
} from '../widgets/GoogleAnalyticsWidgets';

// Lazy load the tool components for better performance
const CompetitorMonitoringTool = lazy(() => import('./tools/CompetitorMonitoringTool'));
const PerformanceAnalyticsTool = lazy(() => import('./tools/PerformanceAnalyticsTool'));
const TechStackAnalyzerWidget = lazy(() => import('../widgets/automations/TechStackAnalyzerWidget'));
const AIBusinessRecommendationsTool = lazy(() => import('./tools/AIBusinessRecommendationsTool'));

type TabType = 'overview' | 'google-analytics' | 'competitor' | 'performance' | 'tech-stack' | 'ai-recommendations';

interface StatCard {
  title: string;
  value: string | number;
  change: number;
  changeLabel: string;
  icon: React.ElementType;
  color: string;
}

interface RecentActivity {
  action: string;
  target: string;
  time: string;
  status: string;
}

const AnalyticsDashboard: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<TabType>('analytics-dashboard', 'overview');
  const [stats, setStats] = useState<StatCard[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);

  // Get client ID for filtering
  const clientId = selectedClient?.id || selectedClient?._id;

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { id: 'google-analytics' as const, label: 'Website Analytics', icon: Globe },
    { id: 'competitor' as const, label: 'Competitor Monitoring', icon: Eye },
    { id: 'performance' as const, label: 'Performance Analytics', icon: Activity },
    { id: 'tech-stack' as const, label: 'Tech Stack Analyzer', icon: Cpu },
    { id: 'ai-recommendations' as const, label: 'AI Recommendations', icon: Sparkles }
  ];

  // Fetch analytics stats from API
  useEffect(() => {
    const fetchStats = async () => {
      setStatsLoading(true);
      try {
        const token = getAuthToken();
        const response = await fetch('/api/analytics/stats', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.stats) {
            // Transform API stats to StatCard format
            const apiStats: StatCard[] = [
              {
                title: 'Total Events',
                value: formatNumber(data.stats.totalEvents || 0),
                change: 0,
                changeLabel: 'tracked events',
                icon: TrendingUp,
                color: 'purple'
              },
              {
                title: 'Unique Users',
                value: formatNumber(data.stats.uniqueUsers || 0),
                change: 0,
                changeLabel: 'active users',
                icon: Users,
                color: 'cyan'
              },
              {
                title: 'Sessions',
                value: formatNumber(data.stats.uniqueSessions || 0),
                change: 0,
                changeLabel: 'total sessions',
                icon: Target,
                color: 'green'
              },
              {
                title: 'Top Events',
                value: data.stats.topEvents?.length || 0,
                change: 0,
                changeLabel: 'event types',
                icon: Activity,
                color: 'orange'
              }
            ];
            setStats(apiStats);
          } else {
            setStats(getDefaultStats());
          }
        } else {
          setStats(getDefaultStats());
        }

        // Fetch recent activity events
        const eventsResponse = await fetch('/api/analytics/events?limit=4', {
          headers: {
            'Authorization': token ? `Bearer ${token}` : '',
          },
        });

        if (eventsResponse.ok) {
          const eventsData = await eventsResponse.json();
          if (eventsData.success && eventsData.events?.length > 0) {
            const activities: RecentActivity[] = eventsData.events.slice(0, 4).map((event: any) => ({
              action: formatEventName(event.event),
              target: event.properties?.target || event.properties?.page || 'Dashboard',
              time: getRelativeTime(event.timestamp),
              status: 'completed'
            }));
            setRecentActivity(activities);
          } else {
            setRecentActivity(getDefaultActivity());
          }
        } else {
          setRecentActivity(getDefaultActivity());
        }
      } catch (error) {
        console.error('Failed to fetch analytics stats:', error);
        setStats(getDefaultStats());
        setRecentActivity(getDefaultActivity());
      } finally {
        setStatsLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Helper functions
  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatEventName = (event: string): string => {
    return event.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const getRelativeTime = (timestamp: string): string => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const getDefaultStats = (): StatCard[] => [
    { title: 'Total Events', value: '0', change: 0, changeLabel: 'no data yet', icon: TrendingUp, color: 'purple' },
    { title: 'Unique Users', value: '0', change: 0, changeLabel: 'no data yet', icon: Users, color: 'cyan' },
    { title: 'Sessions', value: '0', change: 0, changeLabel: 'no data yet', icon: Target, color: 'green' },
    { title: 'Analyses Run', value: '0', change: 0, changeLabel: 'start analyzing', icon: Activity, color: 'orange' }
  ];

  const getDefaultActivity = (): RecentActivity[] => [
    { action: 'No recent activity', target: 'Run an analysis to see activity here', time: '', status: 'pending' }
  ];

  const quickActions = [
    { label: 'View Website Analytics', icon: Globe, color: 'from-orange-500 to-amber-600', tab: 'google-analytics' as const },
    { label: 'Run Competitor Analysis', icon: Eye, color: 'from-red-600 to-orange-600', tab: 'competitor' as const },
    { label: 'Check Site Performance', icon: Zap, color: 'from-cyan-600 to-blue-600', tab: 'performance' as const },
    { label: 'Analyze Tech Stack', icon: Cpu, color: 'from-emerald-600 to-teal-600', tab: 'tech-stack' as const },
    { label: 'Get AI Recommendations', icon: Sparkles, color: 'from-purple-600 to-pink-600', tab: 'ai-recommendations' as const }
  ];

  const getColorClass = (color: string) => {
    const colors: Record<string, string> = {
      purple: 'bg-purple-600/20 text-purple-400',
      cyan: 'bg-cyan-600/20 text-cyan-400',
      green: 'bg-green-600/20 text-green-400',
      orange: 'bg-orange-600/20 text-orange-400'
    };
    return colors[color] || colors.purple;
  };

  const LoadingSpinner = () => (
    <div className="flex items-center justify-center h-64">
      <RefreshCw className="w-8 h-8 text-purple-400 animate-spin" />
    </div>
  );

  // Show empty state if no client selected
  if (!selectedClient) {
    return <SelectClientEmptyState section="analytics" />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Analytics Hub</h1>
          <p className="text-gray-400">
            Analytics for {selectedClient?.company || selectedClient?.name}
          </p>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-gray-800/50 p-1.5 rounded-xl">
        {tabs.map(tab => (
          <motion.button
            key={tab.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </motion.button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {statsLoading ? (
                  <>
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="glass-effect rounded-xl p-5 animate-pulse">
                        <div className="h-4 bg-gray-700 rounded w-2/3 mb-3"></div>
                        <div className="h-8 bg-gray-700 rounded w-1/2 mb-2"></div>
                        <div className="h-3 bg-gray-700 rounded w-1/3"></div>
                      </div>
                    ))}
                  </>
                ) : stats.map((stat, index) => (
                  <motion.div
                    key={stat.title}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="glass-effect rounded-xl p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className={`p-2 rounded-lg ${getColorClass(stat.color)}`}>
                        <stat.icon className="w-5 h-5" />
                      </div>
                      <div className={`flex items-center gap-1 text-sm font-medium ${
                        stat.change >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {stat.change >= 0 ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4" />
                        )}
                        {Math.abs(stat.change)}%
                      </div>
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
                    <p className="text-sm text-gray-400">{stat.title}</p>
                    <p className="text-xs text-gray-500 mt-1">{stat.changeLabel}</p>
                  </motion.div>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {quickActions.map((action) => (
                    <motion.button
                      key={action.label}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setActiveTab(action.tab)}
                      className={`p-4 rounded-xl bg-gradient-to-r ${action.color} text-white font-medium flex items-center justify-center gap-3 transition-all hover:shadow-lg`}
                    >
                      <action.icon className="w-5 h-5" />
                      {action.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Recent Activity */}
              <div className="glass-effect rounded-xl p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Recent Analytics Activity</h3>
                <div className="space-y-3">
                  {recentActivity.map((activity, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-purple-600/20 rounded-lg">
                          {activity.action.includes('Competitor') ? (
                            <Eye className="w-4 h-4 text-purple-400" />
                          ) : activity.action.includes('Performance') ? (
                            <Activity className="w-4 h-4 text-cyan-400" />
                          ) : (
                            <TrendingUp className="w-4 h-4 text-green-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-white font-medium">{activity.action}</p>
                          <p className="text-sm text-gray-400">{activity.target}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
                          {activity.status}
                        </span>
                        <p className="text-sm text-gray-500 mt-1">{activity.time}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Analytics Features Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
                <div className="glass-effect rounded-xl p-6">
                  <div className="p-3 bg-red-600/20 rounded-lg w-fit mb-4">
                    <Eye className="w-6 h-6 text-red-400" />
                  </div>
                  <h4 className="text-lg font-semibold text-white mb-2">Competitor Monitoring</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Track competitor rankings, backlinks, technology stacks, and market positioning in real-time.
                  </p>
                  <button
                    onClick={() => setActiveTab('competitor')}
                    className="text-red-400 hover:text-red-300 text-sm font-medium flex items-center gap-1"
                  >
                    Get Started <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="glass-effect rounded-xl p-6">
                  <div className="p-3 bg-cyan-600/20 rounded-lg w-fit mb-4">
                    <Activity className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h4 className="text-lg font-semibold text-white mb-2">Performance Analytics</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Analyze Core Web Vitals, page speed, mobile performance, and SEO visibility metrics.
                  </p>
                  <button
                    onClick={() => setActiveTab('performance')}
                    className="text-cyan-400 hover:text-cyan-300 text-sm font-medium flex items-center gap-1"
                  >
                    Get Started <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="glass-effect rounded-xl p-6">
                  <div className="p-3 bg-emerald-600/20 rounded-lg w-fit mb-4">
                    <Cpu className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h4 className="text-lg font-semibold text-white mb-2">Tech Stack Analyzer</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Discover technologies used by competitors including frameworks, CMS, hosting, and analytics tools.
                  </p>
                  <button
                    onClick={() => setActiveTab('tech-stack')}
                    className="text-emerald-400 hover:text-emerald-300 text-sm font-medium flex items-center gap-1"
                  >
                    Get Started <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="glass-effect rounded-xl p-6">
                  <div className="p-3 bg-pink-600/20 rounded-lg w-fit mb-4">
                    <Sparkles className="w-6 h-6 text-pink-400" />
                  </div>
                  <h4 className="text-lg font-semibold text-white mb-2">AI Recommendations</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Get AI-powered strategic recommendations for SEO, content, and business growth opportunities.
                  </p>
                  <button
                    onClick={() => setActiveTab('ai-recommendations')}
                    className="text-pink-400 hover:text-pink-300 text-sm font-medium flex items-center gap-1"
                  >
                    Get Started <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'google-analytics' && (
            clientId ? (
              <div className="space-y-6">
                {/* Connection & Setup */}
                <GoogleAnalyticsIntegration
                  clientId={clientId}
                  clientName={selectedClient?.company || selectedClient?.name}
                />

                {/* Analytics Widgets */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <GATrafficOverviewWidget clientId={clientId} />
                  <GAPerformanceWidget clientId={clientId} />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <GATrafficSourcesWidget clientId={clientId} />
                  <GATopPagesWidget clientId={clientId} />
                  <div className="space-y-4">
                    <GADeviceBreakdownWidget clientId={clientId} />
                    <GAGeographicWidget clientId={clientId} limit={3} />
                  </div>
                </div>
              </div>
            ) : (
              <SelectClientEmptyState section="website-analytics" />
            )
          )}

          {activeTab === 'competitor' && (
            <Suspense fallback={<LoadingSpinner />}>
              <CompetitorMonitoringTool />
            </Suspense>
          )}

          {activeTab === 'performance' && (
            <Suspense fallback={<LoadingSpinner />}>
              <PerformanceAnalyticsTool />
            </Suspense>
          )}

          {activeTab === 'tech-stack' && (
            <Suspense fallback={<LoadingSpinner />}>
              <div className="glass-effect rounded-xl p-6">
                <TechStackAnalyzerWidget />
              </div>
            </Suspense>
          )}

          {activeTab === 'ai-recommendations' && (
            <Suspense fallback={<LoadingSpinner />}>
              <AIBusinessRecommendationsTool />
            </Suspense>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default AnalyticsDashboard;
