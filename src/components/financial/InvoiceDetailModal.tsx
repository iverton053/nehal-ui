import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  DollarSign,
  Ban,
  Download,
  Mail,
  Calendar,
  FileText,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import InvoiceStatusBadge from './InvoiceStatusBadge';

interface InvoiceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: any;
}

const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({ isOpen, onClose, invoice }) => {
  const {
    sendInvoice,
    markInvoicePaid,
    sendInvoiceReminder,
    cancelInvoice
  } = useFinancialStore();

  const [isProcessing, setIsProcessing] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(invoice?.total_amount || 0);
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [paymentReference, setPaymentReference] = useState('');

  const handleSendInvoice = async () => {
    setIsProcessing(true);
    try {
      await sendInvoice(invoice._id, invoice.client_email);
      alert('Invoice sent successfully!');
      onClose();
    } catch (error) {
      alert('Failed to send invoice');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendReminder = async () => {
    setIsProcessing(true);
    try {
      await sendInvoiceReminder(invoice._id);
      alert('Reminder sent successfully!');
    } catch (error) {
      alert('Failed to send reminder');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMarkPaid = async () => {
    setIsProcessing(true);
    try {
      await markInvoicePaid(invoice._id, {
        amount: paymentAmount,
        payment_method: paymentMethod,
        reference_number: paymentReference,
        payment_date: new Date()
      });
      alert('Invoice marked as paid!');
      setShowPaymentModal(false);
      onClose();
    } catch (error) {
      alert('Failed to mark invoice as paid');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelInvoice = async () => {
    const reason = prompt('Please provide a reason for cancelling this invoice:');
    if (!reason) return;

    setIsProcessing(true);
    try {
      await cancelInvoice(invoice._id, reason);
      alert('Invoice cancelled successfully');
      onClose();
    } catch (error) {
      alert('Failed to cancel invoice');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!invoice) return null;

  const canSend = invoice.status === 'draft';
  const canMarkPaid = invoice.status === 'sent' || invoice.status === 'overdue';
  const canSendReminder = invoice.status === 'sent' || invoice.status === 'overdue';
  const canCancel = invoice.status !== 'paid' && invoice.status !== 'cancelled';

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black bg-opacity-50 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-4xl my-8 border border-gray-700">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-700">
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-3 rounded-xl">
                    <FileText className="text-white" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-white">{invoice.invoice_number}</h2>
                    <p className="text-gray-400 text-sm mt-1">{invoice.client_name}</p>
                  </div>
                  <InvoiceStatusBadge status={invoice.status} size="lg" />
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-700 rounded-lg"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Content */}
              <div className="p-6 space-y-6 max-h-[calc(100vh-300px)] overflow-y-auto">
                {/* Invoice Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white">Invoice Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-gray-300">
                        <Calendar size={18} className="text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Issue Date</p>
                          <p className="font-medium">
                            {new Date(invoice.issue_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-gray-300">
                        <Calendar size={18} className="text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Due Date</p>
                          <p className="font-medium">
                            {new Date(invoice.due_date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {invoice.sent_at && (
                        <div className="flex items-center gap-3 text-gray-300">
                          <Send size={18} className="text-gray-400" />
                          <div>
                            <p className="text-xs text-gray-400">Sent Date</p>
                            <p className="font-medium">
                              {new Date(invoice.sent_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      )}
                      {invoice.paid_at && (
                        <div className="flex items-center gap-3 text-green-700">
                          <CheckCircle size={18} className="text-green-500" />
                          <div>
                            <p className="text-xs text-gray-400">Paid Date</p>
                            <p className="font-medium">
                              {new Date(invoice.paid_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-white">Client Information</h3>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3 text-gray-300">
                        <Mail size={18} className="text-gray-400" />
                        <div>
                          <p className="text-xs text-gray-400">Email</p>
                          <p className="font-medium">{invoice.client_email || 'N/A'}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Line Items */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Line Items</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-800/50 border-b border-gray-700">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase">
                            Description
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase">
                            Qty
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase">
                            Unit Price
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-700">
                        {invoice.line_items?.map((item: any, index: number) => (
                          <tr key={index}>
                            <td className="px-4 py-3 text-white">{item.description}</td>
                            <td className="px-4 py-3 text-center text-gray-300">{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-gray-300">
                              ${item.unit_price?.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-white">
                              ${item.amount?.toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals */}
                <div className="bg-gray-700/50 rounded-lg p-6">
                  <div className="space-y-2 max-w-sm ml-auto">
                    <div className="flex justify-between text-gray-300">
                      <span>Subtotal:</span>
                      <span className="font-medium">${invoice.subtotal?.toFixed(2)}</span>
                    </div>
                    {invoice.tax_amount > 0 && (
                      <div className="flex justify-between text-gray-300">
                        <span>Tax:</span>
                        <span className="font-medium">${invoice.tax_amount?.toFixed(2)}</span>
                      </div>
                    )}
                    {invoice.discount_amount > 0 && (
                      <div className="flex justify-between text-gray-300">
                        <span>Discount:</span>
                        <span className="font-medium text-red-400">
                          -${invoice.discount_amount?.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-bold text-white pt-2 border-t border-gray-600">
                      <span>Total:</span>
                      <span>${invoice.total_amount?.toFixed(2)}</span>
                    </div>
                    {invoice.amount_paid > 0 && (
                      <div className="flex justify-between text-gray-300">
                        <span>Amount Paid:</span>
                        <span className="font-medium text-green-400">
                          ${invoice.amount_paid?.toFixed(2)}
                        </span>
                      </div>
                    )}
                    {invoice.amount_due > 0 && invoice.status !== 'paid' && (
                      <div className="flex justify-between text-lg font-bold text-red-400">
                        <span>Amount Due:</span>
                        <span>${invoice.amount_due?.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Notes */}
                {invoice.notes && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-white">Notes</h3>
                    <p className="text-gray-300 bg-gray-700/50 p-4 rounded-lg">{invoice.notes}</p>
                  </div>
                )}

                {/* Terms */}
                {invoice.terms && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-semibold text-white">Payment Terms</h3>
                    <p className="text-gray-300 bg-gray-700/50 p-4 rounded-lg">{invoice.terms}</p>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-6 border-t border-gray-700 bg-gray-800/50">
                <div className="flex flex-wrap gap-2">
                  {canSend && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSendInvoice}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50"
                    >
                      <Send size={18} />
                      Send Invoice
                    </motion.button>
                  )}
                  {canMarkPaid && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setShowPaymentModal(true)}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-2 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all disabled:opacity-50"
                    >
                      <DollarSign size={18} />
                      Mark as Paid
                    </motion.button>
                  )}
                  {canSendReminder && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleSendReminder}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-yellow-500 text-white px-4 py-2 rounded-lg hover:bg-yellow-600 transition-all disabled:opacity-50"
                    >
                      <AlertCircle size={18} />
                      Send Reminder
                    </motion.button>
                  )}
                  {canCancel && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleCancelInvoice}
                      disabled={isProcessing}
                      className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-all disabled:opacity-50"
                    >
                      <Ban size={18} />
                      Cancel Invoice
                    </motion.button>
                  )}
                </div>

                <button
                  onClick={onClose}
                  className="px-6 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>

          {/* Payment Modal */}
          {showPaymentModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md p-6 border border-gray-700"
              >
                <h3 className="text-xl font-bold text-white mb-4">Record Payment</h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Payment Amount
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(parseFloat(e.target.value))}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="credit_card">Credit Card</option>
                      <option value="stripe">Stripe</option>
                      <option value="paypal">PayPal</option>
                      <option value="check">Check</option>
                      <option value="cash">Cash</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Reference Number (Optional)
                    </label>
                    <input
                      type="text"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      placeholder="Transaction ID, check number, etc."
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 mt-6">
                  <button
                    onClick={() => setShowPaymentModal(false)}
                    className="px-4 py-2 text-gray-300 hover:bg-gray-700 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleMarkPaid}
                    disabled={isProcessing}
                    className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-4 py-2 rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all disabled:opacity-50"
                  >
                    <CheckCircle size={18} />
                    {isProcessing ? 'Processing...' : 'Record Payment'}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  );
};

export default InvoiceDetailModal;
