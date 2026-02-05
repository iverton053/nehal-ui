import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  MoreVertical,
  Zap,
  Calendar,
  DollarSign,
  Users,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Pause,
  Play,
  X,
  Edit2,
  Trash2,
  Eye,
  Loader2,
  RefreshCw,
  Ban,
  Download,
  ChevronDown
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { Subscription, Client, Service } from '../../types/financial';
import { format, parseISO, addMonths, addDays, addYears } from 'date-fns';
import { exportToCSV, exportToExcel, exportToPDF, transformSubscriptionsForExport, generateHTMLTable, generateSummaryHTML, formatCurrencyForExport } from '../../utils/exportUtils';

interface SubscriptionManagementProps {
  isOverview?: boolean;
}

interface SubscriptionFormData {
  client_id: string;
  service_id: string;
  plan_name: string;
  billing_cycle: 'monthly' | 'quarterly' | 'yearly';
  amount: number;
  currency: string;
  status: 'active' | 'paused' | 'cancelled';
  start_date: string;
  trial_days: number;
}

const initialFormData: SubscriptionFormData = {
  client_id: '',
  service_id: '',
  plan_name: '',
  billing_cycle: 'monthly',
  amount: 0,
  currency: 'INR',
  status: 'active',
  start_date: new Date().toISOString().split('T')[0],
  trial_days: 0
};

const SubscriptionManagement: React.FC<SubscriptionManagementProps> = ({ isOverview = false }) => {
  const {
    subscriptions,
    clients,
    services,
    loading,
    fetchSubscriptions,
    fetchClients,
    fetchServices,
    createSubscription,
    updateSubscription,
    cancelSubscription,
    pauseSubscription,
    resumeSubscription,
    getMRR,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Local state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedSubscription, setSelectedSubscription] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cycleFilter, setCycleFilter] = useState('all');
  const [formData, setFormData] = useState<SubscriptionFormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [mrrData, setMrrData] = useState<any>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([
        fetchSubscriptions(),
        fetchClients(),
        fetchServices()
      ]);
      try {
        const mrr = await getMRR();
        setMrrData(mrr);
      } catch (error) {
        console.error('Error fetching MRR:', error);
      }
    };
    loadData();
  }, [fetchSubscriptions, fetchClients, fetchServices, getMRR]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return 'N/A';
    try {
      return format(parseISO(dateString), 'MMM dd, yyyy');
    } catch {
      return 'N/A';
    }
  };

  // Filter subscriptions
  const filteredSubscriptions = useMemo(() => {
    let filtered = [...subscriptions];

    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      filtered = filtered.filter(sub =>
        sub.plan_name?.toLowerCase().includes(query) ||
        sub.client?.name?.toLowerCase().includes(query) ||
        sub.service?.name?.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(sub => sub.status === statusFilter);
    }

    if (cycleFilter !== 'all') {
      filtered = filtered.filter(sub => sub.billing_cycle === cycleFilter);
    }

    return filtered;
  }, [subscriptions, searchTerm, statusFilter, cycleFilter]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const active = subscriptions.filter(s => s.status === 'active');
    const paused = subscriptions.filter(s => s.status === 'paused');
    const cancelled = subscriptions.filter(s => s.status === 'cancelled');

    const calculateMRR = (subs: any[]) => {
      return subs.reduce((sum, sub) => {
        if (sub.status !== 'active') return sum;
        const amount = sub.amount || 0;
        switch (sub.billing_cycle) {
          case 'yearly': return sum + (amount / 12);
          case 'quarterly': return sum + (amount / 3);
          default: return sum + amount;
        }
      }, 0);
    };

    const mrr = mrrData?.current_mrr || calculateMRR(subscriptions);
    const arr = mrr * 12;

    return {
      total: subscriptions.length,
      active: active.length,
      paused: paused.length,
      cancelled: cancelled.length,
      mrr,
      arr,
      averageValue: active.length > 0 ? mrr / active.length : 0
    };
  }, [subscriptions, mrrData]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'paused':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'cancelled':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'expired':
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'paused':
        return <Pause className="w-4 h-4" />;
      case 'cancelled':
        return <Ban className="w-4 h-4" />;
      case 'expired':
        return <Clock className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const getCycleLabel = (cycle: string) => {
    switch (cycle) {
      case 'monthly': return 'Monthly';
      case 'quarterly': return 'Quarterly';
      case 'yearly': return 'Yearly';
      default: return cycle;
    }
  };

  const calculateNextBillingDate = (startDate: string, cycle: string) => {
    if (!startDate) return null;
    try {
      const start = parseISO(startDate);
      const now = new Date();

      let nextDate = start;
      while (nextDate <= now) {
        switch (cycle) {
          case 'yearly':
            nextDate = addYears(nextDate, 1);
            break;
          case 'quarterly':
            nextDate = addMonths(nextDate, 3);
            break;
          default:
            nextDate = addMonths(nextDate, 1);
        }
      }
      return nextDate;
    } catch {
      return null;
    }
  };

  const handleOpenCreate = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (subscription: any) => {
    const client = clients.find(c => c.id === subscription.client_id || c._id === subscription.client_id);
    const service = services.find(s => s.id === subscription.service_id || s._id === subscription.service_id);

    setFormData({
      client_id: subscription.client_id || subscription.client?._id || '',
      service_id: subscription.service_id || subscription.service?._id || '',
      plan_name: subscription.plan_name || '',
      billing_cycle: subscription.billing_cycle || 'monthly',
      amount: subscription.amount || 0,
      currency: subscription.currency || 'INR',
      status: subscription.status || 'active',
      start_date: subscription.start_date?.split('T')[0] || subscription.created_at?.split('T')[0] || '',
      trial_days: 0
    });
    setSelectedSubscription(subscription);
    setIsEditing(true);
    setShowCreateModal(true);
    setActiveDropdown(null);
  };

  const handleViewDetails = (subscription: any) => {
    setSelectedSubscription(subscription);
    setShowDetailModal(true);
    setActiveDropdown(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const startDate = new Date(formData.start_date);
      const trialEndDate = formData.trial_days > 0
        ? addDays(startDate, formData.trial_days)
        : null;

      const nextBillingDate = calculateNextBillingDate(formData.start_date, formData.billing_cycle);

      const subscriptionData = {
        client_id: formData.client_id,
        service_id: formData.service_id,
        plan_name: formData.plan_name,
        billing_cycle: formData.billing_cycle,
        amount: formData.amount,
        currency: formData.currency,
        status: formData.status,
        next_billing_date: nextBillingDate?.toISOString(),
        trial_end_date: trialEndDate?.toISOString(),
      };

      if (isEditing && selectedSubscription) {
        await updateSubscription(selectedSubscription.id || selectedSubscription._id, subscriptionData);
        showSuccess('Subscription Updated', 'Subscription has been updated successfully');
      } else {
        await createSubscription(subscriptionData);
        showSuccess('Subscription Created', 'New subscription has been created successfully');
      }

      setShowCreateModal(false);
      setFormData(initialFormData);
      setSelectedSubscription(null);
      setIsEditing(false);

      // Refresh MRR
      try {
        const mrr = await getMRR();
        setMrrData(mrr);
      } catch (error) {
        console.error('Error refreshing MRR:', error);
      }
    } catch (error) {
      console.error('Error saving subscription:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePauseResume = async (subscription: any) => {
    const subId = subscription.id || subscription._id;
    try {
      if (subscription.status === 'paused') {
        await resumeSubscription(subId);
        showSuccess('Subscription Resumed', 'Subscription has been resumed');
      } else {
        await pauseSubscription(subId);
        showSuccess('Subscription Paused', 'Subscription has been paused');
      }
      setActiveDropdown(null);
    } catch (error) {
      console.error('Error updating subscription:', error);
    }
  };

  const handleCancel = async (subscription: any) => {
    const subId = subscription.id || subscription._id;
    if (window.confirm('Are you sure you want to cancel this subscription? This action cannot be undone.')) {
      try {
        await cancelSubscription(subId, 'Cancelled by user');
        showSuccess('Subscription Cancelled', 'Subscription has been cancelled');
        setActiveDropdown(null);
      } catch (error) {
        console.error('Error cancelling subscription:', error);
      }
    }
  };

  const isLoading = loading.subscriptions || loading.clients || loading.services;
  const displaySubscriptions = isOverview ? filteredSubscriptions.slice(0, 5) : filteredSubscriptions;

  // Overview mode
  if (isOverview) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Subscriptions</h2>
            <p className="text-gray-400 text-sm">Manage recurring revenue</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Subscription</span>
          </motion.button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-emerald-600/20 to-green-600/20 rounded-xl p-4 border border-emerald-500/20">
            <p className="text-gray-400 text-sm">Monthly Revenue (MRR)</p>
            <p className="text-2xl font-bold text-emerald-400">{formatCurrency(summaryStats.mrr)}</p>
          </div>
          <div className="bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-xl p-4 border border-purple-500/20">
            <p className="text-gray-400 text-sm">Active Subscriptions</p>
            <p className="text-2xl font-bold text-purple-400">{summaryStats.active}</p>
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-dark-card rounded-lg animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-dark-hover rounded-lg"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-dark-hover rounded w-32"></div>
                      <div className="h-3 bg-dark-hover rounded w-24"></div>
                    </div>
                  </div>
                  <div className="h-6 bg-dark-hover rounded w-20"></div>
                </div>
              ))}
            </div>
          ) : displaySubscriptions.length === 0 ? (
            <div className="p-12 text-center">
              <Zap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-400 mb-2">No subscriptions found</h3>
              <p className="text-gray-400 mb-4">Start generating recurring revenue with your first subscription</p>
              <button
                onClick={handleOpenCreate}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Create Subscription
              </button>
            </div>
          ) : (
            <div className="divide-y divide-dark-border">
              {displaySubscriptions.map((subscription) => (
                <div
                  key={subscription.id || subscription._id}
                  className="p-4 hover:bg-gray-800/30 transition-colors cursor-pointer"
                  onClick={() => handleViewDetails(subscription)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center">
                        <Zap className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-medium text-white">{subscription.plan_name || subscription.service?.name}</h3>
                        <p className="text-sm text-gray-400">{subscription.client?.name || 'Unknown Client'}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-white">{formatCurrency(subscription.amount)}</p>
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 text-xs rounded-full border ${getStatusColor(subscription.status)}`}>
                        {getStatusIcon(subscription.status)}
                        <span className="capitalize">{subscription.status}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {subscriptions.length > 5 && (
            <div className="p-4 border-t border-dark-border text-center">
              <button className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors">
                View All Subscriptions ({subscriptions.length})
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full page view
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Subscription Management</h1>
          <p className="text-gray-400 mt-1">Manage recurring client subscriptions and revenue</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchSubscriptions()}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5" />
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl flex items-center space-x-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {showExportMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-50"
                >
                  <div className="py-1">
                    <button
                      onClick={() => {
                        const data = transformSubscriptionsForExport(filteredSubscriptions);
                        exportToCSV(data, 'subscriptions');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        const data = transformSubscriptionsForExport(filteredSubscriptions);
                        exportToExcel(data, 'subscriptions');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as Excel
                    </button>
                    <button
                      onClick={() => {
                        const data = transformSubscriptionsForExport(filteredSubscriptions);
                        const summaryHtml = generateSummaryHTML([
                          { label: 'MRR', value: formatCurrencyForExport(stats.mrr) },
                          { label: 'ARR', value: formatCurrencyForExport(stats.arr) },
                          { label: 'Active', value: stats.activeSubscriptions.toString() },
                        ]);
                        const tableHtml = generateHTMLTable(data, 'Subscription List');
                        exportToPDF('Subscription Report', summaryHtml + tableHtml, 'subscriptions');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as PDF
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Subscription</span>
          </motion.button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Monthly Recurring Revenue</p>
              <p className="text-3xl font-bold text-emerald-400">{formatCurrency(summaryStats.mrr)}</p>
            </div>
            <div className="p-3 bg-emerald-500/20 rounded-xl">
              <TrendingUp className="w-6 h-6 text-emerald-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Annual Recurring Revenue</p>
              <p className="text-3xl font-bold text-blue-400">{formatCurrency(summaryStats.arr)}</p>
            </div>
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Subscriptions</p>
              <p className="text-3xl font-bold text-white">{summaryStats.active}</p>
            </div>
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Zap className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-4 text-sm">
            <span className="text-yellow-400">{summaryStats.paused} paused</span>
            <span className="text-gray-400">{summaryStats.cancelled} cancelled</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Subscription Value</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(summaryStats.averageValue)}</p>
            </div>
            <div className="p-3 bg-orange-500/20 rounded-xl">
              <Users className="w-6 h-6 text-orange-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search subscriptions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={cycleFilter}
            onChange={(e) => setCycleFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Cycles</option>
            <option value="monthly">Monthly</option>
            <option value="quarterly">Quarterly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
      </div>

      {/* Subscriptions Table */}
      <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading subscriptions...</p>
          </div>
        ) : filteredSubscriptions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-card">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Subscription</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Client</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Billing</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Amount</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Next Billing</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {filteredSubscriptions.map((subscription, index) => {
                  const subId = subscription.id || subscription._id;
                  const nextBilling = subscription.next_billing_date
                    ? parseISO(subscription.next_billing_date)
                    : calculateNextBillingDate(subscription.created_at, subscription.billing_cycle);

                  return (
                    <motion.tr
                      key={subId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Zap className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <div className="font-medium text-white">{subscription.plan_name || 'Subscription'}</div>
                            <div className="text-sm text-gray-400">{subscription.service?.name || 'Service'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{subscription.client?.name || 'Unknown'}</div>
                        <div className="text-sm text-gray-400">{subscription.client?.company}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 text-xs rounded-full bg-gray-700 text-gray-300">
                          {getCycleLabel(subscription.billing_cycle)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{formatCurrency(subscription.amount)}</div>
                        <div className="text-sm text-gray-400">
                          {subscription.billing_cycle === 'yearly' ? '/year' :
                           subscription.billing_cycle === 'quarterly' ? '/quarter' : '/month'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(subscription.status)}`}>
                          {getStatusIcon(subscription.status)}
                          <span className="capitalize">{subscription.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-300">
                          {nextBilling ? format(nextBilling, 'MMM dd, yyyy') : 'N/A'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2 relative">
                          <button
                            onClick={() => handleViewDetails(subscription)}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(subscription)}
                            className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDropdown(activeDropdown === subId ? null : subId);
                              }}
                              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {activeDropdown === subId && (
                              <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50">
                                <div className="py-1">
                                  {subscription.status !== 'cancelled' && (
                                    <>
                                      {subscription.status === 'paused' ? (
                                        <button
                                          onClick={() => handlePauseResume(subscription)}
                                          className="w-full px-4 py-2 text-left text-sm text-green-400 hover:bg-gray-700 flex items-center space-x-2"
                                        >
                                          <Play className="w-4 h-4" />
                                          <span>Resume Subscription</span>
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() => handlePauseResume(subscription)}
                                          className="w-full px-4 py-2 text-left text-sm text-yellow-400 hover:bg-gray-700 flex items-center space-x-2"
                                        >
                                          <Pause className="w-4 h-4" />
                                          <span>Pause Subscription</span>
                                        </button>
                                      )}
                                      <button
                                        onClick={() => handleCancel(subscription)}
                                        className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-700 flex items-center space-x-2"
                                      >
                                        <Ban className="w-4 h-4" />
                                        <span>Cancel Subscription</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <Zap className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No subscriptions found</h3>
            <p className="text-gray-400 mb-6">
              {searchTerm || statusFilter !== 'all' || cycleFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Start generating recurring revenue with your first subscription'
              }
            </p>
            {!searchTerm && statusFilter === 'all' && cycleFilter === 'all' && (
              <button
                onClick={handleOpenCreate}
                className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors mx-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Create Your First Subscription</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">
                  {isEditing ? 'Edit Subscription' : 'Create New Subscription'}
                </h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Client Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Client *</label>
                  <select
                    value={formData.client_id}
                    onChange={(e) => setFormData(prev => ({ ...prev, client_id: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Select a client</option>
                    {clients.map(client => (
                      <option key={client.id || client._id} value={client.id || client._id}>
                        {client.name} {client.company && `(${client.company})`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Service Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Service *</label>
                  <select
                    value={formData.service_id}
                    onChange={(e) => {
                      const service = services.find(s => (s.id || s._id) === e.target.value);
                      setFormData(prev => ({
                        ...prev,
                        service_id: e.target.value,
                        plan_name: service?.name || prev.plan_name,
                        amount: service?.base_price || prev.amount
                      }));
                    }}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Select a service</option>
                    {services.map(service => (
                      <option key={service.id || service._id} value={service.id || service._id}>
                        {service.name} - {formatCurrency(service.base_price)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Plan Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Plan Name *</label>
                  <input
                    type="text"
                    value={formData.plan_name}
                    onChange={(e) => setFormData(prev => ({ ...prev, plan_name: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                    placeholder="e.g., Premium SEO Package"
                  />
                </div>

                {/* Billing Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Billing Cycle *</label>
                    <select
                      value={formData.billing_cycle}
                      onChange={(e) => setFormData(prev => ({ ...prev, billing_cycle: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Amount *</label>
                    <input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>

                {/* Start Date & Trial */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={formData.start_date}
                      onChange={(e) => setFormData(prev => ({ ...prev, start_date: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Trial Days</label>
                    <input
                      type="number"
                      value={formData.trial_days}
                      onChange={(e) => setFormData(prev => ({ ...prev, trial_days: parseInt(e.target.value) || 0 }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      min="0"
                      placeholder="0"
                    />
                  </div>
                </div>

                {/* Status (for editing) */}
                {isEditing && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      <option value="active">Active</option>
                      <option value="paused">Paused</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                )}

                {/* MRR Preview */}
                <div className="bg-gray-700/50 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Monthly Value:</span>
                    <span className="font-bold text-emerald-400">
                      {formatCurrency(
                        formData.billing_cycle === 'yearly' ? formData.amount / 12 :
                        formData.billing_cycle === 'quarterly' ? formData.amount / 3 :
                        formData.amount
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-gray-400">Annual Value:</span>
                    <span className="font-bold text-blue-400">
                      {formatCurrency(
                        formData.billing_cycle === 'yearly' ? formData.amount :
                        formData.billing_cycle === 'quarterly' ? formData.amount * 4 :
                        formData.amount * 12
                      )}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end space-x-3 pt-4 border-t border-dark-border">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <span>{isEditing ? 'Update Subscription' : 'Create Subscription'}</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subscription Detail Modal */}
      <AnimatePresence>
        {showDetailModal && selectedSubscription && (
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
                    <Zap className="w-7 h-7 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{selectedSubscription.plan_name}</h3>
                    <p className="text-gray-400">{selectedSubscription.client?.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Status Badge */}
              <div className="mb-6">
                <span className={`inline-flex items-center space-x-2 px-3 py-1.5 rounded-full border ${getStatusColor(selectedSubscription.status)}`}>
                  {getStatusIcon(selectedSubscription.status)}
                  <span className="capitalize font-medium">{selectedSubscription.status}</span>
                </span>
              </div>

              {/* Details Grid */}
              <div className="space-y-4 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Billing Amount</p>
                    <p className="text-xl font-bold text-white">{formatCurrency(selectedSubscription.amount)}</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Billing Cycle</p>
                    <p className="text-xl font-bold text-white">{getCycleLabel(selectedSubscription.billing_cycle)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Monthly Value</p>
                    <p className="text-xl font-bold text-emerald-400">
                      {formatCurrency(
                        selectedSubscription.billing_cycle === 'yearly' ? selectedSubscription.amount / 12 :
                        selectedSubscription.billing_cycle === 'quarterly' ? selectedSubscription.amount / 3 :
                        selectedSubscription.amount
                      )}
                    </p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Next Billing</p>
                    <p className="text-lg font-bold text-white">
                      {selectedSubscription.next_billing_date
                        ? formatDate(selectedSubscription.next_billing_date)
                        : 'N/A'}
                    </p>
                  </div>
                </div>

                <div className="bg-gray-700/50 rounded-lg p-4">
                  <p className="text-gray-400 text-sm">Service</p>
                  <p className="text-white font-medium">{selectedSubscription.service?.name || 'N/A'}</p>
                  <p className="text-gray-400 text-sm mt-1">{selectedSubscription.service?.description}</p>
                </div>

                {selectedSubscription.last_billing_date && (
                  <div className="bg-gray-700/50 rounded-lg p-4">
                    <p className="text-gray-400 text-sm">Last Billed</p>
                    <p className="text-white font-medium">{formatDate(selectedSubscription.last_billing_date)}</p>
                  </div>
                )}

                {selectedSubscription.trial_end_date && new Date(selectedSubscription.trial_end_date) > new Date() && (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
                    <p className="text-yellow-400 text-sm">Trial Period</p>
                    <p className="text-white font-medium">Ends {formatDate(selectedSubscription.trial_end_date)}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex justify-between pt-4 border-t border-dark-border">
                <div className="flex space-x-2">
                  {selectedSubscription.status !== 'cancelled' && (
                    <>
                      {selectedSubscription.status === 'paused' ? (
                        <button
                          onClick={() => {
                            handlePauseResume(selectedSubscription);
                            setShowDetailModal(false);
                          }}
                          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Play className="w-4 h-4" />
                          <span>Resume</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            handlePauseResume(selectedSubscription);
                            setShowDetailModal(false);
                          }}
                          className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                        >
                          <Pause className="w-4 h-4" />
                          <span>Pause</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      setShowDetailModal(false);
                      handleOpenEdit(selectedSubscription);
                    }}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => setShowDetailModal(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SubscriptionManagement;
