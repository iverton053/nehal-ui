/**
 * CreateInvoiceFromDealModal
 *
 * Modal component for creating invoices directly from CRM deals.
 * Pre-populates invoice data from deal information.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Receipt,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  DollarSign,
  Calendar,
  Percent,
  FileText
} from 'lucide-react';
import { useDealToInvoice, InvoiceLineItem } from '../../hooks/useDealToInvoice';
import { Deal } from '../../types/crm';

interface CreateInvoiceFromDealModalProps {
  isOpen: boolean;
  onClose: () => void;
  deal: Deal | null;
  onSuccess?: (invoiceId: string, invoiceNumber: string) => void;
}

const CreateInvoiceFromDealModal: React.FC<CreateInvoiceFromDealModalProps> = ({
  isOpen,
  onClose,
  deal,
  onSuccess,
}) => {
  const {
    createInvoiceFromDeal,
    canCreateInvoice,
    getDealContact,
    getSuggestedLineItems,
    getInvoicePreview,
    selectedClientName,
  } = useDealToInvoice();

  // Form state
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
  const [notes, setNotes] = useState('');
  const [dueInDays, setDueInDays] = useState(30);
  const [taxRate, setTaxRate] = useState(0);
  const [discountAmount, setDiscountAmount] = useState(0);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Get contact info
  const contact = useMemo(() => {
    if (!deal) return null;
    return getDealContact(deal);
  }, [deal, getDealContact]);

  // Check eligibility
  const canCreate = useMemo(() => {
    if (!deal) return { allowed: false, reason: 'No deal selected' };
    return canCreateInvoice(deal);
  }, [deal, canCreateInvoice]);

  // Calculate preview
  const preview = useMemo(() => {
    if (!deal) return null;
    return getInvoicePreview(deal, lineItems, taxRate, discountAmount);
  }, [deal, lineItems, taxRate, discountAmount, getInvoicePreview]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && deal) {
      const suggested = getSuggestedLineItems(deal);
      setLineItems(suggested);
      setNotes(`Invoice for: ${deal.title}\n\n${deal.description || ''}`);
      setDueInDays(30);
      setTaxRate(0);
      setDiscountAmount(0);
      setError(null);
      setSuccess(false);
    }
  }, [isOpen, deal, getSuggestedLineItems]);

  const addLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unitPrice: 0 }]);
  };

  const updateLineItem = (index: number, field: keyof InvoiceLineItem, value: string | number) => {
    const updated = [...lineItems];
    updated[index] = { ...updated[index], [field]: value };
    setLineItems(updated);
  };

  const removeLineItem = (index: number) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (!deal) {
      setError('No deal selected');
      setIsSubmitting(false);
      return;
    }

    // Validate line items
    const hasEmptyItems = lineItems.some(item => !item.description.trim() || item.unitPrice <= 0);
    if (hasEmptyItems) {
      setError('Please fill in all line item details with valid prices');
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await createInvoiceFromDeal({
        deal,
        lineItems,
        notes: notes.trim(),
        dueInDays,
        taxRate,
        discountAmount,
      });

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.(result.invoiceId || '', result.invoiceNumber || '');
          onClose();
        }, 1500);
      } else {
        setError(result.error || 'Failed to create invoice');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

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
          className="bg-gray-900 rounded-2xl w-full max-w-3xl shadow-2xl border border-white/10 overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10 sticky top-0 bg-gray-900 z-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-lg">
                <Receipt className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Create Invoice from Deal</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Create invoice from deal'}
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

          {/* Content */}
          {!canCreate.allowed ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Cannot Create Invoice</h3>
              <p className="text-gray-400">{canCreate.reason}</p>
            </div>
          ) : success ? (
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
                Invoice has been created as a draft.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}

              {/* Deal Info */}
              {deal && (
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Deal Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-white font-medium">{deal.title}</p>
                      <p className="text-sm text-gray-400">
                        {contact?.company || contact?.name || 'No contact'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">
                        {deal.value.toLocaleString()} {deal.currency || 'USD'}
                      </p>
                      <p className="text-sm text-gray-400 capitalize">{deal.stage.replace('_', ' ')}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-sm font-medium text-gray-300">
                    Line Items <span className="text-red-400">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="flex items-center gap-1 text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-3">
                  {lineItems.map((item, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                      <div className="flex-1">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                          placeholder="Description"
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                        />
                      </div>
                      <div className="w-20">
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateLineItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                          placeholder="Qty"
                          min="0.01"
                          step="0.01"
                          className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-center"
                        />
                      </div>
                      <div className="w-32">
                        <div className="relative">
                          <DollarSign className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                          <input
                            type="number"
                            value={item.unitPrice}
                            onChange={(e) => updateLineItem(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                            placeholder="Price"
                            min="0"
                            step="0.01"
                            className="w-full bg-white/5 border border-white/10 rounded-lg pl-7 pr-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
                          />
                        </div>
                      </div>
                      <div className="w-24 text-right">
                        <p className="text-white font-medium py-2">
                          ${(item.quantity * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeLineItem(index)}
                        disabled={lineItems.length === 1}
                        className="p-2 text-gray-400 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoice Settings */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Due In (Days)
                  </label>
                  <select
                    value={dueInDays}
                    onChange={(e) => setDueInDays(parseInt(e.target.value))}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="7" className="bg-gray-800">7 days</option>
                    <option value="14" className="bg-gray-800">14 days</option>
                    <option value="30" className="bg-gray-800">30 days</option>
                    <option value="45" className="bg-gray-800">45 days</option>
                    <option value="60" className="bg-gray-800">60 days</option>
                    <option value="90" className="bg-gray-800">90 days</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Percent className="w-4 h-4 inline mr-1" />
                    Tax Rate (%)
                  </label>
                  <input
                    type="number"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                    min="0"
                    max="100"
                    step="0.1"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <DollarSign className="w-4 h-4 inline mr-1" />
                    Discount
                  </label>
                  <input
                    type="number"
                    value={discountAmount}
                    onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                    min="0"
                    step="0.01"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <FileText className="w-4 h-4 inline mr-1" />
                  Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Add notes to appear on the invoice..."
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                />
              </div>

              {/* Invoice Preview/Summary */}
              {preview && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-emerald-400 mb-3">Invoice Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-gray-300">
                      <span>Subtotal</span>
                      <span>${preview.subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    {preview.tax > 0 && (
                      <div className="flex justify-between text-gray-300">
                        <span>Tax ({taxRate}%)</span>
                        <span>${preview.tax.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    {preview.discount > 0 && (
                      <div className="flex justify-between text-gray-300">
                        <span>Discount</span>
                        <span>-${preview.discount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-white font-bold pt-2 border-t border-white/10">
                      <span>Total</span>
                      <span>${preview.total.toLocaleString(undefined, { minimumFractionDigits: 2 })} {deal?.currency || 'USD'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || lineItems.length === 0}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg hover:from-emerald-700 hover:to-teal-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Receipt className="w-4 h-4" />
                      Create Invoice
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CreateInvoiceFromDealModal;
