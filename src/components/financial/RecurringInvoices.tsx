import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import Icon from '../Icon';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  tax_rate: number;
}

interface RecurringInvoiceFormData {
  name: string;
  client_id: string;
  items: InvoiceItem[];
  currency: string;
  frequency: string;
  startDate: string;
  endDate: string;
  dayOfMonth: number;
  autoSend: boolean;
  sendReminders: boolean;
  notes: string;
}

const FREQUENCIES = [
  { id: 'weekly', name: 'Weekly', description: 'Every week' },
  { id: 'biweekly', name: 'Bi-Weekly', description: 'Every 2 weeks' },
  { id: 'monthly', name: 'Monthly', description: 'Every month' },
  { id: 'quarterly', name: 'Quarterly', description: 'Every 3 months' },
  { id: 'yearly', name: 'Yearly', description: 'Once a year' },
];

const RecurringInvoices: React.FC = () => {
  const {
    recurringInvoices,
    recurringInvoiceStats,
    clients,
    loading,
    fetchRecurringInvoices,
    fetchClients,
    createRecurringInvoice,
    updateRecurringInvoice,
    deleteRecurringInvoice,
    pauseRecurringInvoice,
    resumeRecurringInvoice,
    generateInvoiceFromRecurring,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingRecurring, setEditingRecurring] = useState<any>(null);

  const [formData, setFormData] = useState<RecurringInvoiceFormData>({
    name: '',
    client_id: '',
    items: [{ id: '1', description: '', quantity: 1, rate: 0, tax_rate: 18 }],
    currency: 'INR',
    frequency: 'monthly',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    dayOfMonth: 1,
    autoSend: true,
    sendReminders: true,
    notes: '',
  });

  useEffect(() => {
    fetchRecurringInvoices();
    fetchClients();
  }, [fetchRecurringInvoices, fetchClients]);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(amount);
  };

  const calculateTotal = (items: InvoiceItem[]): number => {
    return items.reduce((total, item) => {
      const subtotal = item.quantity * item.rate;
      const tax = subtotal * (item.tax_rate / 100);
      return total + subtotal + tax;
    }, 0);
  };

  const filteredRecurring = recurringInvoices.filter((recurring) => {
    const matchesSearch =
      recurring.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      recurring.client_id?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && recurring.isActive && !recurring.isPaused) ||
      (statusFilter === 'paused' && recurring.isPaused);
    return matchesSearch && matchesStatus;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        payment_terms: { net_days: 30 },
      };

      if (editingRecurring) {
        await updateRecurringInvoice(editingRecurring._id || editingRecurring.id, data);
        showSuccess('Recurring invoice updated');
      } else {
        await createRecurringInvoice(data);
        showSuccess('Recurring invoice created');
      }
      setShowCreateModal(false);
      resetForm();
    } catch (error) {
      console.error('Error saving recurring invoice:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this recurring invoice?')) {
      try {
        await deleteRecurringInvoice(id);
        showSuccess('Recurring invoice deleted');
      } catch (error) {
        console.error('Error deleting recurring invoice:', error);
      }
    }
  };

  const handlePause = async (id: string) => {
    const reason = prompt('Reason for pausing (optional):');
    try {
      await pauseRecurringInvoice(id, reason || undefined);
      showSuccess('Recurring invoice paused');
    } catch (error) {
      console.error('Error pausing recurring invoice:', error);
    }
  };

  const handleResume = async (id: string) => {
    try {
      await resumeRecurringInvoice(id);
      showSuccess('Recurring invoice resumed');
    } catch (error) {
      console.error('Error resuming recurring invoice:', error);
    }
  };

  const handleGenerateInvoice = async (id: string) => {
    try {
      await generateInvoiceFromRecurring(id);
      showSuccess('Invoice generated successfully');
    } catch (error) {
      console.error('Error generating invoice:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      client_id: '',
      items: [{ id: '1', description: '', quantity: 1, rate: 0, tax_rate: 18 }],
      currency: 'INR',
      frequency: 'monthly',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      dayOfMonth: 1,
      autoSend: true,
      sendReminders: true,
      notes: '',
    });
    setEditingRecurring(null);
  };

  const openEditModal = (recurring: any) => {
    setEditingRecurring(recurring);
    setFormData({
      name: recurring.name || '',
      client_id: recurring.client_id?._id || recurring.client_id || '',
      items: recurring.items || [{ id: '1', description: '', quantity: 1, rate: 0, tax_rate: 18 }],
      currency: recurring.currency || 'INR',
      frequency: recurring.frequency || 'monthly',
      startDate: recurring.startDate?.split('T')[0] || new Date().toISOString().split('T')[0],
      endDate: recurring.endDate?.split('T')[0] || '',
      dayOfMonth: recurring.dayOfMonth || 1,
      autoSend: recurring.autoSend !== false,
      sendReminders: recurring.sendReminders !== false,
      notes: recurring.notes || '',
    });
    setShowCreateModal(true);
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [
        ...formData.items,
        { id: Date.now().toString(), description: '', quantity: 1, rate: 0, tax_rate: 18 },
      ],
    });
  };

  const removeItem = (id: string) => {
    if (formData.items.length > 1) {
      setFormData({
        ...formData,
        items: formData.items.filter((item) => item.id !== id),
      });
    }
  };

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setFormData({
      ...formData,
      items: formData.items.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    });
  };

  const getFrequencyLabel = (frequency: string): string => {
    const freq = FREQUENCIES.find((f) => f.id === frequency);
    return freq?.name || frequency;
  };

  const getNextGenerationDate = (recurring: any): string => {
    if (recurring.nextGenerationDate) {
      return new Date(recurring.nextGenerationDate).toLocaleDateString();
    }
    return 'N/A';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Recurring Invoices</h2>
          <p className="text-gray-400 text-sm">Automate billing for retainer clients</p>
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
          <span>Create Recurring</span>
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
              <p className="text-sm text-gray-400">Total Templates</p>
              <p className="text-2xl font-bold text-white mt-1">
                {recurringInvoiceStats?.total || recurringInvoices.length}
              </p>
            </div>
            <div className="p-3 bg-purple-500/20 rounded-lg">
              <Icon name="RefreshCw" className="w-6 h-6 text-purple-400" />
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
              <p className="text-sm text-gray-400">Active</p>
              <p className="text-2xl font-bold text-green-400 mt-1">
                {recurringInvoiceStats?.active || recurringInvoices.filter((r) => r.isActive && !r.isPaused).length}
              </p>
            </div>
            <div className="p-3 bg-green-500/20 rounded-lg">
              <Icon name="Play" className="w-6 h-6 text-green-400" />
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
              <p className="text-sm text-gray-400">Paused</p>
              <p className="text-2xl font-bold text-yellow-400 mt-1">
                {recurringInvoiceStats?.paused || recurringInvoices.filter((r) => r.isPaused).length}
              </p>
            </div>
            <div className="p-3 bg-yellow-500/20 rounded-lg">
              <Icon name="Pause" className="w-6 h-6 text-yellow-400" />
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
              <p className="text-sm text-gray-400">Total Generated</p>
              <p className="text-2xl font-bold text-blue-400 mt-1">
                {recurringInvoiceStats?.totalGenerated || recurringInvoices.reduce((sum, r) => sum + (r.totalGenerated || 0), 0)}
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
                placeholder="Search by name or client..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
          </select>
        </div>
      </div>

      {/* Recurring Invoices List */}
      <div className="bg-dark-card border border-dark-border rounded-xl border border-white/10 overflow-hidden">
        {loading.recurringInvoices ? (
          <div className="p-12 text-center">
            <Icon name="Loader" className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading recurring invoices...</p>
          </div>
        ) : filteredRecurring.length === 0 ? (
          <div className="p-12 text-center">
            <Icon name="RefreshCw" className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-400 mb-2">No recurring invoices</h3>
            <p className="text-gray-500 mb-4">Set up automated billing for your retainer clients</p>
            <button
              onClick={() => {
                resetForm();
                setShowCreateModal(true);
              }}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              Create Recurring Invoice
            </button>
          </div>
        ) : (
          <div className="divide-y divide-dark-border">
            {filteredRecurring.map((recurring, index) => (
              <motion.div
                key={recurring._id || recurring.id || index}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-6 hover:bg-gray-700/30 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-white">{recurring.name}</h3>
                      {recurring.isPaused ? (
                        <span className="px-2 py-1 bg-yellow-500/20 text-yellow-400 text-xs rounded-full">Paused</span>
                      ) : recurring.isActive ? (
                        <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded-full">Active</span>
                      ) : (
                        <span className="px-2 py-1 bg-gray-500/20 text-gray-400 text-xs rounded-full">Inactive</span>
                      )}
                    </div>
                    <p className="text-gray-400 mt-1">
                      {recurring.client_id?.name || recurring.client_id?.company || 'No client assigned'}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => handleGenerateInvoice(recurring._id || recurring.id)}
                      className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors flex items-center space-x-1"
                      title="Generate invoice now"
                    >
                      <Icon name="FileText" className="w-4 h-4" />
                      <span>Generate</span>
                    </button>
                    {recurring.isPaused ? (
                      <button
                        onClick={() => handleResume(recurring._id || recurring.id)}
                        className="p-1.5 text-green-400 hover:bg-green-500/20 rounded-lg transition-colors"
                        title="Resume"
                      >
                        <Icon name="Play" className="w-5 h-5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => handlePause(recurring._id || recurring.id)}
                        className="p-1.5 text-yellow-400 hover:bg-yellow-500/20 rounded-lg transition-colors"
                        title="Pause"
                      >
                        <Icon name="Pause" className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => openEditModal(recurring)}
                      className="p-1.5 text-gray-400 hover:bg-gray-700 rounded-lg transition-colors"
                      title="Edit"
                    >
                      <Icon name="Edit" className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(recurring._id || recurring.id)}
                      className="p-1.5 text-gray-400 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-colors"
                      title="Delete"
                    >
                      <Icon name="Trash2" className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                  <div>
                    <p className="text-xs text-gray-400">Frequency</p>
                    <p className="text-sm text-white mt-1">{getFrequencyLabel(recurring.frequency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Amount</p>
                    <p className="text-sm text-white mt-1 font-semibold">
                      {formatCurrency(calculateTotal(recurring.items || []))}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Next Generation</p>
                    <p className="text-sm text-white mt-1">{getNextGenerationDate(recurring)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-400">Total Generated</p>
                    <p className="text-sm text-white mt-1">{recurring.totalGenerated || 0} invoices</p>
                  </div>
                </div>

                {recurring.pausedReason && (
                  <div className="mt-3 p-2 bg-yellow-500/10 rounded-lg">
                    <p className="text-xs text-yellow-400">
                      <Icon name="AlertTriangle" className="w-3 h-3 inline mr-1" />
                      Paused: {recurring.pausedReason}
                    </p>
                  </div>
                )}
              </motion.div>
            ))}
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
              <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-3xl border border-gray-700 my-8">
                <div className="flex items-center justify-between p-6 border-b border-dark-border">
                  <h2 className="text-xl font-bold text-white">
                    {editingRecurring ? 'Edit Recurring Invoice' : 'Create Recurring Invoice'}
                  </h2>
                  <button
                    onClick={() => setShowCreateModal(false)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                  >
                    <Icon name="X" className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white border-b border-dark-border pb-2">Basic Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Template Name *</label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., Monthly Retainer - Acme Corp"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Client *</label>
                        <select
                          required
                          value={formData.client_id}
                          onChange={(e) => setFormData({ ...formData, client_id: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="">Select client</option>
                          {clients.map((client) => (
                            <option key={client._id || client.id} value={client._id || client.id}>
                              {client.name || client.company}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Schedule */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white border-b border-dark-border pb-2">Schedule</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Frequency *</label>
                        <select
                          required
                          value={formData.frequency}
                          onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        >
                          {FREQUENCIES.map((freq) => (
                            <option key={freq.id} value={freq.id}>
                              {freq.name} - {freq.description}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Start Date *</label>
                        <input
                          type="date"
                          required
                          value={formData.startDate}
                          onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">End Date (Optional)</label>
                        <input
                          type="date"
                          value={formData.endDate}
                          onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.autoSend}
                          onChange={(e) => setFormData({ ...formData, autoSend: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-gray-300">Auto-send to client</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.sendReminders}
                          onChange={(e) => setFormData({ ...formData, sendReminders: e.target.checked })}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-gray-300">Send payment reminders</span>
                      </label>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-dark-border pb-2">
                      <h3 className="text-lg font-semibold text-white">Line Items</h3>
                      <button
                        type="button"
                        onClick={addItem}
                        className="px-3 py-1.5 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center space-x-1"
                      >
                        <Icon name="Plus" className="w-4 h-4" />
                        <span>Add Item</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {formData.items.map((item, index) => (
                        <div key={item.id} className="grid grid-cols-12 gap-3 items-end bg-gray-700/50 p-3 rounded-lg">
                          <div className="col-span-12 md:col-span-5">
                            <label className="block text-xs text-gray-400 mb-1">Description</label>
                            <input
                              type="text"
                              required
                              value={item.description}
                              onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500"
                              placeholder="Service description"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-2">
                            <label className="block text-xs text-gray-400 mb-1">Qty</label>
                            <input
                              type="number"
                              required
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 1)}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500"
                            />
                          </div>
                          <div className="col-span-4 md:col-span-2">
                            <label className="block text-xs text-gray-400 mb-1">Rate</label>
                            <input
                              type="number"
                              required
                              min="0"
                              step="0.01"
                              value={item.rate}
                              onChange={(e) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500"
                            />
                          </div>
                          <div className="col-span-3 md:col-span-2">
                            <label className="block text-xs text-gray-400 mb-1">Tax %</label>
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={item.tax_rate}
                              onChange={(e) => updateItem(item.id, 'tax_rate', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:ring-2 focus:ring-purple-500"
                            />
                          </div>
                          <div className="col-span-1">
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              disabled={formData.items.length === 1}
                              className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <Icon name="Trash2" className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-end">
                      <div className="bg-gray-700/50 rounded-lg px-4 py-2">
                        <span className="text-gray-400 mr-2">Total:</span>
                        <span className="text-xl font-bold text-white">{formatCurrency(calculateTotal(formData.items))}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Notes (appears on invoice)</label>
                    <textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      rows={3}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500"
                      placeholder="Payment terms, thank you message, etc."
                    />
                  </div>

                  {/* Submit */}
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
                      {editingRecurring ? 'Update' : 'Create'} Recurring Invoice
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

export default RecurringInvoices;
