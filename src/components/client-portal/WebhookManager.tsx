import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, Power, Copy, Check, AlertCircle, Webhook as WebhookIcon, Play, TrendingUp, Clock, CheckCircle, XCircle, RefreshCw, Edit2, ChevronDown, ChevronUp } from 'lucide-react';
import { useWebhooks, webhookUtils } from '../../hooks/useWebhooks';

interface WebhookManagerProps {
  portalId: string;
  onClose: () => void;
}

export const WebhookManager: React.FC<WebhookManagerProps> = ({ portalId, onClose }) => {
  const {
    webhooks,
    loading,
    error,
    saveWebhook,
    updateWebhook,
    deleteWebhook,
    toggleWebhook,
    testWebhook,
    loadWebhooks
  } = useWebhooks({ portalId });

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState<string | null>(null);
  const [expandedWebhook, setExpandedWebhook] = useState<string | null>(null);
  const [showHeaderEditor, setShowHeaderEditor] = useState(false);
  const [headerKey, setHeaderKey] = useState('');
  const [headerValue, setHeaderValue] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    url: '',
    events: [] as string[],
    secret: '',
    enabled: true,
    headers: {} as Record<string, string>
  });

  useEffect(() => {
    loadWebhooks();
  }, [portalId]);

  const availableEvents = [
    { value: 'portal.accessed', label: 'Portal Accessed' },
    { value: 'user.login', label: 'User Login' },
    { value: 'user.logout', label: 'User Logout' },
    { value: 'widget.viewed', label: 'Widget Viewed' },
    { value: 'report.downloaded', label: 'Report Downloaded' },
    { value: 'data.updated', label: 'Data Updated' },
    { value: 'settings.changed', label: 'Settings Changed' }
  ];

  const handleCreateWebhook = async () => {
    if (!formData.name || !formData.url || formData.events.length === 0) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      await saveWebhook(formData);
      setShowCreateForm(false);
      setFormData({
        name: '',
        url: '',
        events: [],
        secret: '',
        enabled: true,
        headers: {}
      });
    } catch (error) {
      console.error('Error creating webhook:', error);
    }
  };

  const handleCopySecret = (secret: string) => {
    navigator.clipboard.writeText(secret);
    setCopiedSecret(secret);
    setTimeout(() => setCopiedSecret(null), 2000);
  };

  const handleTestWebhook = async (webhookId: string) => {
    const result = await testWebhook(webhookId);
    if (result?.success) {
      alert('Webhook test successful! Check your endpoint logs.');
    } else {
      alert(`Webhook test failed: ${result?.error || 'Unknown error'}`);
    }
  };

  const handleEventToggle = (event: string) => {
    setFormData(prev => ({
      ...prev,
      events: prev.events.includes(event)
        ? prev.events.filter(e => e !== event)
        : [...prev.events, event]
    }));
  };

  const addHeader = () => {
    if (headerKey.trim() && headerValue.trim()) {
      setFormData(prev => ({
        ...prev,
        headers: { ...prev.headers, [headerKey.trim()]: headerValue.trim() }
      }));
      setHeaderKey('');
      setHeaderValue('');
    }
  };

  const removeHeader = (key: string) => {
    setFormData(prev => {
      const newHeaders = { ...prev.headers };
      delete newHeaders[key];
      return { ...prev, headers: newHeaders };
    });
  };

  const getSuccessRate = (webhook: any) => {
    const total = (webhook.success_count || 0) + (webhook.failure_count || 0);
    if (total === 0) return 100;
    return Math.round(((webhook.success_count || 0) / total) * 100);
  };

  const totalDeliveries = webhooks.reduce((acc, w) => acc + (w.success_count || 0) + (w.failure_count || 0), 0);
  const totalSuccessful = webhooks.reduce((acc, w) => acc + (w.success_count || 0), 0);
  const overallSuccessRate = totalDeliveries > 0 ? Math.round((totalSuccessful / totalDeliveries) * 100) : 100;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <WebhookIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Webhook Manager</h2>
              <p className="text-white/80 text-sm">Configure real-time event notifications</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
          {/* Stats Overview */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Active Webhooks</p>
                  <p className="text-2xl font-bold text-white">{webhooks.filter(w => w.enabled).length}</p>
                </div>
                <WebhookIcon className="w-8 h-8 text-purple-400" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Total Deliveries</p>
                  <p className="text-2xl font-bold text-white">{totalDeliveries}</p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-400" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Successful</p>
                  <p className="text-2xl font-bold text-green-400">{totalSuccessful}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Success Rate</p>
                  <p className={`text-2xl font-bold ${overallSuccessRate >= 95 ? 'text-green-400' : overallSuccessRate >= 80 ? 'text-yellow-400' : 'text-red-400'}`}>
                    {overallSuccessRate}%
                  </p>
                </div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${overallSuccessRate >= 95 ? 'bg-green-900/30' : overallSuccessRate >= 80 ? 'bg-yellow-900/30' : 'bg-red-900/30'}`}>
                  {overallSuccessRate >= 95 ? (
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-yellow-400" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-900/20 border border-red-500/50 rounded-lg p-4 flex items-center space-x-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              <span className="text-red-300">{error}</span>
            </div>
          )}

          {/* Create Button */}
          <div className="mb-6">
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Create New Webhook</span>
            </button>
          </div>

          {/* Create Form */}
          <AnimatePresence>
            {showCreateForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 bg-gray-800 rounded-lg p-6"
              >
                <h3 className="text-lg font-semibold text-white mb-4">New Webhook</h3>

                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Webhook Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Slack Notifications"
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  {/* URL */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Endpoint URL *
                    </label>
                    <input
                      type="url"
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      placeholder="https://your-app.com/webhook"
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  {/* Events */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Events to Subscribe *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {availableEvents.map((event) => (
                        <label
                          key={event.value}
                          className={`flex items-center space-x-2 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                            formData.events.includes(event.value)
                              ? 'bg-purple-600/20 border border-purple-500'
                              : 'bg-gray-700 border border-gray-600 hover:bg-gray-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={formData.events.includes(event.value)}
                            onChange={() => handleEventToggle(event.value)}
                            className="w-4 h-4 text-purple-600 rounded"
                          />
                          <span className="text-sm text-white">{event.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Secret (Optional) */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Secret Key (optional)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formData.secret}
                        onChange={(e) => setFormData({ ...formData, secret: e.target.value })}
                        placeholder="Leave empty to auto-generate"
                        className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, secret: webhookUtils.generateSecret() })}
                        className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors text-sm"
                      >
                        Generate
                      </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Used to sign webhook payloads for verification
                    </p>
                  </div>

                  {/* Custom Headers */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Custom Headers (optional)
                    </label>
                    <div className="space-y-2">
                      {Object.entries(formData.headers).map(([key, value]) => (
                        <div key={key} className="flex items-center gap-2 bg-gray-700/50 px-3 py-2 rounded-lg">
                          <code className="text-sm text-purple-400">{key}:</code>
                          <code className="text-sm text-gray-300 flex-1">{value}</code>
                          <button
                            type="button"
                            onClick={() => removeHeader(key)}
                            className="text-gray-400 hover:text-red-400 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={headerKey}
                          onChange={(e) => setHeaderKey(e.target.value)}
                          placeholder="Header name"
                          className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                        />
                        <input
                          type="text"
                          value={headerValue}
                          onChange={(e) => setHeaderValue(e.target.value)}
                          placeholder="Header value"
                          className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                        />
                        <button
                          type="button"
                          onClick={addHeader}
                          className="px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-end space-x-3 pt-4">
                    <button
                      onClick={() => setShowCreateForm(false)}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleCreateWebhook}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      Create Webhook
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Webhooks List */}
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400">Loading webhooks...</p>
              </div>
            ) : webhooks.length === 0 ? (
              <div className="text-center py-12 bg-gray-800 rounded-lg">
                <WebhookIcon className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 mb-2">No webhooks configured</p>
                <p className="text-gray-500 text-sm">
                  Create your first webhook to receive real-time notifications
                </p>
              </div>
            ) : (
              webhooks.map((webhook) => {
                const successRate = getSuccessRate(webhook);
                const isExpanded = expandedWebhook === webhook.id;

                return (
                  <div
                    key={webhook.id}
                    className="bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-800/80 transition-colors"
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-2">
                            <h4 className="text-lg font-semibold text-white">{webhook.name}</h4>
                            <span
                              className={`px-2 py-1 text-xs rounded-full ${
                                webhook.enabled
                                  ? 'bg-green-900/30 text-green-400'
                                  : 'bg-gray-700 text-gray-400'
                              }`}
                            >
                              {webhook.enabled ? 'Active' : 'Disabled'}
                            </span>
                            {/* Success Rate Badge */}
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              successRate >= 95 ? 'bg-green-900/30 text-green-400' :
                              successRate >= 80 ? 'bg-yellow-900/30 text-yellow-400' :
                              'bg-red-900/30 text-red-400'
                            }`}>
                              {successRate}% success
                            </span>
                          </div>

                          <p className="text-sm text-gray-400 mb-3 break-all font-mono">{webhook.url}</p>

                          <div className="flex items-center space-x-4 text-sm">
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-400">Events:</span>
                              <span className="text-white font-medium">{webhook.events.length}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <CheckCircle className="w-4 h-4 text-green-400" />
                              <span className="text-green-400">{webhook.success_count || 0}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <XCircle className="w-4 h-4 text-red-400" />
                              <span className="text-red-400">{webhook.failure_count || 0}</span>
                            </div>
                            {webhook.last_triggered_at && (
                              <div className="flex items-center space-x-2 text-gray-500">
                                <Clock className="w-4 h-4" />
                                <span className="text-xs">
                                  Last: {new Date(webhook.last_triggered_at).toLocaleString()}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Secret */}
                          {webhook.secret && (
                            <div className="mt-3 flex items-center space-x-2">
                              <span className="text-sm text-gray-400">Secret:</span>
                              <code className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-300 font-mono">
                                {webhook.secret.substring(0, 20)}...
                              </code>
                              <button
                                onClick={() => handleCopySecret(webhook.secret)}
                                className="text-gray-400 hover:text-white transition-colors"
                              >
                                {copiedSecret === webhook.secret ? (
                                  <Check className="w-4 h-4 text-green-400" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center space-x-2 ml-4">
                          <button
                            onClick={() => handleTestWebhook(webhook.id)}
                            className="p-2 text-blue-400 hover:text-blue-300 hover:bg-blue-900/20 rounded-lg transition-colors"
                            title="Test Webhook"
                          >
                            <Play className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleWebhook(webhook.id)}
                            className={`p-2 rounded-lg transition-colors ${
                              webhook.enabled
                                ? 'text-yellow-400 hover:text-yellow-300 hover:bg-yellow-900/20'
                                : 'text-green-400 hover:text-green-300 hover:bg-green-900/20'
                            }`}
                            title={webhook.enabled ? 'Disable' : 'Enable'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setExpandedWebhook(isExpanded ? null : webhook.id)}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                            title="Details"
                          >
                            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete webhook "${webhook.name}"?`)) {
                                deleteWebhook(webhook.id);
                              }
                            }}
                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Events List */}
                      <div className="mt-3 flex flex-wrap gap-2">
                        {webhook.events.map((event) => (
                          <span
                            key={event}
                            className="px-2 py-1 bg-gray-700 text-gray-300 text-xs rounded"
                          >
                            {event}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Expanded Details */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="border-t border-gray-700"
                        >
                          <div className="p-4 bg-gray-850 space-y-4">
                            {/* Delivery Stats */}
                            <div>
                              <h5 className="text-sm font-medium text-gray-400 mb-2">Delivery Statistics</h5>
                              <div className="grid grid-cols-4 gap-4">
                                <div className="bg-gray-800/50 rounded p-3">
                                  <p className="text-xs text-gray-500">Total Attempts</p>
                                  <p className="text-lg font-semibold text-white">
                                    {(webhook.success_count || 0) + (webhook.failure_count || 0)}
                                  </p>
                                </div>
                                <div className="bg-gray-800/50 rounded p-3">
                                  <p className="text-xs text-gray-500">Successful</p>
                                  <p className="text-lg font-semibold text-green-400">{webhook.success_count || 0}</p>
                                </div>
                                <div className="bg-gray-800/50 rounded p-3">
                                  <p className="text-xs text-gray-500">Failed</p>
                                  <p className="text-lg font-semibold text-red-400">{webhook.failure_count || 0}</p>
                                </div>
                                <div className="bg-gray-800/50 rounded p-3">
                                  <p className="text-xs text-gray-500">Retries</p>
                                  <p className="text-lg font-semibold text-yellow-400">{webhook.retry_count || 0}</p>
                                </div>
                              </div>
                            </div>

                            {/* Success Rate Bar */}
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-gray-400">Success Rate</span>
                                <span className={successRate >= 95 ? 'text-green-400' : successRate >= 80 ? 'text-yellow-400' : 'text-red-400'}>
                                  {successRate}%
                                </span>
                              </div>
                              <div className="w-full h-2 bg-gray-700 rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all ${
                                    successRate >= 95 ? 'bg-green-500' :
                                    successRate >= 80 ? 'bg-yellow-500' :
                                    'bg-red-500'
                                  }`}
                                  style={{ width: `${successRate}%` }}
                                />
                              </div>
                            </div>

                            {/* Custom Headers */}
                            {webhook.headers && Object.keys(webhook.headers).length > 0 && (
                              <div>
                                <h5 className="text-sm font-medium text-gray-400 mb-2">Custom Headers</h5>
                                <div className="space-y-1">
                                  {Object.entries(webhook.headers).map(([key, value]) => (
                                    <div key={key} className="flex items-center text-sm">
                                      <code className="text-purple-400">{key}:</code>
                                      <code className="text-gray-300 ml-2">{value}</code>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Configuration Details */}
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div>
                                <span className="text-gray-500">Created:</span>
                                <span className="text-gray-300 ml-2">
                                  {webhook.created_at ? new Date(webhook.created_at).toLocaleDateString() : 'Unknown'}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-500">Webhook ID:</span>
                                <code className="text-gray-300 ml-2 text-xs">{webhook.id}</code>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default WebhookManager;
