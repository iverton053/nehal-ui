import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import { getAuthToken } from '../../utils/authStorage';
import { API_BASE_URL, API_ENDPOINTS } from '../../config/api';
import { useToast } from '../../contexts/ToastContext';
import {
  BarChart3, LineChart, PieChart, TrendingUp, TrendingDown, Eye,
  MousePointer, ShoppingCart, DollarSign, Users, Clock, Calendar,
  Filter, Download, Share2, RefreshCw, Settings, Maximize2,
  Target, Zap, Award, AlertCircle, Info, ArrowUp, ArrowDown,
  MapPin, Smartphone, Monitor, Tablet, Globe, Star, Percent,
  Activity, CreditCard, Layers, Search, ChevronDown, ChevronUp,
  ExternalLink, Lightbulb, Flag, BookOpen, Database, FileText,
  MessageSquare, ThumbsUp, Heart, Repeat, PlayCircle, X, Check
} from 'lucide-react';
import { campaignExportService, CampaignExportData, ExportOptions } from '../../services/campaignExportService';
import {
  BarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
  AreaChart,
  Area,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Legend
} from 'recharts';

interface CampaignAnalyticsProps {
  campaignId?: string;
  dateRange?: { start: string; end: string };
  onDataExport?: (data: any) => void;
}

interface AnalyticsData {
  overview: OverviewMetrics;
  performance: PerformanceData[];
  demographics: DemographicData;
  devices: DeviceData[];
  locations: LocationData[];
  timeline: TimelineData[];
  conversion: ConversionData;
  attribution: AttributionData[];
}

interface OverviewMetrics {
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  reach: number;
  frequency: number;
  cpm?: number;
  vtc?: number; // View-through conversions
  qualityScore?: number;
}

// Error boundary for individual sections - Class component required for error catching
interface SectionErrorBoundaryProps {
  children: React.ReactNode;
  sectionName: string;
  onRetry?: () => void;
}

interface SectionErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class SectionErrorBoundary extends React.Component<SectionErrorBoundaryProps, SectionErrorBoundaryState> {
  constructor(props: SectionErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): SectionErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error(`Error in ${this.props.sectionName}:`, error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="glass-effect rounded-lg p-6 text-center">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-3" />
          <p className="text-gray-400 mb-3">Failed to load {this.props.sectionName}</p>
          {this.props.onRetry && (
            <button
              onClick={this.handleRetry}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Retry
            </button>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}

interface PerformanceData {
  campaign: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
  cpa: number;
  roas: number;
  status: 'active' | 'paused' | 'completed';
}

interface DemographicData {
  age: { range: string; percentage: number; performance: number }[];
  gender: { type: string; percentage: number; performance: number }[];
  interests: { category: string; percentage: number; performance: number }[];
}

interface DeviceData {
  type: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
}

interface LocationData {
  location: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  performance: number;
}

interface TimelineData {
  date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
  ctr: number;
  cpc: number;
}

interface ConversionData {
  funnel: { stage: string; visitors: number; conversion_rate: number }[];
  attribution: { channel: string; conversions: number; value: number }[];
  path: { path: string; conversions: number; value: number }[];
}

interface AttributionData {
  touchpoint: string;
  first_touch: number;
  last_touch: number;
  linear: number;
  time_decay: number;
}

const CampaignAnalytics: React.FC<CampaignAnalyticsProps> = ({
  campaignId,
  dateRange,
  onDataExport
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useTabState('ad-campaign-analytics-tab', 'overview');
  const [selectedDateRange, setSelectedDateRange] = useState('7d');
  const [selectedMetric, setSelectedMetric] = useState('conversions');
  const [showFilters, setShowFilters] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Manual refresh function
  const refreshData = async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const token = getAuthToken();
      const endpoint = campaignId
        ? `${API_BASE_URL}${API_ENDPOINTS.adCampaigns.analytics(campaignId)}`
        : `${API_BASE_URL}${API_ENDPOINTS.adCampaigns.analyticsSummary}`;

      const response = await fetch(`${endpoint}?t=${Date.now()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch campaign analytics');
      }

      const responseData = await response.json();
      setData(responseData.data);
      setLastUpdated(new Date());
      toast.success('Data refreshed', 'Analytics data has been updated');
    } catch (err: any) {
      console.error('Failed to refresh campaign analytics:', err);
      setError(err.message || 'Failed to refresh analytics data');
      toast.error('Refresh failed', 'Could not update analytics data');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Auto-refresh interval
  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (autoRefresh) {
      intervalId = setInterval(() => {
        refreshData();
      }, 60000); // Refresh every minute
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [autoRefresh, campaignId]);

  // Fetch analytics from backend API
  useEffect(() => {
    const fetchAnalytics = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const token = getAuthToken();

        // Use different endpoint based on whether we have a specific campaign or want overview
        const endpoint = campaignId
          ? `${API_BASE_URL}${API_ENDPOINTS.adCampaigns.analytics(campaignId)}`
          : `${API_BASE_URL}${API_ENDPOINTS.adCampaigns.analyticsSummary}`;

        const response = await fetch(endpoint, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
          }
        });

        if (!response.ok) {
          throw new Error('Failed to fetch campaign analytics');
        }

        const responseData = await response.json();
        setData(responseData.data);
        setLastUpdated(new Date());
      } catch (err: any) {
        console.error('Failed to fetch campaign analytics:', err);
        setError(err.message || 'Failed to load analytics data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAnalytics();
  }, [selectedDateRange, campaignId]);

  // Format CPM value
  const formatCpm = (impressions: number, spend: number) => {
    if (impressions === 0) return '₹0';
    return formatCurrency((spend / impressions) * 1000);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toFixed(0);
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(num);
  };

  const formatPercentage = (num: number) => {
    return `${num.toFixed(2)}%`;
  };

  const getMetricValue = (metric: string, data: any) => {
    switch (metric) {
      case 'impressions':
      case 'clicks':
      case 'conversions':
      case 'reach':
        return formatNumber(data[metric] || 0);
      case 'spend':
      case 'cpc':
      case 'cpa':
        return formatCurrency(data[metric] || 0);
      case 'cpm':
        // Calculate CPM if not provided directly
        if (data.cpm) return formatCurrency(data.cpm);
        if (data.impressions && data.spend) {
          return formatCurrency((data.spend / data.impressions) * 1000);
        }
        return '₹0';
      case 'ctr':
        return formatPercentage(data[metric] || 0);
      case 'roas':
        return `${(data[metric] || 0).toFixed(2)}x`;
      case 'frequency':
        return (data[metric] || 0).toFixed(1);
      case 'qualityScore':
        return data[metric] ? `${data[metric]}/10` : 'N/A';
      case 'vtc':
        return formatNumber(data[metric] || 0);
      default:
        return data[metric] || 'N/A';
    }
  };

  const getChangeDirection = (change: number) => {
    if (change > 0) return { icon: ArrowUp, color: 'text-green-400', bg: 'bg-green-900/30' };
    if (change < 0) return { icon: ArrowDown, color: 'text-red-400', bg: 'bg-red-900/30' };
    return { icon: ArrowUp, color: 'text-gray-400', bg: 'bg-gray-800/50' };
  };

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportFormat, setExportFormat] = useState<'pdf' | 'excel' | 'csv' | 'json'>('pdf');
  const [includeCreatives, setIncludeCreatives] = useState(true);
  const [includeTargeting, setIncludeTargeting] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    if (!data) return;

    setIsExporting(true);

    try {
      // Calculate budget estimates based on historical data patterns
      // Using average daily spend to project total budget
      const daysInRange = selectedDateRange === '1d' ? 1
        : selectedDateRange === '7d' ? 7
        : selectedDateRange === '30d' ? 30
        : selectedDateRange === '90d' ? 90 : 30;

      const avgDailySpend = data.overview.spend / daysInRange;
      const projectedMonthlyBudget = avgDailySpend * 30;
      const estimatedRemaining = Math.max(0, projectedMonthlyBudget - data.overview.spend);

      // Transform analytics data to campaign export format
      const campaignData: CampaignExportData = {
        id: campaignId || 'analytics-export',
        name: 'Campaign Analytics Report',
        platform: 'multi_platform',
        status: 'active',
        objective: 'conversions',
        budget: {
          type: 'lifetime',
          amount: projectedMonthlyBudget, // Estimate based on historical daily spend
          spent: data.overview.spend,
          remaining: estimatedRemaining
        },
        schedule: {
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          endDate: new Date().toISOString()
        },
        targeting: {
          locations: data.locations?.slice(0, 5).map(l => l.location) || [],
          ageRange: { min: 18, max: 65 },
          gender: 'all',
          interests: data.demographics?.interests?.map(i => i.category) || []
        },
        metrics: {
          impressions: data.overview.impressions,
          clicks: data.overview.clicks,
          ctr: data.overview.ctr,
          cpc: data.overview.cpc,
          conversions: data.overview.conversions,
          conversionRate: data.overview.clicks > 0
            ? (data.overview.conversions / data.overview.clicks) * 100
            : 0,
          spend: data.overview.spend,
          roas: data.overview.roas
        },
        creatives: data.performance?.slice(0, 5).map((p, i) => ({
          name: p.campaign || `Creative ${i + 1}`,
          type: 'image',
          headline: p.campaign,
          impressions: p.impressions,
          clicks: p.clicks,
          ctr: p.ctr
        }))
      };

      const options: ExportOptions = {
        format: exportFormat,
        includeCreatives,
        includeTargeting
      };

      await campaignExportService.exportCampaign(campaignData, options);

      if (onDataExport) {
        onDataExport(data);
      }

      toast.success('Export complete', `Analytics exported as ${exportFormat.toUpperCase()}`);
      setShowExportModal(false);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Export failed', 'Could not export analytics. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const exportFormats = [
    { id: 'pdf', label: 'PDF Report', icon: FileText, description: 'Professional formatted report with charts' },
    { id: 'excel', label: 'Excel', icon: Database, description: 'Spreadsheet with multiple sheets' },
    { id: 'csv', label: 'CSV', icon: FileText, description: 'Simple comma-separated data' },
    { id: 'json', label: 'JSON', icon: Database, description: 'Raw data for developers' }
  ] as const;

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3 },
    { id: 'performance', name: 'Performance', icon: TrendingUp },
    { id: 'audience', name: 'Audience', icon: Users },
    { id: 'devices', name: 'Devices & Locations', icon: Smartphone },
    { id: 'conversion', name: 'Conversion Path', icon: Target },
    { id: 'attribution', name: 'Attribution', icon: Award }
  ];

  const dateRangeOptions = [
    { value: '1d', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days' },
    { value: '30d', label: 'Last 30 days' },
    { value: '90d', label: 'Last 90 days' },
    { value: 'custom', label: 'Custom range' }
  ];

  const metricOptions = [
    { value: 'impressions', label: 'Impressions', icon: Eye },
    { value: 'clicks', label: 'Clicks', icon: MousePointer },
    { value: 'conversions', label: 'Conversions', icon: ShoppingCart },
    { value: 'spend', label: 'Spend', icon: DollarSign },
    { value: 'ctr', label: 'CTR', icon: Target },
    { value: 'cpc', label: 'CPC', icon: CreditCard },
    { value: 'roas', label: 'ROAS', icon: TrendingUp }
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16'];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 dark:text-gray-400">No analytics data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-blue-500" />
            Campaign Analytics
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Comprehensive performance insights and optimization recommendations
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Last updated indicator */}
          {lastUpdated && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Updated {lastUpdated.toLocaleTimeString()}
            </span>
          )}

          <select
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          >
            {dateRangeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          {/* Refresh button */}
          <button
            onClick={refreshData}
            disabled={isRefreshing}
            className={`p-2 rounded-lg transition-colors ${
              isRefreshing
                ? 'text-blue-400 cursor-wait'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
            title="Refresh data"
          >
            <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>

          {/* Auto-refresh toggle */}
          <label className="flex items-center gap-2 cursor-pointer" title="Auto-refresh every minute">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">Auto</span>
          </label>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
          >
            <Filter className="w-5 h-5" />
          </button>

          <button
            onClick={() => setShowExportModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
        </div>
      </div>

      {/* Quick Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-effect rounded-lg p-4"
          >
            <div className="flex flex-wrap gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Primary Metric
                </label>
                <select
                  value={selectedMetric}
                  onChange={(e) => setSelectedMetric(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  {metricOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Compare Mode
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={compareMode}
                    onChange={(e) => setCompareMode(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    Compare campaigns
                  </span>
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-5 gap-4">
        {[
          { key: 'impressions', label: 'Impressions', icon: Eye, change: 12.5 },
          { key: 'clicks', label: 'Clicks', icon: MousePointer, change: 8.3 },
          { key: 'conversions', label: 'Conversions', icon: ShoppingCart, change: 15.7 },
          { key: 'spend', label: 'Spend', icon: DollarSign, change: -5.2 },
          { key: 'ctr', label: 'CTR', icon: Target, change: 3.1 },
          { key: 'roas', label: 'ROAS', icon: TrendingUp, change: 22.4 },
          { key: 'cpm', label: 'CPM', icon: Percent, change: -2.3 },
          { key: 'cpc', label: 'CPC', icon: CreditCard, change: -4.1 },
          { key: 'reach', label: 'Reach', icon: Users, change: 18.2 },
          { key: 'frequency', label: 'Frequency', icon: Repeat, change: 1.5 }
        ].map((metric, index) => {
          const changeData = getChangeDirection(metric.change);
          const ChangeIcon = changeData.icon;

          return (
            <motion.div
              key={metric.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="glass-effect rounded-lg p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="p-2 bg-purple-900/30 rounded-lg border border-purple-500/30">
                  <metric.icon className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                </div>
                <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${changeData.bg}`}>
                  <ChangeIcon className={`w-3 h-3 ${changeData.color}`} />
                  <span className={changeData.color}>
                    {Math.abs(metric.change)}%
                  </span>
                </div>
              </div>
              <div className="text-2xl font-bold text-white">
                {getMetricValue(metric.key, data.overview)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {metric.label}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <SectionErrorBoundary sectionName="Overview Charts" onRetry={refreshData}>
              <div className="space-y-6">
                {/* Performance Timeline */}
                <div className="glass-effect rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-white text-lg">
                    Performance Timeline
                  </h3>
                  <div className="flex items-center gap-2">
                    <select
                      value={selectedMetric}
                      onChange={(e) => setSelectedMetric(e.target.value)}
                      className="px-3 py-1 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    >
                      {metricOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsLineChart data={data.timeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                      <XAxis
                        dataKey="date"
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                        tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      />
                      <YAxis
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                        tickFormatter={(value) => formatNumber(value)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#F9FAFB'
                        }}
                        labelFormatter={(value) => new Date(value).toLocaleDateString()}
                        formatter={(value: any) => [getMetricValue(selectedMetric, { [selectedMetric]: value }), selectedMetric.toUpperCase()]}
                      />
                      <Line
                        type="monotone"
                        dataKey={selectedMetric}
                        stroke="#3B82F6"
                        strokeWidth={2}
                        dot={{ r: 4, fill: '#3B82F6' }}
                        activeDot={{ r: 6, fill: '#3B82F6' }}
                      />
                    </RechartsLineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Campaign Performance Comparison */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Campaign Performance Comparison
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.performance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                      <XAxis
                        dataKey="campaign"
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis
                        stroke="#6B7280"
                        tick={{ fill: '#6B7280', fontSize: 12 }}
                        tickFormatter={(value) => formatNumber(value)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#F9FAFB'
                        }}
                        formatter={(value: any) => [formatNumber(value), 'Conversions']}
                      />
                      <Bar dataKey="conversions" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}

          {/* Performance Tab */}
          {activeTab === 'performance' && (
            <SectionErrorBoundary sectionName="Performance Table" onRetry={refreshData}>
              <div className="space-y-6">
                <div className="glass-effect rounded-lg overflow-hidden">
                  <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-white text-lg">
                      Campaign Performance Details
                    </h3>
                  </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Campaign
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Impressions
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Clicks
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Conversions
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Spend
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          CTR
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          CPA
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          ROAS
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {data.performance.map((campaign, index) => (
                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                            {campaign.campaign}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {formatNumber(campaign.impressions)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {formatNumber(campaign.clicks)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {campaign.conversions}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {formatCurrency(campaign.spend)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {formatPercentage(campaign.ctr)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {formatCurrency(campaign.cpa)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                            {campaign.roas.toFixed(2)}x
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full capitalize ${
                              campaign.status === 'active'
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                                : campaign.status === 'paused'
                                ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                                : 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                            }`}>
                              {campaign.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}

          {/* Audience Tab */}
          {activeTab === 'audience' && (
            <SectionErrorBoundary sectionName="Audience Demographics" onRetry={refreshData}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Age Demographics */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Age Demographics
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.demographics.age}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                      <XAxis dataKey="range" stroke="#6B7280" tick={{ fill: '#6B7280', fontSize: 12 }} />
                      <YAxis stroke="#6B7280" tick={{ fill: '#6B7280', fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#F9FAFB'
                        }}
                      />
                      <Bar dataKey="percentage" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gender Distribution */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Gender Distribution
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={data.demographics.gender}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ type, percentage }) => `${type}: ${percentage}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="percentage"
                      >
                        {data.demographics.gender.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Interest Categories */}
              <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Top Interest Categories
                </h3>
                <div className="space-y-4">
                  {data.demographics.interests.map((interest, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full`} style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {interest.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {interest.percentage}% of audience
                        </span>
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                          {interest.performance}x performance
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}

          {/* Devices & Locations Tab */}
          {activeTab === 'devices' && (
            <SectionErrorBoundary sectionName="Devices & Locations" onRetry={refreshData}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Device Performance */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Device Performance
                </h3>
                <div className="space-y-4">
                  {data.devices.map((device, index) => (
                    <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {device.type === 'Mobile' && <Smartphone className="w-5 h-5 text-blue-500" />}
                          {device.type === 'Desktop' && <Monitor className="w-5 h-5 text-blue-500" />}
                          {device.type === 'Tablet' && <Tablet className="w-5 h-5 text-blue-500" />}
                          <span className="font-medium text-gray-900 dark:text-white">
                            {device.type}
                          </span>
                        </div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {formatPercentage(device.ctr)} CTR
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Impressions</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {formatNumber(device.impressions)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Conversions</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {device.conversions}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">Clicks</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {formatNumber(device.clicks)}
                          </div>
                        </div>
                        <div>
                          <div className="text-gray-600 dark:text-gray-400">CPC</div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {formatCurrency(device.cpc)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Geographic Performance */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Top Performing Locations
                </h3>
                <div className="space-y-3">
                  {data.locations.map((location, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex items-center gap-3">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        <span className="font-medium text-gray-900 dark:text-white">
                          {location.location}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {location.conversions} conversions
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          {location.performance}x performance
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}

          {/* Conversion Path Tab */}
          {activeTab === 'conversion' && (
            <SectionErrorBoundary sectionName="Conversion Path" onRetry={refreshData}>
              <div className="space-y-6">
                {/* Conversion Funnel */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Conversion Funnel
                </h3>
                <div className="space-y-4">
                  {data.conversion.funnel.map((stage, index) => (
                    <div key={index} className="flex items-center gap-4">
                      <div className="w-24 text-sm font-medium text-gray-900 dark:text-white">
                        {stage.stage}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                            {formatNumber(stage.visitors)} users
                          </span>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">
                            {formatPercentage(stage.conversion_rate)}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${stage.conversion_rate}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Conversion Attribution */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-effect rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                    Attribution by Channel
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={data.conversion.attribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ channel, conversions }) => `${channel}: ${conversions}`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="conversions"
                        >
                          {data.conversion.attribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="glass-effect rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                    Top Conversion Paths
                  </h3>
                  <div className="space-y-3">
                    {data.conversion.path.map((path, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">
                            {path.path}
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {path.conversions} conversions
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-gray-900 dark:text-white">
                            {formatCurrency(path.value)}
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Total value
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}

          {/* Attribution Tab */}
          {activeTab === 'attribution' && (
            <SectionErrorBoundary sectionName="Attribution Analysis" onRetry={refreshData}>
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="font-semibold text-gray-900 dark:text-white text-lg mb-6">
                  Attribution Model Comparison
                </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-white">
                        Touchpoint
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-white">
                        First Touch
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-white">
                        Last Touch
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-white">
                        Linear
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-900 dark:text-white">
                        Time Decay
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.attribution.map((item, index) => (
                      <tr key={index} className="border-b border-gray-100 dark:border-gray-700">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                          {item.touchpoint}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {item.first_touch}%
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {item.last_touch}%
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {item.linear}%
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                          {item.time_decay}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800 rounded-lg">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-800 dark:text-blue-400 mb-2">
                      Attribution Insights
                    </h4>
                    <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                      <li>• Facebook Ads shows stronger last-touch attribution, indicating good conversion assist</li>
                      <li>• Google Ads performs well in first-touch, suggesting effective awareness generation</li>
                      <li>• Consider rebalancing budget based on linear attribution model for more balanced view</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
            </SectionErrorBoundary>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Export Modal */}
      <AnimatePresence>
        {showExportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
            onClick={() => setShowExportModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-800 border border-gray-700 rounded-xl p-6 w-full max-w-md mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Export Campaign Report</h3>
                <button
                  onClick={() => setShowExportModal(false)}
                  className="p-1 text-gray-400 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Format Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Export Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {exportFormats.map((format) => (
                    <button
                      key={format.id}
                      onClick={() => setExportFormat(format.id)}
                      className={`p-3 rounded-lg border transition-all ${
                        exportFormat === format.id
                          ? 'border-purple-500 bg-purple-900/30 text-white'
                          : 'border-gray-600 bg-gray-700/50 text-gray-300 hover:border-gray-500'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <format.icon className="w-4 h-4" />
                        <span className="font-medium">{format.label}</span>
                      </div>
                      <p className="text-xs text-gray-400">{format.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Options */}
              <div className="mb-6 space-y-3">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Include in Report
                </label>
                <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={includeCreatives}
                    onChange={(e) => setIncludeCreatives(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500 focus:ring-offset-gray-800"
                  />
                  <div>
                    <span className="text-white">Creative Performance</span>
                    <p className="text-xs text-gray-400">Include ad creative metrics and details</p>
                  </div>
                </label>
                <label className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700 transition-colors">
                  <input
                    type="checkbox"
                    checked={includeTargeting}
                    onChange={(e) => setIncludeTargeting(e.target.checked)}
                    className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500 focus:ring-offset-gray-800"
                  />
                  <div>
                    <span className="text-white">Targeting Details</span>
                    <p className="text-xs text-gray-400">Include audience and location targeting</p>
                  </div>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExport}
                  disabled={isExporting}
                  className="flex-1 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isExporting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Export {exportFormat.toUpperCase()}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CampaignAnalytics;