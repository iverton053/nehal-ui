import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  MessageSquare,
  Phone,
  Send,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Eye,
  X,
  Slack,
  Building2,
  User,
  Calendar,
  TrendingUp,
  AlertCircle,
  Bell,
  Zap,
  Check,
  XCircle,
  RotateCw,
  Loader2,
  Hourglass,
  DollarSign,
  Receipt,
  Ban,
  CreditCard
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import {
  useCommunicationStore,
  ClientCommunicationLog as CommunicationLogType,
  ClientCommunicationEventType,
  ClientCommunicationFilters,
  ClientCommunicationStatus
} from '../../stores/communicationStore';

interface ClientCommunicationLogProps {
  clientId?: string;
  compact?: boolean;
  limit?: number;
  showFilters?: boolean;
  showAnalytics?: boolean;
}

const eventTypeLabels: Record<ClientCommunicationEventType | string, string> = {
  client_onboarded: 'Client Onboarded',
  project_completed: 'Project Completed',
  monthly_checkin: 'Monthly Check-in',
  payment_overdue: 'Payment Overdue',
  contract_renewal_due: 'Contract Renewal Due',
  project_milestone: 'Project Milestone',
  performance_report_ready: 'Performance Report Ready',
  issue_escalation: 'Issue Escalation',
  satisfaction_survey: 'Satisfaction Survey',
  account_review: 'Account Review',
  service_upgrade: 'Service Upgrade',
  general_update: 'General Update',
  // Financial event types
  invoice_sent: 'Invoice Sent',
  invoice_paid: 'Invoice Paid',
  invoice_overdue: 'Invoice Overdue',
  invoice_created: 'Invoice Created',
  invoice_viewed: 'Invoice Viewed',
  invoice_cancelled: 'Invoice Cancelled',
  payment_received: 'Payment Received',
  payment_failed: 'Payment Failed',
  payment_refunded: 'Payment Refunded'
};

const eventTypeIcons: Record<ClientCommunicationEventType | string, React.ReactNode> = {
  client_onboarded: <CheckCircle2 className="w-4 h-4" />,
  project_completed: <CheckCircle2 className="w-4 h-4" />,
  monthly_checkin: <Calendar className="w-4 h-4" />,
  payment_overdue: <AlertTriangle className="w-4 h-4" />,
  contract_renewal_due: <Clock className="w-4 h-4" />,
  project_milestone: <TrendingUp className="w-4 h-4" />,
  performance_report_ready: <TrendingUp className="w-4 h-4" />,
  issue_escalation: <AlertCircle className="w-4 h-4" />,
  satisfaction_survey: <MessageSquare className="w-4 h-4" />,
  account_review: <Building2 className="w-4 h-4" />,
  service_upgrade: <Zap className="w-4 h-4" />,
  general_update: <Bell className="w-4 h-4" />,
  // Financial event icons
  invoice_sent: <Mail className="w-4 h-4" />,
  invoice_paid: <DollarSign className="w-4 h-4" />,
  invoice_overdue: <AlertTriangle className="w-4 h-4" />,
  invoice_created: <Receipt className="w-4 h-4" />,
  invoice_viewed: <Eye className="w-4 h-4" />,
  invoice_cancelled: <Ban className="w-4 h-4" />,
  payment_received: <DollarSign className="w-4 h-4" />,
  payment_failed: <XCircle className="w-4 h-4" />,
  payment_refunded: <RefreshCw className="w-4 h-4" />
};

// Financial event types for filtering
const financialEventTypes = [
  'invoice_sent',
  'invoice_paid',
  'invoice_overdue',
  'invoice_created',
  'invoice_viewed',
  'invoice_cancelled',
  'payment_received',
  'payment_failed',
  'payment_refunded'
];

const ClientCommunicationLog: React.FC<ClientCommunicationLogProps> = ({
  clientId,
  compact = false,
  limit = 20,
  showFilters = true,
  showAnalytics = true
}) => {
  const {
    clientCommunicationLogs,
    clientCommunicationAnalytics,
    isLoading,
    fetchClientCommunicationLogs,
    fetchClientCommunicationAnalytics,
    fetchPendingApprovals,
    approveClientCommunication,
    rejectClientCommunication,
    retryClientCommunication
  } = useCommunicationStore();

  const [filters, setFilters] = useState<ClientCommunicationFilters>({
    clientId,
    limit
  });
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedLog, setSelectedLog] = useState<CommunicationLogType | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [showPendingOnly, setShowPendingOnly] = useState(false);
  const [showFinancialOnly, setShowFinancialOnly] = useState(false);
  const [rejectModalLog, setRejectModalLog] = useState<CommunicationLogType | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (showPendingOnly) {
      fetchPendingApprovals();
    } else {
      fetchClientCommunicationLogs(filters);
    }
    if (showAnalytics) {
      fetchClientCommunicationAnalytics(clientId);
    }
  }, [clientId, filters.eventType, filters.priority, filters.status, filters.channel, showPendingOnly]);

  const handleRefresh = () => {
    if (showPendingOnly) {
      fetchPendingApprovals();
    } else {
      fetchClientCommunicationLogs(filters);
    }
    if (showAnalytics) {
      fetchClientCommunicationAnalytics(clientId);
    }
  };

  const handleApprove = async (log: CommunicationLogType, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoading(log.id);
    const result = await approveClientCommunication(log.id);
    setActionLoading(null);
    if (!result.success) {
      console.error('Failed to approve:', result.error);
    }
  };

  const handleReject = async () => {
    if (!rejectModalLog) return;
    setActionLoading(rejectModalLog.id);
    const result = await rejectClientCommunication(rejectModalLog.id, rejectReason);
    setActionLoading(null);
    setRejectModalLog(null);
    setRejectReason('');
    if (!result.success) {
      console.error('Failed to reject:', result.error);
    }
  };

  const handleRetry = async (log: CommunicationLogType, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoading(log.id);
    const result = await retryClientCommunication(log.id);
    setActionLoading(null);
    if (!result.success) {
      console.error('Failed to retry:', result.error);
    }
  };

  const openRejectModal = (log: CommunicationLogType, e: React.MouseEvent) => {
    e.stopPropagation();
    setRejectModalLog(log);
    setRejectReason('');
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'email':
        return <Mail className="w-3 h-3" />;
      case 'sms':
        return <MessageSquare className="w-3 h-3" />;
      case 'phone':
        return <Phone className="w-3 h-3" />;
      case 'slack':
        return <Slack className="w-3 h-3" />;
      default:
        return <Send className="w-3 h-3" />;
    }
  };

  const getStatusColor = (status: ClientCommunicationStatus | string) => {
    switch (status) {
      case 'pending_approval':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'approved':
        return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'sending':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30 animate-pulse';
      case 'sent':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'delivered':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'read':
        return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'rejected':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusLabel = (status: ClientCommunicationStatus | string) => {
    switch (status) {
      case 'pending_approval':
        return 'Pending Approval';
      case 'approved':
        return 'Approved';
      case 'sending':
        return 'Sending...';
      case 'sent':
        return 'Sent';
      case 'delivered':
        return 'Delivered';
      case 'read':
        return 'Read';
      case 'failed':
        return 'Failed';
      case 'rejected':
        return 'Rejected';
      default:
        return status;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500/20 text-red-400';
      case 'high':
        return 'bg-orange-500/20 text-orange-400';
      case 'normal':
        return 'bg-blue-500/20 text-blue-400';
      case 'low':
      default:
        return 'bg-gray-500/20 text-gray-400';
    }
  };

  const getEventTypeColor = (eventType: ClientCommunicationEventType | string) => {
    switch (eventType) {
      case 'issue_escalation':
      case 'payment_overdue':
      case 'invoice_overdue':
      case 'payment_failed':
        return 'text-red-400';
      case 'project_completed':
      case 'client_onboarded':
      case 'invoice_paid':
      case 'payment_received':
        return 'text-green-400';
      case 'contract_renewal_due':
      case 'payment_refunded':
        return 'text-orange-400';
      case 'project_milestone':
      case 'performance_report_ready':
      case 'invoice_viewed':
      case 'invoice_created':
        return 'text-purple-400';
      case 'invoice_sent':
        return 'text-blue-400';
      case 'invoice_cancelled':
        return 'text-gray-400';
      default:
        return 'text-blue-400';
    }
  };

  // Check if event is financial
  const isFinancialEvent = (eventType: string) => financialEventTypes.includes(eventType);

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

  // Filter logs based on financial filter
  const getFilteredLogs = () => {
    if (showFinancialOnly) {
      return clientCommunicationLogs.filter(log =>
        isFinancialEvent(log.eventType) ||
        (log as any).metadata?.financialEventType
      );
    }
    return clientCommunicationLogs;
  };

  const filteredLogs = getFilteredLogs();

  if (isLoading && clientCommunicationLogs.length === 0) {
    return (
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center justify-center py-8">
          <RefreshCw className="w-6 h-6 text-purple-400 animate-spin mr-2" />
          <span className="text-gray-400">Loading communication logs...</span>
        </div>
      </div>
    );
  }

  if (clientCommunicationLogs.length === 0 && !isLoading) {
    return (
      <div className="relative overflow-hidden rounded-xl p-6 bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/50 border border-gray-700/40">
        <h3 className="text-lg font-semibold text-white mb-4">Client Communications</h3>
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-gray-700/50 to-gray-800/50 flex items-center justify-center border border-gray-700/30">
            <Send className="w-8 h-8 text-gray-500" />
          </div>
          <p className="text-gray-300 font-medium">No communications yet</p>
          <p className="text-sm text-gray-500 mt-1">
            Communications triggered by workflows will appear here
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-gray-800/80 via-gray-800/60 to-gray-900/50 border border-gray-700/40 ${compact ? 'p-4' : 'p-6'}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <h3 className={`font-semibold text-white ${compact ? 'text-base' : 'text-lg'}`}>
            Client Communications
          </h3>
          {/* Pending Approvals Toggle */}
          <button
            onClick={() => { setShowPendingOnly(!showPendingOnly); setShowFinancialOnly(false); }}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors flex items-center space-x-1 ${
              showPendingOnly
                ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                : 'bg-gray-700/50 text-gray-400 hover:text-white'
            }`}
          >
            <Hourglass className="w-3 h-3" />
            <span>Pending Approvals</span>
            {clientCommunicationAnalytics?.byStatus?.pending_approval && (
              <span className="ml-1 px-1.5 py-0.5 bg-yellow-500/30 rounded-full text-xs">
                {clientCommunicationAnalytics.byStatus.pending_approval}
              </span>
            )}
          </button>
          {/* Financial Activity Toggle */}
          <button
            onClick={() => { setShowFinancialOnly(!showFinancialOnly); setShowPendingOnly(false); }}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors flex items-center space-x-1 ${
              showFinancialOnly
                ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : 'bg-gray-700/50 text-gray-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-3 h-3" />
            <span>Financial</span>
          </button>
        </div>
        <div className="flex items-center space-x-2">
          {showFilters && !showPendingOnly && (
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className={`p-2 rounded-lg transition-colors ${
                showFilterPanel ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-700/50 text-gray-400 hover:text-white'
              }`}
            >
              <Filter className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="p-2 bg-gray-700/50 text-gray-400 hover:text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Analytics Summary */}
      {showAnalytics && clientCommunicationAnalytics && !compact && (
        <div className="grid grid-cols-4 gap-3 mb-4">
          <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/40 rounded-xl p-4 border border-gray-700/30">
            <div className="flex items-center space-x-2 text-gray-400 text-xs mb-2">
              <div className="p-1.5 rounded-lg bg-blue-500/20">
                <Send className="w-3 h-3 text-blue-400" />
              </div>
              <span>Total Sent</span>
            </div>
            <div className="text-2xl font-bold text-white">{clientCommunicationAnalytics.totalSent}</div>
          </div>

          <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/40 rounded-xl p-4 border border-gray-700/30">
            <div className="flex items-center space-x-2 text-gray-400 text-xs mb-2">
              <div className="p-1.5 rounded-lg bg-green-500/20">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
              </div>
              <span>Delivery Rate</span>
            </div>
            <div className="text-2xl font-bold text-green-400">{clientCommunicationAnalytics.deliveryRate}%</div>
          </div>

          <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/40 rounded-xl p-4 border border-gray-700/30">
            <div className="flex items-center space-x-2 text-gray-400 text-xs mb-2">
              <div className="p-1.5 rounded-lg bg-purple-500/20">
                <Eye className="w-3 h-3 text-purple-400" />
              </div>
              <span>Read Rate</span>
            </div>
            <div className="text-2xl font-bold text-purple-400">{clientCommunicationAnalytics.readRate}%</div>
          </div>

          <div className="bg-gradient-to-br from-gray-800/60 to-gray-900/40 rounded-xl p-4 border border-gray-700/30">
            <div className="flex items-center space-x-2 text-gray-400 text-xs mb-2">
              <div className="p-1.5 rounded-lg bg-red-500/20">
                <AlertTriangle className="w-3 h-3 text-red-400" />
              </div>
              <span>Failed</span>
            </div>
            <div className="text-2xl font-bold text-red-400">
              {clientCommunicationAnalytics.byStatus?.failed || 0}
            </div>
          </div>
        </div>
      )}

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilterPanel && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-gray-900/40 rounded-xl p-4 mb-4 border border-gray-700/30">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Event Type</label>
                  <select
                    value={filters.eventType || ''}
                    onChange={(e) => setFilters({ ...filters, eventType: e.target.value as ClientCommunicationEventType || undefined })}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
                  >
                    <option value="">All Events</option>
                    {Object.entries(eventTypeLabels).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Priority</label>
                  <select
                    value={filters.priority || ''}
                    onChange={(e) => setFilters({ ...filters, priority: e.target.value || undefined })}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
                  >
                    <option value="">All Priorities</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="normal">Normal</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Status</label>
                  <select
                    value={filters.status || ''}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending_approval">Pending Approval</option>
                    <option value="approved">Approved</option>
                    <option value="sending">Sending</option>
                    <option value="sent">Sent</option>
                    <option value="delivered">Delivered</option>
                    <option value="read">Read</option>
                    <option value="failed">Failed</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-400 mb-1">Channel</label>
                  <select
                    value={filters.channel || ''}
                    onChange={(e) => setFilters({ ...filters, channel: e.target.value || undefined })}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:border-purple-500 focus:outline-none"
                  >
                    <option value="">All Channels</option>
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                    <option value="slack">Slack</option>
                    <option value="phone">Phone</option>
                  </select>
                </div>
              </div>

              <button
                onClick={() => setFilters({ clientId, limit })}
                className="mt-3 text-xs text-purple-400 hover:text-purple-300 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Communication Timeline */}
      <div className={`space-y-3 ${compact ? 'max-h-60' : 'max-h-96'} overflow-y-auto`}>
        {filteredLogs.map((log, index) => (
          <motion.div
            key={log.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.03 }}
            className="relative"
          >
            {/* Timeline connector */}
            {index < filteredLogs.length - 1 && (
              <div className="absolute left-3 top-10 bottom-0 w-0.5 bg-gray-700" style={{ height: 'calc(100% - 16px)' }} />
            )}

            <div className="relative pl-10">
              {/* Event Icon */}
              <div className={`absolute left-0 top-3 w-6 h-6 rounded-full flex items-center justify-center ${getEventTypeColor(log.eventType)} bg-gray-800 border border-gray-700`}>
                {eventTypeIcons[log.eventType]}
              </div>

              {/* Log Card */}
              <div
                className={`bg-gradient-to-br from-gray-800/50 to-gray-900/30 rounded-xl p-4 border transition-all cursor-pointer ${
                  expandedLogId === log.id
                    ? 'border-purple-500/50 shadow-lg shadow-purple-500/5'
                    : 'border-gray-700/40 hover:border-gray-600/60 hover:bg-gray-800/60'
                }`}
                onClick={() => setExpandedLogId(expandedLogId === log.id ? null : log.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <span className={`font-medium text-sm ${getEventTypeColor(log.eventType)}`}>
                        {eventTypeLabels[log.eventType]}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded-full ${getPriorityColor(log.priority)}`}>
                        {log.priority}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded-full border ${getStatusColor(log.status)}`}>
                        {getStatusLabel(log.status)}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 mt-1 text-sm text-gray-300">
                      <User className="w-3 h-3 text-gray-500" />
                      <span>{log.contactName}</span>
                      <span className="text-gray-600">|</span>
                      <Building2 className="w-3 h-3 text-gray-500" />
                      <span>{log.companyName}</span>
                    </div>

                    {/* Financial Amount Display */}
                    {(log as any).metadata?.amount !== undefined && (
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`text-lg font-semibold ${
                          ['invoice_paid', 'payment_received'].includes((log as any).metadata?.financialEventType || log.eventType)
                            ? 'text-green-400'
                            : ['invoice_overdue', 'payment_failed'].includes((log as any).metadata?.financialEventType || log.eventType)
                            ? 'text-red-400'
                            : 'text-purple-400'
                        }`}>
                          {formatCurrency((log as any).metadata.amount, (log as any).metadata.currency)}
                        </span>
                        {(log as any).metadata?.invoiceNumber && (
                          <span className="text-xs text-gray-500">
                            Invoice #{(log as any).metadata.invoiceNumber}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Channels */}
                    <div className="flex items-center space-x-1 mt-2">
                      {log.channels.map((channel) => (
                        <span
                          key={channel}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 bg-gray-700/50 rounded text-xs text-gray-400"
                        >
                          {getChannelIcon(channel)}
                          <span className="capitalize">{channel}</span>
                        </span>
                      ))}
                    </div>

                    {/* Action Buttons */}
                    {log.status === 'pending_approval' && (
                      <div className="flex items-center space-x-2 mt-3">
                        <button
                          onClick={(e) => handleApprove(log, e)}
                          disabled={actionLoading === log.id}
                          className="px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 text-green-400 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors disabled:opacity-50"
                        >
                          {actionLoading === log.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )}
                          <span>Approve & Send</span>
                        </button>
                        <button
                          onClick={(e) => openRejectModal(log, e)}
                          disabled={actionLoading === log.id}
                          className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors disabled:opacity-50"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Reject</span>
                        </button>
                      </div>
                    )}

                    {log.status === 'failed' && log.retryCount < 3 && (
                      <div className="flex items-center space-x-2 mt-3">
                        <button
                          onClick={(e) => handleRetry(log, e)}
                          disabled={actionLoading === log.id}
                          className="px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 rounded-lg text-xs font-medium flex items-center space-x-1 transition-colors disabled:opacity-50"
                        >
                          {actionLoading === log.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RotateCw className="w-3 h-3" />
                          )}
                          <span>Retry ({3 - log.retryCount} left)</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-end space-y-1">
                    <div className="flex items-center text-xs text-gray-500">
                      <Clock className="w-3 h-3 mr-1" />
                      {log.sentAt
                        ? formatDistanceToNow(new Date(log.sentAt), { addSuffix: true })
                        : formatDistanceToNow(log.createdAt, { addSuffix: true })}
                    </div>
                    {expandedLogId === log.id ? (
                      <ChevronUp className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    )}
                  </div>
                </div>

                {/* Expanded Content */}
                <AnimatePresence>
                  {expandedLogId === log.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 pt-3 border-t border-gray-700/50">
                        {/* Contact Info */}
                        <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                          <div>
                            <span className="text-gray-500">Email:</span>
                            <span className="ml-2 text-gray-300">{log.contactEmail}</span>
                          </div>
                          {log.contactPhone && (
                            <div>
                              <span className="text-gray-500">Phone:</span>
                              <span className="ml-2 text-gray-300">{log.contactPhone}</span>
                            </div>
                          )}
                        </div>

                        {/* Email Content Preview */}
                        {log.emailData && (
                          <div className="bg-gradient-to-br from-gray-900/60 to-gray-900/40 rounded-xl p-4 mb-3 border border-gray-700/30">
                            <div className="text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Email Subject</div>
                            <div className="text-sm text-white font-medium">{log.emailData.subject}</div>
                          </div>
                        )}

                        {/* SMS Content Preview */}
                        {log.smsData && (
                          <div className="bg-gradient-to-br from-gray-900/60 to-gray-900/40 rounded-xl p-4 mb-3 border border-gray-700/30">
                            <div className="text-xs text-gray-500 mb-1.5 uppercase tracking-wide">SMS Message</div>
                            <div className="text-sm text-white">{log.smsData.message}</div>
                          </div>
                        )}

                        {/* Slack Content Preview */}
                        {log.slackData && (
                          <div className="bg-gradient-to-br from-gray-900/60 to-gray-900/40 rounded-xl p-4 mb-3 border border-gray-700/30">
                            <div className="text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Slack Message</div>
                            <div className="text-sm text-purple-400 font-medium">{log.slackData.title}</div>
                            <div className="text-sm text-white mt-1">{log.slackData.message}</div>
                          </div>
                        )}

                        {/* Phone Script Preview */}
                        {log.phoneData && (
                          <div className="bg-gradient-to-br from-gray-900/60 to-gray-900/40 rounded-xl p-4 mb-3 border border-gray-700/30">
                            <div className="text-xs text-gray-500 mb-1.5 uppercase tracking-wide">Phone Script</div>
                            <div className="text-sm text-white">{log.phoneData.script}</div>
                            {log.phoneData.callbackRequired && (
                              <div className="text-xs text-orange-400 mt-2 flex items-center space-x-1">
                                <span className="w-1.5 h-1.5 bg-orange-400 rounded-full"></span>
                                <span>Callback required</span>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Personalization Info */}
                        {log.personalization && (
                          <div className="flex flex-wrap gap-2 text-xs">
                            {log.personalization.isLongTermClient && (
                              <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded">
                                Long-term Client
                              </span>
                            )}
                            <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded">
                              {log.personalization.relationshipDuration} days relationship
                            </span>
                            <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded capitalize">
                              {log.personalization.communicationGap} gap
                            </span>
                          </div>
                        )}

                        {/* Lifecycle Metrics */}
                        {log.metrics && (
                          <div className="flex flex-wrap gap-2 text-xs mt-2">
                            <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded capitalize">
                              {log.metrics.lifecycleStage} stage
                            </span>
                            <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded">
                              {log.metrics.daysSinceLastComm}d since last comm
                            </span>
                          </div>
                        )}

                        {/* Error Message */}
                        {log.status === 'failed' && log.errorMessage && (
                          <div className="mt-3 p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                            <div className="flex items-center space-x-2 text-red-400 text-sm">
                              <AlertTriangle className="w-4 h-4" />
                              <span>{log.errorMessage}</span>
                            </div>
                          </div>
                        )}

                        {/* Rejection Reason */}
                        {log.status === 'rejected' && log.rejectionReason && (
                          <div className="mt-3 p-2 bg-orange-500/10 border border-orange-500/30 rounded-lg">
                            <div className="text-orange-400 text-sm">
                              <div className="flex items-center space-x-2 mb-1">
                                <XCircle className="w-4 h-4" />
                                <span className="font-medium">Rejected</span>
                              </div>
                              <p className="text-gray-300">{log.rejectionReason}</p>
                              {log.rejectedAt && (
                                <p className="text-xs text-gray-500 mt-1">
                                  Rejected on {format(new Date(log.rejectedAt), 'MMM d, yyyy h:mm a')}
                                </p>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Timestamps */}
                        <div className="grid grid-cols-3 gap-3 mt-3 text-xs text-gray-500">
                          <div>
                            <span>Created: </span>
                            <span className="text-gray-400">{format(log.createdAt, 'MMM d, h:mm a')}</span>
                          </div>
                          {log.sentAt && (
                            <div>
                              <span>Sent: </span>
                              <span className="text-gray-400">{format(new Date(log.sentAt), 'MMM d, h:mm a')}</span>
                            </div>
                          )}
                          {log.deliveredAt && (
                            <div>
                              <span>Delivered: </span>
                              <span className="text-gray-400">{format(new Date(log.deliveredAt), 'MMM d, h:mm a')}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Load More */}
      {clientCommunicationLogs.length >= limit && (
        <button
          onClick={() => setFilters({ ...filters, limit: (filters.limit || limit) + 20 })}
          className="w-full mt-4 px-4 py-2 bg-gray-700/50 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors flex items-center justify-center space-x-2 text-sm"
        >
          <span>Load More</span>
        </button>
      )}

      {/* Reject Modal */}
      <AnimatePresence>
        {rejectModalLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setRejectModalLog(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-900 rounded-xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                  <XCircle className="w-5 h-5 text-red-400" />
                  <span>Reject Communication</span>
                </h3>
                <button
                  onClick={() => setRejectModalLog(null)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-gray-400 text-sm mb-2">
                  This will reject the communication to <span className="text-white">{rejectModalLog.contactName}</span> at <span className="text-white">{rejectModalLog.companyName}</span>.
                </p>
                <p className="text-gray-500 text-xs">
                  The email will not be sent and will be marked as rejected.
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">
                  Reason for rejection (optional)
                </label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter reason for rejection..."
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:border-red-500 focus:outline-none resize-none"
                  rows={3}
                />
              </div>

              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setRejectModalLog(null)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={actionLoading === rejectModalLog.id}
                  className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 rounded-lg text-sm font-medium flex items-center space-x-2 transition-colors disabled:opacity-50"
                >
                  {actionLoading === rejectModalLog.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <XCircle className="w-4 h-4" />
                  )}
                  <span>Reject Communication</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedLog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedLog(null)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-900 rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Communication Details</h3>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              {/* Modal content would go here with full details */}
              <div className="text-gray-400">
                Full communication details for {selectedLog.companyName}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClientCommunicationLog;
