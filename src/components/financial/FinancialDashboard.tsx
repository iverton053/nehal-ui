import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  FileText,
  Clock,
  AlertTriangle,
  BarChart3,
  Calendar,
  Activity,
  Target,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Loader,
  CheckCircle,
  Send,
  Eye,
  Receipt,
  CreditCard
} from 'lucide-react';
import axios from 'axios';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useTabState } from '../../hooks/useSectionState';
import InvoiceStatusBadge from './InvoiceStatusBadge';
import { format, parseISO } from 'date-fns';
import { getAuthToken } from '../../utils/authStorage';
import InvoiceManagement from './InvoiceManagement';
import ProjectManagement from './ProjectManagement';
import TimeTracking from './TimeTracking';
import ExpenseTracking from './ExpenseTracking';
import RecurringInvoices from './RecurringInvoices';
import ClientManagement from './ClientManagement';
import SubscriptionManagement from './SubscriptionManagement';
import FinancialReports from './FinancialReports';
import CashFlowDashboard from './CashFlowDashboard';
import BudgetManagement from './BudgetManagement';
import RevenueAnalytics from './RevenueAnalytics';
import InvoiceApprovalWorkflow from './InvoiceApprovalWorkflow';
import { SpendReconciliationModule } from '../spend-reconciliation';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { SelectClientEmptyState } from '../common';
import { PieChart, Wallet, LineChart, BookOpen, UsersIcon, ShieldCheck, Scale } from 'lucide-react';

type BillingTab = 'overview' | 'invoices' | 'approvals' | 'recurring' | 'expenses' | 'projects' | 'time' | 'clients' | 'subscriptions' | 'reports' | 'cashflow' | 'budget' | 'analytics' | 'reconciliation';

const BILLING_TABS = [
  { id: 'overview' as BillingTab, label: 'Overview', icon: BarChart3 },
  { id: 'invoices' as BillingTab, label: 'Invoices', icon: FileText },
  { id: 'approvals' as BillingTab, label: 'Approvals', icon: ShieldCheck },
  { id: 'recurring' as BillingTab, label: 'Recurring', icon: Calendar },
  { id: 'clients' as BillingTab, label: 'Clients', icon: UsersIcon },
  { id: 'subscriptions' as BillingTab, label: 'Subscriptions', icon: CreditCard },
  { id: 'expenses' as BillingTab, label: 'Expenses', icon: Receipt },
  { id: 'projects' as BillingTab, label: 'Projects', icon: Target },
  { id: 'time' as BillingTab, label: 'Time', icon: Clock },
  { id: 'analytics' as BillingTab, label: 'Analytics', icon: LineChart },
  { id: 'reports' as BillingTab, label: 'Reports', icon: BookOpen },
  { id: 'cashflow' as BillingTab, label: 'Cash Flow', icon: Wallet },
  { id: 'budget' as BillingTab, label: 'Budget', icon: PieChart },
  { id: 'reconciliation' as BillingTab, label: 'Reconciliation', icon: Scale },
];

const FinancialDashboard: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  const {
    invoices,
    payments,
    subscriptions,
    financialSummary,
    loading,
    fetchInvoices,
    fetchPayments,
    fetchSubscriptions,
    getFinancialSummary,
    getInvoiceStats,
    getPaymentStats,
    getMRR,
    getRevenueTrend
  } = useFinancialStore();

  const [selectedPeriod, setSelectedPeriod] = useState('month');
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<BillingTab>('financial-dashboard', 'overview');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [revenueChartData, setRevenueChartData] = useState<any[]>([]);
  const [clientRevenueBreakdown, setClientRevenueBreakdown] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const loadDashboardData = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();

      // Calculate start date based on selected period
      if (selectedPeriod === 'week') {
        startDate.setDate(endDate.getDate() - 7);
      } else if (selectedPeriod === 'month') {
        startDate.setMonth(endDate.getMonth() - 1);
      } else if (selectedPeriod === 'quarter') {
        startDate.setMonth(endDate.getMonth() - 3);
      } else if (selectedPeriod === 'year') {
        startDate.setFullYear(endDate.getFullYear() - 1);
      }

      await Promise.all([
        fetchInvoices(),
        fetchPayments(),
        fetchSubscriptions(),
        getFinancialSummary(startDate, endDate)
      ]);

      // Get additional stats and chart data
      const currentYear = new Date().getFullYear();
      const [invoiceStats, paymentStats, mrrData, revenueTrendData] = await Promise.all([
        getInvoiceStats(startDate, endDate),
        getPaymentStats(startDate, endDate),
        getMRR(),
        getRevenueTrend(currentYear).catch(() => null)
      ]);

      // Process revenue trend data for chart
      if (revenueTrendData && revenueTrendData.monthly_data) {
        const chartData = revenueTrendData.monthly_data.map((item: any) => ({
          month: item.month_name?.slice(0, 3) || `M${item.month}`,
          revenue: item.revenue || 0,
          expenses: item.expenses || 0,
          profit: item.profit || (item.revenue || 0) - (item.expenses || 0)
        }));
        setRevenueChartData(chartData);
      } else {
        // Fallback: generate placeholder data if API doesn't return data
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const currentMonth = new Date().getMonth();
        const placeholderData = months.slice(0, currentMonth + 1).map((month) => ({
          month,
          revenue: 0,
          expenses: 0,
          profit: 0
        }));
        setRevenueChartData(placeholderData);
      }

      // Generate client breakdown from payments/invoices if available
      const clientMap = new Map<string, any>();
      invoices.forEach((inv: any) => {
        const clientId = inv.client_id || inv.client?._id || 'unknown';
        const clientName = inv.client_name || inv.client?.name || 'Unknown Client';
        if (!clientMap.has(clientId)) {
          clientMap.set(clientId, {
            client_id: clientId,
            client_name: clientName,
            total_revenue: 0,
            monthly_revenue: 0,
            outstanding_amount: 0,
            services: []
          });
        }
        const client = clientMap.get(clientId);
        if (inv.status === 'paid') {
          client.total_revenue += inv.total_amount || inv.amount || 0;
        } else {
          client.outstanding_amount += inv.total_amount || inv.amount || 0;
        }
      });
      setClientRevenueBreakdown(Array.from(clientMap.values()));

      setStats({
        revenue: paymentStats?.total_amount || 0,
        expenses: financialSummary?.expenses?.total || 0,
        profit: (paymentStats?.total_amount || 0) - (financialSummary?.expenses?.total || 0),
        profitMargin: paymentStats?.total_amount
          ? (((paymentStats?.total_amount - (financialSummary?.expenses?.total || 0)) / paymentStats?.total_amount) * 100)
          : 0,
        mrr: mrrData?.current_mrr || 0,
        activeSubscriptions: subscriptions.filter((s: any) => s.status === 'active').length,
        overdueInvoices: invoiceStats?.overdue_count || 0,
        outstandingAmount: invoiceStats?.outstanding_amount || 0,
        activeClients: invoiceStats?.unique_clients || 0,
        newThisMonth: 0
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (value: number, showSign = true) => {
    const sign = value >= 0 ? '+' : '';
    return `${showSign ? sign : ''}${value.toFixed(1)}%`;
  };

  const getPercentageColor = (value: number) => {
    return value >= 0 ? 'text-green-400' : 'text-red-400';
  };

  const getPercentageIcon = (value: number) => {
    return value >= 0 ?
      <ArrowUpRight className="w-4 h-4 text-green-400" /> :
      <ArrowDownRight className="w-4 h-4 text-red-400" />;
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setReportSuccess(null);
    setReportError(null);

    try {
      const token = getAuthToken();
      const today = new Date();
      const startDate = new Date(today);

      // Calculate start date based on selected period
      if (selectedPeriod === 'week') {
        startDate.setDate(today.getDate() - 7);
      } else if (selectedPeriod === 'month') {
        startDate.setMonth(today.getMonth() - 1);
      } else if (selectedPeriod === 'quarter') {
        startDate.setMonth(today.getMonth() - 3);
      } else if (selectedPeriod === 'year') {
        startDate.setFullYear(today.getFullYear() - 1);
      }

      const response = await axios.post(
        '/api/billing/generate-report',
        {
          report_type: selectedPeriod === 'month' ? 'monthly' : selectedPeriod === 'quarter' ? 'quarterly' : selectedPeriod === 'year' ? 'annual' : 'custom',
          start_date: startDate.toISOString().split('T')[0],
          end_date: today.toISOString().split('T')[0],
          include_details: true,
          include_charts: true,
          format: 'pdf'
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const reportData = response.data.data;
      setReportSuccess(
        `Report generated successfully! Revenue: $${reportData?.summary?.total_revenue?.toLocaleString() || '0'}, ` +
        `Profit: $${reportData?.summary?.net_profit?.toLocaleString() || '0'}, ` +
        `Margin: ${reportData?.summary?.profit_margin || '0%'}`
      );
      console.log('Financial report:', reportData);
    } catch (error: any) {
      console.error('Report generation error:', error);
      setReportError(error.response?.data?.message || 'Failed to generate report. Please try again.');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const isLoading = loading.invoices || loading.payments || loading.subscriptions || loading.reports;

  // Filter data by selected client
  const clientId = selectedClient?.id || selectedClient?._id;
  const filteredInvoices = clientId
    ? invoices.filter((inv: any) => (inv.client_id || inv.client?._id) === clientId)
    : invoices;
  const filteredPayments = clientId
    ? payments.filter((p: any) => (p.client_id || p.client?._id) === clientId)
    : payments;

  const getRecentInvoices = () => filteredInvoices.slice(0, 5);
  const getRecentPayments = () => filteredPayments.slice(0, 5);
  const getOverdueInvoices = () => filteredInvoices.filter((inv: any) => inv.status === 'overdue').slice(0, 5);

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Financial Dashboard</h1>
            <p className="text-gray-400 mt-1">Track your agency's financial performance</p>
          </div>
        </div>

        {/* Loading State */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-dark-card border border-dark-border rounded-xl p-6 animate-pulse">
              <div className="h-4 bg-dark-hover rounded w-1/2 mb-4"></div>
              <div className="h-8 bg-dark-hover rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-dark-hover rounded w-1/3"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Show empty state if no client selected
  if (!selectedClient) {
    // Get clients from comprehensiveClientStore to check if any exist
    const { clients, setShowAddClientModal } = useComprehensiveClientStore.getState();
    const hasClients = clients && clients.length > 0;

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Client Billing</h1>
            <p className="text-gray-400 mt-1">Manage invoices, expenses, projects, and time tracking</p>
          </div>
        </div>

        {hasClients ? (
          <SelectClientEmptyState section="financial" />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
            <div className="relative mb-8">
              <div className="absolute inset-0 w-28 h-28 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 rounded-full blur-xl" />
              <div className="relative w-28 h-28 bg-gradient-to-br from-slate-800/80 to-slate-900/80 rounded-full flex items-center justify-center border-2 border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                <Users className="w-12 h-12 text-emerald-400" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">No Clients Yet</h3>
            <p className="text-gray-400 text-base max-w-md mb-6 leading-relaxed">
              Create your first client to start managing invoices, tracking expenses, and monitoring your financial performance.
            </p>
            <button
              onClick={() => setShowAddClientModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all font-medium flex items-center gap-2"
            >
              <Users className="w-5 h-5" />
              Add Your First Client
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Client Billing</h1>
          <p className="text-gray-400 text-sm">
            Manage invoices, expenses, projects, and time tracking
          </p>
        </div>

        {activeTab === 'overview' && (
          <div className="flex items-center space-x-4">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-4 py-2 bg-dark-card border border-dark-border rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 appearance-none cursor-pointer"
              style={{ colorScheme: 'dark' }}
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
              <option value="year">This Year</option>
            </select>

            <button
              onClick={handleGenerateReport}
              disabled={isGeneratingReport}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-lg hover:from-emerald-700 hover:to-green-700 transition-all flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGeneratingReport ? (
                <>
                  <Loader className="w-4 h-4 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Generate Report</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-dark-card border border-dark-border p-1.5 rounded-xl">
        {BILLING_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-dark-hover'
              }`}
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'overview' && (
      <>
      {/* Success/Error Messages */}
      {reportSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-green-500/10 border border-green-500/30 rounded-lg p-4"
        >
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-green-400 font-medium mb-1">Report Generated!</h4>
              <p className="text-sm text-gray-300">{reportSuccess}</p>
            </div>
            <button
              onClick={() => setReportSuccess(null)}
              className="text-gray-400 hover:text-gray-300"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}

      {reportError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/30 rounded-lg p-4"
        >
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-red-400 font-medium mb-1">Error</h4>
              <p className="text-sm text-gray-300">{reportError}</p>
            </div>
            <button
              onClick={() => setReportError(null)}
              className="text-gray-400 hover:text-gray-300"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Revenue */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[140px]"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 lg:p-3 bg-emerald-500/20 rounded-xl flex-shrink-0">
              <DollarSign className="w-5 h-5 lg:w-6 lg:h-6 text-emerald-400" />
            </div>
            <div className="flex items-center space-x-1 flex-shrink-0">
              {getPercentageIcon(12.5)}
              <span className={`text-xs lg:text-sm font-medium ${getPercentageColor(12.5)}`}>
                {formatPercentage(12.5)}
              </span>
            </div>
          </div>
          <div className="overflow-hidden">
            <h3 className="text-xs lg:text-sm font-medium text-gray-400 mb-1">Revenue</h3>
            <p className="text-lg lg:text-2xl font-bold text-white mb-1 truncate" title={formatCurrency(stats.revenue)}>
              {formatCurrency(stats.revenue)}
            </p>
            <p className="text-xs text-gray-400 truncate">
              This period
            </p>
          </div>
        </motion.div>

        {/* Expenses */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[140px]"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 lg:p-3 bg-red-500/20 rounded-xl flex-shrink-0">
              <TrendingDown className="w-5 h-5 lg:w-6 lg:h-6 text-red-400" />
            </div>
            <div className="flex items-center space-x-1 flex-shrink-0">
              {getPercentageIcon(5.2)}
              <span className={`text-xs lg:text-sm font-medium ${getPercentageColor(5.2)}`}>
                {formatPercentage(5.2)}
              </span>
            </div>
          </div>
          <div className="overflow-hidden">
            <h3 className="text-xs lg:text-sm font-medium text-gray-400 mb-1">Expenses</h3>
            <p className="text-lg lg:text-2xl font-bold text-white mb-1 truncate" title={formatCurrency(stats.expenses)}>
              {formatCurrency(stats.expenses)}
            </p>
            <p className="text-xs text-gray-400 truncate">
              This period
            </p>
          </div>
        </motion.div>

        {/* Profit */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[140px]"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 lg:p-3 bg-blue-500/20 rounded-xl flex-shrink-0">
              <Target className="w-5 h-5 lg:w-6 lg:h-6 text-blue-400" />
            </div>
            <div className="flex items-center space-x-1 flex-shrink-0">
              <span className="text-xs lg:text-sm font-medium text-purple-400 truncate">
                {formatPercentage(stats.profitMargin, false)} margin
              </span>
            </div>
          </div>
          <div className="overflow-hidden">
            <h3 className="text-xs lg:text-sm font-medium text-gray-400 mb-1">Profit</h3>
            <p className="text-lg lg:text-2xl font-bold text-white mb-1 truncate" title={formatCurrency(stats.profit)}>
              {formatCurrency(stats.profit)}
            </p>
            <p className="text-xs text-gray-400 truncate">
              This period
            </p>
          </div>
        </motion.div>

        {/* Outstanding */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[140px]"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="p-2 lg:p-3 bg-yellow-500/20 rounded-xl flex-shrink-0">
              <Clock className="w-5 h-5 lg:w-6 lg:h-6 text-yellow-400" />
            </div>
            <div className="flex items-center space-x-1 flex-shrink-0 min-w-0">
              {stats.overdueInvoices > 0 && (
                <AlertTriangle className="w-3 h-3 lg:w-4 lg:h-4 text-red-400 flex-shrink-0" />
              )}
              <span className="text-xs lg:text-sm font-medium text-gray-400 truncate">
                {stats.overdueInvoices} overdue
              </span>
            </div>
          </div>
          <div className="overflow-hidden">
            <h3 className="text-xs lg:text-sm font-medium text-gray-400 mb-1">Outstanding</h3>
            <p className="text-lg lg:text-2xl font-bold text-white mb-1 truncate" title={formatCurrency(stats.outstandingAmount)}>
              {formatCurrency(stats.outstandingAmount)}
            </p>
            <p className="text-xs text-gray-400 truncate">
              {filteredInvoices.filter((inv: any) => inv.status !== 'paid').length} invoices
            </p>
          </div>
        </motion.div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
        {/* Active Subscriptions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[120px]"
        >
          <div className="flex items-center space-x-3 lg:space-x-4">
            <div className="p-2 lg:p-3 bg-purple-500/20 rounded-xl flex-shrink-0">
              <Calendar className="w-5 h-5 lg:w-6 lg:h-6 text-purple-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs lg:text-sm font-medium text-gray-400 truncate">Active Subscriptions</h3>
              <p className="text-lg lg:text-xl font-bold text-white">
                {stats.activeSubscriptions}
              </p>
              <p className="text-xs text-gray-400 truncate">
                MRR: {formatCurrency(stats.mrr)}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Total Invoices */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[120px]"
        >
          <div className="flex items-center space-x-3 lg:space-x-4">
            <div className="p-2 lg:p-3 bg-indigo-500/20 rounded-xl flex-shrink-0">
              <FileText className="w-5 h-5 lg:w-6 lg:h-6 text-indigo-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs lg:text-sm font-medium text-gray-400 truncate">Total Invoices</h3>
              <p className="text-lg lg:text-xl font-bold text-white">
                {filteredInvoices.length}
              </p>
              <p className="text-xs text-gray-400 truncate">
                {filteredInvoices.filter((inv: any) => inv.status === 'paid').length} paid
              </p>
            </div>
          </div>
        </motion.div>

        {/* Recent Payments */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4 lg:p-6 min-h-[120px]"
        >
          <div className="flex items-center space-x-3 lg:space-x-4">
            <div className="p-2 lg:p-3 bg-green-500/20 rounded-xl flex-shrink-0">
              <CreditCard className="w-5 h-5 lg:w-6 lg:h-6 text-green-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-xs lg:text-sm font-medium text-gray-400 truncate">Total Payments</h3>
              <p className="text-lg lg:text-xl font-bold text-white">
                {filteredPayments.length}
              </p>
              <p className="text-xs text-gray-400 truncate">
                This period
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Revenue Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="bg-dark-card border border-dark-border rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">Revenue Trend</h2>
            <p className="text-gray-400 text-sm">Monthly revenue, expenses, and profit</p>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
              <span className="text-gray-300">Revenue</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-gray-300">Expenses</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              <span className="text-gray-300">Profit</span>
            </div>
          </div>
        </div>

        <div className="h-64 flex items-end space-x-2">
          {revenueChartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No revenue data available</p>
              </div>
            </div>
          ) : (
            revenueChartData.map((data, index) => {
              const maxValue = Math.max(...revenueChartData.map(d => Math.max(d.revenue, d.expenses, d.profit)), 1);
              const revenueHeight = (data.revenue / maxValue) * 200;
              const expenseHeight = (data.expenses / maxValue) * 200;
              const profitHeight = (data.profit / maxValue) * 200;

              return (
                <div key={index} className="flex-1 flex flex-col items-center space-y-2">
                  <div className="flex items-end space-x-1 w-full h-48">
                    <div
                      className="bg-emerald-500 rounded-t-sm opacity-80 transition-all duration-500 hover:opacity-100"
                      style={{ height: `${revenueHeight}px`, width: '30%' }}
                      title={`Revenue: ${formatCurrency(data.revenue)}`}
                    />
                    <div
                      className="bg-red-500 rounded-t-sm opacity-80 transition-all duration-500 hover:opacity-100"
                      style={{ height: `${expenseHeight}px`, width: '30%' }}
                      title={`Expenses: ${formatCurrency(data.expenses)}`}
                    />
                    <div
                      className="bg-blue-500 rounded-t-sm opacity-80 transition-all duration-500 hover:opacity-100"
                      style={{ height: `${profitHeight}px`, width: '30%' }}
                      title={`Profit: ${formatCurrency(data.profit)}`}
                    />
                  </div>
                  <span className="text-xs text-gray-400 font-medium">{data.month}</span>
                </div>
              );
            })
          )}
        </div>
      </motion.div>

      {/* Recent Invoices and Top Clients Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Invoices */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <InvoiceManagement isOverview={true} />
        </motion.div>

        {/* Top Clients */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-white">Top Clients</h2>
              <p className="text-gray-400 text-sm">Revenue breakdown by client</p>
            </div>
          </div>

          <div className="space-y-4">
            {clientRevenueBreakdown.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No client data available</p>
              </div>
            ) : (
              clientRevenueBreakdown.slice(0, 5).map((client, index) => (
                <div key={client.client_id} className="flex items-center justify-between p-3 bg-dark-hover/50 rounded-lg border border-dark-border/50">
                  <div className="flex items-center space-x-3 flex-1 pr-4">
                    <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-white font-semibold text-xs">
                        {client.client_name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2) || '??'}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-white text-sm">{client.client_name || 'Unknown'}</h3>
                      <p className="text-xs text-gray-400">
                        {client.services?.length || 0} services • {formatCurrency(client.monthly_revenue || 0)}/month
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-bold text-white">
                      {formatCurrency(client.total_revenue || 0)}
                    </div>
                    {client.outstanding_amount > 0 && (
                      <div className="text-xs text-yellow-400">
                        {formatCurrency(client.outstanding_amount)} outstanding
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Project Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.0 }}
      >
        <ProjectManagement isOverview={true} />
      </motion.div>

      {/* Time Tracking */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1 }}
      >
        <TimeTracking isOverview={true} />
      </motion.div>

      {/* Expense Overview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.2 }}
      >
        <ExpenseTracking isOverview={true} />
      </motion.div>
      </>
      )}

      {/* Full Page Tab Content */}
      {activeTab === 'invoices' && <InvoiceManagement />}
      {activeTab === 'approvals' && <InvoiceApprovalWorkflow />}
      {activeTab === 'recurring' && <RecurringInvoices />}
      {activeTab === 'clients' && <ClientManagement />}
      {activeTab === 'subscriptions' && <SubscriptionManagement />}
      {activeTab === 'expenses' && <ExpenseTracking />}
      {activeTab === 'projects' && <ProjectManagement />}
      {activeTab === 'time' && <TimeTracking />}
      {activeTab === 'analytics' && <RevenueAnalytics />}
      {activeTab === 'reports' && <FinancialReports />}
      {activeTab === 'cashflow' && <CashFlowDashboard />}
      {activeTab === 'budget' && <BudgetManagement />}
      {activeTab === 'reconciliation' && <SpendReconciliationModule />}
    </div>
  );
};

export default FinancialDashboard;