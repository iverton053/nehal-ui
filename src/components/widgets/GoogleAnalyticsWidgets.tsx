import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Users, Globe, TrendingUp, TrendingDown, Clock,
  Smartphone, Monitor, Tablet, MapPin, FileText, RefreshCw,
  AlertCircle, Loader2, ExternalLink, ArrowUpRight, ArrowDownRight
} from 'lucide-react';
import {
  googleAnalyticsDataService,
  GAOverview,
  GATrafficData,
  GATrafficSource,
  GATopPage,
  GADeviceBreakdown,
  GAGeoData,
  GAPerformanceMetrics
} from '../../services/googleAnalyticsDataService';

interface BaseWidgetProps {
  clientId: string;
  className?: string;
  refreshInterval?: number; // in seconds
}

// Utility functions
const formatNumber = (num: number): string => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString();
};

const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}m ${secs}s`;
};

const formatPercentage = (num: number): string => {
  return num.toFixed(1) + '%';
};

// Loading skeleton component
const WidgetSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <div className="space-y-3 animate-pulse">
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="flex items-center space-x-3">
        <div className="w-8 h-8 bg-gray-700 rounded"></div>
        <div className="flex-1">
          <div className="h-4 bg-gray-700 rounded w-3/4 mb-1"></div>
          <div className="h-3 bg-gray-700 rounded w-1/2"></div>
        </div>
      </div>
    ))}
  </div>
);

// Error display component
const WidgetError: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="flex flex-col items-center justify-center py-6 text-center">
    <AlertCircle className="w-8 h-8 text-red-400 mb-2" />
    <p className="text-sm text-gray-400 mb-3">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="text-sm text-purple-400 hover:text-purple-300 flex items-center space-x-1"
      >
        <RefreshCw className="w-4 h-4" />
        <span>Retry</span>
      </button>
    )}
  </div>
);

// ============================================
// Traffic Overview Widget
// ============================================
export const GATrafficOverviewWidget: React.FC<BaseWidgetProps> = ({
  clientId,
  className = '',
  refreshInterval = 300
}) => {
  const [data, setData] = useState<GAOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const overview = await googleAnalyticsDataService.getOverview(clientId);
      setData(overview);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval]);

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-5 h-5 text-orange-400" />
          <h3 className="font-semibold text-white">Traffic Overview</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="p-3 bg-gray-700/50 rounded-lg animate-pulse">
              <div className="h-3 w-12 bg-gray-600 rounded mb-2"></div>
              <div className="h-6 w-16 bg-gray-600 rounded"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : data ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-1 text-gray-400 text-xs mb-1">
              <Users className="w-3 h-3" />
              <span>Users</span>
            </div>
            <div className="text-xl font-bold text-white">{formatNumber(data.totalUsers)}</div>
            <div className="text-xs text-green-400">{formatNumber(data.newUsers)} new</div>
          </div>

          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-1 text-gray-400 text-xs mb-1">
              <Globe className="w-3 h-3" />
              <span>Sessions</span>
            </div>
            <div className="text-xl font-bold text-white">{formatNumber(data.sessions)}</div>
            <div className="text-xs text-gray-400">{data.sessionsPerUser.toFixed(1)}/user</div>
          </div>

          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-1 text-gray-400 text-xs mb-1">
              <TrendingUp className="w-3 h-3" />
              <span>Pageviews</span>
            </div>
            <div className="text-xl font-bold text-white">{formatNumber(data.pageviews)}</div>
          </div>

          <div className="p-3 bg-gray-700/50 rounded-lg">
            <div className="flex items-center space-x-1 text-gray-400 text-xs mb-1">
              <Clock className="w-3 h-3" />
              <span>Avg. Duration</span>
            </div>
            <div className="text-xl font-bold text-white">{formatDuration(data.avgSessionDuration)}</div>
          </div>

          <div className="p-3 bg-gray-700/30 rounded-lg col-span-2">
            <div className="flex justify-between text-sm">
              <div>
                <span className="text-gray-400">Bounce Rate: </span>
                <span className="text-white font-medium">{formatPercentage(data.bounceRate)}</span>
              </div>
              <div>
                <span className="text-gray-400">Engagement: </span>
                <span className="text-white font-medium">{formatPercentage(data.engagementRate)}</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

// ============================================
// Traffic Sources Widget
// ============================================
export const GATrafficSourcesWidget: React.FC<BaseWidgetProps> = ({
  clientId,
  className = '',
  refreshInterval = 300
}) => {
  const [data, setData] = useState<GATrafficSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const sources = await googleAnalyticsDataService.getTrafficSources(clientId);
      setData(sources);
    } catch (err: any) {
      setError(err.message || 'Failed to load traffic sources');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval]);

  const getSourceColor = (source: string): string => {
    const colors: Record<string, string> = {
      'Organic Search': 'bg-green-500',
      'Direct': 'bg-blue-500',
      'Social': 'bg-pink-500',
      'Referral': 'bg-purple-500',
      'Paid Search': 'bg-orange-500',
      'Email': 'bg-yellow-500',
      'Display': 'bg-cyan-500',
    };
    return colors[source] || 'bg-gray-500';
  };

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Globe className="w-5 h-5 text-blue-400" />
          <h3 className="font-semibold text-white">Traffic Sources</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && data.length === 0 ? (
        <WidgetSkeleton rows={5} />
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : (
        <div className="space-y-3">
          {data.slice(0, 6).map((source, index) => (
            <div key={index} className="space-y-1">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white">{source.source}</span>
                <span className="text-gray-400">{formatNumber(source.sessions)} ({source.percentage}%)</span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${source.percentage}%` }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`h-full ${getSourceColor(source.source)} rounded-full`}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Top Pages Widget
// ============================================
export const GATopPagesWidget: React.FC<BaseWidgetProps & { limit?: number }> = ({
  clientId,
  className = '',
  refreshInterval = 300,
  limit = 5
}) => {
  const [data, setData] = useState<GATopPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const pages = await googleAnalyticsDataService.getTopPages(clientId, limit);
      setData(pages);
    } catch (err: any) {
      setError(err.message || 'Failed to load top pages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval, limit]);

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <FileText className="w-5 h-5 text-purple-400" />
          <h3 className="font-semibold text-white">Top Pages</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && data.length === 0 ? (
        <WidgetSkeleton rows={limit} />
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : (
        <div className="space-y-2">
          {data.map((page, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-2 bg-gray-700/30 rounded-lg hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex-1 min-w-0 mr-3">
                <div className="text-sm text-white truncate" title={page.title}>
                  {page.title}
                </div>
                <div className="text-xs text-gray-400 truncate" title={page.path}>
                  {page.path}
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-sm font-medium text-white">
                  {formatNumber(page.pageviews)}
                </div>
                <div className="text-xs text-gray-400">views</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Device Breakdown Widget
// ============================================
export const GADeviceBreakdownWidget: React.FC<BaseWidgetProps> = ({
  clientId,
  className = '',
  refreshInterval = 300
}) => {
  const [data, setData] = useState<GADeviceBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const devices = await googleAnalyticsDataService.getDeviceBreakdown(clientId);
      setData(devices);
    } catch (err: any) {
      setError(err.message || 'Failed to load device data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval]);

  const getDeviceIcon = (device: string) => {
    const lower = device.toLowerCase();
    if (lower.includes('mobile')) return <Smartphone className="w-5 h-5" />;
    if (lower.includes('tablet')) return <Tablet className="w-5 h-5" />;
    return <Monitor className="w-5 h-5" />;
  };

  const getDeviceColor = (device: string): string => {
    const lower = device.toLowerCase();
    if (lower.includes('mobile')) return 'text-green-400';
    if (lower.includes('tablet')) return 'text-yellow-400';
    return 'text-blue-400';
  };

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Smartphone className="w-5 h-5 text-green-400" />
          <h3 className="font-semibold text-white">Devices</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && data.length === 0 ? (
        <div className="flex justify-center space-x-6 py-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="text-center animate-pulse">
              <div className="w-12 h-12 bg-gray-700 rounded-full mb-2"></div>
              <div className="h-3 w-12 bg-gray-700 rounded"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : (
        <div className="flex justify-around py-2">
          {data.map((device, index) => (
            <div key={index} className="text-center">
              <div className={`${getDeviceColor(device.device)} mb-2`}>
                {getDeviceIcon(device.device)}
              </div>
              <div className="text-lg font-bold text-white">{device.percentage}%</div>
              <div className="text-xs text-gray-400 capitalize">{device.device}</div>
              <div className="text-xs text-gray-500">{formatNumber(device.sessions)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================
// Geographic Data Widget
// ============================================
export const GAGeographicWidget: React.FC<BaseWidgetProps & { limit?: number }> = ({
  clientId,
  className = '',
  refreshInterval = 300,
  limit = 5
}) => {
  const [data, setData] = useState<GAGeoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const geoData = await googleAnalyticsDataService.getGeographicData(clientId, limit);
      setData(geoData);
    } catch (err: any) {
      setError(err.message || 'Failed to load geographic data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval, limit]);

  const totalSessions = data.reduce((sum, item) => sum + item.sessions, 0);

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <MapPin className="w-5 h-5 text-red-400" />
          <h3 className="font-semibold text-white">Top Countries</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && data.length === 0 ? (
        <WidgetSkeleton rows={limit} />
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : (
        <div className="space-y-2">
          {data.map((item, index) => {
            const percentage = totalSessions > 0 ? Math.round((item.sessions / totalSessions) * 100) : 0;
            return (
              <div key={index} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-white">{item.country}</span>
                  <span className="text-gray-400">
                    {formatNumber(item.sessions)} ({percentage}%)
                  </span>
                </div>
                <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    className="h-full bg-red-500 rounded-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================
// Performance Comparison Widget
// ============================================
export const GAPerformanceWidget: React.FC<BaseWidgetProps> = ({
  clientId,
  className = '',
  refreshInterval = 300
}) => {
  const [data, setData] = useState<GAPerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const metrics = await googleAnalyticsDataService.getPerformanceMetrics(clientId);
      setData(metrics);
    } catch (err: any) {
      setError(err.message || 'Failed to load performance metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [clientId, refreshInterval]);

  const getGrowthIndicator = (current: number, previous: number) => {
    if (previous === 0) return { growth: 0, isPositive: true };
    const growth = ((current - previous) / previous) * 100;
    return { growth, isPositive: growth >= 0 };
  };

  return (
    <div className={`bg-gray-800/50 rounded-xl border border-gray-700 p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-5 h-5 text-cyan-400" />
          <h3 className="font-semibold text-white">Performance (30d vs Previous)</h3>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="p-1.5 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="p-3 bg-gray-700/50 rounded-lg animate-pulse">
              <div className="h-3 w-16 bg-gray-600 rounded mb-2"></div>
              <div className="h-5 w-12 bg-gray-600 rounded"></div>
            </div>
          ))}
        </div>
      ) : error ? (
        <WidgetError message={error} onRetry={fetchData} />
      ) : data ? (
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Sessions', current: data.current_period.sessions, previous: data.previous_period.sessions },
            { label: 'Users', current: data.current_period.users, previous: data.previous_period.users },
            { label: 'Pageviews', current: data.current_period.pageviews, previous: data.previous_period.pageviews },
            { label: 'New Users', current: data.current_period.new_users, previous: data.previous_period.new_users },
          ].map((metric, index) => {
            const { growth, isPositive } = getGrowthIndicator(metric.current, metric.previous);
            return (
              <div key={index} className="p-3 bg-gray-700/50 rounded-lg">
                <div className="text-xs text-gray-400 mb-1">{metric.label}</div>
                <div className="flex items-end justify-between">
                  <div className="text-lg font-bold text-white">
                    {formatNumber(metric.current)}
                  </div>
                  <div className={`flex items-center text-xs ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
                    {isPositive ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    <span>{Math.abs(growth).toFixed(1)}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};

// ============================================
// Combined Dashboard Widget (All-in-one)
// ============================================
export const GADashboardWidget: React.FC<BaseWidgetProps> = ({
  clientId,
  className = '',
  refreshInterval = 300
}) => {
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <GATrafficOverviewWidget clientId={clientId} refreshInterval={refreshInterval} />
        <GAPerformanceWidget clientId={clientId} refreshInterval={refreshInterval} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <GATrafficSourcesWidget clientId={clientId} refreshInterval={refreshInterval} />
        <GATopPagesWidget clientId={clientId} refreshInterval={refreshInterval} />
        <div className="space-y-4">
          <GADeviceBreakdownWidget clientId={clientId} refreshInterval={refreshInterval} />
          <GAGeographicWidget clientId={clientId} refreshInterval={refreshInterval} limit={3} />
        </div>
      </div>
    </div>
  );
};

export default {
  GATrafficOverviewWidget,
  GATrafficSourcesWidget,
  GATopPagesWidget,
  GADeviceBreakdownWidget,
  GAGeographicWidget,
  GAPerformanceWidget,
  GADashboardWidget
};
