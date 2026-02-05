import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  MoreVertical,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Send,
  Eye,
  CreditCard,
  FileText,
  X,
  Timer,
  Building,
  Loader2,
  Trash2,
  Download,
  CheckSquare,
  Square,
  MinusSquare
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { Invoice, TimeEntry, InvoiceItem } from '../../types/financial';
import { financialCrmSyncService } from '../../services/financialCrmSyncService';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';

interface InvoiceManagementProps {
  isOverview?: boolean;
}

const InvoiceManagement: React.FC<InvoiceManagementProps> = ({ isOverview = false }) => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  // Financial store
  const {
    invoices,
    timeEntries,
    projects,
    clients,
    services,
    loading,
    fetchInvoices,
    fetchTimeEntries,
    fetchProjects,
    fetchClients,
    fetchServices,
    createInvoice,
    updateInvoice,
    sendInvoice,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTimeEntrySelection, setShowTimeEntrySelection] = useState(false);
  const [selectedTimeEntries, setSelectedTimeEntries] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [newInvoice, setNewInvoice] = useState({
    client_id: '',
    project_id: '',
    due_days: 30,
    notes: '',
    internal_notes: ''
  });

  // Bulk selection state
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Get client ID for auto-filtering
  const autoClientId = selectedClient?.id || selectedClient?._id;

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      await Promise.all([
        fetchInvoices(),
        fetchTimeEntries(),
        fetchProjects(),
        fetchClients(),
        fetchServices()
      ]);
    };
    loadData();
  }, [fetchInvoices, fetchTimeEntries, fetchProjects, fetchClients, fetchServices]);

  // Filter unbilled time entries
  const unbilledTimeEntries = useMemo(() => {
    return timeEntries.filter(entry => entry.billable && !entry.invoice_id);
  }, [timeEntries]);

  // Filter invoices
  const filteredInvoices = useMemo(() => {
    let filtered = [...invoices];

    // Auto-filter by selected client
    if (autoClientId) {
      filtered = filtered.filter(invoice =>
        invoice.client_id === autoClientId ||
        invoice.client?.id === autoClientId ||
        invoice.client?._id === autoClientId
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(invoice =>
        invoice.invoice_number?.toLowerCase().includes(query) ||
        invoice.client?.name?.toLowerCase().includes(query) ||
        invoice.notes?.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === statusFilter);
    }

    if (clientFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.client_id === clientFilter);
    }

    return filtered;
  }, [invoices, searchQuery, statusFilter, clientFilter, autoClientId]);

  const getStatusIcon = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'sent':
        return <Send className="w-4 h-4 text-blue-400" />;
      case 'viewed':
        return <Eye className="w-4 h-4 text-purple-400" />;
      case 'overdue':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      case 'cancelled':
        return <X className="w-4 h-4 text-gray-400" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'sent':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'viewed':
        return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'overdue':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'cancelled':
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  };

  const calculateDaysOverdue = (dueDate: string): number => {
    try {
      return Math.max(0, differenceInDays(new Date(), parseISO(dueDate)));
    } catch {
      return 0;
    }
  };

  const handleCreateFromTimeEntries = () => {
    setShowTimeEntrySelection(true);
  };

  const handleTimeEntrySelection = (entryId: string) => {
    setSelectedTimeEntries(prev =>
      prev.includes(entryId)
        ? prev.filter(id => id !== entryId)
        : [...prev, entryId]
    );
  };

  const createInvoiceFromTimeEntries = async () => {
    if (selectedTimeEntries.length === 0 || !newInvoice.client_id) return;

    setIsCreating(true);
    try {
      const selectedEntries = unbilledTimeEntries.filter(entry =>
        selectedTimeEntries.includes(entry.id || entry._id)
      );
      const projectId = selectedEntries[0]?.project_id || newInvoice.project_id;
      const project = projects.find(p => p.id === projectId || p._id === projectId);

      const invoiceItems: InvoiceItem[] = selectedEntries.map(entry => ({
        id: `item_${entry.id || entry._id}`,
        service_id: services[0]?.id || services[0]?._id || 'service_consulting',
        service: services[0] || {
          id: 'service_consulting',
          name: 'Consulting Services',
          description: 'Professional consulting services',
          category: 'consulting' as const,
          pricing_type: 'hourly' as const,
          base_price: entry.billable_rate || project?.hourly_rate || 5000,
          currency: 'INR',
          tax_inclusive: false,
          status: 'active' as const,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        },
        description: entry.task_description,
        quantity: entry.hours,
        rate: entry.billable_rate || project?.hourly_rate || 5000,
        amount: entry.hours * (entry.billable_rate || project?.hourly_rate || 5000),
        tax_rate: 18
      }));

      const subtotal = invoiceItems.reduce((sum, item) => sum + item.amount, 0);
      const taxAmount = invoiceItems.reduce((sum, item) => sum + (item.amount * item.tax_rate / 100), 0);

      const client = clients.find(c => c.id === newInvoice.client_id || c._id === newInvoice.client_id);

      const issueDate = new Date();
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + newInvoice.due_days);

      const invoiceData = {
        client_id: newInvoice.client_id,
        items: invoiceItems,
        due_date: dueDate.toISOString(),
        payment_terms: client?.payment_terms?.net_days ? `net_${client.payment_terms.net_days}` : 'net_30',
        notes: newInvoice.notes,
      };

      await createInvoice(invoiceData);
      showSuccess('Invoice Created', 'Invoice has been created successfully');

      // Reset form
      setSelectedTimeEntries([]);
      setShowTimeEntrySelection(false);
      setShowCreateModal(false);
      setNewInvoice({
        client_id: '',
        project_id: '',
        due_days: 30,
        notes: '',
        internal_notes: ''
      });

      // Refresh time entries to update the unbilled list
      await fetchTimeEntries();
    } catch (error) {
      console.error('Error creating invoice:', error);
    } finally {
      setIsCreating(false);
    }
  };

  const updateInvoiceStatus = async (invoiceId: string, newStatus: Invoice['status']) => {
    try {
      // Find the invoice for CRM sync
      const invoice = invoices.find(inv => (inv.id || inv._id) === invoiceId);

      if (newStatus === 'sent') {
        await sendInvoice(invoiceId);
        showSuccess('Invoice Sent', 'Invoice has been sent to the client');

        // Sync to CRM
        if (invoice) {
          financialCrmSyncService.onInvoiceSent({
            clientId: invoice.client_id,
            invoiceId: invoiceId,
            invoiceNumber: invoice.invoice_number || '',
            amount: invoice.total_amount || 0,
            currency: 'INR',
            recipientEmail: invoice.client?.email
          }).catch(err => console.warn('CRM sync failed:', err));
        }
      } else if (newStatus === 'paid') {
        await updateInvoice(invoiceId, { status: newStatus });
        showSuccess('Status Updated', `Invoice marked as ${newStatus}`);

        // Sync to CRM
        if (invoice) {
          financialCrmSyncService.onInvoicePaid({
            clientId: invoice.client_id,
            invoiceId: invoiceId,
            invoiceNumber: invoice.invoice_number || '',
            amount: invoice.total_amount || 0,
            currency: 'INR',
            paymentMethod: 'manual'
          }).catch(err => console.warn('CRM sync failed:', err));
        }
      } else {
        await updateInvoice(invoiceId, { status: newStatus });
        showSuccess('Status Updated', `Invoice marked as ${newStatus}`);
      }
    } catch (error) {
      console.error('Error updating invoice status:', error);
    }
  };

  // Bulk selection handlers
  const handleSelectInvoice = (invoiceId: string) => {
    setSelectedInvoices(prev =>
      prev.includes(invoiceId)
        ? prev.filter(id => id !== invoiceId)
        : [...prev, invoiceId]
    );
  };

  const handleSelectAll = () => {
    if (selectedInvoices.length === filteredInvoices.length) {
      setSelectedInvoices([]);
    } else {
      setSelectedInvoices(filteredInvoices.map(inv => inv.id || inv._id));
    }
  };

  const isAllSelected = filteredInvoices.length > 0 && selectedInvoices.length === filteredInvoices.length;
  const isSomeSelected = selectedInvoices.length > 0 && selectedInvoices.length < filteredInvoices.length;

  // Bulk operations
  const handleBulkSend = async () => {
    if (selectedInvoices.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const draftInvoices = selectedInvoices.filter(id => {
        const inv = invoices.find(i => (i.id || i._id) === id);
        return inv?.status === 'draft';
      });

      for (const invoiceId of draftInvoices) {
        await sendInvoice(invoiceId);

        // Sync to CRM
        const invoice = invoices.find(inv => (inv.id || inv._id) === invoiceId);
        if (invoice) {
          financialCrmSyncService.onInvoiceSent({
            clientId: invoice.client_id,
            invoiceId: invoiceId,
            invoiceNumber: invoice.invoice_number || '',
            amount: invoice.total_amount || 0,
            currency: 'INR',
            recipientEmail: invoice.client?.email
          }).catch(err => console.warn('CRM sync failed:', err));
        }
      }
      showSuccess('Invoices Sent', `${draftInvoices.length} invoice(s) sent successfully`);
      setSelectedInvoices([]);
    } catch (error) {
      console.error('Error sending invoices:', error);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkMarkPaid = async () => {
    if (selectedInvoices.length === 0) return;
    setIsBulkProcessing(true);
    try {
      const unpaidInvoices = selectedInvoices.filter(id => {
        const inv = invoices.find(i => (i.id || i._id) === id);
        return inv?.status !== 'paid' && inv?.status !== 'cancelled';
      });

      for (const invoiceId of unpaidInvoices) {
        await updateInvoice(invoiceId, { status: 'paid' });

        // Sync to CRM
        const invoice = invoices.find(inv => (inv.id || inv._id) === invoiceId);
        if (invoice) {
          financialCrmSyncService.onInvoicePaid({
            clientId: invoice.client_id,
            invoiceId: invoiceId,
            invoiceNumber: invoice.invoice_number || '',
            amount: invoice.total_amount || 0,
            currency: 'INR',
            paymentMethod: 'manual'
          }).catch(err => console.warn('CRM sync failed:', err));
        }
      }
      showSuccess('Invoices Updated', `${unpaidInvoices.length} invoice(s) marked as paid`);
      setSelectedInvoices([]);
    } catch (error) {
      console.error('Error marking invoices as paid:', error);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedInvoices.length === 0) return;
    setIsBulkProcessing(true);
    try {
      for (const invoiceId of selectedInvoices) {
        await updateInvoice(invoiceId, { status: 'cancelled' });
      }
      showSuccess('Invoices Cancelled', `${selectedInvoices.length} invoice(s) cancelled`);
      setSelectedInvoices([]);
      setShowBulkDeleteConfirm(false);
    } catch (error) {
      console.error('Error cancelling invoices:', error);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const handleBulkExport = () => {
    const selectedData = invoices.filter(inv => selectedInvoices.includes(inv.id || inv._id));

    // Calculate totals for summary
    const totalAmount = selectedData.reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
    const paidAmount = selectedData.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.total_amount || 0), 0);

    // Iverton AI branded CSV export
    let csvContent = '';
    csvContent += '# ================================================\n';
    csvContent += '# IVERTON AI - Invoice Export\n';
    csvContent += '# ================================================\n';
    csvContent += `# Generated: ${format(new Date(), 'PPP pp')}\n`;
    csvContent += `# Total Invoices: ${selectedData.length}\n`;
    csvContent += `# Total Amount: ${formatCurrency(totalAmount)}\n`;
    csvContent += `# Paid Amount: ${formatCurrency(paidAmount)}\n`;
    csvContent += '# ================================================\n';
    csvContent += '#\n';

    // Headers and data rows
    csvContent += ['Invoice #', 'Client', 'Amount', 'Status', 'Issue Date', 'Due Date'].join(',') + '\n';
    csvContent += selectedData.map(inv => [
      `"${inv.invoice_number}"`,
      `"${inv.client?.name || 'Unknown'}"`,
      inv.total_amount || 0,
      `"${inv.status}"`,
      inv.issue_date ? format(parseISO(inv.issue_date), 'yyyy-MM-dd') : '',
      inv.due_date ? format(parseISO(inv.due_date), 'yyyy-MM-dd') : ''
    ].join(',')).join('\n');

    // Add branding footer
    csvContent += '\n#\n';
    csvContent += '# ================================================\n';
    csvContent += '# Confidential - Iverton AI Financial\n';
    csvContent += '# https://ivertonai.com\n';
    csvContent += '# ================================================\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iverton-invoices-export-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showSuccess('Export Complete', `${selectedData.length} invoice(s) exported`);
  };

  // Loading state
  const isLoading = loading.invoices || loading.timeEntries || loading.projects || loading.clients || loading.services;

  // Summary calculations
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter(inv => inv.status === 'paid').length;
  const overdueInvoices = invoices.filter(inv => inv.status === 'overdue').length;
  const totalRevenue = invoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  const outstandingAmount = invoices.filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled').reduce((sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0);
  const unbilledHours = unbilledTimeEntries.reduce((sum, entry) => sum + (entry.hours || 0), 0);

  // Display logic for overview vs full page
  const displayInvoices = isOverview ? filteredInvoices.slice(0, 5) : filteredInvoices;

  if (isOverview) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Recent Invoices</h2>
            <p className="text-gray-400 text-sm">Latest invoice activity</p>
          </div>
        </div>

        {/* Invoice List */}
        <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-dark-hover rounded-lg"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-dark-hover rounded w-32"></div>
                      <div className="h-3 bg-dark-hover rounded w-24"></div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-dark-hover rounded w-20"></div>
                    <div className="h-3 bg-dark-hover rounded w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : displayInvoices.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-400 mb-2">No invoices found</h3>
              <p className="text-gray-400 mb-4">Get started by creating your first invoice</p>
            </div>
          ) : (
            <div className="divide-y divide-dark-border">
              {displayInvoices.map((invoice) => (
                <div
                  key={invoice.id || invoice._id}
                  className="p-4 hover:bg-gray-800/30 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    {/* Invoice Info */}
                    <div className="flex items-center space-x-4 flex-1 pr-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg flex items-center justify-center">
                        <FileText className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-medium text-white">{invoice.invoice_number}</h3>
                        <p className="text-sm text-gray-400">{invoice.client?.name || 'Unknown Client'}</p>
                        <p className="text-xs text-gray-400">
                          Due: {invoice.due_date ? format(parseISO(invoice.due_date), 'MMM dd, yyyy') : 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Amount & Status */}
                    <div className="text-right space-y-2">
                      <p className="font-bold text-white">{formatCurrency(invoice.total_amount)}</p>
                      <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(invoice.status)}`}>
                        {getStatusIcon(invoice.status)}
                        <span className="capitalize">{invoice.status}</span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* View All Button */}
          {invoices.length > 5 && (
            <div className="p-4 border-t border-dark-border text-center">
              <button className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors">
                View All Invoices ({invoices.length})
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full page view
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Invoice Management</h1>
          <p className="text-gray-400 mt-1">Create and manage client invoices</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleCreateFromTimeEntries}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={unbilledTimeEntries.length === 0}
          >
            <Timer className="w-5 h-5" />
            <span>Bill Time ({unbilledHours.toFixed(1)}h)</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>New Invoice</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Total Invoices</p>
              <p className="text-3xl font-bold text-white">{totalInvoices}</p>
            </div>
            <FileText className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Paid</p>
              <p className="text-3xl font-bold text-white">{paidInvoices}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Overdue</p>
              <p className="text-3xl font-bold text-white">{overdueInvoices}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Total Revenue</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(totalRevenue)}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-emerald-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Outstanding</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(outstandingAmount)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-yellow-400" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="sent">Sent</option>
            <option value="viewed">Viewed</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Clients</option>
            {clients.map(client => (
              <option key={client.id || client._id} value={client.id || client._id}>
                {client.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      <AnimatePresence>
        {selectedInvoices.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-dark-card border border-dark-border rounded-xl p-4 bg-purple-500/10 border border-purple-500/20"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckSquare className="w-5 h-5 text-purple-400" />
                <span className="text-white font-medium">
                  {selectedInvoices.length} invoice{selectedInvoices.length > 1 ? 's' : ''} selected
                </span>
                <button
                  onClick={() => setSelectedInvoices([])}
                  className="text-sm text-gray-400 hover:text-white"
                >
                  Clear selection
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleBulkSend}
                  disabled={isBulkProcessing}
                  className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-dark-hover text-white text-sm rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>

                <button
                  onClick={handleBulkMarkPaid}
                  disabled={isBulkProcessing}
                  className="flex items-center gap-2 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-dark-hover text-white text-sm rounded-lg transition-colors"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Mark Paid</span>
                </button>

                <button
                  onClick={handleBulkExport}
                  disabled={isBulkProcessing}
                  className="flex items-center gap-2 px-3 py-2 bg-dark-hover hover:bg-gray-700 disabled:bg-dark-hover text-white text-sm rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Export</span>
                </button>

                <button
                  onClick={() => setShowBulkDeleteConfirm(true)}
                  disabled={isBulkProcessing}
                  className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 disabled:bg-dark-hover text-white text-sm rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Cancel</span>
                </button>

                {isBulkProcessing && (
                  <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Invoices Table */}
      <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading invoices...</p>
          </div>
        ) : filteredInvoices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-800/50">
                <tr>
                  <th className="px-4 py-4 text-left">
                    <button
                      onClick={handleSelectAll}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                    >
                      {isAllSelected ? (
                        <CheckSquare className="w-5 h-5 text-purple-400" />
                      ) : isSomeSelected ? (
                        <MinusSquare className="w-5 h-5 text-purple-400" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Invoice</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Client</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Amount</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Status</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Due Date</th>
                  <th className="px-4 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {filteredInvoices.map((invoice, index) => {
                  const daysOverdue = invoice.status === 'overdue' ? calculateDaysOverdue(invoice.due_date) : 0;
                  const invoiceId = invoice.id || invoice._id;
                  const isSelected = selectedInvoices.includes(invoiceId);

                  return (
                    <motion.tr
                      key={invoiceId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`hover:bg-gray-800/30 transition-colors ${isSelected ? 'bg-purple-500/10' : ''}`}
                    >
                      <td className="px-4 py-4">
                        <button
                          onClick={() => handleSelectInvoice(invoiceId)}
                          className="p-1 text-gray-400 hover:text-white transition-colors"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-5 h-5 text-purple-400" />
                          ) : (
                            <Square className="w-5 h-5" />
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-4">
                        <div>
                          <div className="font-medium text-white">{invoice.invoice_number}</div>
                          <div className="text-sm text-gray-400">
                            {invoice.issue_date ? format(parseISO(invoice.issue_date), 'MMM dd, yyyy') : 'N/A'}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center space-x-3">
                          <Building className="w-5 h-5 text-gray-400" />
                          <div>
                            <div className="font-medium text-white">{invoice.client?.name || 'Unknown'}</div>
                            <div className="text-sm text-gray-400">{invoice.client?.company}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div>
                          <div className="font-medium text-white">{formatCurrency(invoice.total_amount)}</div>
                          {invoice.paid_amount > 0 && invoice.paid_amount < invoice.total_amount && (
                            <div className="text-sm text-gray-400">
                              {formatCurrency(invoice.paid_amount)} paid
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`flex items-center space-x-1 px-2 py-1 text-xs rounded-full border w-fit ${getStatusColor(invoice.status)}`}>
                          {getStatusIcon(invoice.status)}
                          <span className="capitalize">{invoice.status}</span>
                        </span>
                        {daysOverdue > 0 && (
                          <div className="text-xs text-red-400 mt-1">
                            {daysOverdue} days overdue
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-300">
                        {invoice.due_date ? format(parseISO(invoice.due_date), 'MMM dd, yyyy') : 'N/A'}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setSelectedInvoice(invoice)}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {invoice.status === 'draft' && (
                            <button
                              onClick={() => updateInvoiceStatus(invoiceId, 'sent')}
                              className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                              title="Send Invoice"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          )}

                          {(invoice.status === 'sent' || invoice.status === 'viewed' || invoice.status === 'overdue') && (
                            <button
                              onClick={() => updateInvoiceStatus(invoiceId, 'paid')}
                              className="p-2 text-gray-400 hover:text-green-400 hover:bg-green-500/10 rounded-lg transition-colors"
                              title="Mark as Paid"
                            >
                              <CreditCard className="w-4 h-4" />
                            </button>
                          )}

                          <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No invoices found</h3>
            <p className="text-gray-400 mb-6">
              {searchQuery || statusFilter !== 'all' || clientFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Create your first invoice to get started'
              }
            </p>
            {!searchQuery && statusFilter === 'all' && clientFilter === 'all' && (
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors mx-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Create Your First Invoice</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Time Entry Selection Modal */}
      <AnimatePresence>
        {showTimeEntrySelection && (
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Create Invoice from Time Entries</h3>
                <button
                  onClick={() => setShowTimeEntrySelection(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Client Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">Client</label>
                <select
                  value={newInvoice.client_id}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, client_id: e.target.value }))}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select a client</option>
                  {clients.map(client => (
                    <option key={client.id || client._id} value={client.id || client._id}>
                      {client.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Time Entries Selection */}
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-white mb-4">
                  Select Time Entries ({selectedTimeEntries.length} selected)
                </h4>

                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {unbilledTimeEntries.map(entry => {
                    const entryId = entry.id || entry._id;
                    return (
                      <div
                        key={entryId}
                        className={`p-4 rounded-lg border transition-colors cursor-pointer ${
                          selectedTimeEntries.includes(entryId)
                            ? 'bg-purple-500/20 border-purple-500/50'
                            : 'bg-gray-700/50 border-gray-600 hover:bg-gray-700'
                        }`}
                        onClick={() => handleTimeEntrySelection(entryId)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3">
                              <div className="font-medium text-white">{entry.project?.name || 'Unknown Project'}</div>
                              <div className="text-sm text-gray-400">{entry.project?.client?.name}</div>
                            </div>
                            <div className="text-sm text-gray-300 mt-1">{entry.task_description}</div>
                            <div className="flex items-center space-x-4 text-xs text-gray-400 mt-2">
                              <span>{entry.hours}h</span>
                              <span>{formatCurrency((entry.billable_rate || 5000) * entry.hours)}</span>
                              <span>{entry.entry_date ? format(parseISO(entry.entry_date), 'MMM dd, yyyy') : 'N/A'}</span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <input
                              type="checkbox"
                              checked={selectedTimeEntries.includes(entryId)}
                              onChange={() => handleTimeEntrySelection(entryId)}
                              className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {unbilledTimeEntries.length === 0 && (
                  <div className="text-center py-8 text-gray-400">
                    No unbilled time entries available
                  </div>
                )}
              </div>

              {/* Invoice Details */}
              {selectedTimeEntries.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Due Days</label>
                    <input
                      type="number"
                      value={newInvoice.due_days}
                      onChange={(e) => setNewInvoice(prev => ({ ...prev, due_days: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      min="1"
                      max="90"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Notes</label>
                    <textarea
                      value={newInvoice.notes}
                      onChange={(e) => setNewInvoice(prev => ({ ...prev, notes: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      rows={2}
                      placeholder="Invoice notes for client..."
                    />
                  </div>
                </div>
              )}

              {/* Summary */}
              {selectedTimeEntries.length > 0 && (
                <div className="mb-6 p-4 bg-gray-700/50 rounded-lg">
                  <h5 className="font-semibold text-white mb-2">Invoice Summary</h5>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-gray-400">Total Hours:</span>
                      <div className="font-medium text-white">
                        {unbilledTimeEntries
                          .filter(entry => selectedTimeEntries.includes(entry.id || entry._id))
                          .reduce((sum, entry) => sum + entry.hours, 0)
                          .toFixed(1)
                        }h
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400">Subtotal:</span>
                      <div className="font-medium text-white">
                        {formatCurrency(
                          unbilledTimeEntries
                            .filter(entry => selectedTimeEntries.includes(entry.id || entry._id))
                            .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 5000)), 0)
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400">Tax (18%):</span>
                      <div className="font-medium text-white">
                        {formatCurrency(
                          unbilledTimeEntries
                            .filter(entry => selectedTimeEntries.includes(entry.id || entry._id))
                            .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 5000) * 0.18), 0)
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400">Total:</span>
                      <div className="font-medium text-white">
                        {formatCurrency(
                          unbilledTimeEntries
                            .filter(entry => selectedTimeEntries.includes(entry.id || entry._id))
                            .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 5000) * 1.18), 0)
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowTimeEntrySelection(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={createInvoiceFromTimeEntries}
                  disabled={selectedTimeEntries.length === 0 || !newInvoice.client_id || isCreating}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-dark-hover disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create Invoice</span>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Confirmation Modal */}
      <AnimatePresence>
        {showBulkDeleteConfirm && (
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
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-500/20 rounded-xl">
                  <AlertTriangle className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Cancel Invoices</h3>
                  <p className="text-sm text-gray-400">This action cannot be undone</p>
                </div>
              </div>

              <p className="text-gray-300 mb-6">
                Are you sure you want to cancel {selectedInvoices.length} invoice{selectedInvoices.length > 1 ? 's' : ''}?
                Cancelled invoices will be marked as void and cannot be sent to clients.
              </p>

              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowBulkDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  disabled={isBulkProcessing}
                >
                  Keep Invoices
                </button>
                <button
                  onClick={handleBulkDelete}
                  disabled={isBulkProcessing}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-dark-hover text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {isBulkProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Cancelling...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      <span>Cancel Invoices</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InvoiceManagement;
