import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  TrendingDown,
  Target,
  DollarSign,
  Eye,
  MousePointerClick,
  ShoppingCart,
  Loader2,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';

interface ComparisonData {
  real: {
    spend: number;
    impressions: number;
    clicks: number;
    conversions: number;
    conversionValue: number;
    ctr: number;
    roas: number;
  };
  planned: {
    budget: number;
    impressions: number;
    clicks: number;
    conversions: number;
  };
  variance: {
    spend: number;
    impressions: number;
    clicks: number;
    conversions: number;
  };
  dateRange: {
    start: string;
    end: string;
  };
}

interface TrendData {
  _id: string;
  spend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  roas: number;
  cpc: number;
}

export function RealVsPlannedMetrics() {
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState('30');
  const [showDaysDropdown, setShowDaysDropdown] = useState(false);

  useEffect(() => {
    fetchData();
  }, [days]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [comparisonRes, trendsRes] = await Promise.all([
        fetch(`/api/ad-metrics/comparison?days=${days}`, { headers }),
        fetch(`/api/ad-metrics/trends?days=${days}`, { headers }),
      ]);

      if (comparisonRes.ok) {
        const compData = await comparisonRes.json();
        setComparison(compData.data);
      }
      if (trendsRes.ok) {
        const trendData = await trendsRes.json();
        setTrends(trendData.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatNumber = (value: number) => {
    if (value >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M';
    }
    if (value >= 1000) {
      return (value / 1000).toFixed(1) + 'K';
    }
    return value.toFixed(0);
  };

  const getVarianceColor = (variance: number, inverse: boolean = false) => {
    const isPositive = inverse ? variance < 0 : variance > 0;
    return isPositive ? 'text-green-400' : variance === 0 ? 'text-gray-400' : 'text-red-400';
  };

  const getVarianceIcon = (variance: number, inverse: boolean = false) => {
    const isPositive = inverse ? variance < 0 : variance > 0;
    return isPositive ? ArrowUpRight : variance === 0 ? null : ArrowDownRight;
  };

  const dayOptions = [
    { value: '7', label: 'Last 7 days' },
    { value: '14', label: 'Last 14 days' },
    { value: '30', label: 'Last 30 days' },
    { value: '60', label: 'Last 60 days' },
    { value: '90', label: 'Last 90 days' },
  ];

  if (loading) {
    return (
      <div className="glass-effect rounded-xl p-8 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
      </div>
    );
  }

  if (!comparison) {
    return (
      <div className="glass-effect rounded-xl p-6 text-center text-gray-400">
        <p>No metrics data available. Connect your ad accounts to see real performance data.</p>
      </div>
    );
  }

  const metrics = [
    {
      label: 'Budget Utilization',
      icon: DollarSign,
      real: comparison.real.spend,
      planned: comparison.planned.budget,
      variance: comparison.variance.spend,
      format: formatCurrency,
      inverse: true,
    },
    {
      label: 'Impressions',
      icon: Eye,
      real: comparison.real.impressions,
      planned: comparison.planned.impressions,
      variance: comparison.variance.impressions,
      format: formatNumber,
      inverse: false,
    },
    {
      label: 'Clicks',
      icon: MousePointerClick,
      real: comparison.real.clicks,
      planned: comparison.planned.clicks,
      variance: comparison.variance.clicks,
      format: formatNumber,
      inverse: false,
    },
    {
      label: 'Conversions',
      icon: ShoppingCart,
      real: comparison.real.conversions,
      planned: comparison.planned.conversions,
      variance: comparison.variance.conversions,
      format: formatNumber,
      inverse: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Real vs Planned Performance</h3>
          <p className="text-sm text-gray-400">
            Compare actual campaign metrics against planned targets
          </p>
        </div>
        <div className="relative">
          <button
            onClick={() => setShowDaysDropdown(!showDaysDropdown)}
            className="flex items-center gap-2 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-sm text-white hover:bg-gray-700/50 transition-colors"
          >
            {dayOptions.find(d => d.value === days)?.label}
            <ChevronDown className="w-4 h-4" />
          </button>
          {showDaysDropdown && (
            <div className="absolute right-0 mt-2 w-40 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[60]">
              {dayOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    setDays(option.value);
                    setShowDaysDropdown(false);
                  }}
                  className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-700 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                    days === option.value ? 'text-purple-400 bg-purple-500/10' : 'text-gray-300'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Metrics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => {
          const VarianceIcon = getVarianceIcon(metric.variance, metric.inverse);
          const progress = metric.planned > 0
            ? Math.min((metric.real / metric.planned) * 100, 150)
            : 0;
          const isOnTrack = metric.inverse
            ? metric.variance <= 10
            : metric.variance >= -10;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <metric.icon className="h-4 w-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-300">{metric.label}</span>
                </div>
                {isOnTrack ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold text-white">{metric.format(metric.real)}</span>
                  {VarianceIcon && (
                    <span className={`flex items-center text-sm ${getVarianceColor(metric.variance, metric.inverse)}`}>
                      <VarianceIcon className="h-4 w-4 mr-1" />
                      {Math.abs(metric.variance).toFixed(1)}%
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="h-2 bg-gray-700/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transition-all"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between text-xs text-gray-500">
                  <span>Planned: {metric.format(metric.planned)}</span>
                  <span>{progress.toFixed(0)}%</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Key Performance Indicators */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Click-Through Rate</p>
              <p className="text-2xl font-bold text-white">{comparison.real.ctr.toFixed(2)}%</p>
            </div>
            <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              comparison.real.ctr > 2
                ? 'bg-green-500/20 text-green-400'
                : 'bg-gray-500/20 text-gray-400'
            }`}>
              {comparison.real.ctr > 2 ? (
                <><TrendingUp className="h-3 w-3" /> Good</>
              ) : (
                <><TrendingDown className="h-3 w-3" /> Low</>
              )}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">Industry average: 2-3%</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Return on Ad Spend</p>
              <p className="text-2xl font-bold text-white">{comparison.real.roas.toFixed(2)}x</p>
            </div>
            <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
              comparison.real.roas > 3
                ? 'bg-green-500/20 text-green-400'
                : 'bg-orange-500/20 text-orange-400'
            }`}>
              {comparison.real.roas > 3 ? (
                <><TrendingUp className="h-3 w-3" /> Profitable</>
              ) : (
                <><Target className="h-3 w-3" /> Improving</>
              )}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">Target: 3x or higher</p>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Conversion Value</p>
              <p className="text-2xl font-bold text-white">{formatCurrency(comparison.real.conversionValue)}</p>
            </div>
            <span className="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <ShoppingCart className="h-3 w-3" />
              {comparison.real.conversions} sales
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Avg: {formatCurrency(comparison.real.conversions > 0 ? comparison.real.conversionValue / comparison.real.conversions : 0)}/conversion
          </p>
        </div>
      </div>

      {/* Trends Chart */}
      {trends.length > 0 && (
        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-base font-semibold text-white mb-4">Performance Trends</h4>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8884d8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorConversions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="_id"
                  tick={{ fontSize: 12, fill: '#9CA3AF' }}
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 12, fill: '#9CA3AF' }}
                  tickFormatter={(value) => `₹${(value / 1000).toFixed(0)}k`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 12, fill: '#9CA3AF' }}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                  labelStyle={{ color: '#F3F4F6' }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload) return null;
                    return (
                      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-3">
                        <p className="font-medium text-white mb-2">
                          {new Date(label).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                        </p>
                        {payload.map((entry: any, index: number) => (
                          <p key={index} className="text-sm" style={{ color: entry.color }}>
                            {entry.name}: {entry.name === 'Spend' ? formatCurrency(entry.value) : formatNumber(entry.value)}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="spend"
                  name="Spend"
                  stroke="#8884d8"
                  fillOpacity={1}
                  fill="url(#colorSpend)"
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="conversions"
                  name="Conversions"
                  stroke="#82ca9d"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="clicks"
                  name="Clicks"
                  stroke="#ffc658"
                  strokeWidth={2}
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Additional Metrics */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-base font-semibold text-white mb-4">CTR & CPC Trend</h4>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="_id"
                  tick={{ fontSize: 10, fill: '#9CA3AF' }}
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric' })}
                />
                <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload) return null;
                    return (
                      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 text-sm">
                        <p className="font-medium text-white">
                          {new Date(label).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                        {payload.map((entry: any, index: number) => (
                          <p key={index} style={{ color: entry.color }}>
                            {entry.name}: {entry.name === 'CTR' ? `${entry.value.toFixed(2)}%` : formatCurrency(entry.value)}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey="ctr"
                  name="CTR"
                  stroke="#8884d8"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="cpc"
                  name="CPC"
                  stroke="#ff7300"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-base font-semibold text-white mb-4">ROAS Trend</h4>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <defs>
                  <linearGradient id="colorRoas" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="_id"
                  tick={{ fontSize: 10, fill: '#9CA3AF' }}
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-IN', { day: 'numeric' })}
                />
                <YAxis tick={{ fontSize: 10, fill: '#9CA3AF' }} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: '#1F2937',
                    border: '1px solid #374151',
                    borderRadius: '8px',
                  }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload) return null;
                    return (
                      <div className="bg-gray-800 border border-gray-700 rounded-lg shadow-lg p-2 text-sm">
                        <p className="font-medium text-white">
                          {new Date(label).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </p>
                        {payload.map((entry: any, index: number) => (
                          <p key={index} style={{ color: entry.color }}>
                            ROAS: {entry.value.toFixed(2)}x
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="roas"
                  name="ROAS"
                  stroke="#82ca9d"
                  fillOpacity={1}
                  fill="url(#colorRoas)"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey={() => 3}
                  stroke="#ff7300"
                  strokeDasharray="5 5"
                  strokeWidth={1}
                  dot={false}
                  name="Target (3x)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RealVsPlannedMetrics;
