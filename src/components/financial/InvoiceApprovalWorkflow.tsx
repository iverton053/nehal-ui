import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  FileText,
  User,
  MessageSquare,
  ChevronRight,
  Eye,
  X,
  Loader2,
  Send,
  Filter,
  Search,
  Calendar,
  DollarSign,
  Building,
  CheckCircle2,
  History,
  Shield,
  UserCheck
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { Invoice } from '../../types/financial';
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { apiClient } from '../../services/api';

interface ApprovalAction {
  id: string;
  invoice_id: string;
  action: 'approved' | 'rejected' | 'returned' | 'submitted';
  approver: string;
  comment: string;
  timestamp: string;
}

interface ApprovalLevel {
  level: number;
  name: string;
  min_amount: number;
  max_amount: number | null;
  approvers: string[];
}

const APPROVAL_LEVELS: ApprovalLevel[] = [
  { level: 1, name: 'Manager Approval', min_amount: 0, max_amount: 50000, approvers: ['Project Manager', 'Account Manager'] },
  { level: 2, name: 'Director Approval', min_amount: 50000, max_amount: 200000, approvers: ['Finance Director', 'Operations Director'] },
  { level: 3, name: 'Executive Approval', min_amount: 200000, max_amount: null, approvers: ['CFO', 'CEO'] },
];

const InvoiceApprovalWorkflow: React.FC = () => {
  const {
    invoices,
    loading,
    updateInvoice,
    sendInvoice,
  } = useFinancialStore();

  // Local state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [approvalComment, setApprovalComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('pending');

  // Approval history from API
  const [approvalHistory, setApprovalHistory] = useState<ApprovalAction[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch approval history from API
  const fetchApprovalHistory = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const response = await apiClient.get('/api/financial/approval-history');
      const history = (response.data.history || response.data || []).map((h: any) => ({
        id: h._id || h.id,
        invoice_id: h.invoiceId || h.invoice_id,
        action: h.action,
        approver: h.approver || h.approverName,
        comment: h.comment || h.notes || '',
        timestamp: h.timestamp || h.createdAt
      }));
      setApprovalHistory(history);
    } catch (error) {
      console.error('Failed to fetch approval history:', error);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchApprovalHistory();
  }, [fetchApprovalHistory]);

  // Get required approval level based on amount
  const getApprovalLevel = (amount: number): ApprovalLevel => {
    for (const level of APPROVAL_LEVELS) {
      if (amount >= level.min_amount && (level.max_amount === null || amount < level.max_amount)) {
        return level;
      }
    }
    return APPROVAL_LEVELS[0];
  };

  // Get approval status for invoice
  const getApprovalStatus = (invoice: Invoice): 'pending' | 'approved' | 'rejected' | 'returned' => {
    const history = approvalHistory.filter(h => h.invoice_id === invoice.id || h.invoice_id === invoice._id);
    const lastAction = history[history.length - 1];
    if (!lastAction) return 'pending';
    return lastAction.action === 'submitted' ? 'pending' : lastAction.action;
  };

  // Filter invoices that need approval (draft status)
  const invoicesForApproval = useMemo(() => {
    let filtered = invoices.filter(inv => inv.status === 'draft');

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(inv =>
        inv.invoice_number?.toLowerCase().includes(query) ||
        inv.client?.name?.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(inv => getApprovalStatus(inv) === statusFilter);
    }

    return filtered;
  }, [invoices, searchQuery, statusFilter, approvalHistory]);

  // Summary stats
  const stats = useMemo(() => {
    const draftInvoices = invoices.filter(inv => inv.status === 'draft');
    const pendingApproval = draftInvoices.filter(inv => getApprovalStatus(inv) === 'pending');
    const approved = draftInvoices.filter(inv => getApprovalStatus(inv) === 'approved');
    const rejected = draftInvoices.filter(inv => getApprovalStatus(inv) === 'rejected');
    const totalPendingValue = pendingApproval.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

    return {
      total: draftInvoices.length,
      pending: pendingApproval.length,
      approved: approved.length,
      rejected: rejected.length,
      totalPendingValue,
    };
  }, [invoices, approvalHistory]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'rejected':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'returned':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      default:
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4" />;
      case 'rejected':
        return <XCircle className="w-4 h-4" />;
      case 'returned':
        return <AlertTriangle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const handleApprove = async () => {
    if (!selectedInvoice) return;
    setIsProcessing(true);

    try {
      // Add to approval history
      const newAction: ApprovalAction = {
        id: `ah_${Date.now()}`,
        invoice_id: selectedInvoice.id || selectedInvoice._id,
        action: 'approved',
        approver: 'Current User', // In production, get from auth context
        comment: approvalComment || 'Approved',
        timestamp: new Date().toISOString()
      };
      setApprovalHistory(prev => [...prev, newAction]);

      // Update invoice status to 'sent' after approval
      await updateInvoice(selectedInvoice.id || selectedInvoice._id, { status: 'sent' });

      setShowApprovalModal(false);
      setSelectedInvoice(null);
      setApprovalComment('');
    } catch (error) {
      console.error('Error approving invoice:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedInvoice || !approvalComment) return;
    setIsProcessing(true);

    try {
      const newAction: ApprovalAction = {
        id: `ah_${Date.now()}`,
        invoice_id: selectedInvoice.id || selectedInvoice._id,
        action: 'rejected',
        approver: 'Current User',
        comment: approvalComment,
        timestamp: new Date().toISOString()
      };
      setApprovalHistory(prev => [...prev, newAction]);

      setShowApprovalModal(false);
      setSelectedInvoice(null);
      setApprovalComment('');
    } catch (error) {
      console.error('Error rejecting invoice:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReturn = async () => {
    if (!selectedInvoice || !approvalComment) return;
    setIsProcessing(true);

    try {
      const newAction: ApprovalAction = {
        id: `ah_${Date.now()}`,
        invoice_id: selectedInvoice.id || selectedInvoice._id,
        action: 'returned',
        approver: 'Current User',
        comment: approvalComment,
        timestamp: new Date().toISOString()
      };
      setApprovalHistory(prev => [...prev, newAction]);

      setShowApprovalModal(false);
      setSelectedInvoice(null);
      setApprovalComment('');
    } catch (error) {
      console.error('Error returning invoice:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendAfterApproval = async (invoiceId: string) => {
    try {
      await sendInvoice(invoiceId);
    } catch (error) {
      console.error('Error sending invoice:', error);
    }
  };

  const getInvoiceHistory = (invoiceId: string) => {
    return approvalHistory.filter(h => h.invoice_id === invoiceId);
  };

  const isLoading = loading.invoices;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Shield className="text-purple-400" />
            Invoice Approval Workflow
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            Review and approve invoices before sending to clients
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Pending Approval</p>
              <p className="text-2xl font-bold text-white">{stats.pending}</p>
            </div>
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <Clock className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Approved</p>
              <p className="text-2xl font-bold text-white">{stats.approved}</p>
            </div>
            <div className="p-3 bg-green-500/20 rounded-xl">
              <CheckCircle className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Rejected</p>
              <p className="text-2xl font-bold text-white">{stats.rejected}</p>
            </div>
            <div className="p-3 bg-red-500/20 rounded-xl">
              <XCircle className="w-6 h-6 text-red-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Pending Value</p>
              <p className="text-2xl font-bold text-white">{formatCurrency(stats.totalPendingValue)}</p>
            </div>
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <DollarSign className="w-6 h-6 text-purple-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Approval Levels Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-5"
      >
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-purple-400" />
          Approval Levels
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {APPROVAL_LEVELS.map((level, index) => (
            <div
              key={level.level}
              className="p-4 bg-gray-800/50 rounded-lg border border-gray-700/50"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  index === 0 ? 'bg-blue-500/20 text-blue-400' :
                  index === 1 ? 'bg-yellow-500/20 text-yellow-400' :
                  'bg-red-500/20 text-red-400'
                }`}>
                  L{level.level}
                </div>
                <span className="font-medium text-white">{level.name}</span>
              </div>
              <p className="text-sm text-gray-400 mb-2">
                {formatCurrency(level.min_amount)} - {level.max_amount ? formatCurrency(level.max_amount) : 'Unlimited'}
              </p>
              <div className="flex flex-wrap gap-1">
                {level.approvers.map(approver => (
                  <span
                    key={approver}
                    className="text-xs px-2 py-1 bg-gray-700 rounded text-gray-300"
                  >
                    {approver}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Filters */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="returned">Returned</option>
          </select>
        </div>
      </div>

      {/* Invoice List */}
      <div className="bg-gray-800/50 border border-gray-700/50 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading invoices...</p>
          </div>
        ) : invoicesForApproval.length === 0 ? (
          <div className="p-12 text-center">
            <CheckCircle2 className="w-16 h-16 text-green-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">All caught up!</h3>
            <p className="text-gray-400">No invoices pending approval</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Invoice</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Client</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Approval Level</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {invoicesForApproval.map((invoice, index) => {
                  const approvalLevel = getApprovalLevel(invoice.total_amount || 0);
                  const status = getApprovalStatus(invoice);
                  const history = getInvoiceHistory(invoice.id || invoice._id);

                  return (
                    <motion.tr
                      key={invoice.id || invoice._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-500/20 rounded-lg">
                            <FileText className="w-5 h-5 text-purple-400" />
                          </div>
                          <div>
                            <div className="font-medium text-white">{invoice.invoice_number}</div>
                            <div className="text-sm text-gray-400">
                              {invoice.issue_date ? format(parseISO(invoice.issue_date), 'MMM dd, yyyy') : 'N/A'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Building className="w-4 h-4 text-gray-400" />
                          <span className="text-white">{invoice.client?.name || 'Unknown'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{formatCurrency(invoice.total_amount || 0)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                          approvalLevel.level === 1 ? 'bg-blue-500/10 text-blue-400' :
                          approvalLevel.level === 2 ? 'bg-yellow-500/10 text-yellow-400' :
                          'bg-red-500/10 text-red-400'
                        }`}>
                          <span>L{approvalLevel.level}</span>
                          <span>{approvalLevel.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs border ${getStatusColor(status)}`}>
                          {getStatusIcon(status)}
                          <span className="capitalize">{status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {status === 'pending' && (
                            <button
                              onClick={() => {
                                setSelectedInvoice(invoice);
                                setShowApprovalModal(true);
                              }}
                              className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                              title="Review & Approve"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                          )}
                          {status === 'approved' && (
                            <button
                              onClick={() => handleSendAfterApproval(invoice.id || invoice._id)}
                              className="p-2 text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                              title="Send to Client"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedInvoice(invoice);
                              setShowHistoryModal(true);
                            }}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="View History"
                          >
                            <History className="w-4 h-4" />
                          </button>
                          <button
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="View Invoice"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approval Modal */}
      <AnimatePresence>
        {showApprovalModal && selectedInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Review Invoice</h3>
                <button
                  onClick={() => {
                    setShowApprovalModal(false);
                    setSelectedInvoice(null);
                    setApprovalComment('');
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Invoice Details */}
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Invoice Number</p>
                    <p className="text-white font-medium">{selectedInvoice.invoice_number}</p>
                  </div>
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Client</p>
                    <p className="text-white font-medium">{selectedInvoice.client?.name || 'Unknown'}</p>
                  </div>
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Amount</p>
                    <p className="text-white font-bold text-lg">{formatCurrency(selectedInvoice.total_amount || 0)}</p>
                  </div>
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm">Due Date</p>
                    <p className="text-white font-medium">
                      {selectedInvoice.due_date ? format(parseISO(selectedInvoice.due_date), 'MMM dd, yyyy') : 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Approval Level */}
                <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-5 h-5 text-purple-400" />
                    <span className="font-medium text-white">Required Approval Level</span>
                  </div>
                  <p className="text-gray-300">
                    {getApprovalLevel(selectedInvoice.total_amount || 0).name} -
                    Approvers: {getApprovalLevel(selectedInvoice.total_amount || 0).approvers.join(', ')}
                  </p>
                </div>

                {/* Items Preview */}
                {selectedInvoice.items && selectedInvoice.items.length > 0 && (
                  <div className="p-4 bg-gray-700/50 rounded-lg">
                    <p className="text-gray-400 text-sm mb-2">Line Items</p>
                    <div className="space-y-2">
                      {selectedInvoice.items.slice(0, 3).map((item, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-gray-300">{item.description}</span>
                          <span className="text-white">{formatCurrency(item.amount)}</span>
                        </div>
                      ))}
                      {selectedInvoice.items.length > 3 && (
                        <p className="text-gray-400 text-xs">+{selectedInvoice.items.length - 3} more items</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Comment */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Comment (required for reject/return)
                </label>
                <textarea
                  value={approvalComment}
                  onChange={(e) => setApprovalComment(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  rows={3}
                  placeholder="Add your approval comment..."
                />
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={handleApprove}
                  disabled={isProcessing}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle className="w-4 h-4" />
                  )}
                  <span>Approve</span>
                </button>
                <button
                  onClick={handleReturn}
                  disabled={isProcessing || !approvalComment}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Return for Revision</span>
                </button>
                <button
                  onClick={handleReject}
                  disabled={isProcessing || !approvalComment}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History Modal */}
      <AnimatePresence>
        {showHistoryModal && selectedInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-gray-800 rounded-xl p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Approval History</h3>
                <button
                  onClick={() => {
                    setShowHistoryModal(false);
                    setSelectedInvoice(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="mb-4 p-3 bg-gray-700/50 rounded-lg">
                <p className="text-gray-400 text-sm">Invoice</p>
                <p className="text-white font-medium">{selectedInvoice.invoice_number}</p>
              </div>

              {/* Timeline */}
              <div className="space-y-4">
                {getInvoiceHistory(selectedInvoice.id || selectedInvoice._id).length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <History className="w-12 h-12 mx-auto mb-3 opacity-50" />
                    <p>No approval history yet</p>
                  </div>
                ) : (
                  getInvoiceHistory(selectedInvoice.id || selectedInvoice._id).map((action, index) => (
                    <div key={action.id} className="relative pl-6">
                      {index < getInvoiceHistory(selectedInvoice.id || selectedInvoice._id).length - 1 && (
                        <div className="absolute left-2 top-6 bottom-0 w-0.5 bg-gray-700" />
                      )}
                      <div className={`absolute left-0 top-1 w-4 h-4 rounded-full flex items-center justify-center ${
                        action.action === 'approved' ? 'bg-green-500/20' :
                        action.action === 'rejected' ? 'bg-red-500/20' :
                        action.action === 'returned' ? 'bg-yellow-500/20' :
                        'bg-blue-500/20'
                      }`}>
                        {getStatusIcon(action.action)}
                      </div>
                      <div className="p-3 bg-gray-700/50 rounded-lg">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-white capitalize">{action.action}</span>
                          <span className="text-xs text-gray-400">
                            {formatDistanceToNow(parseISO(action.timestamp), { addSuffix: true })}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
                          <User className="w-3 h-3" />
                          <span>{action.approver}</span>
                        </div>
                        {action.comment && (
                          <div className="flex items-start gap-2 text-sm text-gray-300">
                            <MessageSquare className="w-3 h-3 mt-1 flex-shrink-0" />
                            <span>{action.comment}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-6">
                <button
                  onClick={() => {
                    setShowHistoryModal(false);
                    setSelectedInvoice(null);
                  }}
                  className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InvoiceApprovalWorkflow;
