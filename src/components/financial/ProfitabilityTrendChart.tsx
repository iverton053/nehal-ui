/**
 * Profitability Trend Chart
 *
 * Shows profitability trends over time with revenue, costs, and margin.
 * Simple visualization without external charting libraries.
 *
 * Created: January 2026
 */

import React, { useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
} from 'lucide-react';
import useProfitabilityStore from '../../stores/profitabilityStore';
import {
  formatCurrency,
  formatPercentage,
  MonthlyProfitabilityTrend,
} from '../../types/profitability';

const ProfitabilityTrendChart: React.FC = () => {
  const { trends, loading, fetchTrends } = useProfitabilityStore();

  useEffect(() => {
    if (!trends) {
      fetchTrends(6);
    }
  }, []);

  // Calculate chart scaling
  const chartData = useMemo(() => {
    if (!trends?.monthly.length) return null;

    const maxValue = Math.max(
      ...trends.monthly.map((m) => Math.max(m.revenue, m.costs))
    );
    const minMargin = Math.min(...trends.monthly.map((m) => m.margin));
    const maxMargin = Math.max(...trends.monthly.map((m) => m.margin));

    return {
      maxValue,
      minMargin,
      maxMargin,
      months: trends.monthly,
    };
  }, [trends]);

  // Render trend direction indicator
  const renderTrendDirection = () => {
    if (!trends?.summary) return null;

    const { direction, averageMargin } = trends.summary;

    if (direction === 'improving') {
      return (
        <div className="flex items-center gap-2 text-green-400">
          <TrendingUp size={20} />
          <span>Improving</span>
        </div>
      );
    }
    if (direction === 'declining') {
      return (
        <div className="flex items-center gap-2 text-red-400">
          <TrendingDown size={20} />
          <span>Declining</span>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-2 text-gray-400">
        <Minus size={20} />
        <span>Stable</span>
      </div>
    );
  };

  if (loading.trends) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-6 animate-pulse">
        <div className="h-6 bg-dark-hover rounded w-1/3 mb-6" />
        <div className="h-64 bg-dark-hover rounded" />
      </div>
    );
  }

  if (!chartData) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-6">
        <div className="flex items-center justify-center h-64 text-gray-500">
          No trend data available
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <div className="bg-dark-card rounded-xl border border-dark-border p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Profitability Trends</h3>
            <p className="text-sm text-gray-500">
              Last {chartData.months.length} months performance
            </p>
          </div>
          {renderTrendDirection()}
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-dark-hover/50 rounded-lg p-4">
            <p className="text-gray-500 text-sm mb-1">Total Revenue</p>
            <p className="text-xl font-bold text-white">
              {formatCurrency(trends?.summary.totalRevenue || 0)}
            </p>
          </div>
          <div className="bg-dark-hover/50 rounded-lg p-4">
            <p className="text-gray-500 text-sm mb-1">Total Costs</p>
            <p className="text-xl font-bold text-white">
              {formatCurrency(trends?.summary.totalCosts || 0)}
            </p>
          </div>
          <div className="bg-dark-hover/50 rounded-lg p-4">
            <p className="text-gray-500 text-sm mb-1">Net Profit</p>
            <p className={`text-xl font-bold ${
              (trends?.summary.totalRevenue || 0) - (trends?.summary.totalCosts || 0) >= 0
                ? 'text-green-400'
                : 'text-red-400'
            }`}>
              {formatCurrency((trends?.summary.totalRevenue || 0) - (trends?.summary.totalCosts || 0))}
            </p>
          </div>
          <div className="bg-dark-hover/50 rounded-lg p-4">
            <p className="text-gray-500 text-sm mb-1">Avg. Margin</p>
            <p className="text-xl font-bold text-white">
              {formatPercentage(trends?.summary.averageMargin || 0)}
            </p>
          </div>
        </div>

        {/* Chart */}
        <div className="relative h-64">
          {/* Y-axis labels */}
          <div className="absolute left-0 top-0 bottom-8 w-16 flex flex-col justify-between text-xs text-gray-500">
            <span>{formatCurrency(chartData.maxValue)}</span>
            <span>{formatCurrency(chartData.maxValue * 0.75)}</span>
            <span>{formatCurrency(chartData.maxValue * 0.5)}</span>
            <span>{formatCurrency(chartData.maxValue * 0.25)}</span>
            <span>0</span>
          </div>

          {/* Chart Area */}
          <div className="ml-20 h-full flex items-end gap-2">
            {chartData.months.map((month, idx) => {
              const revenueHeight = chartData.maxValue > 0
                ? (month.revenue / chartData.maxValue) * 100
                : 0;
              const costHeight = chartData.maxValue > 0
                ? (month.costs / chartData.maxValue) * 100
                : 0;

              return (
                <div
                  key={month.month}
                  className="flex-1 flex flex-col items-center group"
                >
                  {/* Bars Container */}
                  <div className="relative w-full h-[calc(100%-2rem)] flex items-end justify-center gap-1">
                    {/* Revenue Bar */}
                    <div
                      className="w-4 bg-green-500 rounded-t transition-all group-hover:bg-green-400"
                      style={{ height: `${revenueHeight}%` }}
                      title={`Revenue: ${formatCurrency(month.revenue)}`}
                    />
                    {/* Costs Bar */}
                    <div
                      className="w-4 bg-red-500 rounded-t transition-all group-hover:bg-red-400"
                      style={{ height: `${costHeight}%` }}
                      title={`Costs: ${formatCurrency(month.costs)}`}
                    />

                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      <div className="bg-dark-card border border-dark-border rounded-lg px-3 py-2 shadow-lg whitespace-nowrap">
                        <p className="text-white font-medium mb-1">{month.month}</p>
                        <div className="space-y-1 text-xs">
                          <p className="text-green-400">Revenue: {formatCurrency(month.revenue)}</p>
                          <p className="text-red-400">Costs: {formatCurrency(month.costs)}</p>
                          <p className={month.profit >= 0 ? 'text-green-400' : 'text-red-400'}>
                            Profit: {formatCurrency(month.profit)}
                          </p>
                          <p className="text-gray-400">Margin: {formatPercentage(month.margin)}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Month Label */}
                  <span className="text-xs text-gray-500 mt-2 whitespace-nowrap">
                    {month.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500" />
            <span className="text-sm text-gray-400">Revenue</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-red-500" />
            <span className="text-sm text-gray-400">Costs</span>
          </div>
        </div>
      </div>

      {/* Monthly Details Table */}
      <div className="bg-dark-card rounded-xl border border-dark-border overflow-hidden">
        <div className="p-4 border-b border-dark-border">
          <h4 className="text-white font-medium">Monthly Breakdown</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dark-border">
                <th className="text-left p-4 text-gray-400 text-sm font-medium">Month</th>
                <th className="text-right p-4 text-gray-400 text-sm font-medium">Revenue</th>
                <th className="text-right p-4 text-gray-400 text-sm font-medium">Costs</th>
                <th className="text-right p-4 text-gray-400 text-sm font-medium">Profit</th>
                <th className="text-right p-4 text-gray-400 text-sm font-medium">Margin</th>
              </tr>
            </thead>
            <tbody>
              {chartData.months.map((month) => (
                <tr key={month.month} className="border-b border-dark-border hover:bg-dark-hover/30">
                  <td className="p-4">
                    <span className="text-white">{month.month}</span>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-green-400">{formatCurrency(month.revenue)}</span>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-red-400">{formatCurrency(month.costs)}</span>
                  </td>
                  <td className="p-4 text-right">
                    <span className={month.profit >= 0 ? 'text-green-400' : 'text-red-400'}>
                      {formatCurrency(month.profit)}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <span className={`px-2 py-1 rounded text-xs ${
                      month.margin >= 30
                        ? 'bg-green-500/20 text-green-400'
                        : month.margin >= 15
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : month.margin >= 0
                        ? 'bg-orange-500/20 text-orange-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}>
                      {formatPercentage(month.margin)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ProfitabilityTrendChart;
