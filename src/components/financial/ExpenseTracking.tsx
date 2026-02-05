import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import Icon from '../Icon';

interface ExpenseFormData {
  category_id: string;
  description: string;
  amount: number;
  expense_date: string;
  vendor: string;
  payment_method: string;
  tax_deductible: boolean;
  project_id: string;
  billable: boolean;
  receipt_url: string;
  notes: string;
}

// Fallback categories if backend fetch fails
const FALLBACK_CATEGORIES = [
  { _id: 'software', name: 'Software & Tools', icon: 'code', color: '#3B82F6' },
  { _id: 'advertising', name: 'Marketing & Advertising', icon: 'megaphone', color: '#8B5CF6' },
  { _id: 'contractors', name: 'Professional Services', icon: 'briefcase', color: '#06B6D4' },
  { _id: 'office', name: 'Office Supplies', icon: 'package', color: '#6366F1' },
  { _id: 'travel', name: 'Travel & Entertainment', icon: 'plane', color: '#EC4899' },
  { _id: 'utilities', name: 'Utilities', icon: 'lightning', color: '#EF4444' },
  { _id: 'salaries', name: 'Salaries & Wages', icon: 'users', color: '#10B981' },
  { _id: 'other', name: 'Miscellaneous', icon: 'dots', color: '#64748B' },
];

// Map backend icon names to Lucide icon names
const iconMap: Record<string, string> = {
  'code': 'Monitor',
  'megaphone': 'Megaphone',
  'briefcase': 'Briefcase',
  'package': 'Package',
  'plane': 'Plane',
  'lightning': 'Zap',
  'users': 'Users',
  'dots': 'MoreHorizontal',
  'receipt': 'Receipt',
  'building': 'Building',
  'shield': 'Shield',
};

const PAYMENT_METHODS = [
  { id: 'credit_card', name: 'Credit Card' },
  { id: 'debit_card', name: 'Debit Card' },
  { id: 'bank_transfer', name: 'Bank Transfer' },
  { id: 'cash', name: 'Cash' },
  { id: 'corporate_card', name: 'Corporate Card' },
  { id: 'reimbursement', name: 'Reimbursement' },
  { id: 'other', name: 'Other' },
];

interface ExpenseTrackingProps {
  isOverview?: boolean;
}

const ExpenseTracking: React.FC<ExpenseTrackingProps> = ({ isOverview = false }) => {
  const {
    expenses,
    expenseCategories,
    projects,
    loading,
    fetchExpenses,
    fetchExpenseCategories,
    fetchProjects,
    createExpense,
    updateExpense,
    deleteExpense,
    approveExpense,
    rejectExpense,
    getExpenseStats,
  } = useFinancialStore();

  // Use backend categories or fallback
  const categories = useMemo(() => {
    return expenseCategories.length > 0 ? expenseCategories : FALLBACK_CATEGORIES;
  }, [expenseCategories]);

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stats, setStats] = useState<any>(null);
  const [editingExpense, setEditingExpense] = useState<any>(null);

  const [formData, setFormData] = useState<ExpenseFormData>({
    category_id: '',
    description: '',
    amount: 0,
    expense_date: new Date().toISOString().split('T')[0],
    vendor: '',
    payment_method: 'credit_card',
    tax_deductible: false,
    project_id: '',
    billable: false,
    receipt_url: '',
    notes: '',
  });

  useEffect(() => {
    fetchExpenses();
    fetchExpenseCategories();
    fetchProjects();
    loadStats();
  }, [fetchExpenses, fetchExpenseCategories, fetchProjects]);

  const loadStats = async () => {
    try {
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 1);
      const data = await getExpenseStats(startDate, new Date());
      setStats(data);
    } catch (error) {
      console.error('Error loading expense stats:', error);
    }
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.vendor?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || expense.category_id === categoryFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'approved' && expense.approved) ||
      (statusFilter === 'pending' && !expense.approved && !expense.rejected) ||
      (statusFilter === 'rejected' && expense.rejected);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingExpense) {
        await updateExpense(editingExpense._id || editingExpense.id, formData);
        showSuccess('Expense updated successfully');
      } else {
        await createExpense(formData);
        showSuccess('Expense created successfully');
      }
      setShowCreateModal(false);
      resetForm();
      loadStats();
    } catch (error) {
      console.error('Error saving expense:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      try {
        await deleteExpense(id);
        showSuccess('Expense deleted');
        loadStats();
      } catch (error) {
        console.error('Error deleting expense:', error);
      }
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveExpense(id);
      showSuccess('Expense approved');
      loadStats();
    } catch (error) {
      console.error('Error approving expense:', error);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (reason) {
      try {
        await rejectExpense(id, reason);
        showSuccess('Expense rejected');
        loadStats();
      } catch (error) {
        console.error('Error rejecting expense:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      category_id: '',
      description: '',
      amount: 0,
      expense_date: new Date().toISOString().split('T')[0],
      vendor: '',
      payment_method: 'credit_card',
      tax_deductible: false,
      project_id: '',
      billable: false,
      receipt_url: '',
      notes: '',
    });
    setEditingExpense(null);
  };

  const openEditModal = (expense: any) => {
    setEditingExpense(expense);
    setFormData({
      category_id: expense.category_id || '',
      description: expense.description || '',
      amount: expense.amount || 0,
      expense_date: expense.expense_date?.split('T')[0] || new Date().toISOString().split('T')[0],
      vendor: expense.vendor || '',
      payment_method: expense.payment_method || 'credit_card',
      tax_deductible: expense.tax_deductible || false,
      project_id: expense.project_id || '',
      billable: expense.billable || false,
      receipt_url: expense.receipt_url || '',
      notes: expense.notes || '',
    });
    setShowCreateModal(true);
  };

  const getCategoryIcon = (categoryId: string) => {
    const category = categories.find((c) => c._id === categoryId || c.id === categoryId);
    const backendIcon = category?.icon || 'receipt';
    return iconMap[backendIcon] || 'Receipt';
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c._id === categoryId || c.id === categoryId);
    return category?.name || categoryId;
  };

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find((c) => c._id === categoryId || c.id === categoryId);
    return category?.color || '#3B82F6';
  };

  // Overview mode - show summary only
  if (isOverview) {
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const pendingCount = expenses.filter((e) => !e.approved && !e.rejected).length;

    return (
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-white">Expenses</h3>
          <Icon name="Receipt" className="w-5 h-5 text-red-400" />
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-400">This Month</span>
            <span className="text-xl font-bold text-white">{formatCurrency(totalExpenses)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Pending Approval</span>
            <span className="text-yellow-400">{pendingCount}</span>
          </div>
          <button
            onClick={() => {}} // Would navigate to full view
            className="w-full mt-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
          >
            View All Expenses
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Expense Tracking</h2>
          <p className="text-gray-400 text-sm">Track and manage agency expenses</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => {
            resetForm();
            setShowCreateModal(true);
          }}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
        >
          <Icon name="Plus" className="w-4 h-4" />
          <span>Add Expense</span>
        </motion.button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Expenses</p>
              <p className="text-2xl font-bold text-white mt-1">
                {formatCurrency(stats?.total_amount || expenses.reduce((sum, e) => sum + (e.amount || 0), 0))}
              </p>
            </div>
            <div className="p-3 bg-red-500/20 rounded-lg">
              <Icon name="TrendingDown" className="w-6 h-6 text-red-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Pending Approval</p>
              <p className="text-2xl font-bold text-yellow-400 mt-1">
                {expenses.filter((e) => !e.approved && !e.rejected).length}
              </p>
            </div>
            <div className="p-3 bg-yellow-500/20 rounded-lg">
              <Icon name="Clock" className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Billable</p>
              <p className="text-2xl font-bold text-green-400 mt-1">
                {formatCurrency(expenses.filter((e) => e.billable).reduce((sum, e) => sum + (e.amount || 0), 0))}
              </p>
            </div>
            <div className="p-3 bg-green-500/20 rounded-lg">
              <Icon name="DollarSign" className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Tax Deductible</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">
                {formatCurrency(expenses.filter((e) => e.tax_deductible).reduce((sum, e) => sum + (e.amount || 0), 0))}
              </p>
            </div>
            <div className="p-3 bg-blue-500/20 rounded-lg">
              <Icon name="FileText" className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Icon name="Search" className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search expenses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id || cat.id} value={cat._id || cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-dark-card border border-dark-border rounded-xl border border-white/10 overflow-hidden">
        {loading.expenses ? (
          <div className="p-12 text-center">
            <Icon name="Loader" className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading expenses...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="p-12 text-center">
            <Icon name="Receipt" className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-400 mb-2">No expenses found</h3>
            <p className="text-gray-500 mb-4">Start tracking your agency expenses</p>
            <button
              onClick={() => {
                resetForm();
                setShowCreateModal(true);
              }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              Add Expense
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-card border-b border-dark-border">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase">Category</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase">Description</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase">Vendor</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-400 uppercase">Date</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-400 uppercase">Amount</th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-400 uppercase">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-400 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {filteredExpenses.map((expense, index) => (
                  <motion.tr
                    key={expense._id || expense.id || index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-700/30 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gray-700 rounded-lg">
                          <Icon name={getCategoryIcon(expense.category_id)} className="w-4 h-4 text-purple-400" />
                        </div>
                        <span className="text-sm text-white">{getCategoryName(expense.category_id)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-white font-medium">{expense.description}</p>
                      <div className="flex items-center space-x-2 mt-1">
                        {expense.billable && (
                          <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded">Billable</span>
                        )}
                        {expense.tax_deductible && (
                          <span className="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-xs rounded">Tax Deductible</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-300">{expense.vendor || '-'}</td>
                    <td className="px-6 py-4 text-gray-300">
                      {expense.expense_date ? new Date(expense.expense_date).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="text-white font-semibold">{formatCurrency(expense.amount || 0)}</span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {expense.approved ? (
                        <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">Approved</span>
                      ) : expense.rejected ? (
                        <span className="px-2 py-1 bg-red-500/20 text-red-400 text-xs rounded-full">Rejected</span>
                      ) : (
                        <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs rounded-full">Pending</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        {!expense.approved && !expense.rejected && (
                          <>
                            <button
                              onClick={() => handleApprove(expense._id || expense.id)}
                              className="p-1.5 text-green-400 hover:bg-green-500/20 rounded-lg transition-colors"
                              title="Approve"
                            >
                              <Icon name="Check" className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleReject(expense._id || expense.id)}
                              className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                              title="Reject"
                            >
                              <Icon name="X" className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => openEditModal(expense)}
                          className="p-1.5 text-gray-400 hover:bg-gray-700 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Icon name="Edit" className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(expense._id || expense.id)}
                          className="p-1.5 text-gray-400 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Icon name="Trash2" className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCreateModal(false)}
              className="fixed inset-0 bg-black/50 z-50"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
            >
              <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl border border-gray-700">
                <div className="flex items-center justify-between p-6 border-b border-dark-border">
                  <h2 className="text-xl font-bold text-white">
                    {editingExpense ? 'Edit Expense' : 'Add Expense'}
                  </h2>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                  >
                    <Icon name="X" className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Category *</label>
                      <select
                        required
                        value={formData.category_id}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="">Select category</option>
                        {categories.map((cat) => (
                          <option key={cat._id || cat.id} value={cat._id || cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Amount *</label>
                      <input
                        type="number"
                        required
                        min="0.01"
                        step="0.01"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">Description *</label>
                      <input
                        type="text"
                        required
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        placeholder="e.g., Adobe Creative Cloud subscription"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Vendor</label>
                      <input
                        type="text"
                        value={formData.vendor}
                        onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        placeholder="e.g., Adobe Inc."
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Date *</label>
                      <input
                        type="date"
                        required
                        value={formData.expense_date}
                        onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Payment Method *</label>
                      <select
                        required
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      >
                        {PAYMENT_METHODS.map((method) => (
                          <option key={method.id} value={method.id}>
                            {method.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Project (Optional)</label>
                      <select
                        value={formData.project_id}
                        onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="">No project</option>
                        {projects.map((project) => (
                          <option key={project._id || project.id} value={project._id || project.id}>
                            {project.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-300 mb-2">Notes</label>
                      <textarea
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={3}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        placeholder="Additional notes..."
                      />
                    </div>

                    <div className="md:col-span-2 flex flex-wrap gap-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.billable}
                          onChange={(e) => setFormData({ ...formData, billable: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-gray-300">Billable to client</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.tax_deductible}
                          onChange={(e) => setFormData({ ...formData, tax_deductible: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-gray-300">Tax deductible</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-border">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      {editingExpense ? 'Update Expense' : 'Add Expense'}
                    </motion.button>
                  </div>
                </form>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExpenseTracking;
