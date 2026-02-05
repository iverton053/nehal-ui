import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  MoreVertical,
  Users,
  Building,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Trash2,
  Eye,
  X,
  CheckCircle,
  AlertCircle,
  Loader2,
  DollarSign,
  FileText,
  TrendingUp,
  Clock,
  Ban,
  RefreshCw,
  Download,
  ChevronDown
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { Client, Address, PaymentTerms } from '../../types/financial';
import { exportToCSV, exportToExcel, exportToPDF, transformClientsForExport, generateHTMLTable, generateSummaryHTML } from '../../utils/exportUtils';

interface ClientManagementProps {
  isOverview?: boolean;
}

interface ClientFormData {
  name: string;
  email: string;
  company: string;
  phone: string;
  address: Address;
  billing_address: Address;
  payment_terms: PaymentTerms;
  default_currency: string;
  tax_rate: number;
  status: 'active' | 'inactive' | 'suspended';
}

const initialFormData: ClientFormData = {
  name: '',
  email: '',
  company: '',
  phone: '',
  address: {
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India'
  },
  billing_address: {
    street: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India'
  },
  payment_terms: {
    net_days: 30,
    late_fee_percentage: 2,
    discount_percentage: 0,
    discount_days: 0
  },
  default_currency: 'INR',
  tax_rate: 18,
  status: 'active'
};

const ClientManagement: React.FC<ClientManagementProps> = ({ isOverview = false }) => {
  const {
    clients,
    invoices,
    payments,
    loading,
    fetchClients,
    createClient,
    updateClient,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Local state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedClient, setSelectedClient] = useState<any | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState<ClientFormData>(initialFormData);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [useSameAddress, setUseSameAddress] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActiveDropdown(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  // Calculate client statistics
  const getClientStats = (clientId: string) => {
    const clientInvoices = invoices.filter(inv =>
      inv.client_id === clientId || inv.client?._id === clientId
    );
    const clientPayments = payments.filter(p =>
      p.client_id === clientId
    );

    const totalRevenue = clientPayments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const outstanding = clientInvoices
      .filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled')
      .reduce((sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0);

    const overdueInvoices = clientInvoices.filter(inv => inv.status === 'overdue').length;

    return {
      totalInvoices: clientInvoices.length,
      paidInvoices: clientInvoices.filter(inv => inv.status === 'paid').length,
      totalRevenue,
      outstanding,
      overdueInvoices
    };
  };

  // Filter clients
  const filteredClients = useMemo(() => {
    let filtered = [...clients];

    if (searchTerm) {
      const query = searchTerm.toLowerCase();
      filtered = filtered.filter(client =>
        client.name?.toLowerCase().includes(query) ||
        client.email?.toLowerCase().includes(query) ||
        client.company?.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(client => client.status === statusFilter);
    }

    return filtered;
  }, [clients, searchTerm, statusFilter]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const activeClients = clients.filter(c => c.status === 'active').length;
    const totalRevenue = payments
      .filter(p => p.status === 'completed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
    const totalOutstanding = invoices
      .filter(inv => inv.status !== 'paid' && inv.status !== 'cancelled')
      .reduce((sum, inv) => sum + ((inv.total_amount || 0) - (inv.paid_amount || 0)), 0);

    return {
      total: clients.length,
      active: activeClients,
      inactive: clients.filter(c => c.status === 'inactive').length,
      suspended: clients.filter(c => c.status === 'suspended').length,
      totalRevenue,
      totalOutstanding
    };
  }, [clients, invoices, payments]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'inactive':
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
      case 'suspended':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'inactive':
        return <Clock className="w-4 h-4" />;
      case 'suspended':
        return <Ban className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  const handleOpenCreate = () => {
    setFormData(initialFormData);
    setIsEditing(false);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (client: any) => {
    setFormData({
      name: client.name || '',
      email: client.email || '',
      company: client.company || '',
      phone: client.phone || '',
      address: client.address || initialFormData.address,
      billing_address: client.billing_address || client.address || initialFormData.billing_address,
      payment_terms: client.payment_terms || initialFormData.payment_terms,
      default_currency: client.default_currency || 'INR',
      tax_rate: client.tax_rate || 18,
      status: client.status || 'active'
    });
    setSelectedClient(client);
    setIsEditing(true);
    setShowCreateModal(true);
    setActiveDropdown(null);
  };

  const handleViewDetails = (client: any) => {
    setSelectedClient(client);
    setShowDetailModal(true);
    setActiveDropdown(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const clientData = {
        ...formData,
        billing_address: useSameAddress ? formData.address : formData.billing_address
      };

      if (isEditing && selectedClient) {
        await updateClient(selectedClient.id || selectedClient._id, clientData);
        showSuccess('Client Updated', 'Client information has been updated successfully');
      } else {
        await createClient(clientData);
        showSuccess('Client Created', 'New client has been added successfully');
      }

      setShowCreateModal(false);
      setFormData(initialFormData);
      setSelectedClient(null);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving client:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusChange = async (clientId: string, newStatus: 'active' | 'inactive' | 'suspended') => {
    try {
      await updateClient(clientId, { status: newStatus });
      showSuccess('Status Updated', `Client status changed to ${newStatus}`);
      setActiveDropdown(null);
    } catch (error) {
      console.error('Error updating status:', error);
    }
  };

  const isLoading = loading.clients;
  const displayClients = isOverview ? filteredClients.slice(0, 5) : filteredClients;

  // Overview mode
  if (isOverview) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Clients</h2>
            <p className="text-gray-400 text-sm">Manage your client relationships</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </motion.button>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-dark-card rounded-lg animate-pulse">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-dark-hover rounded-full"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-dark-hover rounded w-32"></div>
                      <div className="h-3 bg-dark-hover rounded w-24"></div>
                    </div>
                  </div>
                  <div className="h-6 bg-dark-hover rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : displayClients.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-400 mb-2">No clients found</h3>
              <p className="text-gray-400 mb-4">Add your first client to get started with billing</p>
              <button
                onClick={handleOpenCreate}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Add Client
              </button>
            </div>
          ) : (
            <div className="divide-y divide-dark-border">
              {displayClients.map((client) => {
                const stats = getClientStats(client.id || client._id);
                return (
                  <div
                    key={client.id || client._id}
                    className="p-4 hover:bg-gray-800/30 transition-colors cursor-pointer"
                    onClick={() => handleViewDetails(client)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center">
                          <span className="text-white font-semibold">
                            {client.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '??'}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-medium text-white">{client.name}</h3>
                          <p className="text-sm text-gray-400">{client.company || client.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(client.status)}`}>
                          {getStatusIcon(client.status)}
                          <span className="capitalize">{client.status}</span>
                        </span>
                        {stats.totalRevenue > 0 && (
                          <p className="text-sm text-gray-400 mt-1">{formatCurrency(stats.totalRevenue)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {clients.length > 5 && (
            <div className="p-4 border-t border-dark-border text-center">
              <button className="text-purple-400 hover:text-purple-300 text-sm font-medium transition-colors">
                View All Clients ({clients.length})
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
          <h1 className="text-3xl font-bold text-white">Client Management</h1>
          <p className="text-gray-400 mt-1">Manage your client relationships and billing information</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => fetchClients()}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5" />
          </button>

          {/* Export Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-xl flex items-center space-x-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
              <ChevronDown className="w-4 h-4" />
            </button>

            <AnimatePresence>
              {showExportMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-xl shadow-xl z-50"
                >
                  <div className="py-1">
                    <button
                      onClick={() => {
                        const data = transformClientsForExport(filteredClients);
                        exportToCSV(data, 'clients');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        const data = transformClientsForExport(filteredClients);
                        exportToExcel(data, 'clients');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as Excel
                    </button>
                    <button
                      onClick={() => {
                        const data = transformClientsForExport(filteredClients);
                        const summaryHtml = generateSummaryHTML([
                          { label: 'Total Clients', value: filteredClients.length.toString() },
                          { label: 'Active Clients', value: filteredClients.filter(c => c.status === 'active').length.toString() },
                          { label: 'Total Revenue', value: stats.totalRevenue },
                        ]);
                        const tableHtml = generateHTMLTable(data, 'Client List');
                        exportToPDF('Client Report', summaryHtml + tableHtml, 'clients');
                        setShowExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 hover:text-white transition-colors"
                    >
                      Export as PDF
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Client</span>
          </motion.button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Clients</p>
              <p className="text-3xl font-bold text-white">{summaryStats.total}</p>
            </div>
            <div className="p-3 bg-purple-500/20 rounded-xl">
              <Users className="w-6 h-6 text-purple-400" />
            </div>
          </div>
          <div className="mt-4 flex items-center space-x-4 text-sm">
            <span className="text-green-400">{summaryStats.active} active</span>
            <span className="text-gray-400">{summaryStats.inactive} inactive</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Revenue</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(summaryStats.totalRevenue)}</p>
            </div>
            <div className="p-3 bg-green-500/20 rounded-xl">
              <TrendingUp className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Outstanding</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(summaryStats.totalOutstanding)}</p>
            </div>
            <div className="p-3 bg-yellow-500/20 rounded-xl">
              <Clock className="w-6 h-6 text-yellow-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Revenue/Client</p>
              <p className="text-3xl font-bold text-white">
                {formatCurrency(summaryStats.total > 0 ? summaryStats.totalRevenue / summaryStats.total : 0)}
              </p>
            </div>
            <div className="p-3 bg-blue-500/20 rounded-xl">
              <DollarSign className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search clients by name, email, or company..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {/* Clients Table */}
      <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Loading clients...</p>
          </div>
        ) : filteredClients.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-dark-card">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Client</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Contact</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Status</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Revenue</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Outstanding</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Invoices</th>
                  <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border">
                {filteredClients.map((client, index) => {
                  const stats = getClientStats(client.id || client._id);
                  const clientId = client.id || client._id;

                  return (
                    <motion.tr
                      key={clientId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="hover:bg-gray-800/30 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                            <span className="text-white font-semibold text-sm">
                              {client.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '??'}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-white">{client.name}</div>
                            <div className="text-sm text-gray-400">{client.company}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 text-sm text-gray-300">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span>{client.email || 'N/A'}</span>
                          </div>
                          {client.phone && (
                            <div className="flex items-center space-x-2 text-sm text-gray-400">
                              <Phone className="w-4 h-4" />
                              <span>{client.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(client.status)}`}>
                          {getStatusIcon(client.status)}
                          <span className="capitalize">{client.status}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-white">{formatCurrency(stats.totalRevenue)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className={`font-medium ${stats.outstanding > 0 ? 'text-yellow-400' : 'text-gray-400'}`}>
                          {formatCurrency(stats.outstanding)}
                        </div>
                        {stats.overdueInvoices > 0 && (
                          <div className="text-xs text-red-400">{stats.overdueInvoices} overdue</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <span className="text-white">{stats.totalInvoices} total</span>
                          <span className="text-gray-400"> / </span>
                          <span className="text-green-400">{stats.paidInvoices} paid</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2 relative">
                          <button
                            onClick={() => handleViewDetails(client)}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(client)}
                            className="p-2 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveDropdown(activeDropdown === clientId ? null : clientId);
                              }}
                              className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {activeDropdown === clientId && (
                              <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50">
                                <div className="py-1">
                                  {client.status !== 'active' && (
                                    <button
                                      onClick={() => handleStatusChange(clientId, 'active')}
                                      className="w-full px-4 py-2 text-left text-sm text-green-400 hover:bg-gray-700 flex items-center space-x-2"
                                    >
                                      <CheckCircle className="w-4 h-4" />
                                      <span>Mark Active</span>
                                    </button>
                                  )}
                                  {client.status !== 'inactive' && (
                                    <button
                                      onClick={() => handleStatusChange(clientId, 'inactive')}
                                      className="w-full px-4 py-2 text-left text-sm text-gray-400 hover:bg-gray-700 flex items-center space-x-2"
                                    >
                                      <Clock className="w-4 h-4" />
                                      <span>Mark Inactive</span>
                                    </button>
                                  )}
                                  {client.status !== 'suspended' && (
                                    <button
                                      onClick={() => handleStatusChange(clientId, 'suspended')}
                                      className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-700 flex items-center space-x-2"
                                    >
                                      <Ban className="w-4 h-4" />
                                      <span>Suspend Client</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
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
            <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No clients found</h3>
            <p className="text-gray-400 mb-6">
              {searchTerm || statusFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Add your first client to get started with billing and invoicing'
              }
            </p>
            {!searchTerm && statusFilter === 'all' && (
              <button
                onClick={handleOpenCreate}
                className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors mx-auto"
              >
                <Plus className="w-5 h-5" />
                <span>Add Your First Client</span>
              </button>
            )}
          </div>
        )}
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">
                  {isEditing ? 'Edit Client' : 'Add New Client'}
                </h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-300 uppercase tracking-wider">Basic Information</h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Name *</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                        placeholder="Client name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Company</label>
                      <input
                        type="text"
                        value={formData.company}
                        onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Company name"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Email *</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        required
                        placeholder="email@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                  </div>
                </div>

                {/* Address */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-300 uppercase tracking-wider">Address</h4>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Street Address</label>
                    <input
                      type="text"
                      value={formData.address.street}
                      onChange={(e) => setFormData(prev => ({
                        ...prev,
                        address: { ...prev.address, street: e.target.value }
                      }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      placeholder="123 Business Street"
                    />
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">City</label>
                      <input
                        type="text"
                        value={formData.address.city}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, city: e.target.value }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Mumbai"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">State</label>
                      <input
                        type="text"
                        value={formData.address.state}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, state: e.target.value }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="Maharashtra"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Postal Code</label>
                      <input
                        type="text"
                        value={formData.address.postal_code}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, postal_code: e.target.value }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="400001"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Country</label>
                      <input
                        type="text"
                        value={formData.address.country}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          address: { ...prev.address, country: e.target.value }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        placeholder="India"
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="sameAddress"
                      checked={useSameAddress}
                      onChange={(e) => setUseSameAddress(e.target.checked)}
                      className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                    />
                    <label htmlFor="sameAddress" className="text-sm text-gray-300">
                      Billing address same as above
                    </label>
                  </div>
                </div>

                {/* Payment Terms */}
                <div className="space-y-4">
                  <h4 className="text-sm font-medium text-gray-300 uppercase tracking-wider">Payment Terms</h4>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Net Days</label>
                      <select
                        value={formData.payment_terms.net_days}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          payment_terms: { ...prev.payment_terms, net_days: parseInt(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value={7}>Net 7</option>
                        <option value={15}>Net 15</option>
                        <option value={30}>Net 30</option>
                        <option value={45}>Net 45</option>
                        <option value={60}>Net 60</option>
                        <option value={90}>Net 90</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Late Fee %</label>
                      <input
                        type="number"
                        value={formData.payment_terms.late_fee_percentage || 0}
                        onChange={(e) => setFormData(prev => ({
                          ...prev,
                          payment_terms: { ...prev.payment_terms, late_fee_percentage: parseFloat(e.target.value) }
                        }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        min="0"
                        max="100"
                        step="0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Tax Rate %</label>
                      <input
                        type="number"
                        value={formData.tax_rate}
                        onChange={(e) => setFormData(prev => ({ ...prev, tax_rate: parseFloat(e.target.value) }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        min="0"
                        max="100"
                        step="0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                        className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="suspended">Suspended</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Actions */}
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
                      <span>{isEditing ? 'Update Client' : 'Add Client'}</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Client Detail Modal */}
      <AnimatePresence>
        {showDetailModal && selectedClient && (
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
              className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-xl">
                      {selectedClient.name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() || '??'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{selectedClient.name}</h3>
                    <p className="text-gray-400">{selectedClient.company}</p>
                    <span className={`inline-flex items-center space-x-1 px-2 py-1 text-xs rounded-full border mt-2 ${getStatusColor(selectedClient.status)}`}>
                      {getStatusIcon(selectedClient.status)}
                      <span className="capitalize">{selectedClient.status}</span>
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Stats */}
              {(() => {
                const stats = getClientStats(selectedClient.id || selectedClient._id);
                return (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                      <p className="text-gray-400 text-sm">Total Revenue</p>
                      <p className="text-xl font-bold text-green-400">{formatCurrency(stats.totalRevenue)}</p>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                      <p className="text-gray-400 text-sm">Outstanding</p>
                      <p className="text-xl font-bold text-yellow-400">{formatCurrency(stats.outstanding)}</p>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                      <p className="text-gray-400 text-sm">Total Invoices</p>
                      <p className="text-xl font-bold text-white">{stats.totalInvoices}</p>
                    </div>
                    <div className="bg-gray-700/50 rounded-lg p-4 text-center">
                      <p className="text-gray-400 text-sm">Paid Invoices</p>
                      <p className="text-xl font-bold text-green-400">{stats.paidInvoices}</p>
                    </div>
                  </div>
                );
              })()}

              {/* Contact Information */}
              <div className="space-y-4 mb-6">
                <h4 className="text-sm font-medium text-gray-300 uppercase tracking-wider">Contact Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-3 text-gray-300">
                    <Mail className="w-5 h-5 text-gray-400" />
                    <span>{selectedClient.email || 'N/A'}</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-300">
                    <Phone className="w-5 h-5 text-gray-400" />
                    <span>{selectedClient.phone || 'N/A'}</span>
                  </div>
                  {selectedClient.address && (
                    <div className="flex items-start space-x-3 text-gray-300 md:col-span-2">
                      <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                      <span>
                        {[
                          selectedClient.address.street,
                          selectedClient.address.city,
                          selectedClient.address.state,
                          selectedClient.address.postal_code,
                          selectedClient.address.country
                        ].filter(Boolean).join(', ') || 'N/A'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Payment Terms */}
              <div className="space-y-4 mb-6">
                <h4 className="text-sm font-medium text-gray-300 uppercase tracking-wider">Payment Terms</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Net Days</p>
                    <p className="text-white font-medium">{(selectedClient as any).paymentTerms?.netDays || selectedClient.payment_terms?.net_days || 30} days</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Late Fee</p>
                    <p className="text-white font-medium">{(selectedClient as any).paymentTerms?.lateFeePercentage || selectedClient.payment_terms?.late_fee_percentage || 0}%</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Tax Rate</p>
                    <p className="text-white font-medium">{(selectedClient as any).taxRate || selectedClient.tax_rate || 18}%</p>
                  </div>
                  <div className="bg-gray-700/50 rounded-lg p-3">
                    <p className="text-gray-400 text-xs">Currency</p>
                    <p className="text-white font-medium">{(selectedClient as any).defaultCurrency || selectedClient.default_currency || selectedClient.business?.currency || 'INR'}</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-dark-border">
                <button
                  onClick={() => {
                    setShowDetailModal(false);
                    handleOpenEdit(selectedClient);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center space-x-2"
                >
                  <Edit2 className="w-4 h-4" />
                  <span>Edit Client</span>
                </button>
                <button
                  onClick={() => setShowDetailModal(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClientManagement;
