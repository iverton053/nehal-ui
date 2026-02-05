import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import {
  FileText,
  Plus,
  Trash2,
  Download,
  Send,
  Eye,
  Calculator,
  Percent,
  DollarSign,
  Calendar,
  User,
  Building,
  Mail,
  Phone,
  Save,
  X,
  Edit,
  Check,
  Image,
  AlignLeft,
  Loader2
} from 'lucide-react';
import { crmService } from '../../services/crmService';
import { useToast } from '../../contexts/ToastContext';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import jsPDF from 'jspdf';

interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Quote {
  id?: string;
  quoteNumber: string;
  title: string;
  contactId?: string;
  // Note: dealId removed - deals are now managed in external CRMs
  status: 'draft' | 'sent' | 'accepted' | 'declined' | 'expired';
  validUntil: string;

  // Client Info
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  clientPhone?: string;
  clientAddress?: string;

  // Quote Details
  lineItems: LineItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  discountAmount: number;
  total: number;

  // Additional Info
  notes?: string;
  terms?: string;
  paymentTerms?: string;

  // Branding
  logo?: string;
  primaryColor?: string;

  createdAt: Date;
  updatedAt: Date;
}

interface QuoteProposalBuilderProps {
  contactId?: string;
  // Note: dealId prop removed - deals are now managed in external CRMs
  existingQuote?: Quote;
  onSave: (quote: Quote) => void;
  onClose: () => void;
}

const QuoteProposalBuilder: React.FC<QuoteProposalBuilderProps> = ({
  contactId,
  existingQuote,
  onSave,
  onClose
}) => {
  const toast = useToast();
  const { selectedClientId } = useComprehensiveClientStore();
  const [activeTab, setActiveTab] = useTabState<'edit' | 'preview'>('crm-quote-builder-tab', 'edit');
  const [saving, setSaving] = useState(false);
  const [quote, setQuote] = useState<Quote>(existingQuote || {
    quoteNumber: `Q-${Date.now()}`,
    title: 'New Quote',
    status: 'draft',
    validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],

    clientName: '',
    clientEmail: '',
    clientCompany: '',

    lineItems: [
      {
        id: '1',
        description: '',
        quantity: 1,
        rate: 0,
        amount: 0
      }
    ],

    subtotal: 0,
    taxRate: 0,
    taxAmount: 0,
    discountType: 'percentage',
    discountValue: 0,
    discountAmount: 0,
    total: 0,

    notes: '',
    terms: 'Payment is due within 30 days of invoice date. Late payments are subject to a 1.5% monthly finance charge.',
    paymentTerms: 'Net 30',

    primaryColor: '#9333ea',

    createdAt: new Date(),
    updatedAt: new Date()
  });

  const calculateTotals = (items: LineItem[], taxRate: number, discountType: 'percentage' | 'fixed', discountValue: number) => {
    const subtotal = items.reduce((sum, item) => sum + item.amount, 0);

    let discountAmount = 0;
    if (discountType === 'percentage') {
      discountAmount = (subtotal * discountValue) / 100;
    } else {
      discountAmount = discountValue;
    }

    const afterDiscount = subtotal - discountAmount;
    const taxAmount = (afterDiscount * taxRate) / 100;
    const total = afterDiscount + taxAmount;

    return { subtotal, discountAmount, taxAmount, total };
  };

  const updateLineItem = (id: string, field: keyof LineItem, value: any) => {
    const updatedItems = quote.lineItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value };
        if (field === 'quantity' || field === 'rate') {
          updated.amount = updated.quantity * updated.rate;
        }
        return updated;
      }
      return item;
    });

    const totals = calculateTotals(updatedItems, quote.taxRate, quote.discountType, quote.discountValue);
    setQuote({ ...quote, lineItems: updatedItems, ...totals, updatedAt: new Date() });
  };

  const addLineItem = () => {
    const newItem: LineItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      rate: 0,
      amount: 0
    };

    setQuote({
      ...quote,
      lineItems: [...quote.lineItems, newItem],
      updatedAt: new Date()
    });
  };

  const removeLineItem = (id: string) => {
    if (quote.lineItems.length === 1) return;

    const updatedItems = quote.lineItems.filter(item => item.id !== id);
    const totals = calculateTotals(updatedItems, quote.taxRate, quote.discountType, quote.discountValue);
    setQuote({ ...quote, lineItems: updatedItems, ...totals, updatedAt: new Date() });
  };

  const updateTaxRate = (rate: number) => {
    const totals = calculateTotals(quote.lineItems, rate, quote.discountType, quote.discountValue);
    setQuote({ ...quote, taxRate: rate, ...totals, updatedAt: new Date() });
  };

  const updateDiscount = (type: 'percentage' | 'fixed', value: number) => {
    const totals = calculateTotals(quote.lineItems, quote.taxRate, type, value);
    setQuote({
      ...quote,
      discountType: type,
      discountValue: value,
      ...totals,
      updatedAt: new Date()
    });
  };

  const handleSave = async () => {
    if (!selectedClientId) {
      toast.error('Please select a client first');
      return;
    }
    setSaving(true);
    try {
      const quoteData = { ...quote, contactId, clientId: selectedClientId };
      if (existingQuote?.id) {
        await crmService.updateQuote(existingQuote.id, quoteData);
      } else {
        await crmService.createQuote(quoteData);
      }
      toast.success('Quote saved successfully');
      onSave(quoteData);
    } catch (error) {
      console.error('Error saving quote:', error);
      toast.error('Failed to save quote');
    } finally {
      setSaving(false);
    }
  };

  const handleSendQuote = async () => {
    if (!selectedClientId) {
      toast.error('Please select a client first');
      return;
    }
    if (!quote.clientEmail) {
      toast.error('Client email is required to send the quote');
      return;
    }
    setSaving(true);
    try {
      const quoteData = { ...quote, status: 'sent' as const, contactId, clientId: selectedClientId };
      let savedQuote;
      if (existingQuote?.id) {
        savedQuote = await crmService.updateQuote(existingQuote.id, quoteData);
        await crmService.sendQuote(existingQuote.id);
      } else {
        savedQuote = await crmService.createQuote(quoteData);
        if (savedQuote?.id) {
          await crmService.sendQuote(savedQuote.id);
        }
      }
      toast.success('Quote sent successfully');
      onSave(quoteData);
    } catch (error) {
      console.error('Error sending quote:', error);
      toast.error('Failed to send quote');
    } finally {
      setSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const handleDownloadPDF = () => {
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const primaryColor = quote.primaryColor || '#9333ea';

      // Header
      doc.setFontSize(32);
      doc.setTextColor(primaryColor);
      doc.text('QUOTE', 20, 30);

      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(quote.quoteNumber, 20, 38);

      // Valid Until (right aligned)
      doc.setFontSize(10);
      doc.text('Valid Until', pageWidth - 50, 25);
      doc.setFontSize(12);
      doc.setTextColor(0);
      doc.text(new Date(quote.validUntil).toLocaleDateString(), pageWidth - 50, 32);

      // Bill To Section
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text('BILL TO', 20, 55);

      doc.setFontSize(12);
      doc.setTextColor(0);
      let yPos = 62;
      if (quote.clientName) {
        doc.setFont('helvetica', 'bold');
        doc.text(quote.clientName, 20, yPos);
        yPos += 6;
      }
      doc.setFont('helvetica', 'normal');
      if (quote.clientCompany) {
        doc.text(quote.clientCompany, 20, yPos);
        yPos += 6;
      }
      if (quote.clientEmail) {
        doc.text(quote.clientEmail, 20, yPos);
        yPos += 6;
      }
      if (quote.clientPhone) {
        doc.text(quote.clientPhone, 20, yPos);
        yPos += 6;
      }

      // Line Items Table
      yPos = Math.max(yPos + 15, 100);

      // Table Header
      doc.setFillColor(240, 240, 240);
      doc.rect(20, yPos - 7, pageWidth - 40, 10, 'F');
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Description', 25, yPos);
      doc.text('Qty', 120, yPos);
      doc.text('Rate', 140, yPos);
      doc.text('Amount', pageWidth - 35, yPos);

      // Table Rows
      yPos += 10;
      doc.setFont('helvetica', 'normal');
      quote.lineItems.forEach((item) => {
        if (yPos > 260) {
          doc.addPage();
          yPos = 30;
        }
        doc.text(item.description.substring(0, 40), 25, yPos);
        doc.text(item.quantity.toString(), 120, yPos);
        doc.text(formatCurrency(item.rate), 140, yPos);
        doc.text(formatCurrency(item.amount), pageWidth - 35, yPos);
        yPos += 8;
      });

      // Totals Section
      yPos += 10;
      const totalsX = pageWidth - 80;

      doc.text('Subtotal', totalsX, yPos);
      doc.text(formatCurrency(quote.subtotal), pageWidth - 35, yPos);
      yPos += 7;

      if (quote.discountAmount > 0) {
        doc.text('Discount', totalsX, yPos);
        doc.text('-' + formatCurrency(quote.discountAmount), pageWidth - 35, yPos);
        yPos += 7;
      }

      if (quote.taxAmount > 0) {
        doc.text(`Tax (${quote.taxRate}%)`, totalsX, yPos);
        doc.text(formatCurrency(quote.taxAmount), pageWidth - 35, yPos);
        yPos += 7;
      }

      // Total line
      doc.setDrawColor(200);
      doc.line(totalsX, yPos, pageWidth - 20, yPos);
      yPos += 8;

      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Total', totalsX, yPos);
      doc.setTextColor(primaryColor);
      doc.text(formatCurrency(quote.total), pageWidth - 35, yPos);

      // Additional Info
      yPos += 20;
      doc.setTextColor(0);
      doc.setFontSize(10);

      if (quote.paymentTerms) {
        if (yPos > 250) {
          doc.addPage();
          yPos = 30;
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100);
        doc.text('PAYMENT TERMS', 20, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0);
        doc.text(quote.paymentTerms, 20, yPos);
        yPos += 12;
      }

      if (quote.notes) {
        if (yPos > 250) {
          doc.addPage();
          yPos = 30;
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100);
        doc.text('NOTES', 20, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0);
        const noteLines = doc.splitTextToSize(quote.notes, pageWidth - 40);
        doc.text(noteLines, 20, yPos);
        yPos += noteLines.length * 5 + 10;
      }

      if (quote.terms) {
        if (yPos > 230) {
          doc.addPage();
          yPos = 30;
        }
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(100);
        doc.text('TERMS & CONDITIONS', 20, yPos);
        yPos += 6;
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(0);
        doc.setFontSize(9);
        const termLines = doc.splitTextToSize(quote.terms, pageWidth - 40);
        doc.text(termLines, 20, yPos);
      }

      // Save the PDF
      doc.save(`${quote.quoteNumber}.pdf`);
      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl w-full max-w-6xl max-h-[95vh] overflow-hidden flex flex-col m-4"
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-700/50 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <FileText className="w-6 h-6 text-purple-400" />
            <div>
              <h2 className="text-2xl font-bold text-white">
                {existingQuote ? 'Edit Quote' : 'Create Quote'}
              </h2>
              <p className="text-sm text-gray-400">{quote.quoteNumber}</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {/* Tab Switcher */}
            <div className="bg-gray-800/50 rounded-lg p-1 flex">
              <button
                onClick={() => setActiveTab('edit')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'edit'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Edit className="w-4 h-4 inline mr-2" />
                Edit
              </button>
              <button
                onClick={() => setActiveTab('preview')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === 'preview'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Eye className="w-4 h-4 inline mr-2" />
                Preview
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {activeTab === 'edit' ? (
              <motion.div
                key="edit"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                {/* Quote Details */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Quote Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Quote Title
                      </label>
                      <input
                        type="text"
                        value={quote.title}
                        onChange={(e) => setQuote({ ...quote, title: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Valid Until
                      </label>
                      <input
                        type="date"
                        value={quote.validUntil}
                        onChange={(e) => setQuote({ ...quote, validUntil: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Client Information */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Client Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Client Name
                      </label>
                      <input
                        type="text"
                        value={quote.clientName}
                        onChange={(e) => setQuote({ ...quote, clientName: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        value={quote.clientEmail}
                        onChange={(e) => setQuote({ ...quote, clientEmail: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Company
                      </label>
                      <input
                        type="text"
                        value={quote.clientCompany}
                        onChange={(e) => setQuote({ ...quote, clientCompany: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Phone (Optional)
                      </label>
                      <input
                        type="tel"
                        value={quote.clientPhone || ''}
                        onChange={(e) => setQuote({ ...quote, clientPhone: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Line Items */}
                <div className="glass-effect rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Line Items</h3>
                    <button
                      onClick={addLineItem}
                      className="flex items-center space-x-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {quote.lineItems.map((item, index) => (
                      <div key={item.id} className="grid grid-cols-12 gap-3 items-center">
                        <div className="col-span-5">
                          <input
                            type="text"
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Qty"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            placeholder="Rate"
                            min="0"
                            step="0.01"
                            value={item.rate}
                            onChange={(e) => updateLineItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <div className="text-white font-medium text-sm px-3 py-2">
                            {formatCurrency(item.amount)}
                          </div>
                        </div>

                        <div className="col-span-1">
                          <button
                            onClick={() => removeLineItem(item.id)}
                            disabled={quote.lineItems.length === 1}
                            className="p-2 text-red-400 hover:text-red-300 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Totals</h3>

                  <div className="space-y-4">
                    {/* Subtotal */}
                    <div className="flex items-center justify-between">
                      <span className="text-gray-300">Subtotal</span>
                      <span className="text-white font-medium">{formatCurrency(quote.subtotal)}</span>
                    </div>

                    {/* Discount */}
                    <div className="flex items-center justify-between space-x-4">
                      <span className="text-gray-300">Discount</span>
                      <div className="flex items-center space-x-2">
                        <select
                          value={quote.discountType}
                          onChange={(e) => updateDiscount(e.target.value as 'percentage' | 'fixed', quote.discountValue)}
                          className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="percentage">%</option>
                          <option value="fixed">$</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={quote.discountValue}
                          onChange={(e) => updateDiscount(quote.discountType, parseFloat(e.target.value) || 0)}
                          className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <span className="text-white font-medium">-{formatCurrency(quote.discountAmount)}</span>
                      </div>
                    </div>

                    {/* Tax */}
                    <div className="flex items-center justify-between space-x-4">
                      <span className="text-gray-300">Tax Rate</span>
                      <div className="flex items-center space-x-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={quote.taxRate}
                          onChange={(e) => updateTaxRate(parseFloat(e.target.value) || 0)}
                          className="w-24 bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <span className="text-gray-400">%</span>
                        <span className="text-white font-medium">{formatCurrency(quote.taxAmount)}</span>
                      </div>
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-700">
                      <span className="text-lg font-semibold text-white">Total</span>
                      <span className="text-2xl font-bold text-purple-400">{formatCurrency(quote.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Additional Information */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Additional Information</h3>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Payment Terms
                      </label>
                      <input
                        type="text"
                        value={quote.paymentTerms || ''}
                        onChange={(e) => setQuote({ ...quote, paymentTerms: e.target.value })}
                        placeholder="e.g., Net 30, Due on Receipt"
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Notes
                      </label>
                      <textarea
                        value={quote.notes || ''}
                        onChange={(e) => setQuote({ ...quote, notes: e.target.value })}
                        rows={3}
                        placeholder="Additional notes or comments"
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Terms & Conditions
                      </label>
                      <textarea
                        value={quote.terms || ''}
                        onChange={(e) => setQuote({ ...quote, terms: e.target.value })}
                        rows={4}
                        placeholder="Terms and conditions"
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="preview"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white text-gray-900 rounded-xl p-12 max-w-4xl mx-auto"
              >
                {/* Preview Header */}
                <div className="mb-8">
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <h1 className="text-4xl font-bold mb-2" style={{ color: quote.primaryColor }}>
                        QUOTE
                      </h1>
                      <p className="text-gray-600">{quote.quoteNumber}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Valid Until</p>
                      <p className="font-semibold">{new Date(quote.validUntil).toLocaleDateString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-8 mb-8">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-600 mb-2">BILL TO</h3>
                      <p className="font-semibold">{quote.clientName}</p>
                      <p className="text-gray-700">{quote.clientCompany}</p>
                      <p className="text-gray-700">{quote.clientEmail}</p>
                      {quote.clientPhone && <p className="text-gray-700">{quote.clientPhone}</p>}
                    </div>
                  </div>
                </div>

                {/* Preview Line Items */}
                <table className="w-full mb-8">
                  <thead>
                    <tr style={{ backgroundColor: `${quote.primaryColor}20` }}>
                      <th className="text-left py-3 px-4 font-semibold">Description</th>
                      <th className="text-right py-3 px-4 font-semibold">Qty</th>
                      <th className="text-right py-3 px-4 font-semibold">Rate</th>
                      <th className="text-right py-3 px-4 font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quote.lineItems.map((item) => (
                      <tr key={item.id} className="border-b border-gray-200">
                        <td className="py-3 px-4">{item.description}</td>
                        <td className="text-right py-3 px-4">{item.quantity}</td>
                        <td className="text-right py-3 px-4">{formatCurrency(item.rate)}</td>
                        <td className="text-right py-3 px-4 font-semibold">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Preview Totals */}
                <div className="flex justify-end mb-8">
                  <div className="w-64">
                    <div className="flex justify-between py-2">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-semibold">{formatCurrency(quote.subtotal)}</span>
                    </div>
                    {quote.discountAmount > 0 && (
                      <div className="flex justify-between py-2">
                        <span className="text-gray-600">Discount</span>
                        <span className="font-semibold">-{formatCurrency(quote.discountAmount)}</span>
                      </div>
                    )}
                    {quote.taxAmount > 0 && (
                      <div className="flex justify-between py-2">
                        <span className="text-gray-600">Tax ({quote.taxRate}%)</span>
                        <span className="font-semibold">{formatCurrency(quote.taxAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between py-3 border-t-2 border-gray-300 mt-2">
                      <span className="text-lg font-bold">Total</span>
                      <span className="text-2xl font-bold" style={{ color: quote.primaryColor }}>
                        {formatCurrency(quote.total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Preview Additional Info */}
                {quote.paymentTerms && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">PAYMENT TERMS</h3>
                    <p className="text-gray-700">{quote.paymentTerms}</p>
                  </div>
                )}

                {quote.notes && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">NOTES</h3>
                    <p className="text-gray-700">{quote.notes}</p>
                  </div>
                )}

                {quote.terms && (
                  <div className="mb-6">
                    <h3 className="text-sm font-semibold text-gray-600 mb-2">TERMS & CONDITIONS</h3>
                    <p className="text-gray-700 text-sm">{quote.terms}</p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-700/50 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center space-x-3">
            <button
              onClick={handleDownloadPDF}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>

            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Draft'}</span>
            </button>

            <button
              onClick={handleSendQuote}
              disabled={saving}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{saving ? 'Sending...' : 'Send Quote'}</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default QuoteProposalBuilder;
