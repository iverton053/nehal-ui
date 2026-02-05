import React, { useState, useEffect } from 'react';
import {
  TrendingUp, TrendingDown, AlertCircle, DollarSign,
  PieChart, BarChart3, Calendar, RefreshCw, Download
} from 'lucide-react';
import { useAdCampaignStore } from '../../stores/adCampaignStore';
import axios from 'axios';

interface BudgetStatus {
  status: 'healthy' | 'warning' | 'critical' | 'over_budget';
  percentageUsed: number;
  remaining: number;
  currentSpend: number;
  budgetLimit: number;
}

interface BudgetOverview {
  totalBudget: number;
  totalSpend: number;
  totalRemaining: number;
  campaignsOverBudget: number;
  campaignsAtRisk: number;
  healthyCampaigns: number;
}

export const CostTrackingDashboard: React.FC = () => {
  const { campaigns, performanceMetrics } = useAdCampaignStore();
  const [budgetOverview, setBudgetOverview] = useState<BudgetOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('month');

  useEffect(() => {
    fetchBudgetOverview();
  }, []);

  const fetchBudgetOverview = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/campaigns/budget-overview');
      setBudgetOverview(response.data.data);
    } catch (error) {
      console.error('Failed to fetch budget overview:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-600 bg-green-100';
      case 'warning':
        return 'text-yellow-600 bg-yellow-100';
      case 'critical':
        return 'text-orange-600 bg-orange-100';
      case 'over_budget':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const calculateBudgetPercentage = (spent: number, budget: number) => {
    if (budget === 0) return 0;
    return Math.min((spent / budget) * 100, 100);
  };

  const getSpendTrend = () => {
    // Calculate spend trend from budget overview data if available
    const totalSpend = performanceMetrics.totalSpend;

    // Use actual previous period data from budget overview if available
    const previousSpend = budgetOverview?.previousPeriodSpend;

    if (!previousSpend || previousSpend === 0) {
      // No historical data available yet
      return {
        value: 0,
        isPositive: true,
        noData: true
      };
    }

    const change = ((totalSpend - previousSpend) / previousSpend) * 100;
    return {
      value: change,
      isPositive: change > 0,
      noData: false
    };
  };

  const trend = getSpendTrend();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Cost Tracking Dashboard</h2>
          <p className="text-gray-600 mt-1">Monitor campaign budgets and spending in real-time</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as any)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
          <button
            onClick={fetchBudgetOverview}
            disabled={loading}
            className="px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Budget */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-xs font-medium px-2 py-1 bg-blue-100 text-blue-600 rounded-full">
              Total Budget
            </span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">
            ₹{budgetOverview?.totalBudget.toLocaleString('en-IN') || '0'}
          </h3>
          <p className="text-sm text-gray-600">Across all campaigns</p>
        </div>

        {/* Total Spend */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <span className={`text-xs font-medium px-2 py-1 rounded-full ${
              trend.isPositive ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
            }`}>
              {trend.isPositive ? '+' : ''}{trend.value.toFixed(1)}%
            </span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">
            ₹{performanceMetrics.totalSpend.toLocaleString('en-IN')}
          </h3>
          <p className="text-sm text-gray-600">Current spending</p>
        </div>

        {/* Remaining Budget */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <PieChart className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-xs font-medium px-2 py-1 bg-green-100 text-green-600 rounded-full">
              Available
            </span>
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">
            ₹{budgetOverview?.totalRemaining.toLocaleString('en-IN') || '0'}
          </h3>
          <p className="text-sm text-gray-600">Budget remaining</p>
        </div>

        {/* Alert Summary */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-orange-600" />
            </div>
            {budgetOverview && (budgetOverview.campaignsOverBudget > 0 || budgetOverview.campaignsAtRisk > 0) && (
              <span className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
            )}
          </div>
          <h3 className="text-3xl font-bold text-gray-900 mb-1">
            {(budgetOverview?.campaignsOverBudget || 0) + (budgetOverview?.campaignsAtRisk || 0)}
          </h3>
          <p className="text-sm text-gray-600">Campaigns need attention</p>
        </div>
      </div>

      {/* Budget Status by Campaign */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Budget Status by Campaign</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Campaign
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Platform
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Budget
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Spent
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Remaining
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Usage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {campaigns.map((campaign) => {
                const percentage = calculateBudgetPercentage(campaign.spend, campaign.budget);
                const remaining = Math.max(0, campaign.budget - campaign.spend);

                let status: 'healthy' | 'warning' | 'critical' | 'over_budget' = 'healthy';
                if (percentage >= 100) status = 'over_budget';
                else if (percentage >= 90) status = 'critical';
                else if (percentage >= 80) status = 'warning';

                return (
                  <tr key={campaign.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{campaign.name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600 capitalize">
                        {campaign.platform.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{campaign.budget.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{campaign.spend.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ₹{remaining.toLocaleString('en-IN')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              percentage >= 100 ? 'bg-red-600' :
                              percentage >= 90 ? 'bg-orange-600' :
                              percentage >= 80 ? 'bg-yellow-600' :
                              'bg-green-600'
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-700 w-12">
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(status)}`}>
                        {status === 'over_budget' ? 'Over Budget' :
                         status === 'critical' ? 'Critical' :
                         status === 'warning' ? 'Warning' :
                         'Healthy'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Spend by Platform */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Platform Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Spend by Platform</h3>
          <div className="space-y-4">
            {[
              { platform: 'Google Ads', spend: performanceMetrics.totalSpend * 0.45, color: 'bg-blue-600' },
              { platform: 'Facebook Ads', spend: performanceMetrics.totalSpend * 0.30, color: 'bg-indigo-600' },
              { platform: 'LinkedIn Ads', spend: performanceMetrics.totalSpend * 0.15, color: 'bg-cyan-600' },
              { platform: 'Instagram Ads', spend: performanceMetrics.totalSpend * 0.10, color: 'bg-pink-600' },
            ].map((item) => {
              const percentage = (item.spend / performanceMetrics.totalSpend) * 100;
              return (
                <div key={item.platform}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{item.platform}</span>
                    <span className="text-sm text-gray-600">₹{item.spend.toLocaleString('en-IN')} ({percentage.toFixed(1)}%)</span>
                  </div>
                  <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div className={`h-full ${item.color} transition-all`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Campaign Health Distribution */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Campaign Health</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-green-600 rounded-full"></div>
                <span className="text-sm font-medium text-gray-900">Healthy Campaigns</span>
              </div>
              <span className="text-2xl font-bold text-green-600">
                {budgetOverview?.healthyCampaigns || 0}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-yellow-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-yellow-600 rounded-full"></div>
                <span className="text-sm font-medium text-gray-900">At Risk</span>
              </div>
              <span className="text-2xl font-bold text-yellow-600">
                {budgetOverview?.campaignsAtRisk || 0}
              </span>
            </div>
            <div className="flex items-center justify-between p-4 bg-red-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                <span className="text-sm font-medium text-gray-900">Over Budget</span>
              </div>
              <span className="text-2xl font-bold text-red-600">
                {budgetOverview?.campaignsOverBudget || 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Budget Recommendations */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200 p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <BarChart3 className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Budget Optimization Recommendations</h3>
            <ul className="space-y-2 text-sm text-gray-700">
              {performanceMetrics.totalSpend > 0 && (
                <>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold">•</span>
                    <span>Average ROAS is {performanceMetrics.averageROAS.toFixed(0)}%. Consider increasing budget for top-performing campaigns.</span>
                  </li>
                  {budgetOverview && budgetOverview.campaignsOverBudget > 0 && (
                    <li className="flex items-start gap-2">
                      <span className="text-orange-600 font-bold">•</span>
                      <span>{budgetOverview.campaignsOverBudget} campaign(s) are over budget. Review and adjust budgets to prevent overspending.</span>
                    </li>
                  )}
                  <li className="flex items-start gap-2">
                    <span className="text-green-600 font-bold">•</span>
                    <span>Enable automated budget optimization to maximize ROI based on real-time performance.</span>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CostTrackingDashboard;
