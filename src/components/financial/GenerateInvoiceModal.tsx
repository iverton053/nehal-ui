/**
 * GenerateInvoiceModal
 *
 * Modal component for generating invoices from approved billable time entries.
 * Uses useTimeToInvoice hook to transform time entries to invoice format.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Receipt,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Calendar,
  DollarSign,
  Layers,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useTimeToInvoice, TimeEntryForInvoice } from '../../hooks/useTimeToInvoice';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { format } from 'date-fns';

interface GenerateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  timeEntries: TimeEntryForInvoice[];
  onSuccess?: (invoiceId: string, invoiceNumber: string) => void;
}

const GenerateInvoiceModal: React.FC<GenerateInvoiceModalProps> = ({
  isOpen,
  onClose,
  timeEntries,
  onSuccess,
}) => {
  const {
    generateInvoice,
    canGenerateInvoice,
    getInvoiceableEntries,
    previewInvoice,
    loading,
    selectedClientName,
    defaultCurrency,
  } = useTimeToInvoice();

  const selectedClient = useComprehensiveClientStore(state => state.selectedClient);

  // Form state
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(new Set());
  const [hourlyRate, setHourlyRate] = useState(100);
  const [taxRate, setTaxRate] = useState(0);
  const [dueInDays, setDueInDays] = useState(30);
  const [notes, setNotes] = useState('');
  const [groupByCategory, setGroupByCategory] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [createdInvoice, setCreatedInvoice] = useState<{ id: string; number: string } | null>(null);

  // Get invoiceable entries
  const invoiceableEntries = useMemo(() => {
    return getInvoiceableEntries(timeEntries);
  }, [timeEntries, getInvoiceableEntries]);

  // Get selected entries
  const selectedEntries = useMemo(() => {
    return invoiceableEntries.filter(e => selectedEntryIds.has(e.id));
  }, [invoiceableEntries, selectedEntryIds]);

  // Preview
  const preview = useMemo(() => {
    if (selectedEntries.length === 0) return null;
    return previewInvoice(selectedEntries, hourlyRate, taxRate, groupByCategory);
  }, [selectedEntries, hourlyRate, taxRate, groupByCategory, previewInvoice]);

  // Check eligibility
  const eligibility = useMemo(() => {
    return canGenerateInvoice(selectedEntries);
  }, [selectedEntries, canGenerateInvoice]);

  // Get currency
  const currency = selectedClient?.business?.currency || defaultCurrency;
  const currencySymbol = currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      // Select all invoiceable entries by default
      setSelectedEntryIds(new Set(invoiceableEntries.map(e => e.id)));
      setHourlyRate(100);
      setTaxRate(0);
      setDueInDays(30);
      setNotes('');
      setGroupByCategory(false);
      setShowPreview(false);
      setError(null);
      setSuccess(false);
      setCreatedInvoice(null);
    }
  }, [isOpen, invoiceableEntries]);

  const toggleEntry = (entryId: string) => {
    setSelectedEntryIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(entryId)) {
        newSet.delete(entryId);
      } else {
        newSet.add(entryId);
      }
      return newSet;
    });
  };

  const selectAllEntries = () => {
    setSelectedEntryIds(new Set(invoiceableEntries.map(e => e.id)));
  };

  const deselectAllEntries = () => {
    setSelectedEntryIds(new Set());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!eligibility.allowed) {
      setError(eligibility.reason || 'Cannot generate invoice');
      return;
    }

    const result = await generateInvoice({
      entries: selectedEntries,
      defaultHourlyRate: hourlyRate,
      dueInDays,
      taxRate,
      notes: notes.trim() || undefined,
      groupByCategory,
    });

    if (result.success) {
      setSuccess(true);
      setCreatedInvoice({
        id: result.invoiceId || '',
        number: result.invoiceNumber || '',
      });
      setTimeout(() => {
        onSuccess?.(result.invoiceId || '', result.invoiceNumber || '');
        onClose();
      }, 2000);
    } else {
      setError(result.error || 'Failed to generate invoice');
    }
  };

  if (!isOpen) return null;

  const formatHours = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-gray-900 rounded-2xl w-full max-w-3xl shadow-2xl border border-white/10 overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-lg">
                <Receipt className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Generate Invoice from Time Entries</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Select entries to invoice'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Success State */}
          {success ? (
            <div className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 mx-auto mb-4 bg-emerald-500/20 rounded-full flex items-center justify-center"
              >
                <CheckCircle className="w-8 h-8 text-emerald-400" />
              </motion.div>
              <h3 className="text-xl font-semibold text-white mb-2">Invoice Created!</h3>
              <p className="text-gray-400">
                Invoice {createdInvoice?.number} has been generated for {preview?.totalHours} hours.
              </p>
              <p className="text-emerald-400 font-semibold mt-2">
                Total: {currencySymbol}{preview?.total.toLocaleString(locale)}
              </p>
            </div>
          ) : invoiceableEntries.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">No Invoiceable Entries</h3>
              <p className="text-gray-400">
                You need approved billable time entries to generate an invoice.
                Please approve some entries first.
              </p>
            </div>
          ) : (
            /* Form */
            <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mx-6 mt-4 flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Entry Selection */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-sm font-medium text-gray-300">
                      Time Entries ({selectedEntryIds.size} of {invoiceableEntries.length} selected)
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={selectAllEntries}
                        className="text-xs text-purple-400 hover:text-purple-300"
                      >
                        Select All
                      </button>
                      <span className="text-gray-600">|</span>
                      <button
                        type="button"
                        onClick={deselectAllEntries}
                        className="text-xs text-gray-400 hover:text-gray-300"
                      >
                        Deselect All
                      </button>
                    </div>
                  </div>
                  <div className="max-h-48 overflow-y-auto bg-white/5 rounded-lg border border-white/10">
                    {invoiceableEntries.map(entry => (
                      <div
                        key={entry.id}
                        onClick={() => toggleEntry(entry.id)}
                        className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-white/5 border-b border-white/5 last:border-b-0 ${
                          selectedEntryIds.has(entry.id) ? 'bg-emerald-500/10' : ''
                        }`}
                      >
                        <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${
                          selectedEntryIds.has(entry.id)
                            ? 'bg-emerald-500 border-emerald-500'
                            : 'border-gray-500'
                        }`}>
                          {selectedEntryIds.has(entry.id) && (
                            <CheckCircle className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white truncate">{entry.description}</p>
                          <p className="text-xs text-gray-500">
                            {format(new Date(entry.date), 'MMM dd, yyyy')}
                            {entry.category && ` • ${entry.category}`}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-white">{formatHours(entry.hours)}</p>
                          {entry.hourlyRate && (
                            <p className="text-xs text-gray-500">{currencySymbol}{entry.hourlyRate}/hr</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Invoice Settings */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <DollarSign className="w-4 h-4 inline mr-1" />
                      Hourly Rate
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Tax Rate (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.1"
                      value={taxRate}
                      onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Due In (Days)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={dueInDays}
                      onChange={(e) => setDueInDays(parseInt(e.target.value) || 30)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => setGroupByCategory(!groupByCategory)}
                      className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border transition-colors ${
                        groupByCategory
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'bg-white/5 border-white/10 text-gray-400'
                      }`}
                    >
                      <Layers className="w-4 h-4" />
                      Group
                    </button>
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add any notes for this invoice..."
                    rows={2}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                  />
                </div>

                {/* Preview Toggle */}
                {preview && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowPreview(!showPreview)}
                      className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      {showPreview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      {showPreview ? 'Hide Preview' : 'Show Invoice Preview'}
                    </button>

                    <AnimatePresence>
                      {showPreview && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 p-4 bg-white/5 rounded-lg border border-white/10"
                        >
                          <h4 className="text-sm font-medium text-gray-300 mb-3">Line Items</h4>
                          <div className="space-y-2">
                            {preview.lineItems.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between text-sm">
                                <div>
                                  <p className="text-white">{item.description}</p>
                                  <p className="text-xs text-gray-500">
                                    {item.quantity}h @ {currencySymbol}{item.unitPrice}/hr
                                  </p>
                                </div>
                                <p className="text-white font-medium">
                                  {currencySymbol}{item.amount.toLocaleString(locale)}
                                </p>
                              </div>
                            ))}
                          </div>
                          <div className="mt-4 pt-3 border-t border-white/10 space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Subtotal</span>
                              <span className="text-white">{currencySymbol}{preview.subtotal.toLocaleString(locale)}</span>
                            </div>
                            {preview.taxAmount > 0 && (
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Tax ({taxRate}%)</span>
                                <span className="text-white">{currencySymbol}{preview.taxAmount.toLocaleString(locale)}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-lg font-bold pt-2">
                              <span className="text-white">Total</span>
                              <span className="text-emerald-400">{currencySymbol}{preview.total.toLocaleString(locale)}</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {/* Summary & Actions */}
              <div className="p-6 border-t border-white/10 bg-gray-900/50">
                {preview && (
                  <div className="flex items-center justify-between mb-4 text-sm">
                    <div className="flex gap-4">
                      <span className="text-gray-400">
                        <Clock className="w-4 h-4 inline mr-1" />
                        {formatHours(preview.totalHours)}
                      </span>
                      <span className="text-gray-400">
                        {preview.entriesCount} entries
                      </span>
                    </div>
                    <div className="text-xl font-bold text-emerald-400">
                      {currencySymbol}{preview.total.toLocaleString(locale)}
                    </div>
                  </div>
                )}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 px-4 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading || selectedEntryIds.size === 0 || !eligibility.allowed}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-lg hover:from-emerald-700 hover:to-green-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Receipt className="w-4 h-4" />
                        Generate Invoice
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GenerateInvoiceModal;
