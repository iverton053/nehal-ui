import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Wallet,
  CreditCard,
  Clock,
  CheckCircle,
  PiggyBank,
  Banknote
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast } from '../../hooks/useFinancialToast';
import { format, parseISO, subDays, addDays, eachDayOfInterval, eachWeekOfInterval, startOfWeek, endOfWeek, isWithinInterval } from 'date-fns';

interface CashFlowDashboardProps {
  isOverview?: boolean;
}

interface CashFlowDataPoint {
  date: string;
  inflow: number;
  outflow: number;
  netFlow: number;
  balance: number;
}

const CashFlowDashboard: React.FC<CashFlowDashboardProps> = ({ isOverview = false }) => {
  const {
    invoices,
    payments,
    expenses,
    subscriptions,
    loading,
    fetchInvoices,
    fetchPayments,
    fetchExpenses,
    fetchSubscriptions,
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
        fetchSubscriptions()
      ]);
    };
    loadData();
  }, [fetchInvoices, fetchPayments, fetchExpenses, fetchSubscriptions]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([
      fetchInvoices(),
      fetchPayments(),
      fetchExpenses(),
      fetchSubscriptions()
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
    const absAmount = Math.abs(amount);
    if (absAmount >= 10000000) return `${(amount / 10000000).toFixed(1)}Cr`;
    if (absAmount >= 100000) return `${(amount / 100000).toFixed(1)}L`;
    if (absAmount >= 1000) return `${(amount / 1000).toFixed(1)}K`;
    return amount.toFixed(0);
  };

  // Calculate date range
  const dateRange = useMemo(() => {
    const end = new Date();
    const days = parseInt(selectedPeriod);
    const start = subDays(end, days);
    return { start, end, days };
  }, [selectedPeriod]);

  // Cash flow calculations
  const cashFlowData = useMemo(() => {
    const { start, end, days } = dateRange;

    // Calculate inflows (payments received)
    const periodPayments = payments.filter(p => {
      if (p.status !== 'completed' || !p.payment_date) return false;
      const date = parseISO(p.payment_date);
      return date >= start && date <= end;
    });

    const totalInflows = periodPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

    // Calculate outflows (approved expenses)
    const periodExpenses = expenses.filter(e => {
      if (e.status !== 'approved' || !e.expense_date) return false;
      const date = parseISO(e.expense_date);
      return date >= start && date <= end;
    });

    const totalOutflows = periodExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    // Net cash flow
    const netCashFlow = totalInflows - totalOutflows;

    // Expected inflows (unpaid invoices due in period)
    const expectedInflows = invoices
      .filter(inv => {
        if (inv.status === 'paid' || inv.status === 'cancelled' || !inv.due_date) return false;
        const dueDate = parseISO(inv.due_date);
        return dueDate >= start && dueDate <= end;
      })
      .reduce((sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0);

    // Projected recurring revenue (subscriptions)
    const monthlyRecurring = subscriptions
      .filter(s => s.status === 'active')
      .reduce((sum, sub) => {
        const amount = sub.amount || 0;
        switch (sub.billing_cycle) {
          case 'yearly': return sum + (amount / 12);
          case 'quarterly': return sum + (amount / 3);
          default: return sum + amount;
        }
      }, 0);

    const projectedRecurring = (monthlyRecurring / 30) * days;

    // Overdue receivables
    const overdueReceivables = invoices
      .filter(inv => inv.status === 'overdue')
      .reduce((sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0);

    return {
      totalInflows,
      totalOutflows,
      netCashFlow,
      expectedInflows,
      projectedRecurring,
      overdueReceivables,
      avgDailyInflow: totalInflows / days,
      avgDailyOutflow: totalOutflows / days,
      burnRate: totalOutflows / days,
      runway: totalOutflows > 0 ? (netCashFlow / (totalOutflows / days)) : Infinity
    };
  }, [invoices, payments, expenses, subscriptions, dateRange]);

  // Daily/Weekly cash flow trend
  const trendData = useMemo((): CashFlowDataPoint[] => {
    const { start, end, days } = dateRange;
    let runningBalance = 0;

    if (days <= 30) {
      // Daily data
      return eachDayOfInterval({ start, end }).map(date => {
        const dateStr = format(date, 'yyyy-MM-dd');

        const dayInflow = payments
          .filter(p => {
            if (p.status !== 'completed' || !p.payment_date) return false;
            return format(parseISO(p.payment_date), 'yyyy-MM-dd') === dateStr;
          })
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        const dayOutflow = expenses
          .filter(e => {
            if (e.status !== 'approved' || !e.expense_date) return false;
            return format(parseISO(e.expense_date), 'yyyy-MM-dd') === dateStr;
          })
          .reduce((sum, e) => sum + (e.amount || 0), 0);

        const netFlow = dayInflow - dayOutflow;
        runningBalance += netFlow;

        return {
          date: format(date, 'dd MMM'),
          inflow: dayInflow,
          outflow: dayOutflow,
          netFlow,
          balance: runningBalance
        };
      });
    } else {
      // Weekly data
      const weeks = eachWeekOfInterval({ start, end }, { weekStartsOn: 1 });
      return weeks.map(weekStart => {
        const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

        const weekInflow = payments
          .filter(p => {
            if (p.status !== 'completed' || !p.payment_date) return false;
            const date = parseISO(p.payment_date);
            return isWithinInterval(date, { start: weekStart, end: weekEnd });
          })
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        const weekOutflow = expenses
          .filter(e => {
            if (e.status !== 'approved' || !e.expense_date) return false;
            const date = parseISO(e.expense_date);
            return isWithinInterval(date, { start: weekStart, end: weekEnd });
          })
          .reduce((sum, e) => sum + (e.amount || 0), 0);

        const netFlow = weekInflow - weekOutflow;
        runningBalance += netFlow;

        return {
          date: format(weekStart, 'dd MMM'),
          inflow: weekInflow,
          outflow: weekOutflow,
          netFlow,
          balance: runningBalance
        };
      });
    }
  }, [payments, expenses, dateRange]);

  // Upcoming cash flows (next 30 days)
  const upcomingCashFlows = useMemo(() => {
    const today = new Date();
    const next30Days = addDays(today, 30);

    // Upcoming receivables (invoices due)
    const upcomingReceivables = invoices
      .filter(inv => {
        if (inv.status === 'paid' || inv.status === 'cancelled' || !inv.due_date) return false;
        const dueDate = parseISO(inv.due_date);
        return dueDate >= today && dueDate <= next30Days;
      })
      .map(inv => ({
        type: 'receivable' as const,
        date: inv.due_date,
        amount: (inv.total_amount || 0) - (inv.paid_amount || 0),
        description: `Invoice #${inv.invoice_number} - ${inv.client?.name || 'Unknown'}`,
        status: inv.status
      }))
      .sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime());

    // Upcoming subscription payments (estimated)
    const upcomingSubscriptions = subscriptions
      .filter(s => s.status === 'active' && s.next_billing_date)
      .filter(s => {
        const nextDate = parseISO(s.next_billing_date!);
        return nextDate >= today && nextDate <= next30Days;
      })
      .map(sub => ({
        type: 'subscription' as const,
        date: sub.next_billing_date,
        amount: sub.amount || 0,
        description: `Subscription: ${sub.plan_name || sub.service?.name || 'Plan'}`,
        status: 'scheduled'
      }));

    return [...upcomingReceivables, ...upcomingSubscriptions].sort(
      (a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime()
    );
  }, [invoices, subscriptions]);

  // Recent transactions
  const recentTransactions = useMemo(() => {
    const recent: Array<{
      type: 'inflow' | 'outflow';
      date: string;
      amount: number;
      description: string;
      category: string;
    }> = [];

    // Recent payments (inflows)
    payments
      .filter(p => p.status === 'completed' && p.payment_date)
      .slice(0, 10)
      .forEach(p => {
        recent.push({
          type: 'inflow',
          date: p.payment_date!,
          amount: p.amount || 0,
          description: `Payment from ${p.client?.name || 'Unknown'}`,
          category: 'Revenue'
        });
      });

    // Recent expenses (outflows)
    expenses
      .filter(e => e.status === 'approved' && e.expense_date)
      .slice(0, 10)
      .forEach(e => {
        recent.push({
          type: 'outflow',
          date: e.expense_date!,
          amount: e.amount || 0,
          description: e.description || 'Expense',
          category: e.category || 'Other'
        });
      });

    return recent
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);
  }, [payments, expenses]);

  const maxChartValue = useMemo(() => {
    const maxInflow = Math.max(...trendData.map(d => d.inflow), 1);
    const maxOutflow = Math.max(...trendData.map(d => d.outflow), 1);
    return Math.max(maxInflow, maxOutflow) * 1.1;
  }, [trendData]);

  const isLoading = loading.invoices || loading.payments || loading.expenses;

  // Overview mode - compact view
  if (isOverview) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Cash Flow</h2>
            <p className="text-gray-400 text-sm">Monitor your cash position</p>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 animate-pulse">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-dark-hover rounded-xl"></div>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-dark-card border border-dark-border rounded-xl p-4 border border-green-500/20">
                <div className="flex items-center space-x-2 mb-2">
                  <ArrowUpRight className="w-4 h-4 text-green-400" />
                  <span className="text-gray-400 text-sm">Inflows</span>
                </div>
                <p className="text-xl font-bold text-green-400">{formatCurrency(cashFlowData.totalInflows)}</p>
              </div>
              <div className="bg-dark-card border border-dark-border rounded-xl p-4 border border-red-500/20">
                <div className="flex items-center space-x-2 mb-2">
                  <ArrowDownRight className="w-4 h-4 text-red-400" />
                  <span className="text-gray-400 text-sm">Outflows</span>
                </div>
                <p className="text-xl font-bold text-red-400">{formatCurrency(cashFlowData.totalOutflows)}</p>
              </div>
            </div>

            <div className={`bg-gray-800/50 rounded-xl p-4 border ${cashFlowData.netCashFlow >= 0 ? 'border-emerald-500/30' : 'border-red-500/30'}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Net Cash Flow</p>
                  <p className={`text-2xl font-bold ${cashFlowData.netCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {formatCurrency(cashFlowData.netCashFlow)}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${cashFlowData.netCashFlow >= 0 ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
                  {cashFlowData.netCashFlow >= 0 ? (
                    <TrendingUp className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-400" />
                  )}
                </div>
              </div>
            </div>

            {cashFlowData.overdueReceivables > 0 && (
              <div className="bg-dark-card border border-dark-border rounded-xl p-4 border border-orange-500/20">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-orange-400" />
                  <span className="text-gray-400 text-sm">Overdue Receivables</span>
                </div>
                <p className="text-xl font-bold text-orange-400 mt-1">{formatCurrency(cashFlowData.overdueReceivables)}</p>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // Full page view
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Cash Flow Dashboard</h1>
          <p className="text-gray-400 mt-1">Monitor your cash inflows, outflows, and liquidity</p>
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
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-green-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-500/20 rounded-xl">
              <ArrowUpRight className="w-6 h-6 text-green-400" />
            </div>
            <span className="text-xs text-gray-400">Cash In</span>
          </div>
          <p className="text-gray-400 text-sm">Total Inflows</p>
          <p className="text-3xl font-bold text-green-400">{formatCurrency(cashFlowData.totalInflows)}</p>
          <p className="text-xs text-gray-500 mt-2">Avg {formatCurrency(cashFlowData.avgDailyInflow)}/day</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-red-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-red-500/20 rounded-xl">
              <ArrowDownRight className="w-6 h-6 text-red-400" />
            </div>
            <span className="text-xs text-gray-400">Cash Out</span>
          </div>
          <p className="text-gray-400 text-sm">Total Outflows</p>
          <p className="text-3xl font-bold text-red-400">{formatCurrency(cashFlowData.totalOutflows)}</p>
          <p className="text-xs text-gray-500 mt-2">Avg {formatCurrency(cashFlowData.avgDailyOutflow)}/day</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`bg-gray-800/50 rounded-xl p-6 border ${cashFlowData.netCashFlow >= 0 ? 'border-emerald-500/30' : 'border-red-500/30'}`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl ${cashFlowData.netCashFlow >= 0 ? 'bg-emerald-500/20' : 'bg-red-500/20'}`}>
              <Wallet className={`w-6 h-6 ${cashFlowData.netCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`} />
            </div>
            <span className="text-xs text-gray-400">Net</span>
          </div>
          <p className="text-gray-400 text-sm">Net Cash Flow</p>
          <p className={`text-3xl font-bold ${cashFlowData.netCashFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {formatCurrency(cashFlowData.netCashFlow)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-orange-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-orange-500/20 rounded-xl">
              <Clock className="w-6 h-6 text-orange-400" />
            </div>
            <span className="text-xs text-gray-400">Expected</span>
          </div>
          <p className="text-gray-400 text-sm">Expected Inflows</p>
          <p className="text-3xl font-bold text-orange-400">{formatCurrency(cashFlowData.expectedInflows)}</p>
          <p className="text-xs text-gray-500 mt-2">Due in period</p>
        </motion.div>
      </div>

      {/* Cash Flow Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-dark-card border border-dark-border rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Cash Flow Trend</h3>
            <p className="text-sm text-gray-400">Inflows vs Outflows over time</p>
          </div>
        </div>

        {trendData.length > 0 ? (
          <div className="h-72">
            <div className="flex h-full">
              {/* Y-axis */}
              <div className="flex flex-col justify-between text-xs text-gray-500 pr-3 py-2">
                <span>{formatCompact(maxChartValue)}</span>
                <span>{formatCompact(maxChartValue * 0.5)}</span>
                <span>0</span>
              </div>

              {/* Chart */}
              <div className="flex-1 relative">
                {/* Grid */}
                <div className="absolute inset-0 flex flex-col justify-between">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="border-b border-dark-border/50" />
                  ))}
                </div>

                {/* Bars */}
                <div className="absolute inset-0 flex items-end justify-around gap-1 px-1">
                  {trendData.map((point, index) => {
                    const inflowHeight = (point.inflow / maxChartValue) * 100;
                    const outflowHeight = (point.outflow / maxChartValue) * 100;

                    return (
                      <div key={index} className="flex-1 flex items-end justify-center gap-0.5 h-full group relative">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${inflowHeight}%` }}
                          transition={{ delay: index * 0.02, duration: 0.5 }}
                          className="w-2/5 bg-gradient-to-t from-green-600 to-green-400 rounded-t cursor-pointer"
                        />
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${outflowHeight}%` }}
                          transition={{ delay: index * 0.02 + 0.05, duration: 0.5 }}
                          className="w-2/5 bg-gradient-to-t from-red-600 to-red-400 rounded-t cursor-pointer"
                        />

                        {/* Tooltip */}
                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 bg-gray-800 p-2 rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap pointer-events-none">
                          <p className="text-xs font-medium text-white">{point.date}</p>
                          <p className="text-xs text-green-400">In: {formatCurrency(point.inflow)}</p>
                          <p className="text-xs text-red-400">Out: {formatCurrency(point.outflow)}</p>
                          <p className={`text-xs ${point.netFlow >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                            Net: {formatCurrency(point.netFlow)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* X-axis */}
            <div className="flex justify-around mt-2 text-xs text-gray-500 pl-8">
              {trendData.map((point, index) => (
                <span key={index} className="truncate">{point.date}</span>
              ))}
            </div>

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded" />
                <span className="text-xs text-gray-400">Inflows</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded" />
                <span className="text-xs text-gray-400">Outflows</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-gray-400">
            No cash flow data available
          </div>
        )}
      </motion.div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Cash Flows */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border rounded-xl overflow-hidden"
        >
          <div className="p-4 border-b border-dark-border">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Upcoming Cash Flows</h3>
              <span className="text-xs text-gray-400">Next 30 days</span>
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {upcomingCashFlows.length > 0 ? (
              <div className="divide-y divide-dark-border">
                {upcomingCashFlows.slice(0, 10).map((item, index) => (
                  <div key={index} className="p-4 hover:bg-gray-800/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${item.type === 'receivable' ? 'bg-green-500/20' : 'bg-purple-500/20'}`}>
                          {item.type === 'receivable' ? (
                            <Banknote className="w-4 h-4 text-green-400" />
                          ) : (
                            <CreditCard className="w-4 h-4 text-purple-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm text-white font-medium">{item.description}</p>
                          <p className="text-xs text-gray-400">Due: {format(parseISO(item.date!), 'dd MMM yyyy')}</p>
                        </div>
                      </div>
                      <span className={`font-bold ${item.type === 'receivable' ? 'text-green-400' : 'text-purple-400'}`}>
                        {formatCurrency(item.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-400">
                No upcoming cash flows
              </div>
            )}
          </div>
        </motion.div>

        {/* Recent Transactions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-card border border-dark-border rounded-xl overflow-hidden"
        >
          <div className="p-4 border-b border-dark-border">
            <h3 className="text-lg font-semibold text-white">Recent Transactions</h3>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {recentTransactions.length > 0 ? (
              <div className="divide-y divide-dark-border">
                {recentTransactions.map((tx, index) => (
                  <div key={index} className="p-4 hover:bg-gray-800/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${tx.type === 'inflow' ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
                          {tx.type === 'inflow' ? (
                            <ArrowUpRight className="w-4 h-4 text-green-400" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4 text-red-400" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm text-white font-medium">{tx.description}</p>
                          <div className="flex items-center space-x-2 text-xs text-gray-400">
                            <span>{format(parseISO(tx.date), 'dd MMM')}</span>
                            <span>•</span>
                            <span>{tx.category}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`font-bold ${tx.type === 'inflow' ? 'text-green-400' : 'text-red-400'}`}>
                        {tx.type === 'inflow' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-400">
                No recent transactions
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Alerts Section */}
      {(cashFlowData.overdueReceivables > 0 || cashFlowData.netCashFlow < 0) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="space-y-4"
        >
          {cashFlowData.overdueReceivables > 0 && (
            <div className="bg-dark-card border border-dark-border rounded-xl p-4 border border-orange-500/30 bg-orange-500/5">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-orange-400 flex-shrink-0" />
                <div>
                  <p className="text-white font-medium">Overdue Receivables</p>
                  <p className="text-sm text-gray-400">
                    You have {formatCurrency(cashFlowData.overdueReceivables)} in overdue invoices. Consider following up with clients.
                  </p>
                </div>
              </div>
            </div>
          )}

          {cashFlowData.netCashFlow < 0 && (
            <div className="bg-dark-card border border-dark-border rounded-xl p-4 border border-red-500/30 bg-red-500/5">
              <div className="flex items-center space-x-3">
                <TrendingDown className="w-5 h-5 text-red-400 flex-shrink-0" />
                <div>
                  <p className="text-white font-medium">Negative Cash Flow</p>
                  <p className="text-sm text-gray-400">
                    Your outflows exceed inflows by {formatCurrency(Math.abs(cashFlowData.netCashFlow))}. Review expenses or accelerate collections.
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default CashFlowDashboard;
