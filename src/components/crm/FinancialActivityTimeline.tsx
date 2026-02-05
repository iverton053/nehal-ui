/**
 * Financial Activity Timeline
 *
 * Displays a timeline of financial activities for a CRM contact.
 * Shows invoices, payments, and other financial events with visual indicators.
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  Mail,
  FileText,
  AlertTriangle,
  Ban,
  RefreshCw,
  Receipt,
  Clock,
  XCircle,
  Eye,
  ChevronDown,
  ChevronUp,
  Filter,
  TrendingUp,
  Loader2
} from 'lucide-react';
import { useFinancialActivities } from '../../hooks/useFinancialActivities';

interface FinancialActivity {
  id: string;
  type: string;
  subject: string;
  date: string;
  metadata?: {
    financialEventType?: string;
    amount?: number;
    currency?: string;
    invoiceId?: string;
    invoiceNumber?: string;
    paymentMethod?: string;
    status?: string;
    dueDate?: string;
  };
}

interface FinancialActivityTimelineProps {
  contactId: string;
  clientId?: string;
  activities?: FinancialActivity[];
  loading?: boolean;
  onRefresh?: () => void;
  maxItems?: number;
  showFilters?: boolean;
  compact?: boolean;
}

type FilterType = 'all' | 'invoices' | 'payments' | 'overdue';

const FinancialActivityTimeline: React.FC<FinancialActivityTimelineProps> = ({
  contactId,
  clientId,
  activities: propActivities,
  loading: propLoading = false,
  onRefresh,
  maxItems = 10,
  showFilters = true,
  compact = false
}) => {
  // Use hook to fetch activities if not provided via props
  const {
    activities: hookActivities,
    loading: hookLoading,
    refresh: hookRefresh,
    totals: hookTotals
  } = useFinancialActivities({
    contactId,
    clientId,
    limit: maxItems * 2, // Fetch more than needed for filtering
    autoFetch: !propActivities || propActivities.length === 0
  });

  // Use props if provided, otherwise use hook data
  const activities = propActivities && propActivities.length > 0 ? propActivities : hookActivities;
  const loading = propLoading || hookLoading;
  const handleRefresh = onRefresh || hookRefresh;

  const [filter, setFilter] = useState<FilterType>('all');
  const [expanded, setExpanded] = useState(!compact);
  const [showAll, setShowAll] = useState(false);

  // Format currency
  const formatCurrency = (amount?: number, currency?: string) => {
    if (amount === undefined || amount === null) return null;
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency || 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // Format date
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
  };

  // Get icon for activity
  const getActivityIcon = (activity: FinancialActivity) => {
    const financialType = activity.metadata?.financialEventType;

    switch (financialType) {
      case 'invoice_sent':
        return <Mail className="w-4 h-4 text-blue-400" />;
      case 'invoice_paid':
      case 'payment_received':
        return <DollarSign className="w-4 h-4 text-green-400" />;
      case 'invoice_overdue':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case 'invoice_viewed':
        return <Eye className="w-4 h-4 text-purple-400" />;
      case 'invoice_cancelled':
        return <Ban className="w-4 h-4 text-gray-400" />;
      case 'payment_failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'payment_refunded':
        return <RefreshCw className="w-4 h-4 text-orange-400" />;
      case 'invoice_created':
        return <Receipt className="w-4 h-4 text-purple-400" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  // Get background color for activity
  const getActivityBgColor = (activity: FinancialActivity) => {
    const financialType = activity.metadata?.financialEventType;

    switch (financialType) {
      case 'invoice_paid':
      case 'payment_received':
        return 'bg-green-500/10 border-green-500/30';
      case 'invoice_overdue':
      case 'payment_failed':
        return 'bg-red-500/10 border-red-500/30';
      case 'invoice_sent':
        return 'bg-blue-500/10 border-blue-500/30';
      case 'payment_refunded':
        return 'bg-orange-500/10 border-orange-500/30';
      case 'invoice_viewed':
        return 'bg-purple-500/10 border-purple-500/30';
      default:
        return 'bg-gray-700/30 border-gray-600/30';
    }
  };

  // Get timeline dot color
  const getTimelineDotColor = (activity: FinancialActivity) => {
    const financialType = activity.metadata?.financialEventType;

    switch (financialType) {
      case 'invoice_paid':
      case 'payment_received':
        return 'bg-green-500';
      case 'invoice_overdue':
      case 'payment_failed':
        return 'bg-red-500';
      case 'invoice_sent':
        return 'bg-blue-500';
      case 'payment_refunded':
        return 'bg-orange-500';
      case 'invoice_viewed':
        return 'bg-purple-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Get status badge
  const getStatusBadge = (activity: FinancialActivity) => {
    const financialType = activity.metadata?.financialEventType;

    const badges: Record<string, { text: string; color: string }> = {
      'invoice_sent': { text: 'Sent', color: 'bg-blue-500/20 text-blue-400' },
      'invoice_paid': { text: 'Paid', color: 'bg-green-500/20 text-green-400' },
      'payment_received': { text: 'Received', color: 'bg-green-500/20 text-green-400' },
      'invoice_overdue': { text: 'Overdue', color: 'bg-red-500/20 text-red-400' },
      'invoice_viewed': { text: 'Viewed', color: 'bg-purple-500/20 text-purple-400' },
      'invoice_cancelled': { text: 'Cancelled', color: 'bg-gray-500/20 text-gray-400' },
      'payment_failed': { text: 'Failed', color: 'bg-red-500/20 text-red-400' },
      'payment_refunded': { text: 'Refunded', color: 'bg-orange-500/20 text-orange-400' },
      'invoice_created': { text: 'Created', color: 'bg-purple-500/20 text-purple-400' }
    };

    const badge = badges[financialType || ''];
    if (!badge) return null;

    return (
      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${badge.color}`}>
        {badge.text}
      </span>
    );
  };

  // Filter activities
  const filteredActivities = activities.filter(activity => {
    const financialType = activity.metadata?.financialEventType;

    switch (filter) {
      case 'invoices':
        return ['invoice_sent', 'invoice_created', 'invoice_viewed', 'invoice_cancelled'].includes(financialType || '');
      case 'payments':
        return ['invoice_paid', 'payment_received', 'payment_failed', 'payment_refunded'].includes(financialType || '');
      case 'overdue':
        return financialType === 'invoice_overdue';
      default:
        return true;
    }
  });

  // Calculate totals
  const totals = {
    totalReceived: activities
      .filter(a => ['invoice_paid', 'payment_received'].includes(a.metadata?.financialEventType || ''))
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0),
    totalPending: activities
      .filter(a => a.metadata?.financialEventType === 'invoice_sent')
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0),
    totalOverdue: activities
      .filter(a => a.metadata?.financialEventType === 'invoice_overdue')
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0)
  };

  const displayActivities = showAll ? filteredActivities : filteredActivities.slice(0, maxItems);

  if (loading) {
    return (
      <div className="bg-dark-card border border-dark-border rounded-xl p-4">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-purple-400 animate-spin" />
          <span className="ml-2 text-gray-400 text-sm">Loading financial activities...</span>
        </div>
      </div>
    );
  }

  if (compact && !expanded) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-dark-card border border-dark-border rounded-xl p-3"
      >
        <button
          onClick={() => setExpanded(true)}
          className="w-full flex items-center justify-between text-left"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
              <DollarSign className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <p className="text-white text-sm font-medium">Financial Activity</p>
              <p className="text-gray-400 text-xs">{activities.length} activities</p>
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-gray-400" />
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-dark-card border border-dark-border rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="p-4 border-b border-dark-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Financial Activity</h3>
              <p className="text-gray-400 text-sm">{activities.length} activities</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            {compact && (
              <button
                onClick={() => setExpanded(false)}
                className="p-2 text-gray-400 hover:text-white"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 p-4 border-b border-dark-border">
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-xs text-green-400">Received</span>
          </div>
          <p className="text-white font-semibold">{formatCurrency(totals.totalReceived)}</p>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <Clock className="w-4 h-4 text-blue-400" />
            <span className="text-xs text-blue-400">Pending</span>
          </div>
          <p className="text-white font-semibold">{formatCurrency(totals.totalPending)}</p>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <div className="flex items-center space-x-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-red-400" />
            <span className="text-xs text-red-400">Overdue</span>
          </div>
          <p className="text-white font-semibold">{formatCurrency(totals.totalOverdue)}</p>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="flex items-center space-x-2 p-4 border-b border-dark-border">
          <Filter className="w-4 h-4 text-gray-400" />
          {(['all', 'invoices', 'payments', 'overdue'] as FilterType[]).map((filterType) => (
            <button
              key={filterType}
              onClick={() => setFilter(filterType)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-colors ${
                filter === filterType
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'bg-gray-700/30 text-gray-400 hover:bg-gray-700/50'
              }`}
            >
              {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
            </button>
          ))}
        </div>
      )}

      {/* Timeline */}
      <div className="p-4">
        {displayActivities.length === 0 ? (
          <div className="text-center py-8">
            <DollarSign className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No financial activities found</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-4 top-2 bottom-2 w-0.5 bg-gray-700" />

            {/* Activities */}
            <div className="space-y-4">
              <AnimatePresence>
                {displayActivities.map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative pl-10"
                  >
                    {/* Timeline dot */}
                    <div className={`absolute left-2.5 top-3 w-3 h-3 rounded-full ${getTimelineDotColor(activity)} ring-4 ring-gray-800`} />

                    {/* Activity card */}
                    <div className={`p-3 rounded-lg border ${getActivityBgColor(activity)}`}>
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3">
                          <div className="w-8 h-8 bg-gray-700/50 rounded-lg flex items-center justify-center flex-shrink-0">
                            {getActivityIcon(activity)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2">
                              <span className="text-white text-sm font-medium truncate">
                                {activity.subject}
                              </span>
                              {getStatusBadge(activity)}
                            </div>
                            {activity.metadata?.invoiceNumber && (
                              <p className="text-gray-400 text-xs mt-0.5">
                                Invoice #{activity.metadata.invoiceNumber}
                              </p>
                            )}
                            {activity.metadata?.amount !== undefined && (
                              <p className={`text-sm font-semibold mt-1 ${
                                ['invoice_paid', 'payment_received'].includes(activity.metadata?.financialEventType || '')
                                  ? 'text-green-400'
                                  : ['invoice_overdue', 'payment_failed'].includes(activity.metadata?.financialEventType || '')
                                  ? 'text-red-400'
                                  : 'text-purple-400'
                              }`}>
                                {formatCurrency(activity.metadata.amount, activity.metadata.currency)}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 ml-3">
                          <p className="text-gray-500 text-xs">{formatDate(activity.date)}</p>
                          {activity.metadata?.paymentMethod && (
                            <p className="text-gray-500 text-xs capitalize mt-0.5">
                              {activity.metadata.paymentMethod.replace('_', ' ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* Show More Button */}
        {filteredActivities.length > maxItems && (
          <div className="mt-4 text-center">
            <button
              onClick={() => setShowAll(!showAll)}
              className="px-4 py-2 text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              {showAll ? 'Show Less' : `Show All (${filteredActivities.length})`}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default FinancialActivityTimeline;
