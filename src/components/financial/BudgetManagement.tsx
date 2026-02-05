import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Target,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Edit2,
  Trash2,
  X,
  Calendar,
  DollarSign,
  PieChart,
  BarChart3,
  RefreshCw,
  Loader2,
  AlertCircle,
  Save
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { format, parseISO, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns';

interface Budget {
  id: string;
  category: string;
  budgeted_amount: number;
  period: 'monthly' | 'quarterly' | 'yearly';
  start_date: string;
  end_date?: string;
  notes?: string;
  status: 'active' | 'inactive';
}

interface BudgetFormData {
  category: string;
  budgeted_amount: number;
  period: 'monthly' | 'quarterly' | 'yearly';
  notes: string;
}

const defaultCategories = [
  'Marketing',
  'Operations',
  'Salaries',
  'Software & Tools',
  'Office & Admin',
  'Travel & Entertainment',
  'Professional Services',
  'Utilities',
  'Insurance',
  'Other'
];

const BudgetManagement: React.FC = () => {
  const {
    expenses,
    loading,
    fetchExpenses,
  } = useFinancialStore();

  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Local state for budgets (would typically come from API)
  const [budgets, setBudgets] = useState<Budget[]>([
    { id: '1', category: 'Marketing', budgeted_amount: 50000, period: 'monthly', start_date: '2024-01-01', status: 'active' },
    { id: '2', category: 'Operations', budgeted_amount: 30000, period: 'monthly', start_date: '2024-01-01', status: 'active' },
    { id: '3', category: 'Software & Tools', budgeted_amount: 25000, period: 'monthly', start_date: '2024-01-01', status: 'active' },
    { id: '4', category: 'Salaries', budgeted_amount: 200000, period: 'monthly', start_date: '2024-01-01', status: 'active' },
    { id: '5', category: 'Office & Admin', budgeted_amount: 15000, period: 'monthly', start_date: '2024-01-01', status: 'active' },
  ]);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [formData, setFormData] = useState<BudgetFormData>({
    category: '',
    budgeted_amount: 0,
    period: 'monthly',
    notes: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'current' | 'previous' | 'ytd'>('current');

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Calculate period dates
  const periodDates = useMemo(() => {
    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);
    const previousMonthStart = startOfMonth(subMonths(now, 1));
    const previousMonthEnd = endOfMonth(subMonths(now, 1));
    const yearStart = new Date(now.getFullYear(), 0, 1);

    switch (selectedPeriod) {
      case 'previous':
        return { start: previousMonthStart, end: previousMonthEnd, label: format(previousMonthStart, 'MMMM yyyy') };
      case 'ytd':
        return { start: yearStart, end: now, label: `Jan - ${format(now, 'MMM yyyy')}` };
      default:
        return { start: currentMonthStart, end: currentMonthEnd, label: format(now, 'MMMM yyyy') };
    }
  }, [selectedPeriod]);

  // Calculate actual spending per category
  const actualSpending = useMemo(() => {
    const { start, end } = periodDates;

    const periodExpenses = expenses.filter(exp => {
      if (exp.status !== 'approved' || !exp.expense_date) return false;
      const date = parseISO(exp.expense_date);
      return isWithinInterval(date, { start, end });
    });

    const spendingByCategory: Record<string, number> = {};
    periodExpenses.forEach(exp => {
      const category = exp.category || 'Other';
      spendingByCategory[category] = (spendingByCategory[category] || 0) + (exp.amount || 0);
    });

    return spendingByCategory;
  }, [expenses, periodDates]);

  // Calculate budget vs actual for each budget
  const budgetComparison = useMemo(() => {
    return budgets.filter(b => b.status === 'active').map(budget => {
      const actual = actualSpending[budget.category] || 0;
      const budgeted = budget.budgeted_amount;
      const variance = budgeted - actual;
      const percentUsed = budgeted > 0 ? (actual / budgeted) * 100 : 0;

      let status: 'under' | 'on_track' | 'warning' | 'over';
      if (percentUsed > 100) status = 'over';
      else if (percentUsed > 90) status = 'warning';
      else if (percentUsed > 70) status = 'on_track';
      else status = 'under';

      return {
        ...budget,
        actual,
        variance,
        percentUsed,
        status
      };
    });
  }, [budgets, actualSpending]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const totalBudgeted = budgetComparison.reduce((sum, b) => sum + b.budgeted_amount, 0);
    const totalActual = budgetComparison.reduce((sum, b) => sum + b.actual, 0);
    const totalVariance = totalBudgeted - totalActual;
    const overBudgetCount = budgetComparison.filter(b => b.status === 'over').length;
    const warningCount = budgetComparison.filter(b => b.status === 'warning').length;

    return {
      totalBudgeted,
      totalActual,
      totalVariance,
      percentUsed: totalBudgeted > 0 ? (totalActual / totalBudgeted) * 100 : 0,
      overBudgetCount,
      warningCount
    };
  }, [budgetComparison]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'under':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'on_track':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'warning':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'over':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'under':
        return <CheckCircle className="w-4 h-4" />;
      case 'on_track':
        return <TrendingUp className="w-4 h-4" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4" />;
      case 'over':
        return <AlertCircle className="w-4 h-4" />;
      default:
        return <Target className="w-4 h-4" />;
    }
  };

  const getProgressBarColor = (percentUsed: number) => {
    if (percentUsed > 100) return 'bg-red-500';
    if (percentUsed > 90) return 'bg-yellow-500';
    if (percentUsed > 70) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const handleOpenCreate = () => {
    setFormData({
      category: '',
      budgeted_amount: 0,
      period: 'monthly',
      notes: ''
    });
    setEditingBudget(null);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (budget: Budget) => {
    setFormData({
      category: budget.category,
      budgeted_amount: budget.budgeted_amount,
      period: budget.period,
      notes: budget.notes || ''
    });
    setEditingBudget(budget);
    setShowCreateModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (editingBudget) {
        // Update existing budget
        setBudgets(prev => prev.map(b =>
          b.id === editingBudget.id
            ? { ...b, ...formData }
            : b
        ));
        showSuccess('Budget Updated', 'Budget has been updated successfully');
      } else {
        // Create new budget
        const newBudget: Budget = {
          id: Date.now().toString(),
          ...formData,
          start_date: new Date().toISOString(),
          status: 'active'
        };
        setBudgets(prev => [...prev, newBudget]);
        showSuccess('Budget Created', 'New budget has been created successfully');
      }

      setShowCreateModal(false);
      setEditingBudget(null);
    } catch (error) {
      console.error('Error saving budget:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (budgetId: string) => {
    if (window.confirm('Are you sure you want to delete this budget?')) {
      setBudgets(prev => prev.filter(b => b.id !== budgetId));
      showSuccess('Budget Deleted', 'Budget has been removed');
    }
  };

  const isLoading = loading.expenses;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Budget Management</h1>
          <p className="text-gray-400 mt-1">Track and manage your spending against budgets</p>
        </div>
        <div className="flex items-center space-x-3">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value as any)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
          >
            <option value="current">Current Month</option>
            <option value="previous">Previous Month</option>
            <option value="ytd">Year to Date</option>
          </select>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Budget</span>
          </motion.button>
        </div>
      </div>

      {/* Period Indicator */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-4">
        <div className="flex items-center space-x-3">
          <Calendar className="w-5 h-5 text-purple-400" />
          <span className="text-white font-medium">Viewing: {periodDates.label}</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-purple-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Target className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <p className="text-gray-400 text-sm">Total Budgeted</p>
          <p className="text-3xl font-bold text-white">{formatCurrency(summaryStats.totalBudgeted)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-blue-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
            <span className="text-xs text-blue-400">{summaryStats.percentUsed.toFixed(0)}% used</span>
          </div>
          <p className="text-gray-400 text-sm">Actual Spending</p>
          <p className="text-3xl font-bold text-blue-400">{formatCurrency(summaryStats.totalActual)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className={`bg-gray-800/50 rounded-xl p-6 border ${summaryStats.totalVariance >= 0 ? 'border-green-500/30' : 'border-red-500/30'}`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 rounded-xl ${summaryStats.totalVariance >= 0 ? 'bg-green-500/20' : 'bg-red-500/20'}`}>
              {summaryStats.totalVariance >= 0 ? (
                <TrendingDown className="w-6 h-6 text-green-400" />
              ) : (
                <TrendingUp className="w-6 h-6 text-red-400" />
              )}
            </div>
          </div>
          <p className="text-gray-400 text-sm">Budget Variance</p>
          <p className={`text-3xl font-bold ${summaryStats.totalVariance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {formatCurrency(summaryStats.totalVariance)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {summaryStats.totalVariance >= 0 ? 'Under budget' : 'Over budget'}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6 border border-yellow-500/20"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
          <p className="text-gray-400 text-sm">Alerts</p>
          <div className="flex items-center space-x-4 mt-2">
            <div>
              <p className="text-2xl font-bold text-red-400">{summaryStats.overBudgetCount}</p>
              <p className="text-xs text-gray-500">Over</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-yellow-400">{summaryStats.warningCount}</p>
              <p className="text-xs text-gray-500">Warning</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Budget vs Actual Chart */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-dark-card border border-dark-border rounded-xl p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-white">Budget vs Actual</h3>
            <p className="text-sm text-gray-400">Compare spending against budget for each category</p>
          </div>
          <BarChart3 className="w-5 h-5 text-purple-400" />
        </div>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          </div>
        ) : budgetComparison.length > 0 ? (
          <div className="space-y-4">
            {budgetComparison.map((budget, index) => (
              <motion.div
                key={budget.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-gray-800/30 rounded-lg p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-3">
                    <span className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs border ${getStatusColor(budget.status)}`}>
                      {getStatusIcon(budget.status)}
                      <span className="capitalize">{budget.status.replace('_', ' ')}</span>
                    </span>
                    <span className="font-medium text-white">{budget.category}</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <span className="text-sm text-gray-400">Actual: </span>
                      <span className="font-medium text-white">{formatCurrency(budget.actual)}</span>
                      <span className="text-sm text-gray-400"> / </span>
                      <span className="text-gray-400">{formatCurrency(budget.budgeted_amount)}</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenEdit(budget)}
                        className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(budget.id)}
                        className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="relative h-4 bg-gray-700 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(budget.percentUsed, 100)}%` }}
                    transition={{ delay: 0.2 + index * 0.05, duration: 0.5 }}
                    className={`absolute inset-y-0 left-0 rounded-full ${getProgressBarColor(budget.percentUsed)}`}
                  />
                  {budget.percentUsed > 100 && (
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(budget.percentUsed - 100, 50)}%` }}
                      transition={{ delay: 0.4 + index * 0.05, duration: 0.3 }}
                      className="absolute inset-y-0 right-0 bg-red-500/50 rounded-r-full"
                      style={{ width: `${Math.min(budget.percentUsed - 100, 50)}%` }}
                    />
                  )}
                </div>

                <div className="flex justify-between mt-2 text-xs">
                  <span className={budget.variance >= 0 ? 'text-green-400' : 'text-red-400'}>
                    {budget.variance >= 0 ? 'Remaining: ' : 'Over by: '}
                    {formatCurrency(Math.abs(budget.variance))}
                  </span>
                  <span className="text-gray-400">{budget.percentUsed.toFixed(0)}% used</span>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-gray-400">
            <Target className="w-12 h-12 mb-4 opacity-50" />
            <p>No budgets configured</p>
            <button
              onClick={handleOpenCreate}
              className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              Create Your First Budget
            </button>
          </div>
        )}
      </motion.div>

      {/* Spending Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget Allocation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-white">Budget Allocation</h3>
            <PieChart className="w-5 h-5 text-purple-400" />
          </div>

          <div className="space-y-3">
            {budgetComparison.slice(0, 6).map((budget, index) => {
              const percentage = summaryStats.totalBudgeted > 0
                ? (budget.budgeted_amount / summaryStats.totalBudgeted) * 100
                : 0;
              const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

              return (
                <div key={budget.id}>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm text-gray-300">{budget.category}</span>
                    <span className="text-sm text-white">{formatCurrency(budget.budgeted_amount)}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: colors[index % colors.length] }}
                    />
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-500">{percentage.toFixed(1)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Budget Health */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Budget Health</h3>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-green-500/10 rounded-lg border border-green-500/20">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-green-400" />
                <span className="text-gray-300">Under Budget</span>
              </div>
              <span className="font-bold text-green-400">
                {budgetComparison.filter(b => b.status === 'under').length}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
              <div className="flex items-center space-x-3">
                <TrendingUp className="w-5 h-5 text-blue-400" />
                <span className="text-gray-300">On Track</span>
              </div>
              <span className="font-bold text-blue-400">
                {budgetComparison.filter(b => b.status === 'on_track').length}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-400" />
                <span className="text-gray-300">Warning (90%+)</span>
              </div>
              <span className="font-bold text-yellow-400">
                {budgetComparison.filter(b => b.status === 'warning').length}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 bg-red-500/10 rounded-lg border border-red-500/20">
              <div className="flex items-center space-x-3">
                <AlertCircle className="w-5 h-5 text-red-400" />
                <span className="text-gray-300">Over Budget</span>
              </div>
              <span className="font-bold text-red-400">
                {budgetComparison.filter(b => b.status === 'over').length}
              </span>
            </div>
          </div>

          {/* Overall Progress */}
          <div className="mt-6 p-4 bg-gray-800/50 rounded-lg">
            <div className="flex justify-between mb-2">
              <span className="text-gray-400">Overall Budget Utilization</span>
              <span className="font-medium text-white">{summaryStats.percentUsed.toFixed(0)}%</span>
            </div>
            <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(summaryStats.percentUsed, 100)}%` }}
                transition={{ duration: 0.5 }}
                className={`h-full rounded-full ${getProgressBarColor(summaryStats.percentUsed)}`}
              />
            </div>
          </div>
        </motion.div>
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">
                  {editingBudget ? 'Edit Budget' : 'Create New Budget'}
                </h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Select a category</option>
                    {defaultCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Budget Amount *</label>
                  <input
                    type="number"
                    value={formData.budgeted_amount}
                    onChange={(e) => setFormData(prev => ({ ...prev, budgeted_amount: parseFloat(e.target.value) || 0 }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    required
                    min="0"
                    step="100"
                    placeholder="50000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Period</label>
                  <select
                    value={formData.period}
                    onChange={(e) => setFormData(prev => ({ ...prev, period: e.target.value as any }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                    rows={3}
                    placeholder="Optional notes about this budget..."
                  />
                </div>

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
                      <>
                        <Save className="w-4 h-4" />
                        <span>{editingBudget ? 'Update Budget' : 'Create Budget'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BudgetManagement;
