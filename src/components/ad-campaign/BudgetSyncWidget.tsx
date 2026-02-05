/**
 * BudgetSyncWidget
 *
 * Widget for syncing ad campaign budgets to financial tracking.
 * Shows budget summary and sync status.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  DollarSign,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  TrendingUp,
  Loader2,
} from 'lucide-react';
import { useAdBudgetSync } from '../../hooks/useAdBudgetSync';

interface BudgetSyncWidgetProps {
  compact?: boolean;
  onNavigateToFinancial?: () => void;
}

const BudgetSyncWidget: React.FC<BudgetSyncWidgetProps> = ({
  compact = false,
  onNavigateToFinancial,
}) => {
  const {
    campaigns,
    loading,
    getBudgetSummary,
    getCampaignsWithAlerts,
    syncBudgetsToFinancial,
    currency,
  } = useAdBudgetSync();

  const [syncing, setSyncing] = useState(false);
  const [lastSyncResult, setLastSyncResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const summary = getBudgetSummary();
  const alerts = getCampaignsWithAlerts();

  const handleSync = async () => {
    setSyncing(true);
    setLastSyncResult(null);

    const result = await syncBudgetsToFinancial();

    setSyncing(false);
    setLastSyncResult({
      success: result.success,
      message: result.success
        ? `Synced ${result.syncedCount} campaigns (${formatCurrency(result.totalSpend || 0)})`
        : result.error || 'Sync failed',
    });

    // Clear message after 5 seconds
    setTimeout(() => setLastSyncResult(null), 5000);
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const percentSpent =
    summary.totalBudget > 0
      ? Math.round((summary.totalSpent / summary.totalBudget) * 100)
      : 0;

  if (compact) {
    return (
      <div className="p-4 bg-gradient-to-br from-emerald-500/10 to-teal-500/10 rounded-xl border border-emerald-500/20">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-emerald-400" />
            <span className="font-medium text-white">Ad Budget</span>
          </div>
          <button
            onClick={handleSync}
            disabled={syncing || loading}
            className="p-1.5 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-colors disabled:opacity-50"
            title="Sync to Financial"
          >
            {syncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Spent</span>
            <span className="text-white font-medium">{formatCurrency(summary.totalSpent)}</span>
          </div>
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                percentSpent >= 80 ? 'bg-red-500' : percentSpent >= 50 ? 'bg-yellow-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${Math.min(percentSpent, 100)}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400">
            <span>{percentSpent}% of budget</span>
            <span>{formatCurrency(summary.totalRemaining)} remaining</span>
          </div>
        </div>

        {alerts.length > 0 && (
          <div className="mt-3 flex items-center gap-1 text-yellow-400 text-xs">
            <AlertTriangle className="w-3 h-3" />
            <span>{alerts.length} campaign(s) near budget limit</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/20 rounded-lg">
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Budget Tracking</h3>
            <p className="text-sm text-gray-400">
              {summary.activeCampaigns} active campaigns
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSync}
            disabled={syncing || loading}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm transition-colors disabled:opacity-50"
          >
            {syncing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Syncing...
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                Sync to Financial
              </>
            )}
          </button>
          {onNavigateToFinancial && (
            <button
              onClick={onNavigateToFinancial}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
              title="View in Financial"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Sync Result Message */}
      {lastSyncResult && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-4 p-3 rounded-lg flex items-center gap-2 text-sm ${
            lastSyncResult.success
              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}
        >
          {lastSyncResult.success ? (
            <CheckCircle className="w-4 h-4" />
          ) : (
            <AlertTriangle className="w-4 h-4" />
          )}
          {lastSyncResult.message}
        </motion.div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-4 bg-white/5 rounded-lg">
          <p className="text-sm text-gray-400 mb-1">Total Budget</p>
          <p className="text-xl font-bold text-white">{formatCurrency(summary.totalBudget)}</p>
        </div>
        <div className="p-4 bg-white/5 rounded-lg">
          <p className="text-sm text-gray-400 mb-1">Total Spent</p>
          <p className="text-xl font-bold text-emerald-400">{formatCurrency(summary.totalSpent)}</p>
        </div>
        <div className="p-4 bg-white/5 rounded-lg">
          <p className="text-sm text-gray-400 mb-1">Remaining</p>
          <p className="text-xl font-bold text-white">{formatCurrency(summary.totalRemaining)}</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-400">Budget Utilization</span>
          <span className={`font-medium ${percentSpent >= 80 ? 'text-red-400' : 'text-white'}`}>
            {percentSpent}%
          </span>
        </div>
        <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(percentSpent, 100)}%` }}
            className={`h-full ${
              percentSpent >= 80
                ? 'bg-gradient-to-r from-red-500 to-red-600'
                : percentSpent >= 50
                ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                : 'bg-gradient-to-r from-emerald-500 to-teal-500'
            }`}
          />
        </div>
      </div>

      {/* Platform Breakdown */}
      {Object.keys(summary.byPlatform).length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-400 mb-3">By Platform</h4>
          <div className="space-y-2">
            {Object.entries(summary.byPlatform).map(([platform, data]) => {
              const platformPercent = data.budget > 0 ? (data.spent / data.budget) * 100 : 0;
              return (
                <div key={platform} className="flex items-center gap-3">
                  <span className="text-sm text-white capitalize w-20">{platform}</span>
                  <div className="flex-1 h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-500"
                      style={{ width: `${Math.min(platformPercent, 100)}%` }}
                    />
                  </div>
                  <span className="text-sm text-gray-400 w-24 text-right">
                    {formatCurrency(data.spent)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="mt-6 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-400 mb-2">
            <AlertTriangle className="w-4 h-4" />
            <span className="font-medium text-sm">Budget Alerts</span>
          </div>
          <ul className="space-y-1">
            {alerts.slice(0, 3).map((campaign) => (
              <li key={campaign.campaignId} className="text-sm text-gray-300">
                {campaign.campaignName} - {Math.round((campaign.spent / campaign.budgetAmount) * 100)}% spent
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default BudgetSyncWidget;
