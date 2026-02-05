/**
 * Profitability Dashboard
 *
 * Main dashboard view for agency profitability intelligence.
 * Shows overview metrics, client rankings, cost breakdown, and alerts.
 * All data is auto-derived from usage and payment data.
 *
 * Design Philosophy:
 * - Show signals and trends, not raw accounting numbers
 * - Prefer warnings over data dumps
 * - Agency owners should glance and know where to focus
 *
 * Created: January 2026
 */

import React, { useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  DollarSign,
  Users,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  PieChart,
  RefreshCw,
  Calendar,
  Filter,
} from 'lucide-react';
import useProfitabilityStore, {
  selectOverallMargin,
  selectMarginTrend,
} from '../../stores/profitabilityStore';
import { useTabState } from '../../hooks/useSectionState';
import {
  formatCurrency,
  formatPercentage,
  getStatusColor,
  getStatusBgColor,
  getStatusLabel,
  getSeverityColor,
  ProfitabilityStatus,
  TrendDirection,
} from '../../types/profitability';
import ClientProfitabilityTable from './ClientProfitabilityTable';
import CostBreakdownPanel from './CostBreakdownPanel';
import ProfitabilityAlerts from './ProfitabilityAlerts';
import ProfitabilityTrendChart from './ProfitabilityTrendChart';

const ProfitabilityDashboard: React.FC = () => {
  const {
    summary,
    insights,
    loading,
    error,
    filters,
    fetchSummary,
    fetchClients,
    fetchFeatureCosts,
    fetchTrends,
    fetchAlerts,
    fetchInsights,
    setPeriod,
    refreshAll,
    clearError,
  } = useProfitabilityStore();

  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'overview' | 'clients' | 'costs' | 'trends'>('profitability-dashboard', 'overview');

  // Fetch data on mount
  useEffect(() => {
    fetchSummary();
    fetchClients();
    fetchFeatureCosts();
    fetchTrends();
    fetchAlerts();
    fetchInsights();
  }, []);

  const isLoading = loading.summary || loading.insights;

  // Period selector options
  const periodOptions = [
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'quarter', label: 'This Quarter' },
    { value: 'year', label: 'This Year' },
  ] as const;

  // Render trend indicator
  const renderTrendIndicator = (trend: TrendDirection | string, value?: number) => {
    const isPositive = trend === 'improving' || (typeof value === 'number' && value > 0);
    const isNegative = trend === 'declining' || (typeof value === 'number' && value < 0);

    if (isPositive) {
      return (
        <span className="flex items-center text-green-400 text-sm">
          <TrendingUp size={14} className="mr-1" />
          {value !== undefined && formatPercentage(Math.abs(value), false)}
        </span>
      );
    }
    if (isNegative) {
      return (
        <span className="flex items-center text-red-400 text-sm">
          <TrendingDown size={14} className="mr-1" />
          {value !== undefined && formatPercentage(Math.abs(value), false)}
        </span>
      );
    }
    return (
      <span className="flex items-center text-gray-400 text-sm">
        <Minus size={14} className="mr-1" />
        Stable
      </span>
    );
  };

  // Render margin status badge
  const renderMarginBadge = (margin: number, status: ProfitabilityStatus) => {
    return (
      <span
        className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusBgColor(status)} ${getStatusColor(status)}`}
      >
        {getStatusLabel(status)}
      </span>
    );
  };

  if (error) {
    return (
      <div className="bg-dark-card rounded-xl p-6 border border-dark-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center text-red-400">
            <AlertTriangle className="mr-2" />
            <span>Error loading profitability data: {error}</span>
          </div>
          <button
            onClick={() => {
              clearError();
              refreshAll();
            }}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Profitability Intelligence</h1>
          <p className="text-gray-400 mt-1">
            Auto-derived insights from your agency's usage and revenue data
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Period Selector */}
          <select
            value={filters.period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 text-white text-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            {periodOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* Refresh Button */}
          <button
            onClick={refreshAll}
            disabled={isLoading}
            className="p-2 bg-dark-card border border-dark-border rounded-lg text-gray-400 hover:text-white hover:border-primary-500 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall Margin */}
        <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Overall Margin</span>
            <div className={`p-2 rounded-lg ${
              (insights?.overallMargin ?? 0) >= 30
                ? 'bg-green-500/20'
                : (insights?.overallMargin ?? 0) >= 15
                ? 'bg-yellow-500/20'
                : 'bg-red-500/20'
            }`}>
              <BarChart3 size={18} className={
                (insights?.overallMargin ?? 0) >= 30
                  ? 'text-green-400'
                  : (insights?.overallMargin ?? 0) >= 15
                  ? 'text-yellow-400'
                  : 'text-red-400'
              } />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold text-white">
                {isLoading ? '...' : formatPercentage(insights?.overallMargin ?? 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Agency-wide</p>
            </div>
            {!isLoading && insights && renderTrendIndicator(insights.trend, insights.marginChange)}
          </div>
        </div>

        {/* Total Profit */}
        <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Net Profit</span>
            <div className={`p-2 rounded-lg ${
              (insights?.profit ?? 0) >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'
            }`}>
              <DollarSign size={18} className={
                (insights?.profit ?? 0) >= 0 ? 'text-green-400' : 'text-red-400'
              } />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold text-white">
                {isLoading ? '...' : formatCurrency(insights?.profit ?? 0)}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Revenue: {formatCurrency(insights?.totalRevenue ?? 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Profitable Clients */}
        <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Profitable Clients</span>
            <div className="p-2 rounded-lg bg-green-500/20">
              <Users size={18} className="text-green-400" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold text-white">
                {isLoading ? '...' : `${insights?.profitableClients ?? 0}/${insights?.totalClients ?? 0}`}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {insights?.clientsAtRisk ?? 0} at risk
              </p>
            </div>
            {(insights?.clientsAtRisk ?? 0) > 0 && (
              <span className="text-red-400 text-sm flex items-center">
                <AlertTriangle size={14} className="mr-1" />
                {insights?.clientsAtRisk} need attention
              </span>
            )}
          </div>
        </div>

        {/* Active Alerts */}
        <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
          <div className="flex items-center justify-between mb-3">
            <span className="text-gray-400 text-sm">Active Alerts</span>
            <div className={`p-2 rounded-lg ${
              (insights?.alertCount ?? 0) > 0 ? 'bg-orange-500/20' : 'bg-gray-500/20'
            }`}>
              <AlertTriangle size={18} className={
                (insights?.alertCount ?? 0) > 0 ? 'text-orange-400' : 'text-gray-400'
              } />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-2xl font-bold text-white">
                {isLoading ? '...' : insights?.alertCount ?? 0}
              </p>
              <p className="text-xs text-gray-500 mt-1">Require attention</p>
            </div>
            {insights?.topConcern && (
              <span className={`text-sm ${getStatusColor(insights.topConcern.status)}`}>
                Top: {insights.topConcern.clientName}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 bg-dark-card rounded-lg p-1 border border-dark-border w-fit">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart3 },
          { id: 'clients', label: 'Client Rankings', icon: Users },
          { id: 'costs', label: 'Cost Breakdown', icon: PieChart },
          { id: 'trends', label: 'Trends', icon: TrendingUp },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-dark-hover'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="space-y-6">
        {activeTab === 'overview' && (
          <>
            {/* Alerts Section */}
            <ProfitabilityAlerts maxItems={5} showViewAll />

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Profitable Clients */}
              <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                  <TrendingUp className="mr-2 text-green-400" size={20} />
                  Top Performers
                </h3>
                {isLoading ? (
                  <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-dark-hover rounded-lg" />
                    ))}
                  </div>
                ) : summary?.topProfitable.length ? (
                  <div className="space-y-3">
                    {summary.topProfitable.slice(0, 5).map((client, idx) => (
                      <div
                        key={client.clientId}
                        className="flex items-center justify-between p-3 bg-dark-hover/50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center text-xs font-bold">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-white font-medium">{client.companyName || client.clientName}</p>
                            <p className="text-xs text-gray-500">
                              Margin: {formatPercentage(client.margin)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-green-400 font-medium">
                            {formatCurrency(client.profit)}
                          </p>
                          <p className="text-xs text-gray-500">profit</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No profitable clients yet</p>
                )}
              </div>

              {/* Clients Needing Attention */}
              <div className="bg-dark-card rounded-xl p-5 border border-dark-border">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                  <AlertTriangle className="mr-2 text-orange-400" size={20} />
                  Needs Attention
                </h3>
                {isLoading ? (
                  <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-12 bg-dark-hover rounded-lg" />
                    ))}
                  </div>
                ) : summary?.needsAttention.length ? (
                  <div className="space-y-3">
                    {summary.needsAttention.slice(0, 5).map((client) => (
                      <div
                        key={client.clientId}
                        className="flex items-center justify-between p-3 bg-dark-hover/50 rounded-lg border-l-2 border-orange-400"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-2 h-2 rounded-full ${
                              client.profitabilityStatus === 'loss'
                                ? 'bg-red-400'
                                : client.profitabilityStatus === 'critical'
                                ? 'bg-orange-400'
                                : 'bg-yellow-400'
                            }`}
                          />
                          <div>
                            <p className="text-white font-medium">{client.companyName || client.clientName}</p>
                            <p className="text-xs text-gray-500">
                              {client.profitabilityStatus === 'loss'
                                ? 'Operating at loss'
                                : client.profitabilityStatus === 'critical'
                                ? 'Critical margin'
                                : 'Low margin'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-medium ${getStatusColor(client.profitabilityStatus)}`}>
                            {formatPercentage(client.margin)}
                          </p>
                          <p className="text-xs text-gray-500">margin</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-green-400 text-center py-8">
                    All clients are performing well
                  </p>
                )}
              </div>
            </div>

            {/* Cost Overview */}
            <CostBreakdownPanel compact />
          </>
        )}

        {activeTab === 'clients' && <ClientProfitabilityTable />}

        {activeTab === 'costs' && <CostBreakdownPanel />}

        {activeTab === 'trends' && <ProfitabilityTrendChart />}
      </div>
    </div>
  );
};

export default ProfitabilityDashboard;
