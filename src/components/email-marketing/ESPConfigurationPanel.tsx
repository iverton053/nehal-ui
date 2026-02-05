import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, Mail, Key, Server, Shield, CheckCircle, AlertCircle,
  Zap, Globe, Database, Link, Eye, EyeOff, Save, TestTube, Plus, X,
  RefreshCw, Loader2
} from 'lucide-react';
import { emailMarketingService } from '../../services/emailMarketingService';
import { getAuthToken } from '../../utils/authStorage';

interface ESPProvider {
  id: string;
  name: string;
  logo: string;
  status: 'connected' | 'disconnected' | 'error';
  description: string;
  features: string[];
  credentials?: {
    apiKey?: string;
    domain?: string;
    region?: string;
    webhookUrl?: string;
  };
  limits: {
    dailyLimit: number;
    monthlyLimit: number;
    currentUsage: number;
  };
  is_active?: boolean;
  is_primary?: boolean;
  rate_limit_per_second?: number;
  rate_limit_per_hour?: number;
  testStatus?: 'pending' | 'success' | 'failed';
}

interface WebhookConfig {
  id: string;
  name: string;
  url: string;
  events: string[];
  status: 'active' | 'inactive';
  secret?: string;
  lastTriggered?: string;
}

// Default provider templates for display
const providerTemplates: Record<string, Partial<ESPProvider>> = {
  resend: {
    name: 'Resend',
    logo: '📨',
    description: 'Modern email API for developers',
    features: ['Transactional Email', 'Email API', 'React Email', 'Analytics'],
  },
  sendgrid: {
    name: 'SendGrid',
    logo: '📧',
    description: 'Cloud-based email delivery service',
    features: ['Transactional Email', 'Marketing Campaigns', 'Email API', 'Analytics'],
  },
};

const ESPConfigurationPanel: React.FC = () => {
  const [providers, setProviders] = useState<ESPProvider[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ESPProvider | null>(null);
  const [showCredentials, setShowCredentials] = useState<{ [key: string]: boolean }>({});
  const [showWebhookForm, setShowWebhookForm] = useState(false);
  const [isTestingProvider, setIsTestingProvider] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'providers' | 'webhooks' | 'settings'>('providers');

  // Form state for new provider
  const [newProviderForm, setNewProviderForm] = useState({
    apiKey: '',
    domain: '',
    region: 'us1',
  });

  // Global settings state
  const [globalSettings, setGlobalSettings] = useState({
    defaultSenderName: '',
    defaultReplyToEmail: '',
    trackOpens: true,
    trackClicks: true,
    trackUnsubscribes: true,
  });
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const availableEvents = [
    'email.sent', 'email.delivered', 'email.opened', 'email.clicked',
    'email.bounced', 'email.complained', 'subscriber.added', 'subscriber.unsubscribed',
    'campaign.sent', 'automation.triggered', 'list.updated'
  ];

  // Fetch providers from API
  const fetchProviders = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await emailMarketingService.getESPConfiguration();

      if (response.success && response.data) {
        // Transform API data to component format
        const transformedProviders: ESPProvider[] = response.data.map((esp: any) => ({
          id: esp.id || esp.name,
          name: providerTemplates[esp.name]?.name || esp.name,
          logo: providerTemplates[esp.name]?.logo || '📧',
          status: esp.is_active ? 'connected' : 'disconnected',
          description: providerTemplates[esp.name]?.description || 'Email service provider',
          features: providerTemplates[esp.name]?.features || [],
          is_active: esp.is_active,
          is_primary: esp.is_primary,
          rate_limit_per_second: esp.rate_limit_per_second,
          rate_limit_per_hour: esp.rate_limit_per_hour,
          limits: {
            dailyLimit: (esp.rate_limit_per_hour || 100) * 24,
            monthlyLimit: (esp.rate_limit_per_hour || 100) * 24 * 30,
            currentUsage: esp.current_usage || 0,
          },
        }));
        setProviders(transformedProviders);
      } else {
        // No providers configured yet - show default templates
        const defaultProviders: ESPProvider[] = Object.entries(providerTemplates).map(([id, template]) => ({
          id,
          name: template.name || id,
          logo: template.logo || '📧',
          status: 'disconnected',
          description: template.description || '',
          features: template.features || [],
          limits: { dailyLimit: 0, monthlyLimit: 0, currentUsage: 0 },
        }));
        setProviders(defaultProviders);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load providers');
      // Show default templates on error
      const defaultProviders: ESPProvider[] = Object.entries(providerTemplates).map(([id, template]) => ({
        id,
        name: template.name || id,
        logo: template.logo || '📧',
        status: 'disconnected',
        description: template.description || '',
        features: template.features || [],
        limits: { dailyLimit: 0, monthlyLimit: 0, currentUsage: 0 },
      }));
      setProviders(defaultProviders);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch webhooks from API
  const fetchWebhooks = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/email-marketing/webhooks', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.webhooks) {
          setWebhooks(data.webhooks);
        }
      }
    } catch (err) {
      console.error('Failed to fetch webhooks:', err);
    }
  };

  useEffect(() => {
    fetchProviders();
    fetchWebhooks();
    fetchGlobalSettings();
  }, []);

  // Fetch global email settings
  const fetchGlobalSettings = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/email-marketing/settings', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.settings) {
          setGlobalSettings({
            defaultSenderName: data.settings.defaultSenderName || '',
            defaultReplyToEmail: data.settings.defaultReplyToEmail || '',
            trackOpens: data.settings.trackOpens ?? true,
            trackClicks: data.settings.trackClicks ?? true,
            trackUnsubscribes: data.settings.trackUnsubscribes ?? true,
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch global settings:', err);
    }
  };

  // Save global email settings
  const saveGlobalSettings = async () => {
    setSettingsLoading(true);
    setSettingsSaved(false);
    try {
      const token = getAuthToken();
      const response = await fetch('/api/email-marketing/settings', {
        method: 'PUT',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(globalSettings),
      });

      if (response.ok) {
        setSettingsSaved(true);
        setTimeout(() => setSettingsSaved(false), 3000);
      } else {
        const error = await response.json();
        setError(error.message || 'Failed to save settings');
      }
    } catch (err) {
      setError('Failed to save settings');
    } finally {
      setSettingsLoading(false);
    }
  };

  const toggleCredentialVisibility = (providerId: string) => {
    setShowCredentials(prev => ({
      ...prev,
      [providerId]: !prev[providerId]
    }));
  };

  const testProvider = async (providerId: string) => {
    setIsTestingProvider(providerId);
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/email-marketing/providers/${providerId}/test`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();

      setProviders(prev => prev.map(provider =>
        provider.id === providerId
          ? { ...provider, testStatus: result.success ? 'success' : 'failed' }
          : provider
      ));
    } catch (err) {
      setProviders(prev => prev.map(provider =>
        provider.id === providerId
          ? { ...provider, testStatus: 'failed' }
          : provider
      ));
    } finally {
      setIsTestingProvider(null);
    }
  };

  const connectProvider = async (providerId: string) => {
    setIsSaving(true);
    try {
      const token = getAuthToken();
      const response = await fetch('/api/email-marketing/providers', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: providerId,
          apiKey: newProviderForm.apiKey,
          domain: newProviderForm.domain,
          region: newProviderForm.region,
          is_active: true,
        }),
      });

      if (response.ok) {
        await fetchProviders();
        setSelectedProvider(null);
        setNewProviderForm({ apiKey: '', domain: '', region: 'us1' });
      } else {
        const error = await response.json();
        setError(error.message || 'Failed to connect provider');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect provider');
    } finally {
      setIsSaving(false);
    }
  };

  const disconnectProvider = async (providerId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/email-marketing/providers/${providerId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        await fetchProviders();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect provider');
    }
  };

  const toggleWebhookStatus = async (webhookId: string) => {
    const webhook = webhooks.find(w => w.id === webhookId);
    if (!webhook) return;

    try {
      const token = getAuthToken();
      await fetch(`/api/email-marketing/webhooks/${webhookId}`, {
        method: 'PUT',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: webhook.status === 'active' ? 'inactive' : 'active',
        }),
      });

      setWebhooks(prev => prev.map(w =>
        w.id === webhookId
          ? { ...w, status: w.status === 'active' ? 'inactive' : 'active' }
          : w
      ));
    } catch (err) {
      console.error('Failed to toggle webhook:', err);
    }
  };

  const deleteWebhook = async (webhookId: string) => {
    try {
      const token = getAuthToken();
      await fetch(`/api/email-marketing/webhooks/${webhookId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      setWebhooks(prev => prev.filter(w => w.id !== webhookId));
    } catch (err) {
      console.error('Failed to delete webhook:', err);
    }
  };

  const renderProviderCard = (provider: ESPProvider) => (
    <motion.div
      key={provider.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-4">
          <div className="text-3xl">{provider.logo}</div>
          <div>
            <h3 className="text-lg font-semibold text-white">{provider.name}</h3>
            <p className="text-sm text-gray-400">{provider.description}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <div className={`flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium ${
            provider.status === 'connected' ? 'bg-green-900 text-green-300' :
            provider.status === 'error' ? 'bg-red-900 text-red-300' :
            'bg-gray-900 text-gray-300'
          }`}>
            {provider.status === 'connected' ? <CheckCircle className="w-3 h-3" /> :
             provider.status === 'error' ? <AlertCircle className="w-3 h-3" /> :
             <Server className="w-3 h-3" />}
            <span className="capitalize">{provider.status}</span>
          </div>
          {provider.is_primary && (
            <span className="px-2 py-1 bg-blue-900 text-blue-300 rounded-full text-xs">Primary</span>
          )}
        </div>
      </div>

      {provider.status === 'connected' && (
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="bg-gray-900 rounded-lg p-3">
            <div className="text-sm text-gray-400 mb-1">Rate Limit</div>
            <div className="text-white font-medium">
              {provider.rate_limit_per_second || 10}/sec, {provider.rate_limit_per_hour || 1000}/hr
            </div>
          </div>

          <div className="bg-gray-900 rounded-lg p-3">
            <div className="text-sm text-gray-400 mb-1">Daily Capacity</div>
            <div className="text-white font-medium">{provider.limits.dailyLimit.toLocaleString()}</div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4">
        {provider.features.map((feature, index) => (
          <span key={index} className="px-2 py-1 bg-gray-700 rounded-full text-xs text-gray-300">
            {feature}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between space-x-2">
        <div className="flex space-x-2">
          {provider.status === 'connected' ? (
            <>
              <button
                onClick={() => testProvider(provider.id)}
                disabled={isTestingProvider === provider.id}
                className="px-3 py-2 bg-green-900 hover:bg-green-800 text-green-300 rounded-lg text-sm flex items-center space-x-1 transition-colors disabled:opacity-50"
              >
                {isTestingProvider === provider.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <TestTube className="w-4 h-4" />
                )}
                <span>{isTestingProvider === provider.id ? 'Testing...' : 'Test'}</span>
              </button>
              <button
                onClick={() => disconnectProvider(provider.id)}
                className="px-3 py-2 bg-red-900 hover:bg-red-800 text-red-300 rounded-lg text-sm transition-colors"
              >
                Disconnect
              </button>
            </>
          ) : (
            <button
              onClick={() => setSelectedProvider(provider)}
              className="px-3 py-2 bg-blue-900 hover:bg-blue-800 text-blue-300 rounded-lg text-sm transition-colors"
            >
              Configure
            </button>
          )}
        </div>

        <button
          onClick={() => setSelectedProvider(provider)}
          className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {provider.testStatus && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className={`mt-4 p-3 rounded-lg border ${
            provider.testStatus === 'success'
              ? 'bg-green-900/20 border-green-700 text-green-300'
              : 'bg-red-900/20 border-red-700 text-red-300'
          }`}
        >
          <div className="flex items-center space-x-2">
            {provider.testStatus === 'success' ?
              <CheckCircle className="w-4 h-4" /> :
              <AlertCircle className="w-4 h-4" />
            }
            <span className="text-sm font-medium">
              {provider.testStatus === 'success' ? 'Connection test successful' : 'Connection test failed'}
            </span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );

  const renderWebhookCard = (webhook: WebhookConfig) => (
    <motion.div
      key={webhook.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-6 border border-gray-700"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-white">{webhook.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              webhook.status === 'active' ? 'bg-green-900 text-green-300' : 'bg-gray-900 text-gray-300'
            }`}>
              {webhook.status}
            </span>
          </div>
          <p className="text-sm text-gray-400 mb-3 font-mono">{webhook.url}</p>
          {webhook.lastTriggered && (
            <p className="text-xs text-gray-500">Last triggered: {webhook.lastTriggered}</p>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => toggleWebhookStatus(webhook.id)}
            className={`px-3 py-2 rounded-lg text-sm transition-colors ${
              webhook.status === 'active'
                ? 'bg-red-900 hover:bg-red-800 text-red-300'
                : 'bg-green-900 hover:bg-green-800 text-green-300'
            }`}
          >
            {webhook.status === 'active' ? 'Deactivate' : 'Activate'}
          </button>
          <button
            onClick={() => deleteWebhook(webhook.id)}
            className="p-2 bg-red-900 hover:bg-red-800 text-red-300 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="border-t border-gray-700 pt-4">
        <div className="flex flex-wrap gap-2">
          {webhook.events.map((event, index) => (
            <span key={index} className="px-2 py-1 bg-gray-700 rounded-full text-xs text-gray-300">
              {event}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="ml-3 text-gray-400">Loading ESP configuration...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">ESP Configuration</h2>
          <p className="text-gray-400 mt-2">Manage email service providers and integrations</p>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={() => { fetchProviders(); fetchWebhooks(); }}
            className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-400 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <div className="flex bg-gray-800 rounded-lg p-1">
            {[
              { key: 'providers', label: 'Providers', icon: Server },
              { key: 'webhooks', label: 'Webhooks', icon: Link },
              { key: 'settings', label: 'Settings', icon: Settings }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedTab(tab.key as any)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center space-x-2 ${
                  selectedTab === tab.key
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {selectedTab === 'webhooks' && (
            <button
              onClick={() => setShowWebhookForm(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center space-x-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Webhook</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <span className="text-red-300">{error}</span>
          <button onClick={() => setError(null)} className="ml-auto text-red-400 hover:text-red-300">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-6"
        >
          {selectedTab === 'providers' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {providers.map(renderProviderCard)}
            </div>
          )}

          {selectedTab === 'webhooks' && (
            <div className="space-y-4">
              {webhooks.length === 0 ? (
                <div className="text-center py-12 bg-gray-800 rounded-xl">
                  <Link className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-white mb-2">No webhooks configured</h3>
                  <p className="text-gray-400 mb-4">Add a webhook to receive email events</p>
                  <button
                    onClick={() => setShowWebhookForm(true)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg"
                  >
                    Add First Webhook
                  </button>
                </div>
              ) : (
                webhooks.map(renderWebhookCard)
              )}
            </div>
          )}

          {selectedTab === 'settings' && (
            <div className="bg-gray-800 rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-6">Global Settings</h3>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Default Sender Name
                    </label>
                    <input
                      type="text"
                      value={globalSettings.defaultSenderName}
                      onChange={(e) => setGlobalSettings(prev => ({ ...prev, defaultSenderName: e.target.value }))}
                      placeholder="Your Company"
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Default Reply-To Email
                    </label>
                    <input
                      type="email"
                      value={globalSettings.defaultReplyToEmail}
                      onChange={(e) => setGlobalSettings(prev => ({ ...prev, defaultReplyToEmail: e.target.value }))}
                      placeholder="noreply@yourcompany.com"
                      className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-gray-700 pt-6">
                  <h4 className="text-md font-medium text-white mb-4">Email Tracking</h4>
                  <div className="space-y-4">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={globalSettings.trackOpens}
                        onChange={(e) => setGlobalSettings(prev => ({ ...prev, trackOpens: e.target.checked }))}
                        className="mr-3 rounded"
                      />
                      <span className="text-gray-300">Track email opens</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={globalSettings.trackClicks}
                        onChange={(e) => setGlobalSettings(prev => ({ ...prev, trackClicks: e.target.checked }))}
                        className="mr-3 rounded"
                      />
                      <span className="text-gray-300">Track link clicks</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={globalSettings.trackUnsubscribes}
                        onChange={(e) => setGlobalSettings(prev => ({ ...prev, trackUnsubscribes: e.target.checked }))}
                        className="mr-3 rounded"
                      />
                      <span className="text-gray-300">Enable unsubscribe tracking</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-700">
                  {settingsSaved && (
                    <span className="text-green-400 text-sm flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Settings saved!
                    </span>
                  )}
                  <button
                    onClick={saveGlobalSettings}
                    disabled={settingsLoading}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 text-white rounded-lg flex items-center space-x-2 transition-colors"
                  >
                    {settingsLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    <span>{settingsLoading ? 'Saving...' : 'Save Settings'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {selectedProvider && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedProvider(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 rounded-2xl p-8 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-white">Configure {selectedProvider.name}</h2>
                <button
                  onClick={() => setSelectedProvider(null)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    API Key
                  </label>
                  <div className="relative">
                    <input
                      type={showCredentials[selectedProvider.id] ? 'text' : 'password'}
                      placeholder="Enter API key..."
                      value={newProviderForm.apiKey}
                      onChange={(e) => setNewProviderForm(prev => ({ ...prev, apiKey: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white pr-12 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => toggleCredentialVisibility(selectedProvider.id)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-300"
                    >
                      {showCredentials[selectedProvider.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {(selectedProvider.id === 'sendgrid' || selectedProvider.id === 'resend') && (
                  <div className="p-4 bg-blue-900/20 border border-blue-700 rounded-lg">
                    <p className="text-sm text-blue-300">
                      Get your API key from the {selectedProvider.name} dashboard.
                    </p>
                  </div>
                )}

                <div className="flex justify-end space-x-4 pt-6">
                  <button
                    onClick={() => setSelectedProvider(null)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => connectProvider(selectedProvider.id)}
                    disabled={!newProviderForm.apiKey || isSaving}
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center space-x-2"
                  >
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{isSaving ? 'Connecting...' : 'Connect'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ESPConfigurationPanel;
