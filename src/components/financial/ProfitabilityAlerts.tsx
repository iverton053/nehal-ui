/**
 * Profitability Alerts Component
 *
 * Shows actionable alerts and warnings about profitability issues.
 * Focuses on signals that require agency owner attention.
 *
 * Created: January 2026
 */

import React from 'react';
import {
  AlertTriangle,
  TrendingDown,
  DollarSign,
  Zap,
  Users,
  X,
  ChevronRight,
  Bell,
  AlertCircle,
  Info,
} from 'lucide-react';
import useProfitabilityStore from '../../stores/profitabilityStore';
import {
  ProfitabilityAlert,
  getSeverityColor,
  formatCurrency,
  formatPercentage,
} from '../../types/profitability';

interface Props {
  maxItems?: number;
  showViewAll?: boolean;
  onAlertClick?: (alert: ProfitabilityAlert) => void;
}

const ProfitabilityAlerts: React.FC<Props> = ({
  maxItems = 10,
  showViewAll = false,
  onAlertClick,
}) => {
  const { alerts, loading } = useProfitabilityStore();

  // Get icon for alert type
  const getAlertIcon = (type: ProfitabilityAlert['type']) => {
    switch (type) {
      case 'at_loss':
        return AlertTriangle;
      case 'margin_decline':
        return TrendingDown;
      case 'cost_spike':
        return Zap;
      case 'revenue_drop':
        return DollarSign;
      case 'high_usage':
        return Users;
      default:
        return AlertCircle;
    }
  };

  // Get severity icon
  const getSeverityIcon = (severity: ProfitabilityAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return AlertTriangle;
      case 'warning':
        return AlertCircle;
      case 'info':
        return Info;
      default:
        return Bell;
    }
  };

  // Get severity background
  const getSeverityBg = (severity: ProfitabilityAlert['severity']) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500/10 border-red-500/30';
      case 'warning':
        return 'bg-yellow-500/10 border-yellow-500/30';
      case 'info':
        return 'bg-blue-500/10 border-blue-500/30';
      default:
        return 'bg-gray-500/10 border-gray-500/30';
    }
  };

  if (loading.alerts) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-5 animate-pulse">
        <div className="h-6 bg-dark-hover rounded w-1/3 mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-dark-hover rounded" />
          ))}
        </div>
      </div>
    );
  }

  const displayAlerts = alerts?.alerts.slice(0, maxItems) || [];
  const hasMore = (alerts?.alerts.length || 0) > maxItems;
  const criticalCount = alerts?.counts.critical || 0;
  const warningCount = alerts?.counts.warning || 0;

  if (displayAlerts.length === 0) {
    return (
      <div className="bg-dark-card rounded-xl border border-dark-border p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-green-500/20">
            <Bell size={20} className="text-green-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">No Active Alerts</h3>
            <p className="text-sm text-gray-500">All profitability metrics are within healthy ranges</p>
          </div>
        </div>
        <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
          <p className="text-green-400 text-sm">
            Your agency is performing well. Keep monitoring for any changes.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-card rounded-xl border border-dark-border">
      {/* Header */}
      <div className="p-5 border-b border-dark-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${
              criticalCount > 0
                ? 'bg-red-500/20'
                : warningCount > 0
                ? 'bg-yellow-500/20'
                : 'bg-blue-500/20'
            }`}>
              <AlertTriangle size={20} className={
                criticalCount > 0
                  ? 'text-red-400'
                  : warningCount > 0
                  ? 'text-yellow-400'
                  : 'text-blue-400'
              } />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Profitability Alerts</h3>
              <p className="text-sm text-gray-500">
                {alerts?.counts.total || 0} active alerts requiring attention
              </p>
            </div>
          </div>

          {/* Alert Counts */}
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <span className="px-2 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium">
                {criticalCount} Critical
              </span>
            )}
            {warningCount > 0 && (
              <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 rounded-full text-xs font-medium">
                {warningCount} Warning
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="divide-y divide-dark-border">
        {displayAlerts.map((alert) => {
          const Icon = getAlertIcon(alert.type);
          const SeverityIcon = getSeverityIcon(alert.severity);

          return (
            <div
              key={alert.id}
              onClick={() => onAlertClick?.(alert)}
              className={`p-4 hover:bg-dark-hover/30 transition-colors ${
                onAlertClick ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <div className={`p-2 rounded-lg ${getSeverityBg(alert.severity)} shrink-0`}>
                  <Icon size={18} className={getSeverityColor(alert.severity)} />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-white font-medium">{alert.title}</h4>
                    <span className={`px-1.5 py-0.5 rounded text-xs ${
                      alert.severity === 'critical'
                        ? 'bg-red-500/20 text-red-400'
                        : alert.severity === 'warning'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-blue-500/20 text-blue-400'
                    }`}>
                      {alert.severity}
                    </span>
                  </div>

                  <p className="text-gray-400 text-sm">{alert.message}</p>

                  {/* Client link if applicable */}
                  {alert.clientName && (
                    <div className="flex items-center gap-2 mt-2">
                      <Users size={14} className="text-gray-500" />
                      <span className="text-sm text-primary-400">{alert.clientName}</span>
                    </div>
                  )}

                  {/* Metric details */}
                  {alert.value !== undefined && (
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span>
                        Current: {alert.metric?.includes('margin') || alert.metric?.includes('change')
                          ? formatPercentage(alert.value)
                          : formatCurrency(alert.value)}
                      </span>
                      {alert.threshold !== undefined && (
                        <span>
                          Threshold: {alert.metric?.includes('margin') || alert.metric?.includes('change')
                            ? formatPercentage(alert.threshold)
                            : formatCurrency(alert.threshold)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Arrow if clickable */}
                {onAlertClick && (
                  <ChevronRight size={18} className="text-gray-500 shrink-0" />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* View All Footer */}
      {showViewAll && hasMore && (
        <div className="p-4 border-t border-dark-border">
          <button className="w-full text-center text-sm text-primary-400 hover:text-primary-300 transition-colors">
            View All {alerts?.counts.total} Alerts
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfitabilityAlerts;
