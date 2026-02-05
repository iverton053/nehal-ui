/**
 * Cost Breakdown Panel
 *
 * Shows cost distribution by feature/service with trends and top consumers.
 * Helps agencies identify which services consume the most resources.
 *
 * Created: January 2026
 */

import React, { useEffect } from 'react';
import {
  PieChart,
  TrendingUp,
  TrendingDown,
  Minus,
  Cpu,
  Mail,
  HardDrive,
  Workflow,
  Search,
  UserPlus,
  MoreHorizontal,
} from 'lucide-react';
import useProfitabilityStore from '../../stores/profitabilityStore';
import {
  formatCurrency,
  formatPercentage,
  CostTrend,
  FeatureCostAnalysis,
} from '../../types/profitability';

interface Props {
  compact?: boolean;
}

const CostBreakdownPanel: React.FC<Props> = ({ compact = false }) => {
  const {
    summary,
    featureCosts,
    loading,
    fetchFeatureCosts,
  } = useProfitabilityStore();

  useEffect(() => {
    if (!featureCosts) {
      fetchFeatureCosts();
    }
  }, []);

  // Get category icon
  const getCategoryIcon = (category: string) => {
    const categoryLower = category.toLowerCase();
    if (categoryLower.includes('ai') || categoryLower.includes('content')) return Cpu;
    if (categoryLower.includes('email')) return Mail;
    if (categoryLower.includes('storage')) return HardDrive;
    if (categoryLower.includes('automation') || categoryLower.includes('workflow')) return Workflow;
    if (categoryLower.includes('seo')) return Search;
    if (categoryLower.includes('lead') || categoryLower.includes('enrichment')) return UserPlus;
    return MoreHorizontal;
  };

  // Get category color
  const getCategoryColor = (index: number) => {
    const colors = [
      'bg-blue-500',
      'bg-purple-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-red-500',
      'bg-pink-500',
      'bg-indigo-500',
    ];
    return colors[index % colors.length];
  };

  // Render trend indicator
  const renderTrend = (trend: CostTrend, change?: number) => {
    if (trend === 'up') {
      return (
        <span className="flex items-center text-red-400 text-xs">
          <TrendingUp size={12} className="mr-1" />
          {change !== undefined && `+${formatPercentage(Math.abs(change))}`}
        </span>
      );
    }
    if (trend === 'down') {
      return (
        <span className="flex items-center text-green-400 text-xs">
          <TrendingDown size={12} className="mr-1" />
          {change !== undefined && formatPercentage(Math.abs(change))}
        </span>
      );
    }
    return (
      <span className="flex items-center text-gray-400 text-xs">
        <Minus size={12} className="mr-1" />
        Stable
      </span>
    );
  };

  if (loading.summary && loading.features) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-6 animate-pulse">
        <div className="h-6 bg-dark-hover rounded w-1/3 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-12 bg-dark-hover rounded" />
          ))}
        </div>
      </div>
    );
  }

  // Use summary cost breakdown for compact view
  const costBreakdown = summary?.costBreakdown || [];
  const totalCost = costBreakdown.reduce((sum, cat) => sum + cat.amount, 0);

  if (compact) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white flex items-center">
            <PieChart className="mr-2 text-purple-400" size={20} />
            Cost Distribution
          </h3>
          <span className="text-sm text-gray-500">
            Total: {formatCurrency(totalCost)}
          </span>
        </div>

        {/* Horizontal Bar Chart */}
        <div className="mb-4">
          <div className="flex h-3 rounded-full overflow-hidden bg-dark-hover">
            {costBreakdown.map((category, idx) => (
              <div
                key={category.category}
                className={`${getCategoryColor(idx)} transition-all`}
                style={{ width: `${category.percentage}%` }}
                title={`${category.category}: ${formatPercentage(category.percentage)}`}
              />
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 gap-3">
          {costBreakdown.slice(0, 6).map((category, idx) => {
            const Icon = getCategoryIcon(category.category);
            return (
              <div key={category.category} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${getCategoryColor(idx)}`} />
                  <span className="text-sm text-gray-300">{category.category}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-white font-medium">
                    {formatCurrency(category.amount)}
                  </span>
                  {renderTrend(category.trend)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Full view with feature breakdown
  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <div className="bg-dark-card rounded-xl border border-dark-border p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Cost Distribution by Category</h3>
            <p className="text-sm text-gray-500">
              Based on actual API usage and estimated platform costs
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-white">{formatCurrency(totalCost)}</p>
            <p className="text-xs text-gray-500">Total Costs</p>
          </div>
        </div>

        {/* Large Bar Chart */}
        <div className="mb-6">
          <div className="flex h-6 rounded-lg overflow-hidden bg-dark-hover">
            {costBreakdown.map((category, idx) => (
              <div
                key={category.category}
                className={`${getCategoryColor(idx)} transition-all relative group`}
                style={{ width: `${Math.max(category.percentage, 2)}%` }}
              >
                {/* Tooltip */}
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                  <div className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 shadow-lg whitespace-nowrap">
                    <p className="text-white font-medium">{category.category}</p>
                    <p className="text-gray-400 text-sm">
                      {formatCurrency(category.amount)} ({formatPercentage(category.percentage)})
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Details Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {costBreakdown.map((category, idx) => {
            const Icon = getCategoryIcon(category.category);
            return (
              <div
                key={category.category}
                className="bg-dark-hover/50 rounded-lg p-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-2 rounded-lg ${getCategoryColor(idx)}/20`}>
                    <Icon size={16} className="text-white" />
                  </div>
                  <span className="text-sm text-gray-300 font-medium">{category.category}</span>
                </div>
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xl font-bold text-white">
                      {formatCurrency(category.amount)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatPercentage(category.percentage)} of total
                    </p>
                  </div>
                  {renderTrend(category.trend)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature-Level Breakdown */}
      {featureCosts && featureCosts.features.length > 0 && (
        <div className="bg-dark-card rounded-xl border border-dark-border">
          <div className="p-6 border-b border-dark-border">
            <h3 className="text-lg font-semibold text-white">Feature-Level Cost Analysis</h3>
            <p className="text-sm text-gray-500">
              Detailed breakdown by specific operations and features
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-dark-border">
                  <th className="text-left p-4 text-gray-400 text-sm font-medium">Feature</th>
                  <th className="text-right p-4 text-gray-400 text-sm font-medium">Total Cost</th>
                  <th className="text-right p-4 text-gray-400 text-sm font-medium">Usage</th>
                  <th className="text-right p-4 text-gray-400 text-sm font-medium">Avg Cost/Use</th>
                  <th className="text-center p-4 text-gray-400 text-sm font-medium">Trend</th>
                  <th className="text-left p-4 text-gray-400 text-sm font-medium">Top Consumer</th>
                </tr>
              </thead>
              <tbody>
                {featureCosts.features.map((feature) => (
                  <tr
                    key={feature.feature}
                    className="border-b border-dark-border hover:bg-dark-hover/30 transition-colors"
                  >
                    <td className="p-4">
                      <p className="text-white font-medium">{feature.displayName}</p>
                      <p className="text-xs text-gray-500">{feature.feature}</p>
                    </td>
                    <td className="p-4 text-right">
                      <p className="text-white font-medium">{formatCurrency(feature.totalCost)}</p>
                    </td>
                    <td className="p-4 text-right">
                      <p className="text-gray-300">{feature.usageCount.toLocaleString()}</p>
                    </td>
                    <td className="p-4 text-right">
                      <p className="text-gray-300">{formatCurrency(feature.avgCostPerUse)}</p>
                    </td>
                    <td className="p-4 text-center">
                      {renderTrend(feature.trend.direction, feature.trend.change)}
                    </td>
                    <td className="p-4">
                      {feature.topClients[0] ? (
                        <div>
                          <p className="text-white text-sm">{feature.topClients[0].clientName}</p>
                          <p className="text-xs text-gray-500">
                            {formatCurrency(feature.topClients[0].cost)}
                          </p>
                        </div>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Footer */}
          <div className="p-4 bg-dark-hover/30 border-t border-dark-border">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Total Feature Costs</span>
              <div className="text-right">
                <span className="text-xl font-bold text-white">
                  {formatCurrency(featureCosts.totals.cost)}
                </span>
                <span className="text-gray-500 text-sm ml-2">
                  ({featureCosts.totals.usage.toLocaleString()} operations)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CostBreakdownPanel;
