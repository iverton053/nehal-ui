// Client Portal Widget - Individual widget component for client portals

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Globe,
  Search,
  Users,
  Eye,
  Target,
  Activity,
  Calendar,
  Download,
  ExternalLink,
  RefreshCw,
  Info
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Funnel,
  FunnelChart
} from 'recharts';
import { PortalWidgetData, ClientPortal } from '../../types/clientPortal';
import { format } from 'date-fns';

interface ClientPortalWidgetProps {
  widget: PortalWidgetData;
  portal: ClientPortal;
  dateRange: string;
  onRefresh?: () => Promise<void>;
}

const ClientPortalWidget: React.FC<ClientPortalWidgetProps> = ({
  widget,
  portal,
  dateRange,
  onRefresh
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const handleRefresh = async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    setRefreshError(null);
    try {
      if (onRefresh) {
        await onRefresh();
      }
    } catch (err) {
      console.error('Failed to refresh widget:', err);
      setRefreshError('Failed to refresh data');
      // Clear error after 3 seconds
      setTimeout(() => setRefreshError(null), 3000);
    } finally {
      setIsRefreshing(false);
    }
  };

  const getWidgetIcon = () => {
    switch (widget.widget_type) {
      case 'overview_stats':
        return <BarChart3 className="w-5 h-5" />;
      case 'seo_rankings':
        return <TrendingUp className="w-5 h-5" />;
      case 'website_traffic':
        return <Globe className="w-5 h-5" />;
      case 'keyword_performance':
        return <Search className="w-5 h-5" />;
      case 'backlink_growth':
        return <ExternalLink className="w-5 h-5" />;
      case 'social_media_metrics':
        return <Users className="w-5 h-5" />;
      case 'content_performance':
        return <Activity className="w-5 h-5" />;
      case 'competitor_analysis':
        return <Target className="w-5 h-5" />;
      case 'goals_progress':
        return <Eye className="w-5 h-5" />;
      default:
        return <PieChart className="w-5 h-5" />;
    }
  };

  const renderWidgetContent = () => {
    switch (widget.widget_type) {
      case 'overview_stats':
        return renderOverviewStats();
      case 'seo_rankings':
        return renderSEORankings();
      case 'website_traffic':
        return renderWebsiteTraffic();
      case 'keyword_performance':
        return renderKeywordPerformance();
      case 'backlink_growth':
        return renderBacklinkGrowth();
      case 'social_media_metrics':
        return renderSocialMediaMetrics();
      case 'content_performance':
        return renderContentPerformance();
      case 'competitor_analysis':
        return renderCompetitorAnalysis();
      case 'goals_progress':
        return renderGoalsProgress();
      default:
        return renderDefaultWidget();
    }
  };

  const renderOverviewStats = () => {
    const data = widget.data;
    if (!data) return renderNoData();

    // Format change value - use real data or show "N/A" if not available
    const formatChange = (change: number | undefined) => {
      if (change === undefined || change === null) return { text: 'N/A', positive: true };
      const isPositive = change >= 0;
      const prefix = isPositive ? '+' : '';
      return { text: `${prefix}${change}%`, positive: isPositive };
    };

    const stats = [
      {
        label: 'Total Visitors',
        value: data.total_visitors || 0,
        change: formatChange(data.visitors_change),
        icon: <Eye className="w-4 h-4" />
      },
      {
        label: 'Organic Traffic',
        value: data.organic_traffic || 0,
        change: formatChange(data.organic_change),
        icon: <Globe className="w-4 h-4" />
      },
      {
        label: 'Keywords Ranked',
        value: data.keyword_rankings || data.keywords_ranking || 0,
        change: formatChange(data.keywords_change),
        icon: <Search className="w-4 h-4" />
      },
      {
        label: 'Backlinks',
        value: data.backlinks || 0,
        change: formatChange(data.backlinks_change),
        icon: <ExternalLink className="w-4 h-4" />
      }
    ];

    return (
      <div className="grid grid-cols-2 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-gray-400">{stat.icon}</div>
              <div className={`text-sm font-medium ${stat.change.positive ? 'text-green-600' : 'text-red-600'}`}>
                {stat.change.text}
              </div>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">
              {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
            </div>
            <div className="text-sm text-gray-400">{stat.label}</div>
          </div>
        ))}
      </div>
    );
  };

  const renderSEORankings = () => {
    const data = widget.data;
    if (!data || !data.data_available) return renderNoData();

    const chartData = [
      { name: 'Top 3', value: data.keywords_top_3 || 0, fill: '#10b981' },
      { name: 'Top 10', value: (data.keywords_top_10 || 0) - (data.keywords_top_3 || 0), fill: '#3b82f6' },
      { name: 'Top 100', value: (data.keywords_top_100 || 0) - (data.keywords_top_10 || 0), fill: '#f59e0b' },
    ].filter(item => item.value > 0);

    return (
      <div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-2xl font-bold text-gray-900">{data.domain_authority || 0}</div>
            <div className="text-xs text-gray-400">Domain Authority</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{data.page_authority || 0}</div>
            <div className="text-xs text-gray-400">Page Authority</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{(data.total_backlinks || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-400">Backlinks</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">{(data.organic_traffic || 0).toLocaleString()}</div>
            <div className="text-xs text-gray-400">Organic Traffic</div>
          </div>
        </div>

        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={180}>
            <RechartsPieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={70}
                paddingAngle={5}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </RechartsPieChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-4 text-gray-400 text-sm">
            No keyword ranking data available
          </div>
        )}

        <div className="text-xs text-gray-400 mt-2 text-center">
          Data source: {data.data_source || 'manual'} | Last updated: {data.last_updated ? new Date(data.last_updated).toLocaleDateString() : 'N/A'}
        </div>
      </div>
    );
  };

  const renderWebsiteTraffic = () => {
    const data = widget.data;
    if (!data || !data.traffic_data) return renderNoData();

    return (
      <div>
        <div className="mb-4">
          <div className="text-3xl font-bold text-gray-900 mb-1">
            {data.total_sessions?.toLocaleString() || '12,547'}
          </div>
          <div className="text-sm text-gray-400">Total Sessions</div>
          <div className="flex items-center mt-1">
            <TrendingUp className="w-4 h-4 text-green-600 mr-1" />
            <span className="text-sm text-green-600">+12.5% from last period</span>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data.traffic_data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Area 
              type="monotone" 
              dataKey="sessions" 
              stroke={portal.theme.primary_color}
              fill={portal.theme.primary_color}
              fillOpacity={0.3}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const renderKeywordPerformance = () => {
    const data = widget.data;
    if (!data || !data.data_available || !data.keywords || data.keywords.length === 0) return renderNoData();

    return (
      <div>
        <div className="flex justify-between items-center mb-3">
          <div className="text-lg font-semibold text-gray-900">Top Keywords</div>
          <div className="flex space-x-3 text-xs">
            <span className="text-green-600">{data.improved || 0} improved</span>
            <span className="text-red-600">{data.declined || 0} declined</span>
          </div>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {data.keywords.slice(0, 8).map((keyword: any, index: number) => (
            <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 text-sm truncate">{keyword.keyword}</div>
                <div className="text-xs text-gray-400">
                  Position {keyword.position}
                  {keyword.search_volume ? ` • ${keyword.search_volume.toLocaleString()} vol` : ''}
                </div>
              </div>
              <div className={`text-sm font-medium flex items-center ${
                keyword.change > 0 ? 'text-green-600' :
                keyword.change < 0 ? 'text-red-600' : 'text-gray-400'
              }`}>
                {keyword.change > 0 ? (
                  <><TrendingUp className="w-3 h-3 mr-1" />+{keyword.change}</>
                ) : keyword.change < 0 ? (
                  <><TrendingDown className="w-3 h-3 mr-1" />{keyword.change}</>
                ) : (
                  <span>-</span>
                )}
              </div>
            </div>
          ))}
        </div>
        {data.total_keywords > 8 && (
          <div className="text-xs text-gray-400 mt-2 text-center">
            Showing 8 of {data.total_keywords} keywords
          </div>
        )}
      </div>
    );
  };

  const renderBacklinkGrowth = () => {
    const data = widget.data;
    if (!data || !data.data_available) return renderNoData();

    const growthColor = (data.backlink_growth || 0) >= 0 ? 'text-green-600' : 'text-red-600';
    const GrowthIcon = (data.backlink_growth || 0) >= 0 ? TrendingUp : TrendingDown;

    return (
      <div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {(data.total_backlinks || 0).toLocaleString()}
            </div>
            <div className="text-xs text-gray-400">Total Backlinks</div>
            {data.backlink_growth !== undefined && (
              <div className={`flex items-center mt-1 ${growthColor}`}>
                <GrowthIcon className="w-3 h-3 mr-1" />
                <span className="text-xs">{data.backlink_growth >= 0 ? '+' : ''}{data.backlink_growth}%</span>
              </div>
            )}
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">
              {(data.referring_domains || 0).toLocaleString()}
            </div>
            <div className="text-xs text-gray-400">Referring Domains</div>
            {data.domain_growth !== undefined && (
              <div className={`flex items-center mt-1 ${(data.domain_growth || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {(data.domain_growth || 0) >= 0 ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                <span className="text-xs">{data.domain_growth >= 0 ? '+' : ''}{data.domain_growth}%</span>
              </div>
            )}
          </div>
        </div>

        {data.snapshots && data.snapshots.length > 1 ? (
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data.snapshots.map((s: any) => ({
              date: new Date(s.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              backlinks: s.total_backlinks,
              domains: s.referring_domains
            }))}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="backlinks"
                name="Backlinks"
                stroke={portal.theme.primary_color}
                strokeWidth={2}
                dot={{ fill: portal.theme.primary_color, r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="domains"
                name="Domains"
                stroke={portal.theme.secondary_color}
                strokeWidth={2}
                dot={{ fill: portal.theme.secondary_color, r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-center py-8 text-gray-400 text-sm">
            Not enough historical data for chart
          </div>
        )}

        {data.backlinks && data.backlinks.length > 0 && (
          <div className="mt-3">
            <div className="text-xs font-medium text-gray-500 mb-2">Recent Backlinks</div>
            <div className="space-y-1 max-h-24 overflow-y-auto">
              {data.backlinks.slice(0, 3).map((bl: any, idx: number) => (
                <div key={idx} className="text-xs truncate text-gray-600">
                  <span className={bl.is_dofollow ? 'text-green-600' : 'text-gray-400'}>●</span>{' '}
                  {bl.source_url?.replace(/^https?:\/\//, '').substring(0, 40)}...
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSocialMediaMetrics = () => {
    const data = widget.data;
    if (!data) return renderNoData();

    // Build platforms array from actual data
    const platformConfigs = [
      { key: 'facebook', name: 'Facebook' },
      { key: 'instagram', name: 'Instagram' },
      { key: 'twitter', name: 'Twitter' },
      { key: 'linkedin', name: 'LinkedIn' },
      { key: 'youtube', name: 'YouTube' }
    ];

    const platforms = platformConfigs
      .map(p => ({
        name: p.name,
        followers: data[`${p.key}_followers`],
        engagement: data[`${p.key}_engagement`]
      }))
      .filter(p => p.followers !== undefined && p.followers !== null);

    if (platforms.length === 0) {
      return renderNoData();
    }

    return (
      <div className="space-y-4">
        {platforms.map((platform, index) => (
          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div>
              <div className="font-medium text-gray-900">{platform.name}</div>
              <div className="text-sm text-gray-400">
                {platform.followers.toLocaleString()} followers
              </div>
            </div>
            {platform.engagement !== undefined && (
              <div className="text-right">
                <div className="font-medium text-gray-900">{platform.engagement}%</div>
                <div className="text-sm text-gray-400">engagement</div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  const renderContentPerformance = () => {
    const data = widget.data;
    if (!data || !data.content_items) return renderNoData();

    return (
      <div>
        <div className="mb-4">
          <div className="text-lg font-semibold text-gray-900 mb-2">Top Content</div>
          <div className="space-y-2">
            {data.content_items.slice(0, 4).map((item: any, index: number) => (
              <div key={index} className="p-3 bg-gray-50 rounded-lg">
                <div className="font-medium text-gray-900 mb-1 truncate">
                  {item.title}
                </div>
                <div className="flex items-center justify-between text-sm text-gray-400">
                  <span>{item.views} views</span>
                  <span>{item.engagement_rate}% engagement</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderCompetitorAnalysis = () => {
    const data = widget.data;
    if (!data || !data.competitors) return renderNoData();

    return (
      <div>
        <div className="mb-4">
          <div className="text-lg font-semibold text-gray-900 mb-2">Competitor Comparison</div>
          <div className="space-y-3">
            {data.competitors.slice(0, 3).map((competitor: any, index: number) => (
              <div key={index} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-medium text-gray-900">{competitor.name}</div>
                  <div className={`text-sm font-medium ${competitor.performance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {competitor.performance >= 0 ? '+' : ''}{competitor.performance}%
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${competitor.market_share}%` }}
                  ></div>
                </div>
                <div className="text-xs text-gray-400 mt-1">
                  {competitor.market_share}% market share
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderGoalsProgress = () => {
    const data = widget.data;
    if (!data || !data.goals) return renderNoData();

    return (
      <div className="space-y-4">
        {data.goals.map((goal: any, index: number) => (
          <div key={index} className="p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="font-medium text-gray-900">{goal.name}</div>
              <div className="text-sm text-gray-400">{goal.progress}%</div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
              <div 
                className="bg-green-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${goal.progress}%` }}
              ></div>
            </div>
            <div className="text-sm text-gray-400">
              {goal.current} / {goal.target} {goal.unit}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderDefaultWidget = () => {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
          {getWidgetIcon()}
        </div>
        <p className="text-gray-400">Widget content will appear here</p>
      </div>
    );
  };

  const renderNoData = () => {
    return (
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-gray-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Info className="w-8 h-8 text-gray-400" />
        </div>
        <p className="text-gray-400 mb-2">No data available</p>
        <p className="text-sm text-gray-400">Data will appear once it's collected</p>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl shadow-sm border hover:shadow-md transition-all duration-200"
    >
      {/* Widget Header */}
      <div className="p-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: `${portal.theme.primary_color}15` }}
            >
              <div style={{ color: portal.theme.primary_color }}>
                {getWidgetIcon()}
              </div>
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{widget.config.title}</h3>
              {widget.config.description && (
                <p className="text-sm text-gray-400">{widget.config.description}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 text-gray-400 hover:text-gray-400 transition-colors"
              title="Refresh data"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="p-2 text-gray-400 hover:text-gray-400 transition-colors"
              title="View details"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Last Updated */}
        <div className="text-xs text-gray-400 mb-4">
          Last updated: {format(new Date(widget.last_updated), 'MMM dd, yyyy at h:mm a')}
        </div>

        {/* Refresh Error */}
        {refreshError && (
          <div className="mb-4 p-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
            {refreshError}
          </div>
        )}

        {/* Widget Content */}
        <div className="min-h-[200px]">
          {renderWidgetContent()}
        </div>

        {/* Widget Details */}
        {showDetails && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 p-4 bg-gray-50 rounded-lg border-t"
          >
            <div className="text-sm text-gray-400">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="font-medium">Refresh Rate:</span> {widget.config.refresh_rate} min
                </div>
                <div>
                  <span className="font-medium">Date Range:</span> {dateRange}
                </div>
              </div>
              {widget.error && (
                <div className="mt-2 text-red-600">
                  Error: {widget.error}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
};

export default ClientPortalWidget;