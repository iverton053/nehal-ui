import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe, CheckCircle, AlertCircle, Clock, Plus, Trash2, RefreshCw,
  Loader2, Copy, ExternalLink, Mail, User, Shield, Info
} from 'lucide-react';
import { emailMarketingService } from '../../services/emailMarketingService';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';

interface DNSRecord {
  type: string;
  name: string;
  value: string;
  status: 'pending' | 'verified' | 'failed';
  lastChecked?: string;
}

interface EmailDomain {
  _id: string;
  domain: string;
  status: 'pending' | 'verified' | 'failed' | 'expired';
  dnsRecords: DNSRecord[];
  defaultFromEmail?: string;
  defaultFromName?: string;
  verifiedAt?: string;
  createdAt: string;
}

const DomainSettings: React.FC = () => {
  const [domains, setDomains] = useState<EmailDomain[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDomain, setNewDomain] = useState('');
  const [addingDomain, setAddingDomain] = useState(false);
  const [verifyingDomain, setVerifyingDomain] = useState<string | null>(null);
  const [editingDomain, setEditingDomain] = useState<EmailDomain | null>(null);
  const [copiedValue, setCopiedValue] = useState<string | null>(null);

  // Get selected client from comprehensive client store
  const { selectedClientId } = useComprehensiveClientStore();
  const clientId = selectedClientId || undefined;

  useEffect(() => {
    loadDomains();
  }, [clientId]); // Reload when client changes

  const loadDomains = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await emailMarketingService.getEmailDomains(clientId);
      if (response.success && response.data) {
        setDomains(response.data.domains || []);
      } else {
        setError(response.message || 'Failed to load domains');
      }
    } catch (err) {
      setError('Failed to load domains');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDomain.trim()) return;

    try {
      setAddingDomain(true);
      setError(null);
      const response = await emailMarketingService.addEmailDomain(newDomain.trim(), clientId);
      if (response.success) {
        setNewDomain('');
        setShowAddForm(false);
        await loadDomains();
      } else {
        setError(response.message || 'Failed to add domain');
      }
    } catch (err) {
      setError('Failed to add domain');
      console.error(err);
    } finally {
      setAddingDomain(false);
    }
  };

  const handleVerifyDomain = async (domainId: string) => {
    try {
      setVerifyingDomain(domainId);
      setError(null);
      const response = await emailMarketingService.verifyEmailDomain(domainId);
      if (response.success) {
        await loadDomains();
      } else {
        setError(response.message || 'Verification failed');
      }
    } catch (err) {
      setError('Verification failed');
      console.error(err);
    } finally {
      setVerifyingDomain(null);
    }
  };

  const handleDeleteDomain = async (domainId: string) => {
    if (!confirm('Are you sure you want to remove this domain?')) return;

    try {
      setError(null);
      const response = await emailMarketingService.deleteEmailDomain(domainId);
      if (response.success) {
        await loadDomains();
      } else {
        setError(response.message || 'Failed to delete domain');
      }
    } catch (err) {
      setError('Failed to delete domain');
      console.error(err);
    }
  };

  const handleUpdateDomain = async (domainId: string, data: { defaultFromEmail?: string; defaultFromName?: string }) => {
    try {
      setError(null);
      const response = await emailMarketingService.updateEmailDomain(domainId, data);
      if (response.success) {
        setEditingDomain(null);
        await loadDomains();
      } else {
        setError(response.message || 'Failed to update domain');
      }
    } catch (err) {
      setError('Failed to update domain');
      console.error(err);
    }
  };

  const copyToClipboard = (value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedValue(value);
    setTimeout(() => setCopiedValue(null), 2000);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-500/20 text-green-400">
            <CheckCircle className="w-3 h-3" />
            Verified
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-500/20 text-yellow-400">
            <Clock className="w-3 h-3" />
            Pending
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-500/20 text-red-400">
            <AlertCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Globe className="w-6 h-6 text-blue-400" />
            Email Domain Settings
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Verify your domain to send emails from your own address
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Domain
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="text-red-400">{error}</p>
        </motion.div>
      )}

      {/* No Domains Message */}
      {domains.length === 0 && !showAddForm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-gray-800/50 border border-gray-700 rounded-lg p-8 text-center"
        >
          <Shield className="w-12 h-12 text-gray-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">No Domain Verified</h3>
          <p className="text-gray-400 mb-4">
            You need to verify a domain before you can send email campaigns.
          </p>
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Your First Domain
          </button>
        </motion.div>
      )}

      {/* Add Domain Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-gray-800/50 border border-gray-700 rounded-lg p-6"
          >
            <h3 className="text-lg font-medium text-white mb-4">Add New Domain</h3>
            <form onSubmit={handleAddDomain} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Domain Name
                </label>
                <input
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="example.com"
                  className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Enter your domain without http:// or www
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={addingDomain || !newDomain.trim()}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  {addingDomain ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Add Domain
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setNewDomain('');
                  }}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Domain List */}
      <div className="space-y-4">
        {domains.map((domain) => (
          <motion.div
            key={domain._id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800/50 border border-gray-700 rounded-lg overflow-hidden"
          >
            {/* Domain Header */}
            <div className="p-4 flex items-center justify-between border-b border-gray-700">
              <div className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-blue-400" />
                <div>
                  <h3 className="text-lg font-medium text-white">{domain.domain}</h3>
                  <p className="text-sm text-gray-400">
                    {domain.defaultFromEmail || `noreply@${domain.domain}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {getStatusBadge(domain.status)}
                {domain.status !== 'verified' && (
                  <button
                    onClick={() => handleVerifyDomain(domain._id)}
                    disabled={verifyingDomain === domain._id}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 text-white text-sm rounded-lg transition-colors"
                  >
                    {verifyingDomain === domain._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4" />
                    )}
                    Verify
                  </button>
                )}
                <button
                  onClick={() => handleDeleteDomain(domain._id)}
                  className="p-1.5 text-gray-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* DNS Records */}
            {domain.status !== 'verified' && domain.dnsRecords.length > 0 && (
              <div className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Info className="w-4 h-4 text-blue-400" />
                  <span className="text-sm text-gray-300">
                    Add these DNS records to your domain registrar:
                  </span>
                </div>
                <div className="space-y-3">
                  {domain.dnsRecords.map((record, idx) => (
                    <div
                      key={idx}
                      className="bg-gray-900/50 rounded-lg p-3 border border-gray-700"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-gray-400 uppercase">
                          {record.type} Record
                        </span>
                        {getStatusBadge(record.status)}
                      </div>
                      <div className="space-y-2">
                        <div>
                          <span className="text-xs text-gray-500">Name/Host:</span>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="flex-1 text-sm text-blue-300 bg-gray-800 px-2 py-1 rounded break-all">
                              {record.name}
                            </code>
                            <button
                              onClick={() => copyToClipboard(record.name)}
                              className="p-1 text-gray-400 hover:text-white transition-colors"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <div>
                          <span className="text-xs text-gray-500">Value:</span>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="flex-1 text-sm text-green-300 bg-gray-800 px-2 py-1 rounded break-all">
                              {record.value}
                            </code>
                            <button
                              onClick={() => copyToClipboard(record.value)}
                              className="p-1 text-gray-400 hover:text-white transition-colors"
                            >
                              {copiedValue === record.value ? (
                                <CheckCircle className="w-4 h-4 text-green-400" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-3">
                  DNS changes can take up to 48 hours to propagate, but usually complete within 5-30 minutes.
                </p>
              </div>
            )}

            {/* Sender Settings (for verified domains) */}
            {domain.status === 'verified' && (
              <div className="p-4 border-t border-gray-700">
                <h4 className="text-sm font-medium text-gray-300 mb-3">Sender Settings</h4>
                {editingDomain?._id === domain._id ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">From Email</label>
                      <input
                        type="email"
                        value={editingDomain.defaultFromEmail || ''}
                        onChange={(e) => setEditingDomain({ ...editingDomain, defaultFromEmail: e.target.value })}
                        placeholder={`noreply@${domain.domain}`}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">From Name</label>
                      <input
                        type="text"
                        value={editingDomain.defaultFromName || ''}
                        onChange={(e) => setEditingDomain({ ...editingDomain, defaultFromName: e.target.value })}
                        placeholder="Marketing Team"
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded text-white text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleUpdateDomain(domain._id, {
                          defaultFromEmail: editingDomain.defaultFromEmail,
                          defaultFromName: editingDomain.defaultFromName
                        })}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingDomain(null)}
                        className="px-3 py-1.5 text-gray-400 hover:text-white text-sm transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-300">{domain.defaultFromEmail || `noreply@${domain.domain}`}</span>
                      </div>
                      {domain.defaultFromName && (
                        <div className="flex items-center gap-2 text-sm">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-300">{domain.defaultFromName}</span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => setEditingDomain(domain)}
                      className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Edit
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Help Section */}
      <div className="bg-gray-800/30 border border-gray-700 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
          <Info className="w-4 h-4 text-blue-400" />
          How Domain Verification Works
        </h4>
        <ol className="text-sm text-gray-400 space-y-1 list-decimal list-inside">
          <li>Add your domain above</li>
          <li>Copy the DNS records shown</li>
          <li>Add them to your domain registrar (GoDaddy, Cloudflare, Namecheap, etc.)</li>
          <li>Click "Verify" - records typically verify within 5-30 minutes</li>
          <li>Once verified, you can send emails from any address @yourdomain.com</li>
        </ol>
      </div>
    </div>
  );
};

export default DomainSettings;
