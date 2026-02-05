/**
 * Spend Reconciliation Module
 *
 * Dashboard for reconciling ad spend between tracked data,
 * platform reports, and invoices.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  DollarSign,
  FileText,
  RefreshCw,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Upload,
  Trash2,
  Calendar,
  ChevronRight,
  Loader2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Info,
  Plus,
  X
} from 'lucide-react';
import { useSpendReconciliationStore } from '../../stores/spendReconciliationStore';

type TabType = 'overview' | 'reconciliation' | 'invoices';

const SpendReconciliationModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    platform: 'google_ads',
    accountId: '',
    periodStart: '',
    periodEnd: '',
    amount: '',
    invoiceNumber: ''
  });

  const {
    reconciliationResults,
    currentPeriod,
    spendSummary,
    invoices,
    selectedYear,
    selectedMonth,
    loading,
    error,
    fetchReconciliation,
    fetchSpendSummary,
    fetchInvoices,
    uploadInvoice,
    deleteInvoice,
    setSelectedPeriod,
    clearError
  } = useSpendReconciliationStore();

  useEffect(() => {
    loadAllData();
  }, [selectedYear, selectedMonth]);

  const loadAllData = () => {
    fetchReconciliation();
    fetchSpendSummary();
    fetchInvoices();
  };

  const handleRefresh = () => {
    loadAllData();
  };

  const handlePeriodChange = (field: 'year' | 'month', value: number) => {
    if (field === 'year') {
      setSelectedPeriod(value, selectedMonth);
    } else {
      setSelectedPeriod(selectedYear, value);
    }
  };

  const handleUploadInvoice = async () => {
    if (!uploadForm.accountId || !uploadForm.periodStart || !uploadForm.periodEnd || !uploadForm.amount) {
      return;
    }

    const success = await uploadInvoice({
      platform: uploadForm.platform,
      accountId: uploadForm.accountId,
      periodStart: uploadForm.periodStart,
      periodEnd: uploadForm.periodEnd,
      amount: parseFloat(uploadForm.amount),
      invoiceNumber: uploadForm.invoiceNumber || undefined
    });

    if (success) {
      setShowUploadModal(false);
      setUploadForm({
        platform: 'google_ads',
        accountId: '',
        periodStart: '',
        periodEnd: '',
        amount: '',
        invoiceNumber: ''
      });
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'reconciliation', label: 'Reconciliation', icon: CheckCircle, count: reconciliationResults.filter(r => r.status !== 'matched').length },
    { id: 'invoices', label: 'Invoices', icon: FileText, count: invoices.length }
  ];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  };

  const formatPlatformName = (platform: string) => {
    return platform
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'matched': return 'text-green-400 bg-green-500/20 border-green-500/30';
      case 'minor_discrepancy': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      case 'major_discrepancy': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'missing_data': return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
      default: return 'text-gray-400 bg-gray-500/20 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'matched': return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'minor_discrepancy': return <AlertTriangle className="w-5 h-5 text-yellow-400" />;
      case 'major_discrepancy': return <XCircle className="w-5 h-5 text-red-400" />;
      case 'missing_data': return <Info className="w-5 h-5 text-gray-400" />;
      default: return <Info className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'matched': return 'Matched';
      case 'minor_discrepancy': return 'Minor Discrepancy';
      case 'major_discrepancy': return 'Major Discrepancy';
      case 'missing_data': return 'Missing Data';
      default: return status;
    }
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-purple-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {formatCurrency(spendSummary?.totalTracked || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Tracked Spend</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {formatCurrency(spendSummary?.totalInvoiced || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Invoiced Spend</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-orange-500/20 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-orange-400" />
            </div>
          </div>
          <h3 className={`text-2xl font-bold ${
            (spendSummary?.totalDiscrepancy || 0) > 100 ? 'text-red-400' : 'text-white'
          }`}>
            {formatCurrency(spendSummary?.totalDiscrepancy || 0)}
          </h3>
          <p className="text-gray-400 text-sm">Total Discrepancy</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-dark-card border border-dark-border rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 bg-green-500/20 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-400" />
            </div>
          </div>
          <h3 className="text-2xl font-bold text-white">
            {reconciliationResults.filter(r => r.status === 'matched').length}/{reconciliationResults.length}
          </h3>
          <p className="text-gray-400 text-sm">Accounts Matched</p>
        </motion.div>
      </div>

      {/* Platform Breakdown */}
      {spendSummary?.byPlatform && Object.keys(spendSummary.byPlatform).length > 0 && (
        <div className="bg-dark-card border border-dark-border rounded-xl p-5">
          <h3 className="text-lg font-semibold text-white mb-4">Platform Breakdown</h3>
          <div className="space-y-4">
            {Object.entries(spendSummary.byPlatform).map(([platform, data], index) => (
              <motion.div
                key={platform}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="p-4 bg-gray-800/50 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white font-medium">{formatPlatformName(platform)}</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    data.discrepancy < 10 ? 'bg-green-500/20 text-green-400' :
                    data.discrepancy < 100 ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {formatCurrency(data.discrepancy)} discrepancy
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400">Tracked</p>
                    <p className="text-white font-medium">{formatCurrency(data.tracked)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Invoiced</p>
                    <p className="text-white font-medium">{formatCurrency(data.invoiced)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Variance</p>
                    <p className={`font-medium ${
                      data.tracked > data.invoiced ? 'text-green-400' :
                      data.tracked < data.invoiced ? 'text-red-400' : 'text-gray-400'
                    }`}>
                      {data.tracked !== data.invoiced && (data.tracked > data.invoiced ? '+' : '')}
                      {formatCurrency(data.tracked - data.invoiced)}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Status Overview */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { status: 'matched', label: 'Matched', color: 'green' },
          { status: 'minor_discrepancy', label: 'Minor', color: 'yellow' },
          { status: 'major_discrepancy', label: 'Major', color: 'red' },
          { status: 'missing_data', label: 'Missing', color: 'gray' }
        ].map((item) => (
          <div key={item.status} className={`bg-${item.color}-500/10 border border-${item.color}-500/30 rounded-xl p-5`}>
            <p className={`text-${item.color}-400 text-3xl font-bold`}>
              {reconciliationResults.filter(r => r.status === item.status).length}
            </p>
            <p className="text-gray-400 text-sm">{item.label}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderReconciliation = () => (
    <div className="space-y-4">
      {loading.reconciliation ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : reconciliationResults.length > 0 ? (
        <div className="space-y-4">
          {reconciliationResults.map((result, index) => (
            <motion.div
              key={`${result.platform}-${index}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-dark-card border border-dark-border rounded-xl p-5"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(result.status)}
                  <div>
                    <h4 className="text-white font-medium">{result.accountName}</h4>
                    <p className="text-gray-400 text-sm">{formatPlatformName(result.platform)} • {result.period}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(result.status)}`}>
                  {getStatusLabel(result.status)}
                </span>
              </div>

              {/* Spend Comparison */}
              <div className="grid grid-cols-4 gap-4 mb-4 p-4 bg-gray-800/50 rounded-lg">
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Tracked</p>
                  <p className="text-white font-bold text-lg">{formatCurrency(result.trackedSpend)}</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Platform Reported</p>
                  <p className="text-white font-bold text-lg">{formatCurrency(result.reportedSpend)}</p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Invoiced</p>
                  <p className="text-white font-bold text-lg">
                    {result.invoicedSpend ? formatCurrency(result.invoicedSpend) : '-'}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-gray-400 text-xs">Discrepancy</p>
                  <p className={`font-bold text-lg ${
                    result.discrepancy < 10 ? 'text-green-400' :
                    result.discrepancy < 100 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {formatCurrency(result.discrepancy)}
                    <span className="text-xs ml-1">({result.discrepancyPercent.toFixed(1)}%)</span>
                  </p>
                </div>
              </div>

              {/* Recommendations */}
              {result.recommendations && result.recommendations.length > 0 && (
                <div className="border-t border-gray-700 pt-4">
                  <p className="text-gray-400 text-xs mb-2">Recommendations:</p>
                  <ul className="space-y-1">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="text-sm text-gray-300 flex items-start">
                        <ChevronRight className="w-4 h-4 text-purple-400 mr-2 mt-0.5 flex-shrink-0" />
                        {rec}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Activity className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Reconciliation Data</h3>
          <p className="text-gray-400">Connect ad accounts to start reconciliation</p>
        </div>
      )}
    </div>
  );

  const renderInvoices = () => (
    <div className="space-y-4">
      {/* Upload Button */}
      <div className="flex justify-end">
        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Upload Invoice</span>
        </button>
      </div>

      {/* Invoices List */}
      {loading.invoices ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        </div>
      ) : invoices.length > 0 ? (
        <div className="bg-dark-card border border-dark-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Invoice #</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Platform</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Period</th>
                <th className="text-right py-3 px-4 text-gray-400 font-medium">Amount</th>
                <th className="text-center py-3 px-4 text-gray-400 font-medium">Status</th>
                <th className="text-right py-3 px-4 text-gray-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice, index) => (
                <motion.tr
                  key={invoice._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="border-b border-gray-700/50"
                >
                  <td className="py-3 px-4 text-white font-medium">{invoice.invoiceNumber}</td>
                  <td className="py-3 px-4 text-gray-300">{formatPlatformName(invoice.platform)}</td>
                  <td className="py-3 px-4 text-gray-300">
                    {new Date(invoice.periodStart).toLocaleDateString()} - {new Date(invoice.periodEnd).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-right text-white font-medium">{formatCurrency(invoice.totalAmount)}</td>
                  <td className="py-3 px-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      invoice.reconciliationStatus === 'matched' ? 'bg-green-500/20 text-green-400' :
                      invoice.reconciliationStatus === 'discrepancy' ? 'bg-red-500/20 text-red-400' :
                      'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {invoice.reconciliationStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => deleteInvoice(invoice.invoiceNumber)}
                      className="text-red-400 hover:text-red-300 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Invoices</h3>
          <p className="text-gray-400 mb-4">Upload platform invoices to enable reconciliation</p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            Upload Invoice
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Spend Reconciliation</h1>
          <p className="text-gray-400">Reconcile ad spend between tracked data and invoices</p>
        </div>
        <div className="flex items-center space-x-4">
          {/* Period Selector */}
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <select
              value={selectedMonth}
              onChange={(e) => handlePeriodChange('month', parseInt(e.target.value))}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
            >
              {months.map((month, i) => (
                <option key={i} value={i + 1}>{month}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => handlePeriodChange('year', parseInt(e.target.value))}
              className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
            >
              {years.map((year) => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading.reconciliation || loading.summary}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${(loading.reconciliation || loading.summary) ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4 p-4 bg-red-500/20 border border-red-500/30 rounded-lg flex items-center justify-between"
          >
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-400">{error}</span>
            </div>
            <button onClick={clearError} className="text-red-400 hover:text-red-300">
              &times;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex items-center space-x-2 mb-6 border-b border-gray-700 pb-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-2 py-0.5 rounded-full text-xs ${
                activeTab === tab.id ? 'bg-white/20' : 'bg-gray-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'reconciliation' && renderReconciliation()}
          {activeTab === 'invoices' && renderInvoices()}
        </motion.div>
      </AnimatePresence>

      {/* Upload Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={() => setShowUploadModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-dark-card border border-dark-border rounded-xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Upload Invoice</h3>
                <button
                  onClick={() => setShowUploadModal(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Platform</label>
                  <select
                    value={uploadForm.platform}
                    onChange={(e) => setUploadForm({ ...uploadForm, platform: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                  >
                    <option value="google_ads">Google Ads</option>
                    <option value="facebook_ads">Facebook Ads</option>
                    <option value="meta_ads">Meta Ads</option>
                    <option value="tiktok_ads">TikTok Ads</option>
                    <option value="linkedin_ads">LinkedIn Ads</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-400 text-sm mb-1">Account ID</label>
                  <input
                    type="text"
                    value={uploadForm.accountId}
                    onChange={(e) => setUploadForm({ ...uploadForm, accountId: e.target.value })}
                    placeholder="Enter account ID"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-gray-400 text-sm mb-1">Period Start</label>
                    <input
                      type="date"
                      value={uploadForm.periodStart}
                      onChange={(e) => setUploadForm({ ...uploadForm, periodStart: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 text-sm mb-1">Period End</label>
                    <input
                      type="date"
                      value={uploadForm.periodEnd}
                      onChange={(e) => setUploadForm({ ...uploadForm, periodEnd: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-400 text-sm mb-1">Amount (USD)</label>
                  <input
                    type="number"
                    value={uploadForm.amount}
                    onChange={(e) => setUploadForm({ ...uploadForm, amount: e.target.value })}
                    placeholder="0.00"
                    step="0.01"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-gray-400 text-sm mb-1">Invoice Number (Optional)</label>
                  <input
                    type="text"
                    value={uploadForm.invoiceNumber}
                    onChange={(e) => setUploadForm({ ...uploadForm, invoiceNumber: e.target.value })}
                    placeholder="INV-001"
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white"
                  />
                </div>

                <button
                  onClick={handleUploadInvoice}
                  disabled={loading.uploading || !uploadForm.accountId || !uploadForm.periodStart || !uploadForm.periodEnd || !uploadForm.amount}
                  className="w-full py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center justify-center space-x-2"
                >
                  {loading.uploading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Upload Invoice</span>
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

export default SpendReconciliationModule;
