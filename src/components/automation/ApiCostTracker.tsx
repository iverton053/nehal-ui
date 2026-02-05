import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BarChart3,
  Calendar,
  Settings,
  Download,
  Filter,
  Zap,
  Clock,
  Target,
  CheckCircle,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  Minimize2,
  Maximize2,
  RefreshCw,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { apiClient } from '../../services/api';

interface ApiService {
  id: string;
  name: string;
  category: 'email' | 'crm' | 'social' | 'ads' | 'financial' | 'communication' | 'analytics';
  icon: React.ComponentType<any>;
  costStructure: 'per_request' | 'monthly_quota' | 'tiered_usage' | 'pay_as_you_go';
  pricing: {
    free_tier?: number;
    cost_per_request?: number;
    monthly_base?: number;
    tiers?: { limit: number; cost: number }[];
  };
  currentUsage: number;
  monthlyLimit: number;
  costThisMonth: number;
  projectedMonthlyCost: number;
  lastUpdated: string;
  status: 'healthy' | 'warning' | 'critical';
  optimization_suggestions: string[];
}

interface CostOptimizationAlert {
  id: string;
  service: string;
  type: 'cost_spike' | 'approaching_limit' | 'inefficient_usage' | 'optimization_opportunity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  impact: number;
  recommendation: string;
  createdAt: string;
}

interface ApiCostTrackerProps {
  timeRange: '24h' | '7d' | '30d' | '90d';
  onTimeRangeChange: (range: '24h' | '7d' | '30d' | '90d') => void;
}

// Service icon component based on service type
const getServiceIcon = (serviceId: string, category: string) => {
  const iconMap: Record<string, { bg: string; label: string }> = {
    sendgrid: { bg: 'bg-blue-600', label: 'SG' },
    hubspot: { bg: 'bg-orange-500', label: 'HS' },
    google_ads: { bg: 'bg-green-500', label: 'GA' },
    facebook_ads: { bg: 'bg-blue-600', label: 'FB' },
    slack: { bg: 'bg-purple-500', label: 'SL' },
    stripe: { bg: 'bg-indigo-500', label: 'ST' },
    mailchimp: { bg: 'bg-yellow-500', label: 'MC' },
    twilio: { bg: 'bg-red-500', label: 'TW' },
  };

  const categoryDefaults: Record<string, { bg: string; label: string }> = {
    email: { bg: 'bg-blue-600', label: 'EM' },
    crm: { bg: 'bg-orange-500', label: 'CR' },
    ads: { bg: 'bg-green-500', label: 'AD' },
    social: { bg: 'bg-pink-500', label: 'SO' },
    financial: { bg: 'bg-indigo-500', label: 'FI' },
    communication: { bg: 'bg-purple-500', label: 'CO' },
    analytics: { bg: 'bg-cyan-500', label: 'AN' },
  };

  const config = iconMap[serviceId] || categoryDefaults[category] || { bg: 'bg-gray-500', label: '?' };

  return ({ className }: { className: string }) => (
    <div className={`${className} ${config.bg} rounded flex items-center justify-center text-white font-bold text-xs`}>
      {config.label}
    </div>
  );
};

const ApiCostTracker: React.FC<ApiCostTrackerProps> = ({ timeRange, onTimeRangeChange }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [alertFilter, setAlertFilter] = useState<string>('all');
  const [expandedService, setExpandedService] = useState<string | null>(null);
  const [apiServices, setApiServices] = useState<ApiService[]>([]);
  const [costAlerts, setCostAlerts] = useState<CostOptimizationAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch API cost data from backend
  const fetchApiCostData = useCallback(async () => {
    try {
      setRefreshing(true);
      setError(null);

      const [servicesResponse, alertsResponse] = await Promise.all([
        apiClient.get(`/api/api-costs/services?timeRange=${timeRange}`),
        apiClient.get(`/api/api-costs/cost-alerts?timeRange=${timeRange}`)
      ]);

      // Transform services data and add icon component
      const servicesWithIcons = (servicesResponse.data.services || []).map((service: Omit<ApiService, 'icon'>) => ({
        ...service,
        icon: getServiceIcon(service.id, service.category)
      }));

      setApiServices(servicesWithIcons);
      setCostAlerts(alertsResponse.data.alerts || []);
    } catch (err: any) {
      console.error('Failed to fetch API cost data:', err);
      // If API fails, show empty state instead of error for better UX
      if (err.response?.status === 404) {
        setApiServices([]);
        setCostAlerts([]);
      } else {
        setError('Failed to load API cost data. Please try again.');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchApiCostData();
  }, [fetchApiCostData]);

  const handleRefresh = () => {
    fetchApiCostData();
  };

  const categories = useMemo(() => {
    const cats = Array.from(new Set(apiServices.map(service => service.category)));
    return ['all', ...cats];
  }, [apiServices]);

  const filteredServices = useMemo(() => {
    return apiServices.filter(service =>
      selectedCategory === 'all' || service.category === selectedCategory
    );
  }, [selectedCategory, apiServices]);

  const filteredAlerts = useMemo(() => {
    return costAlerts.filter(alert =>
      alertFilter === 'all' || alert.severity === alertFilter
    );
  }, [alertFilter, costAlerts]);

  const totalCostThisMonth = useMemo(() => {
    return filteredServices.reduce((sum, service) => sum + service.costThisMonth, 0);
  }, [filteredServices]);

  const projectedTotalCost = useMemo(() => {
    return filteredServices.reduce((sum, service) => sum + service.projectedMonthlyCost, 0);
  }, [filteredServices]);

  const costTrend = useMemo(() => {
    if (totalCostThisMonth === 0) return { change: 0, isPositive: false };
    const change = ((projectedTotalCost - totalCostThisMonth) / totalCostThisMonth) * 100;
    return { change, isPositive: change > 0 };
  }, [totalCostThisMonth, projectedTotalCost]);

  // Calculate potential savings from optimization suggestions
  const potentialSavings = useMemo(() => {
    return costAlerts
      .filter(alert => alert.type === 'optimization_opportunity' && alert.impact < 0)
      .reduce((sum, alert) => sum + Math.abs(alert.impact), 0);
  }, [costAlerts]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy': return CheckCircle;
      case 'warning': return AlertTriangle;
      case 'critical': return XCircle;
      default: return Clock;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-blue-100 dark:bg-blue-900 text-blue-300 dark:text-blue-200';
      case 'medium': return 'bg-yellow-900/50 dark:bg-yellow-900 text-yellow-300 dark:text-yellow-200';
      case 'high': return 'bg-orange-100 dark:bg-orange-900 text-orange-800 dark:text-orange-200';
      case 'critical': return 'bg-red-900/50 dark:bg-red-900 text-red-300 dark:text-red-200';
      default: return 'bg-gray-800/50 dark:bg-gray-700 text-gray-300 dark:text-gray-200';
    }
  };

  const formatCurrency = (amount: number) => `$${amount.toFixed(2)}`;
  
  const formatUsagePercent = (current: number, limit: number) => 
    Math.round((current / limit) * 100);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">
            API Cost Optimization
          </h2>
          <p className="text-gray-400">
            Track and optimize API costs across all automation platforms with real-time monitoring.
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <select
            value={timeRange}
            onChange={(e) => onTimeRangeChange(e.target.value as any)}
            className="px-3 py-2 border border-gray-600 bg-gray-700 text-white rounded-md focus:ring-2 focus:ring-blue-500"
          >
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-md transition-colors flex items-center space-x-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <Loader2 className="w-10 h-10 text-blue-500 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading API cost data...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-900/20 border border-red-800 rounded-lg p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-4" />
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={handleRefresh}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-md transition-colors"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Main Content - Only show when not loading and no error */}
      {!loading && !error && (
        <>
      {/* Cost Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 dark:text-gray-400 mb-1">Current Month</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(totalCostThisMonth)}
              </p>
            </div>
            <div className="p-3 bg-blue-100 dark:bg-blue-900 rounded-lg">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 dark:text-gray-400 mb-1">Projected</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {formatCurrency(projectedTotalCost)}
              </p>
              <div className={`flex items-center text-sm ${costTrend.isPositive ? 'text-red-600' : 'text-green-600'} mt-1`}>
                {costTrend.isPositive ? (
                  <ArrowUpRight className="w-4 h-4 mr-1" />
                ) : (
                  <ArrowDownRight className="w-4 h-4 mr-1" />
                )}
                <span>{Math.abs(costTrend.change).toFixed(1)}% vs current</span>
              </div>
            </div>
            <div className="p-3 bg-purple-100 dark:bg-purple-900 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 dark:text-gray-400 mb-1">Active Services</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {filteredServices.length}
              </p>
              <p className="text-sm text-green-600 mt-1">
                {filteredServices.filter(s => s.status === 'healthy').length} healthy
              </p>
            </div>
            <div className="p-3 bg-green-900/50 dark:bg-green-900 rounded-lg">
              <Zap className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gray-800 rounded-lg shadow-sm border border-gray-700 p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400 dark:text-gray-400 mb-1">Optimization Savings</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(potentialSavings)}
              </p>
              <p className="text-sm text-gray-400 dark:text-gray-400 mt-1">
                {potentialSavings > 0 ? 'Potential monthly' : 'No savings available'}
              </p>
            </div>
            <div className="p-3 bg-orange-100 dark:bg-orange-900 rounded-lg">
              <Target className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-700 dark:border-gray-700 p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 dark:text-gray-300 mb-2">
              Filter by Category
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md focus:ring-2 focus:ring-blue-500"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category.charAt(0).toUpperCase() + category.slice(1)}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 dark:text-gray-300 mb-2">
              Alert Severity
            </label>
            <select
              value={alertFilter}
              onChange={(e) => setAlertFilter(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-md focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Severities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Services List */}
        <div className="xl:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            API Services ({filteredServices.length})
          </h3>
          
          <div className="space-y-3">
            {filteredServices.length === 0 ? (
              <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
                <Zap className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-white mb-2">No API Services Connected</h4>
                <p className="text-gray-400 mb-4">
                  Connect your API services to start tracking costs and usage.
                </p>
                <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors">
                  Connect Services
                </button>
              </div>
            ) : (
            <AnimatePresence>
              {filteredServices.map((service) => {
                const ServiceIcon = service.icon;
                const StatusIcon = getStatusIcon(service.status);
                const isExpanded = expandedService === service.id;
                const usagePercent = formatUsagePercent(service.currentUsage, service.monthlyLimit);

                return (
                  <motion.div
                    key={service.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-700 dark:border-gray-700 overflow-hidden"
                  >
                    <div 
                      className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                      onClick={() => setExpandedService(isExpanded ? null : service.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <ServiceIcon className="w-8 h-8" />
                          <div>
                            <h4 className="font-medium text-gray-900 dark:text-white">
                              {service.name}
                            </h4>
                            <p className="text-sm text-gray-400 dark:text-gray-400">
                              {service.costStructure.replace(/_/g, ' ')} • {service.category}
                            </p>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {formatCurrency(service.costThisMonth)}
                            </p>
                            <p className="text-sm text-gray-400 dark:text-gray-400">
                              {usagePercent}% used
                            </p>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <StatusIcon className={`w-5 h-5 ${getStatusColor(service.status)}`} />
                            {isExpanded ? (
                              <Minimize2 className="w-4 h-4 text-gray-400" />
                            ) : (
                              <Maximize2 className="w-4 h-4 text-gray-400" />
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Usage Bar */}
                      <div className="mt-3">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              usagePercent > 80 ? 'bg-red-900/200' :
                              usagePercent > 60 ? 'bg-yellow-500' :
                              'bg-green-500'
                            }`}
                            style={{ width: `${Math.min(usagePercent, 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-400 mt-1">
                          <span>{service.currentUsage.toLocaleString()} requests</span>
                          <span>{service.monthlyLimit.toLocaleString()} limit</span>
                        </div>
                      </div>
                    </div>
                    
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-700 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-700/50"
                        >
                          <div className="grid grid-cols-2 gap-4 mb-4">
                            <div>
                              <p className="text-sm font-medium text-gray-300 dark:text-gray-300">Projected Monthly Cost</p>
                              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                                {formatCurrency(service.projectedMonthlyCost)}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-300 dark:text-gray-300">Last Updated</p>
                              <p className="text-sm text-gray-400 dark:text-gray-400">
                                {new Date(service.lastUpdated).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          
                          {service.optimization_suggestions.length > 0 && (
                            <div>
                              <p className="text-sm font-medium text-gray-300 dark:text-gray-300 mb-2">
                                Optimization Suggestions
                              </p>
                              <ul className="space-y-1">
                                {service.optimization_suggestions.map((suggestion, index) => (
                                  <li key={index} className="text-sm text-gray-400 dark:text-gray-400 flex items-start">
                                    <span className="w-1 h-1 bg-blue-900/200 rounded-full mt-2 mr-2 flex-shrink-0" />
                                    {suggestion}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            )}
          </div>
        </div>

        {/* Alerts & Optimization */}
        <div className="space-y-6">
          {/* Cost Alerts */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-700 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Cost Alerts
              </h3>
              <span className="px-2 py-1 text-xs bg-red-900/50 dark:bg-red-900 text-red-300 dark:text-red-200 rounded-full">
                {filteredAlerts.length} active
              </span>
            </div>
            
            <div className="space-y-3">
              {filteredAlerts.length === 0 ? (
                <div className="text-center py-6">
                  <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
                  <p className="text-gray-400">No active alerts</p>
                  <p className="text-sm text-gray-500">Your API costs are on track</p>
                </div>
              ) : (
                filteredAlerts.map((alert) => (
                  <div key={alert.id} className="p-3 border border-gray-700 dark:border-gray-600 rounded-lg">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(alert.severity)}`}>
                          {alert.severity}
                        </span>
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {alert.service}
                        </span>
                      </div>
                      {alert.impact !== 0 && (
                        <span className={`text-sm font-medium ${alert.impact > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {alert.impact > 0 ? '+' : ''}{formatCurrency(alert.impact)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-300 dark:text-gray-200 mb-2">
                      {alert.message}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-400">
                      {alert.recommendation}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-700 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Quick Actions
            </h3>
            
            <div className="space-y-3">
              <button className="w-full p-3 text-left border border-gray-700 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center space-x-3">
                  <Settings className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Set Budget Alerts
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-400">
                      Configure automatic alerts for cost thresholds
                    </p>
                  </div>
                </div>
              </button>
              
              <button className="w-full p-3 text-left border border-gray-700 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center space-x-3">
                  <Download className="w-5 h-5 text-green-600" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Export Cost Report
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-400">
                      Download detailed cost analysis
                    </p>
                  </div>
                </div>
              </button>
              
              <button className="w-full p-3 text-left border border-gray-700 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                <div className="flex items-center space-x-3">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      View Trends
                    </p>
                    <p className="text-sm text-gray-400 dark:text-gray-400">
                      Analyze cost patterns over time
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default ApiCostTracker;