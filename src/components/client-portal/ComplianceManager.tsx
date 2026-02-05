import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import { useCompliance, ComplianceCheck, DataMapping, AuditLog } from '../../hooks/useCompliance';
import {
  Shield,
  CheckCircle,
  AlertTriangle,
  FileText,
  Download,
  Eye,
  Lock,
  Users,
  Database,
  Globe,
  Clock,
  RefreshCw,
  ExternalLink,
  Trash2,
  Settings,
  X,
  AlertCircle,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search
} from 'lucide-react';

interface ComplianceManagerProps {
  portalId: string;
  onClose: () => void;
}

export const ComplianceManager: React.FC<ComplianceManagerProps> = ({ portalId, onClose }) => {
  const [activeTab, setActiveTab] = useTabState<'overview' | 'gdpr' | 'soc2' | 'audit' | 'data-mapping'>('compliance-manager-tab', 'overview');
  const [showAddMapping, setShowAddMapping] = useState(false);
  const [auditLogPage, setAuditLogPage] = useState(1);
  const [auditLogFilter, setAuditLogFilter] = useState<{ action?: string; resourceType?: string }>({});

  const {
    complianceChecks,
    dataMappings,
    auditLogs,
    loading,
    scanning,
    error,
    auditLogsPagination,
    loadComplianceChecks,
    loadDataMappings,
    loadAuditLogs,
    runComplianceScan,
    saveDataMapping,
    deleteDataMapping,
    exportComplianceReport,
    getComplianceStats,
    clearError
  } = useCompliance();

  const [success, setSuccess] = useState<string | null>(null);
  const [mappingForm, setMappingForm] = useState({
    dataType: '',
    collectionPurpose: '',
    legalBasis: 'consent',
    retentionPeriod: '',
    processingActivities: '',
    thirdPartySharing: false,
    securityMeasures: ''
  });

  // Clear success message after 3 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Load data on mount
  useEffect(() => {
    loadComplianceChecks();
    loadDataMappings();
    loadAuditLogs({ page: 1, limit: 20 });
  }, [portalId]);

  // Reload audit logs when filters change
  useEffect(() => {
    loadAuditLogs({ page: auditLogPage, limit: 20, ...auditLogFilter });
  }, [auditLogPage, auditLogFilter]);

  const handleRunScan = async () => {
    const result = await runComplianceScan();
    if (result) {
      setSuccess(`Compliance scan completed: ${result.checksUpdated} checks updated`);
    }
  };

  const handleAddMapping = async () => {
    try {
      const activities = mappingForm.processingActivities.split(',').map(s => s.trim()).filter(Boolean);
      const measures = mappingForm.securityMeasures.split(',').map(s => s.trim()).filter(Boolean);

      await saveDataMapping({
        dataType: mappingForm.dataType,
        collectionPurpose: mappingForm.collectionPurpose,
        legalBasis: mappingForm.legalBasis,
        retentionPeriod: mappingForm.retentionPeriod,
        processingActivities: activities,
        thirdPartySharing: mappingForm.thirdPartySharing,
        securityMeasures: measures
      });

      setShowAddMapping(false);
      setMappingForm({
        dataType: '',
        collectionPurpose: '',
        legalBasis: 'consent',
        retentionPeriod: '',
        processingActivities: '',
        thirdPartySharing: false,
        securityMeasures: ''
      });
      setSuccess('Data mapping created successfully');
    } catch (err) {
      // Error handled by hook
    }
  };

  const handleDeleteMapping = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this data mapping?')) return;
    const success = await deleteDataMapping(id);
    if (success) {
      setSuccess('Data mapping deleted successfully');
    }
  };

  const getStatusIcon = (status: ComplianceCheck['status']) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle className="h-5 w-5 text-green-400" />;
      case 'non-compliant':
        return <AlertTriangle className="h-5 w-5 text-red-400" />;
      case 'partial':
        return <AlertTriangle className="h-5 w-5 text-yellow-400" />;
      case 'in-progress':
        return <RefreshCw className="h-5 w-5 text-blue-400" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status: ComplianceCheck['status']) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-900/30 border-green-500/50 text-green-400';
      case 'non-compliant':
        return 'bg-red-900/30 border-red-500/50 text-red-400';
      case 'partial':
        return 'bg-yellow-900/30 border-yellow-500/50 text-yellow-400';
      case 'in-progress':
        return 'bg-blue-900/30 border-blue-500/50 text-blue-400';
      default:
        return 'bg-gray-800/50 border-gray-700/50 text-gray-400';
    }
  };

  const getSeverityColor = (severity: ComplianceCheck['severity']) => {
    switch (severity) {
      case 'critical':
        return 'text-red-400 bg-red-900/30';
      case 'high':
        return 'text-orange-400 bg-orange-900/30';
      case 'medium':
        return 'text-yellow-400 bg-yellow-900/30';
      case 'low':
        return 'text-blue-400 bg-blue-900/30';
      default:
        return 'text-gray-400 bg-gray-800/50';
    }
  };

  const stats = getComplianceStats();

  if (loading && complianceChecks.length === 0) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gray-900 rounded-xl p-8 border border-gray-700"
        >
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4 text-gray-300">Loading compliance data...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900 rounded-xl w-full max-w-7xl h-[90vh] flex flex-col border border-gray-700 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              <Shield className="h-7 w-7 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Security Compliance Manager</h2>
              <p className="text-white/80 text-sm">SOC2, GDPR, and security compliance monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-white">{stats.percentage}%</div>
              <div className="text-sm text-white/80">Compliant</div>
            </div>
            <button
              onClick={onClose}
              className="text-white/80 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-6 mt-4 p-4 bg-green-900/30 border border-green-500/50 rounded-lg flex items-center gap-3 text-green-400"
            >
              <CheckCircle className="h-5 w-5 flex-shrink-0" />
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mx-6 mt-4 p-4 bg-red-900/30 border border-red-500/50 rounded-lg flex items-center gap-3 text-red-400"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={clearError} className="text-red-400 hover:text-red-300">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <div className="flex border-b border-gray-700 px-6">
          {[
            { id: 'overview', label: 'Overview', icon: Shield },
            { id: 'gdpr', label: 'GDPR', icon: Globe },
            { id: 'soc2', label: 'SOC2', icon: Lock },
            { id: 'audit', label: 'Audit Logs', icon: FileText },
            { id: 'data-mapping', label: 'Data Mapping', icon: Database }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-b-2 border-purple-500 text-purple-400'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="p-6">
              {/* Stats Cards */}
              <div className="grid grid-cols-4 gap-6 mb-8">
                <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-400 text-sm font-medium">Compliant</p>
                      <p className="text-2xl font-bold text-green-300">{stats.compliant}</p>
                    </div>
                    <CheckCircle className="h-8 w-8 text-green-500" />
                  </div>
                </div>

                <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-red-400 text-sm font-medium">Non-Compliant</p>
                      <p className="text-2xl font-bold text-red-300">{stats.nonCompliant}</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-red-500" />
                  </div>
                </div>

                <div className="bg-yellow-900/20 border border-yellow-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-400 text-sm font-medium">Partial</p>
                      <p className="text-2xl font-bold text-yellow-300">{stats.partial}</p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-yellow-500" />
                  </div>
                </div>

                <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-400 text-sm font-medium">In Progress</p>
                      <p className="text-2xl font-bold text-blue-300">{stats.inProgress}</p>
                    </div>
                    <RefreshCw className="h-8 w-8 text-blue-500" />
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Compliance Status</h3>
                <div className="flex gap-3">
                  <button
                    onClick={handleRunScan}
                    disabled={scanning}
                    className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center gap-2 transition-colors"
                  >
                    {scanning ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Shield className="h-4 w-4" />
                    )}
                    {scanning ? 'Scanning...' : 'Run Scan'}
                  </button>
                  <div className="relative">
                    <select
                      onChange={(e) => exportComplianceReport(e.target.value as any)}
                      className="appearance-none bg-gray-800 border border-gray-600 rounded-lg px-4 py-2 pr-10 text-white hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      value=""
                    >
                      <option value="" disabled>Export Report</option>
                      <option value="json">Export as JSON</option>
                      <option value="csv">Export as CSV</option>
                    </select>
                    <Download className="h-4 w-4 absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Compliance Checks List */}
              <div className="space-y-4">
                {complianceChecks.map(check => (
                  <div
                    key={check.id}
                    className={`border rounded-lg p-4 ${getStatusColor(check.status)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        {getStatusIcon(check.status)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium text-white">{check.requirement}</h4>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${getSeverityColor(check.severity)}`}>
                              {check.severity}
                            </span>
                            <span className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded-full">
                              {check.category}
                            </span>
                          </div>
                          <p className="text-sm text-gray-400 mb-2">{check.description}</p>

                          {check.evidence && check.evidence.length > 0 && (
                            <div className="mb-2">
                              <p className="text-xs font-medium text-gray-500 mb-1">Evidence:</p>
                              <ul className="text-xs space-y-1">
                                {check.evidence.map((evidence, index) => (
                                  <li key={index} className="flex items-center gap-1 text-gray-400">
                                    <CheckCircle className="h-3 w-3 text-green-400" />
                                    {evidence}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {check.remediation && (
                            <div className="bg-gray-800/50 rounded p-2 text-xs text-gray-400">
                              <strong className="text-gray-300">Remediation:</strong> {check.remediation}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 text-right">
                        <p>Last checked: {new Date(check.last_checked).toLocaleDateString()}</p>
                        {check.next_check && (
                          <p>Next check: {new Date(check.next_check).toLocaleDateString()}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gdpr' && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">GDPR Compliance Status</h3>
                <p className="text-gray-400">General Data Protection Regulation requirements and controls</p>
              </div>

              <div className="grid grid-cols-3 gap-6 mb-8">
                <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <Users className="h-8 w-8 text-blue-400" />
                    <div>
                      <p className="font-medium text-blue-300">Data Subject Rights</p>
                      <p className="text-sm text-blue-400/80">Access, rectification, erasure</p>
                    </div>
                  </div>
                </div>

                <div className="bg-green-900/20 border border-green-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <Lock className="h-8 w-8 text-green-400" />
                    <div>
                      <p className="font-medium text-green-300">Data Protection</p>
                      <p className="text-sm text-green-400/80">Encryption, anonymization</p>
                    </div>
                  </div>
                </div>

                <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <FileText className="h-8 w-8 text-purple-400" />
                    <div>
                      <p className="font-medium text-purple-300">Documentation</p>
                      <p className="text-sm text-purple-400/80">Policies, procedures, records</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h4 className="font-medium text-white mb-4">Data Subject Rights Implementation</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {['Right of Access', 'Right to Rectification', 'Right to Erasure', 'Right to Data Portability'].map((right, index) => {
                      const isCompliant = index < 3;
                      return (
                        <div key={right} className={`flex items-center justify-between p-3 rounded ${isCompliant ? 'bg-green-900/20' : 'bg-yellow-900/20'}`}>
                          <span className="text-gray-300">{right}</span>
                          {isCompliant ? (
                            <CheckCircle className="h-5 w-5 text-green-400" />
                          ) : (
                            <AlertTriangle className="h-5 w-5 text-yellow-400" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                  <h4 className="font-medium text-white mb-4">Consent Management</h4>
                  <div className="space-y-3">
                    {[
                      { name: 'Cookie Consent', desc: 'Explicit consent for non-essential cookies', compliant: true },
                      { name: 'Analytics Consent', desc: 'User consent for analytics tracking', compliant: false },
                      { name: 'Marketing Consent', desc: 'Opt-in for marketing communications', compliant: true }
                    ].map(item => (
                      <div key={item.name} className="flex items-center justify-between p-3 border border-gray-700 rounded-lg">
                        <div>
                          <p className="font-medium text-white">{item.name}</p>
                          <p className="text-sm text-gray-400">{item.desc}</p>
                        </div>
                        {item.compliant ? (
                          <CheckCircle className="h-5 w-5 text-green-400" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-yellow-400" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'soc2' && (
            <div className="p-6">
              <div className="mb-6">
                <h3 className="text-lg font-semibold text-white mb-2">SOC2 Type II Compliance</h3>
                <p className="text-gray-400">Service Organization Control 2 security framework compliance</p>
              </div>

              <div className="grid grid-cols-5 gap-4 mb-8">
                {[
                  { name: 'Security', status: 'compliant', desc: 'Access controls, encryption' },
                  { name: 'Availability', status: 'compliant', desc: 'System uptime, monitoring' },
                  { name: 'Processing Integrity', status: 'partial', desc: 'Data processing accuracy' },
                  { name: 'Confidentiality', status: 'compliant', desc: 'Data protection measures' },
                  { name: 'Privacy', status: 'in-progress', desc: 'Personal information handling' }
                ].map(category => (
                  <div key={category.name} className={`border rounded-lg p-4 ${getStatusColor(category.status as any)}`}>
                    <div className="text-center">
                      {getStatusIcon(category.status as any)}
                      <h4 className="font-medium mt-2 text-white">{category.name}</h4>
                      <p className="text-xs mt-1 text-gray-400">{category.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4">
                {complianceChecks.filter(check => check.category === 'SOC2').map(check => (
                  <div
                    key={check.id}
                    className={`border rounded-lg p-4 ${getStatusColor(check.status)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        {getStatusIcon(check.status)}
                        <div className="flex-1">
                          <h4 className="font-medium text-white mb-1">{check.requirement}</h4>
                          <p className="text-sm text-gray-400 mb-2">{check.description}</p>

                          {check.evidence && check.evidence.length > 0 && (
                            <div className="mb-2">
                              <p className="text-xs font-medium text-gray-500 mb-1">Control Evidence:</p>
                              <ul className="text-xs space-y-1">
                                {check.evidence.map((evidence, index) => (
                                  <li key={index} className="flex items-center gap-1 text-gray-400">
                                    <CheckCircle className="h-3 w-3 text-green-400" />
                                    {evidence}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${getSeverityColor(check.severity)}`}>
                        {check.severity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-white">Security Audit Logs</h3>
                  <p className="text-gray-400">Comprehensive audit trail of user activities and system events</p>
                </div>
                <div className="flex gap-2">
                  <select
                    value={auditLogFilter.action || ''}
                    onChange={(e) => setAuditLogFilter(prev => ({ ...prev, action: e.target.value || undefined }))}
                    className="px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">All Actions</option>
                    <option value="CREATE">Create</option>
                    <option value="UPDATE">Update</option>
                    <option value="DELETE">Delete</option>
                  </select>
                  <button
                    onClick={() => loadAuditLogs({ page: 1, limit: 20, ...auditLogFilter })}
                    className="px-4 py-2 bg-gray-800 border border-gray-600 text-white rounded-lg hover:bg-gray-700 flex items-center gap-2 transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                  </button>
                  <button
                    onClick={() => exportComplianceReport('csv')}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Export
                  </button>
                </div>
              </div>

              <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-900/50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Timestamp
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          User
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Action
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Resource
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          IP Address
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {auditLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <p>No audit logs found</p>
                          </td>
                        </tr>
                      ) : (
                        auditLogs.map(log => (
                          <tr key={log.id} className="hover:bg-gray-800/30">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                              {new Date(log.timestamp).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                              {log.user_name}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm">
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                log.action === 'CREATE' ? 'bg-green-900/30 text-green-400' :
                                log.action === 'UPDATE' ? 'bg-blue-900/30 text-blue-400' :
                                log.action === 'DELETE' ? 'bg-red-900/30 text-red-400' :
                                'bg-gray-700 text-gray-300'
                              }`}>
                                {log.action}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                              {log.resource}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {log.ip_address}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {log.details && (
                                <details className="cursor-pointer">
                                  <summary className="text-purple-400 hover:text-purple-300">View details</summary>
                                  <pre className="mt-2 text-xs bg-gray-900 p-2 rounded overflow-x-auto">
                                    {JSON.stringify(log.details, null, 2)}
                                  </pre>
                                </details>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {auditLogsPagination && auditLogsPagination.pages > 1 && (
                  <div className="flex items-center justify-between px-6 py-3 border-t border-gray-700">
                    <p className="text-sm text-gray-400">
                      Showing {((auditLogsPagination.page - 1) * auditLogsPagination.limit) + 1} to{' '}
                      {Math.min(auditLogsPagination.page * auditLogsPagination.limit, auditLogsPagination.total)} of{' '}
                      {auditLogsPagination.total} results
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setAuditLogPage(prev => Math.max(1, prev - 1))}
                        disabled={auditLogPage === 1}
                        className="p-2 bg-gray-700 rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft className="h-4 w-4 text-white" />
                      </button>
                      <span className="px-4 py-2 text-gray-300">
                        Page {auditLogPage} of {auditLogsPagination.pages}
                      </span>
                      <button
                        onClick={() => setAuditLogPage(prev => Math.min(auditLogsPagination.pages, prev + 1))}
                        disabled={auditLogPage >= auditLogsPagination.pages}
                        className="p-2 bg-gray-700 rounded hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronRight className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'data-mapping' && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-2">Data Processing Inventory</h3>
                  <p className="text-gray-400">Comprehensive mapping of personal data processing activities</p>
                </div>
                <button
                  onClick={() => setShowAddMapping(true)}
                  className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center gap-2 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Add New Mapping
                </button>
              </div>

              {/* Add Mapping Form */}
              <AnimatePresence>
                {showAddMapping && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-6 bg-gray-800/50 border border-gray-700/50 rounded-lg p-6"
                  >
                    <h4 className="text-lg font-medium text-white mb-4">New Data Mapping</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Data Type *</label>
                        <input
                          type="text"
                          value={mappingForm.dataType}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, dataType: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., User Account Data"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Collection Purpose *</label>
                        <input
                          type="text"
                          value={mappingForm.collectionPurpose}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, collectionPurpose: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., Account management"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Legal Basis *</label>
                        <select
                          value={mappingForm.legalBasis}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, legalBasis: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          <option value="consent">Consent</option>
                          <option value="contract">Contract Performance</option>
                          <option value="legitimate_interest">Legitimate Interest</option>
                          <option value="legal_obligation">Legal Obligation</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Retention Period *</label>
                        <input
                          type="text"
                          value={mappingForm.retentionPeriod}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, retentionPeriod: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., 2 years"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Processing Activities (comma separated)</label>
                        <input
                          type="text"
                          value={mappingForm.processingActivities}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, processingActivities: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., Authentication, Profile display"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">Security Measures (comma separated)</label>
                        <input
                          type="text"
                          value={mappingForm.securityMeasures}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, securityMeasures: e.target.value }))}
                          className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                          placeholder="e.g., Encryption, Access control"
                        />
                      </div>
                      <div className="col-span-2 flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={mappingForm.thirdPartySharing}
                          onChange={(e) => setMappingForm(prev => ({ ...prev, thirdPartySharing: e.target.checked }))}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500"
                        />
                        <label className="text-sm text-gray-300">Data is shared with third parties</label>
                      </div>
                    </div>
                    <div className="flex gap-3 mt-6">
                      <button
                        onClick={handleAddMapping}
                        className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
                      >
                        Create Mapping
                      </button>
                      <button
                        onClick={() => setShowAddMapping(false)}
                        className="px-4 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-800 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Data Mappings List */}
              <div className="space-y-6">
                {dataMappings.length === 0 ? (
                  <div className="text-center py-12 bg-gray-800/30 rounded-lg border border-gray-700/50">
                    <Database className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400">No data mappings configured</p>
                    <p className="text-sm text-gray-500 mt-1">Add your first data mapping to document processing activities</p>
                  </div>
                ) : (
                  dataMappings.map(mapping => (
                    <div key={mapping.id} className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <h4 className="text-lg font-medium text-white">{mapping.data_type}</h4>
                        <div className="flex items-center gap-2">
                          {mapping.third_party_sharing && (
                            <span className="px-2 py-1 bg-yellow-900/30 text-yellow-400 text-xs rounded-full">
                              Third-party sharing
                            </span>
                          )}
                          <button
                            onClick={() => handleDeleteMapping(mapping.id)}
                            className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-900/20 rounded transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Collection Purpose</label>
                            <p className="text-sm text-gray-300">{mapping.collection_purpose}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Legal Basis</label>
                            <p className="text-sm text-gray-300 capitalize">{mapping.legal_basis.replace('_', ' ')}</p>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Retention Period</label>
                            <p className="text-sm text-gray-300">{mapping.retention_period}</p>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Processing Activities</label>
                            <div className="flex flex-wrap gap-2">
                              {mapping.processing_activities.map(activity => (
                                <span key={activity} className="px-2 py-1 bg-blue-900/30 text-blue-400 text-xs rounded-full">
                                  {activity}
                                </span>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-500 mb-1">Security Measures</label>
                            <div className="flex flex-wrap gap-2">
                              {mapping.security_measures.map(measure => (
                                <span key={measure} className="px-2 py-1 bg-green-900/30 text-green-400 text-xs rounded-full">
                                  {measure}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
