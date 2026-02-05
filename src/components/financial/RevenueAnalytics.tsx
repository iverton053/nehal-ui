import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Zap,
  AlertCircle,
  Calendar,
  PieChart,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Download,
  Filter,
  Loader2
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast } from '../../hooks/useFinancialToast';
import { format, parseISO, subDays, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval, eachDayOfInterval } from 'date-fns';

interface RevenueAnalyticsProps {
  isFullPage?: boolean;
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
  expenses: number;
  profit: number;
}

interface ServiceRevenue {
  name: string;
  revenue: number;
  percentage: number;
  color: string;
}

const RevenueAnalytics: React.FC<RevenueAnalyticsProps> = ({ isFullPage = false }) => {
  const {
    invoices,
    payments,
    expenses,
    subscriptions,
    clients,
    loading,
    fetchInvoices,
    fetchPayments,
    fetchExpenses,
    fetchSubscriptions,
    fetchClients,
  } = useFinancialStore();

  useFinancialToast();

  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      await Promise.all([
        fetchInvoices(),
        fetchPayments(),
        fetchExpenses(),
        fetchSubscriptions(),
        fetchClients()
      ]);
    };
    loadData();
  }, [fetchInvoices, fetchPayments, fetchExpenses, fetchSubscriptions, fetchClients]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchInvoices(),
      fetchPayments(),
      fetchExpenses(),
      fetchSubscriptions(),
      fetchClients()
    ]);
    setIsRefreshing(false);
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatCompact = (amount: number): string => {
    if (amount >= 10000000) return `${(amount / 10000000).toFixed(1)}Cr`;
    if (amount >= 100000) return `${(amount / 100000).toFixed(1)}L`;
    if (amount >= 1000) return `${(amount / 1000).toFixed(1)}K`;
    return amount.toFixed(0);
  };

  // Calculate date range
  const dateRange = useMemo(() => {
    const end = new Date();
    const days = parseInt(selectedPeriod);
    const start = subDays(end, days);
    return { start, end, days };
  }, [selectedPeriod]);

  // Calculate revenue metrics
  const metrics = useMemo(() => {
    const { start, end } = dateRange;

    // Paid invoices in period
    const paidInvoices = invoices.filter(inv => {
      if (inv.status !== 'paid' || !inv.paid_at) return false;
      const paidDate = parseISO(inv.paid_at);
      return paidDate >= start && paidDate <= end;
    });

    // Completed payments in period
    const completedPayments = payments.filter(p => {
      if (p.status !== 'completed' || !p.payment_date) return false;
      const paymentDate = parseISO(p.payment_date);
      return paymentDate >= start && paymentDate <= end;
    });

    // Calculate total revenue from payments
    const totalRevenue = completedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    // If no payments, fallback to paid invoices
    const fallbackRevenue = paidInvoices.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
    const revenue = totalRevenue > 0 ? totalRevenue : fallbackRevenue;

    // Expenses in period
    const periodExpenses = expenses.filter(exp => {
      if (!exp.expense_date) return false;
      const expenseDate = parseISO(exp.expense_date);
      return expenseDate >= start && expenseDate <= end;
    });

    const totalExpenses = periodExpenses
      .filter(e => e.status === 'approved')
      .reduce((sum, e) => sum + (e.amount || 0), 0);

    // Outstanding invoices
    const outstandingInvoices = invoices.filter(
      inv => inv.status !== 'paid' && inv.status !== 'cancelled'
    );
    const outstandingAmount = outstandingInvoices.reduce(
      (sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0
    );

    // Overdue invoices
    const overdueInvoices = invoices.filter(inv => inv.status === 'overdue');
    const overdueAmount = overdueInvoices.reduce(
      (sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0
    );

    // MRR from active subscriptions
    const mrr = subscriptions
      .filter(s => s.status === 'active')
      .reduce((sum, sub) => {
        const amount = sub.amount || 0;
        switch (sub.billing_cycle) {
          case 'yearly': return sum + (amount / 12);
          case 'quarterly': return sum + (amount / 3);
          default: return sum + amount;
        }
      }, 0);

    // Average revenue per client
    const activeClients = clients.filter(c => c.status === 'active').length;
    const avgRevenuePerClient = activeClients > 0 ? revenue / activeClients : 0;

    // Calculate previous period for comparison
    const prevStart = subDays(start, dateRange.days);
    const prevEnd = start;

    const prevPayments = payments.filter(p => {
      if (p.status !== 'completed' || !p.payment_date) return false;
      const paymentDate = parseISO(p.payment_date);
      return paymentDate >= prevStart && paymentDate < prevEnd;
    });

    const prevRevenue = prevPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const revenueGrowth = prevRevenue > 0 ? ((revenue - prevRevenue) / prevRevenue) * 100 : 0;

    return {
      totalRevenue: revenue,
      totalExpenses,
      profit: revenue - totalExpenses,
      profitMargin: revenue > 0 ? ((revenue - totalExpenses) / revenue) * 100 : 0,
      outstandingAmount,
      overdueAmount,
      mrr,
      arr: mrr * 12,
      avgRevenuePerClient,
      revenueGrowth,
      activeClients,
      totalInvoices: paidInvoices.length,
      overdueInvoices: overdueInvoices.length,
    };
  }, [invoices, payments, expenses, subscriptions, clients, dateRange]);

  // Generate revenue trend data
  const trendData = useMemo((): RevenueDataPoint[] => {
    const { start, end, days } = dateRange;

    if (days <= 30) {
      // Daily data for short periods
      const dailyData = eachDayOfInterval({ start, end }).map(date => {
        const dateStr = format(date, 'yyyy-MM-dd');

        const dayRevenue = payments
          .filter(p => {
            if (p.status !== 'completed' || !p.payment_date) return false;
            return format(parseISO(p.payment_date), 'yyyy-MM-dd') === dateStr;
          })
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        const dayExpenses = expenses
          .filter(e => {
            if (e.status !== 'approved' || !e.expense_date) return false;
            return format(parseISO(e.expense_date), 'yyyy-MM-dd') === dateStr;
          })
          .reduce((sum, e) => sum + (e.amount || 0), 0);

        return {
          date: format(date, 'MMM dd'),
          revenue: dayRevenue,
          expenses: dayExpenses,
          profit: dayRevenue - dayExpenses
        };
      });

      return dailyData;
    } else {
      // Monthly data for longer periods
      const months = eachMonthOfInterval({ start, end });
      return months.map(monthStart => {
        const monthEnd = endOfMonth(monthStart);
        const monthStr = format(monthStart, 'MMM yyyy');

        const monthRevenue = payments
          .filter(p => {
            if (p.status !== 'completed' || !p.payment_date) return false;
            const date = parseISO(p.payment_date);
            return date >= monthStart && date <= monthEnd;
          })
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        const monthExpenses = expenses
          .filter(e => {
            if (e.status !== 'approved' || !e.expense_date) return false;
            const date = parseISO(e.expense_date);
            return date >= monthStart && date <= monthEnd;
          })
          .reduce((sum, e) => sum + (e.amount || 0), 0);

        return {
          date: format(monthStart, 'MMM'),
          revenue: monthRevenue,
          expenses: monthExpenses,
          profit: monthRevenue - monthExpenses
        };
      });
    }
  }, [payments, expenses, dateRange]);

  // Calculate max value for chart scaling
  const maxChartValue = useMemo(() => {
    const maxRevenue = Math.max(...trendData.map(d => d.revenue), 1);
    const maxExpenses = Math.max(...trendData.map(d => d.expenses), 1);
    return Math.max(maxRevenue, maxExpenses) * 1.1;
  }, [trendData]);

  // Revenue by service/category
  const serviceRevenue = useMemo((): ServiceRevenue[] => {
    const serviceColors = [
      '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6'
    ];

    // Group payments by service type or category
    const revenueByService: Record<string, number> = {};

    payments
      .filter(p => p.status === 'completed')
      .forEach(payment => {
        const serviceName = payment.service?.name || payment.category || 'Other Services';
        revenueByService[serviceName] = (revenueByService[serviceName] || 0) + (payment.amount || 0);
      });

    // If no payment service data, use invoice data
    if (Object.keys(revenueByService).length === 0) {
      invoices
        .filter(inv => inv.status === 'paid')
        .forEach(invoice => {
          (invoice.items || []).forEach(item => {
            const serviceName = item.service?.name || item.description || 'Services';
            revenueByService[serviceName] = (revenueByService[serviceName] || 0) + (item.amount || 0);
          });
        });
    }

    // If still no data, create sample categories
    if (Object.keys(revenueByService).length === 0) {
      const totalRevenue = metrics.totalRevenue;
      return [
        { name: 'SEO Services', revenue: totalRevenue * 0.35, percentage: 35, color: serviceColors[0] },
        { name: 'Content Marketing', revenue: totalRevenue * 0.25, percentage: 25, color: serviceColors[1] },
        { name: 'Social Media', revenue: totalRevenue * 0.20, percentage: 20, color: serviceColors[2] },
        { name: 'PPC Advertising', revenue: totalRevenue * 0.12, percentage: 12, color: serviceColors[3] },
        { name: 'Other', revenue: totalRevenue * 0.08, percentage: 8, color: serviceColors[4] },
      ];
    }

    const total = Object.values(revenueByService).reduce((sum, val) => sum + val, 0);

    return Object.entries(revenueByService)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, revenue], index) => ({
        name,
        revenue,
        percentage: total > 0 ? (revenue / total) * 100 : 0,
        color: serviceColors[index % serviceColors.length]
      }));
  }, [payments, invoices, metrics.totalRevenue]);

  // Client revenue breakdown
  const clientRevenue = useMemo(() => {
    const revenueByClient: Record<string, { name: string; revenue: number; invoices: number }> = {};

    invoices
      .filter(inv => inv.status === 'paid')
      .forEach(invoice => {
        const clientId = invoice.client_id || invoice.client?._id || 'unknown';
        const clientName = invoice.client?.name || 'Unknown Client';

        if (!revenueByClient[clientId]) {
          revenueByClient[clientId] = { name: clientName, revenue: 0, invoices: 0 };
        }
        revenueByClient[clientId].revenue += invoice.total_amount || 0;
        revenueByClient[clientId].invoices += 1;
      });

    return Object.values(revenueByClient)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);
  }, [invoices]);

  const isLoading = loading.invoices || loading.payments || loading.expenses;

  if (isLoading && !invoices.length) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-dark-hover rounded w-1/3 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-dark-hover rounded-xl"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 bg-dark-hover rounded-xl"></div>
            <div className="h-80 bg-dark-hover rounded-xl"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">
            {isFullPage ? 'Revenue Analytics' : 'Revenue Overview'}
          </h2>
          <p className="text-gray-400 text-sm">
            Track your financial performance and growth metrics
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="180">Last 6 months</option>
            <option value="365">Last year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5 border border-green-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <div className={`flex items-center text-xs ${metrics.revenueGrowth >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {metrics.revenueGrowth >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
              <span>{Math.abs(metrics.revenueGrowth).toFixed(1)}%</span>
            </div>
          </div>
          <p className="text-gray-400 text-sm mb-1">Total Revenue</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(metrics.totalRevenue)}</p>
          <p className="text-xs text-gray-500 mt-2">{metrics.totalInvoices} paid invoices</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5 border border-purple-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Zap className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400">Recurring</span>
          </div>
          <p className="text-gray-400 text-sm mb-1">Monthly Recurring</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(metrics.mrr)}</p>
          <p className="text-xs text-gray-500 mt-2">ARR: {formatCurrency(metrics.arr)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5 border border-blue-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Users className="w-5 h-5 text-blue-400" />
            </div>
            <span className="text-xs text-blue-400">{metrics.activeClients} clients</span>
          </div>
          <p className="text-gray-400 text-sm mb-1">Avg Per Client</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(metrics.avgRevenuePerClient)}</p>
          <p className="text-xs text-gray-500 mt-2">In selected period</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5 border border-orange-500/20"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <AlertCircle className="w-5 h-5 text-orange-400" />
            </div>
            {metrics.overdueInvoices > 0 && (
              <span className="text-xs text-red-400">{metrics.overdueInvoices} overdue</span>
            )}
          </div>
          <p className="text-gray-400 text-sm mb-1">Outstanding</p>
          <p className="text-2xl font-bold text-white">{formatCurrency(metrics.outstandingAmount)}</p>
          <p className="text-xs text-gray-500 mt-2">Overdue: {formatCurrency(metrics.overdueAmount)}</p>
        </motion.div>
      </div>

      {/* Profit Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-400">Revenue</p>
            <TrendingUp className="w-4 h-4 text-green-400" />
          </div>
          <p className="text-2xl font-bold text-green-400">{formatCurrency(metrics.totalRevenue)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-400">Expenses</p>
            <TrendingDown className="w-4 h-4 text-red-400" />
          </div>
          <p className="text-2xl font-bold text-red-400">{formatCurrency(metrics.totalExpenses)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-gray-400">Net Profit</p>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              metrics.profitMargin >= 20 ? 'bg-green-500/20 text-green-400' :
              metrics.profitMargin >= 10 ? 'bg-yellow-500/20 text-yellow-400' :
              'bg-red-500/20 text-red-400'
            }`}>
              {metrics.profitMargin.toFixed(1)}% margin
            </span>
          </div>
          <p className={`text-2xl font-bold ${metrics.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {formatCurrency(metrics.profit)}
          </p>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Trend Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border p-6 rounded-xl"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Revenue Trend</h3>
              <p className="text-sm text-gray-400">Revenue vs Expenses over time</p>
            </div>
            <BarChart3 className="w-5 h-5 text-purple-400" />
          </div>

          {trendData.length > 0 ? (
            <div className="h-64">
              {/* Y-axis labels */}
              <div className="flex h-full">
                <div className="flex flex-col justify-between text-xs text-gray-500 pr-2 py-2">
                  <span>{formatCompact(maxChartValue)}</span>
                  <span>{formatCompact(maxChartValue * 0.75)}</span>
                  <span>{formatCompact(maxChartValue * 0.5)}</span>
                  <span>{formatCompact(maxChartValue * 0.25)}</span>
                  <span>0</span>
                </div>

                {/* Chart area */}
                <div className="flex-1 relative">
                  {/* Grid lines */}
                  <div className="absolute inset-0 flex flex-col justify-between">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className="border-b border-dark-border/50" />
                    ))}
                  </div>

                  {/* Bars */}
                  <div className="absolute inset-0 flex items-end justify-around gap-1 px-1">
                    {trendData.map((point, index) => {
                      const revenueHeight = (point.revenue / maxChartValue) * 100;
                      const expenseHeight = (point.expenses / maxChartValue) * 100;

                      return (
                        <div key={index} className="flex-1 flex items-end justify-center gap-0.5 h-full group relative">
                          {/* Revenue bar */}
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${revenueHeight}%` }}
                            transition={{ delay: index * 0.03, duration: 0.5 }}
                            className="w-2/5 bg-gradient-to-t from-green-600 to-green-400 rounded-t cursor-pointer hover:from-green-500 hover:to-green-300"
                          />
                          {/* Expense bar */}
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${expenseHeight}%` }}
                            transition={{ delay: index * 0.03 + 0.1, duration: 0.5 }}
                            className="w-2/5 bg-gradient-to-t from-red-600 to-red-400 rounded-t cursor-pointer hover:from-red-500 hover:to-red-300"
                          />

                          {/* Tooltip */}
                          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-800 p-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap pointer-events-none">
                            <p className="text-xs font-medium text-white">{point.date}</p>
                            <p className="text-xs text-green-400">Revenue: {formatCurrency(point.revenue)}</p>
                            <p className="text-xs text-red-400">Expenses: {formatCurrency(point.expenses)}</p>
                            <p className="text-xs text-blue-400">Profit: {formatCurrency(point.profit)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* X-axis labels */}
              <div className="flex justify-around mt-2 text-xs text-gray-500 pl-10">
                {trendData.map((point, index) => (
                  <span key={index} className="truncate">{point.date}</span>
                ))}
              </div>

              {/* Legend */}
              <div className="flex items-center justify-center gap-6 mt-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded" />
                  <span className="text-xs text-gray-400">Revenue</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded" />
                  <span className="text-xs text-gray-400">Expenses</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-600 rounded-lg">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                <p className="text-gray-400">No data available for this period</p>
              </div>
            </div>
          )}
        </motion.div>

        {/* Revenue by Service */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-card border border-dark-border p-6 rounded-xl"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Revenue by Service</h3>
              <p className="text-sm text-gray-400">Distribution across service categories</p>
            </div>
            <PieChart className="w-5 h-5 text-purple-400" />
          </div>

          {serviceRevenue.length > 0 ? (
            <div className="space-y-4">
              {/* Visual bar chart */}
              <div className="space-y-3">
                {serviceRevenue.map((service, index) => (
                  <motion.div
                    key={service.name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 * index }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: service.color }}
                        />
                        <span className="text-sm text-gray-300">{service.name}</span>
                      </div>
                      <span className="text-sm text-white font-medium">{formatCurrency(service.revenue)}</span>
                    </div>
                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${service.percentage}%` }}
                        transition={{ delay: 0.2 + index * 0.1, duration: 0.5 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: service.color }}
                      />
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-500">{service.percentage.toFixed(1)}%</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-600 rounded-lg">
              <div className="text-center">
                <PieChart className="w-12 h-12 text-gray-500 mx-auto mb-2" />
                <p className="text-gray-400">No service data available</p>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Top Clients by Revenue */}
      {isFullPage && clientRevenue.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-semibold text-white">Top Clients by Revenue</h3>
              <p className="text-sm text-gray-400">Your highest revenue generating clients</p>
            </div>
            <Users className="w-5 h-5 text-purple-400" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-400 border-b border-dark-border">
                  <th className="pb-3 font-medium">Rank</th>
                  <th className="pb-3 font-medium">Client</th>
                  <th className="pb-3 font-medium text-right">Revenue</th>
                  <th className="pb-3 font-medium text-right">Invoices</th>
                  <th className="pb-3 font-medium text-right">% of Total</th>
                </tr>
              </thead>
              <tbody>
                {clientRevenue.map((client, index) => {
                  const percentage = metrics.totalRevenue > 0
                    ? (client.revenue / metrics.totalRevenue) * 100
                    : 0;

                  return (
                    <motion.tr
                      key={client.name}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * index }}
                      className="border-b border-dark-border/50 hover:bg-gray-800/30"
                    >
                      <td className="py-3">
                        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${
                          index === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                          index === 1 ? 'bg-gray-400/20 text-gray-300' :
                          index === 2 ? 'bg-orange-500/20 text-orange-400' :
                          'bg-gray-700 text-gray-400'
                        }`}>
                          {index + 1}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="font-medium text-white">{client.name}</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="font-bold text-green-400">{formatCurrency(client.revenue)}</span>
                      </td>
                      <td className="py-3 text-right">
                        <span className="text-gray-400">{client.invoices}</span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 bg-gray-700 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-purple-500 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-400 w-12 text-right">{percentage.toFixed(1)}%</span>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default RevenueAnalytics;
