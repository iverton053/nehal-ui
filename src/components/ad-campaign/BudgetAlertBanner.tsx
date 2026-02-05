import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, TrendingDown, DollarSign, X, ChevronRight, Loader2
} from 'lucide-react';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';

interface BudgetAlert {
  campaignId: string;
  campaignName: string;
  type: 'over_budget' | 'near_budget' | 'underperforming' | 'underspending';
  severity: 'warning' | 'critical' | 'info';
  message: string;
  currentSpend?: number;
  budgetLimit?: number;
  percentUsed?: number;
}

interface BudgetAlertBannerProps {
  onCampaignClick?: (campaignId: string) => void;
}

const BudgetAlertBanner: React.FC<BudgetAlertBannerProps> = ({ onCampaignClick }) => {
  const [alerts, setAlerts] = useState<BudgetAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    fetchBudgetAlerts();
  }, []);

  const fetchBudgetAlerts = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const response = await axios.get('/api/campaigns/budget-overview', {
        headers: { Authorization: `Bearer ${token}` }
      });

      const overview = response.data.data;
      const newAlerts: BudgetAlert[] = [];

      // Process campaigns with budget issues
      if (overview?.campaigns) {
        overview.campaigns.forEach((campaign: any) => {
          // Handle budget which can be an object or a number
          let dailyBudget = 0;
          if (typeof campaign.budget === 'object' && campaign.budget !== null) {
            dailyBudget = campaign.budget.daily || campaign.budget.lifetime || 0;
          } else if (typeof campaign.budget === 'number') {
            dailyBudget = campaign.budget;
          }

          const spent = campaign.spent || campaign.metrics?.spend || 0;
          const percentUsed = dailyBudget > 0
            ? (spent / dailyBudget) * 100
            : 0;

          // Over budget
          if (percentUsed > 100) {
            newAlerts.push({
              campaignId: campaign.id || campaign._id,
              campaignName: campaign.name,
              type: 'over_budget',
              severity: 'critical',
              message: `Spending ${percentUsed.toFixed(0)}% of daily budget`,
              currentSpend: spent,
              budgetLimit: dailyBudget,
              percentUsed
            });
          }
          // Near budget (>80%)
          else if (percentUsed > 80) {
            newAlerts.push({
              campaignId: campaign.id || campaign._id,
              campaignName: campaign.name,
              type: 'near_budget',
              severity: 'warning',
              message: `${percentUsed.toFixed(0)}% of daily budget used`,
              currentSpend: spent,
              budgetLimit: dailyBudget,
              percentUsed
            });
          }
          // Underspending (<20% halfway through the day)
          else if (percentUsed < 20 && new Date().getHours() > 12) {
            newAlerts.push({
              campaignId: campaign.id || campaign._id,
              campaignName: campaign.name,
              type: 'underspending',
              severity: 'info',
              message: `Only ${percentUsed.toFixed(0)}% of budget spent - consider increasing bids`,
              currentSpend: spent,
              budgetLimit: dailyBudget,
              percentUsed
            });
          }

          // Underperforming (low CTR or high CPC)
          const ctr = campaign.metrics?.ctr || 0;
          const impressions = campaign.metrics?.impressions || 0;
          if (ctr < 0.5 && impressions > 1000) {
            newAlerts.push({
              campaignId: campaign.id || campaign._id,
              campaignName: campaign.name,
              type: 'underperforming',
              severity: 'warning',
              message: `Low CTR (${ctr.toFixed(2)}%) - review targeting or creatives`
            });
          }
        });
      }

      // Add summary alerts
      if (overview?.totalOverBudget > 0) {
        newAlerts.unshift({
          campaignId: 'summary',
          campaignName: 'Budget Alert',
          type: 'over_budget',
          severity: 'critical',
          message: `${overview.totalOverBudget} campaign(s) over budget today`,
          currentSpend: overview.totalSpent,
          budgetLimit: overview.totalBudget
        });
      }

      setAlerts(newAlerts);
    } catch (err: any) {
      console.error('Failed to fetch budget alerts:', err);
      // Don't show error to user, just fail silently
    } finally {
      setLoading(false);
    }
  };

  const dismissAlert = (alertKey: string) => {
    setDismissed(prev => new Set([...prev, alertKey]));
    // Store in localStorage for 24 hours
    const dismissedAlerts = JSON.parse(localStorage.getItem('dismissed_budget_alerts') || '{}');
    dismissedAlerts[alertKey] = Date.now() + 24 * 60 * 60 * 1000;
    localStorage.setItem('dismissed_budget_alerts', JSON.stringify(dismissedAlerts));
  };

  const visibleAlerts = alerts.filter(alert => {
    const alertKey = `${alert.campaignId}-${alert.type}`;
    if (dismissed.has(alertKey)) return false;

    // Check localStorage for persistent dismissals
    const dismissedAlerts = JSON.parse(localStorage.getItem('dismissed_budget_alerts') || '{}');
    if (dismissedAlerts[alertKey] && dismissedAlerts[alertKey] > Date.now()) return false;

    return true;
  });

  const displayedAlerts = showAll ? visibleAlerts : visibleAlerts.slice(0, 3);

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'over_budget':
      case 'near_budget':
        return <DollarSign className="w-5 h-5" />;
      case 'underperforming':
        return <TrendingDown className="w-5 h-5" />;
      default:
        return <AlertTriangle className="w-5 h-5" />;
    }
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-900/30 border-red-500/50 text-red-400';
      case 'warning':
        return 'bg-yellow-900/30 border-yellow-500/50 text-yellow-400';
      case 'info':
        return 'bg-blue-900/30 border-blue-500/50 text-blue-400';
      default:
        return 'bg-gray-800 border-gray-700 text-gray-400';
    }
  };

  if (loading) {
    return null; // Don't show loading state for banner
  }

  if (visibleAlerts.length === 0) {
    return null; // No alerts to show
  }

  return (
    <div className="space-y-3 mb-6">
      <AnimatePresence>
        {displayedAlerts.map((alert, index) => {
          const alertKey = `${alert.campaignId}-${alert.type}`;

          return (
            <motion.div
              key={alertKey}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex items-center justify-between p-4 rounded-lg border ${getSeverityStyles(alert.severity)}`}
            >
              <div className="flex items-center space-x-3">
                {getAlertIcon(alert.type)}
                <div>
                  <p className="font-medium">{alert.campaignName}</p>
                  <p className="text-sm opacity-80">{alert.message}</p>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                {alert.percentUsed !== undefined && (
                  <div className="hidden sm:block text-right">
                    <p className="text-sm font-medium">
                      ₹{alert.currentSpend?.toLocaleString('en-IN')} / ₹{alert.budgetLimit?.toLocaleString('en-IN')}
                    </p>
                    <div className="w-24 h-2 bg-gray-700 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full ${
                          alert.percentUsed > 100 ? 'bg-red-500' :
                          alert.percentUsed > 80 ? 'bg-yellow-500' :
                          'bg-green-500'
                        }`}
                        style={{ width: `${Math.min(alert.percentUsed, 100)}%` }}
                      />
                    </div>
                  </div>
                )}

                {alert.campaignId !== 'summary' && onCampaignClick && (
                  <button
                    onClick={() => onCampaignClick(alert.campaignId)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                    title="View Campaign"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                )}

                <button
                  onClick={() => dismissAlert(alertKey)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>

      {visibleAlerts.length > 3 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="text-sm text-purple-400 hover:text-purple-300 flex items-center"
        >
          {showAll ? 'Show less' : `Show ${visibleAlerts.length - 3} more alerts`}
          <ChevronRight className={`w-4 h-4 ml-1 transition-transform ${showAll ? 'rotate-90' : ''}`} />
        </button>
      )}
    </div>
  );
};

export default BudgetAlertBanner;
