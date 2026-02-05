import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';

const IntegrationSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { integrations } = settings;
  const [newIP, setNewIP] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }; }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true); setSaveError(null); setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateIntegrations(data);
      if (response.success) { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 2000); }
      else { setSaveError(response.error || 'Failed to save'); }
    } catch { setSaveError('Failed to save'); } finally { setSaving(false); }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof integrations, value: any) => {
    updateSettings('integrations', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const addIP = () => {
    // IP validation supporting IPv4 and CIDR notation
    const trimmedIP = newIP.trim();

    // Validate IPv4 format with optional CIDR
    const ipParts = trimmedIP.split('/');
    const ip = ipParts[0];
    const cidr = ipParts[1];

    // Check IP format
    const octets = ip.split('.');
    if (octets.length !== 4) return;

    const validOctets = octets.every(octet => {
      const num = parseInt(octet, 10);
      return !isNaN(num) && num >= 0 && num <= 255 && octet === String(num);
    });

    if (!validOctets) return;

    // Check CIDR if present (must be 0-32)
    if (cidr !== undefined) {
      const cidrNum = parseInt(cidr, 10);
      if (isNaN(cidrNum) || cidrNum < 0 || cidrNum > 32) return;
    }

    // Add if not duplicate
    if (!integrations.allowedIPAddresses.includes(trimmedIP)) {
      handleInputChange('allowedIPAddresses', [...integrations.allowedIPAddresses, trimmedIP]);
      setNewIP('');
    }
  };

  const removeIP = (ip: string) => {
    handleInputChange('allowedIPAddresses', integrations.allowedIPAddresses.filter(i => i !== ip));
  };

  const generateWebhookSecret = () => {
    const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    handleInputChange('webhookSecret', secret);
  };

  const ssoProviders = [
    { value: '', label: 'None' },
    { value: 'google', label: 'Google Workspace', icon: 'Chrome' },
    { value: 'microsoft', label: 'Microsoft Azure AD', icon: 'Monitor' },
    { value: 'okta', label: 'Okta', icon: 'Shield' },
    { value: 'custom', label: 'Custom SAML', icon: 'Key' },
  ];

  const syncOptions = [
    { value: 'realtime', label: 'Real-time' },
    { value: '5min', label: 'Every 5 minutes' },
    { value: '15min', label: 'Every 15 minutes' },
    { value: 'hourly', label: 'Hourly' },
    { value: 'daily', label: 'Daily' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {(saving || saveError || saveSuccess) && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg flex items-center space-x-2 ${saveError ? 'bg-red-500/20 border border-red-500/30' : saveSuccess ? 'bg-green-500/20 border border-green-500/30' : 'bg-blue-500/20 border border-blue-500/30'}`}>
          {saving && <Icon name="Loader" className="w-4 h-4 text-blue-400 animate-spin" />}
          {saveSuccess && <Icon name="CheckCircle" className="w-4 h-4 text-green-400" />}
          {saveError && <Icon name="AlertCircle" className="w-4 h-4 text-red-400" />}
          <span className={`text-sm ${saveError ? 'text-red-300' : saveSuccess ? 'text-green-300' : 'text-blue-300'}`}>
            {saving ? 'Saving...' : saveSuccess ? 'Settings saved' : saveError}
          </span>
        </motion.div>
      )}
      {/* Webhooks */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Webhook" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Webhooks</h3>
        </div>

        <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Icon name="Zap" className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-white font-medium">Enable Webhooks</div>
              <div className="text-gray-400 text-sm">Receive real-time notifications via webhooks</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={integrations.enableWebhooks}
            onChange={(e) => handleInputChange('enableWebhooks', e.target.checked)}
            className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
          />
        </label>

        {integrations.enableWebhooks && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Webhook Secret
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showSecret ? 'text' : 'password'}
                    value={integrations.webhookSecret}
                    onChange={(e) => handleInputChange('webhookSecret', e.target.value)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    placeholder="Your webhook secret"
                  />
                  <button
                    onClick={() => setShowSecret(!showSecret)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    <Icon name={showSecret ? 'EyeOff' : 'Eye'} className="w-4 h-4" />
                  </button>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={generateWebhookSecret}
                  className="px-4 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors whitespace-nowrap"
                >
                  Generate
                </motion.button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Used to verify webhook payloads. Keep this secret!
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
                <div>
                  <div className="text-white font-medium">Retry Failed</div>
                  <div className="text-gray-400 text-sm">Auto-retry failed webhooks</div>
                </div>
                <input
                  type="checkbox"
                  checked={integrations.retryFailedWebhooks}
                  onChange={(e) => handleInputChange('retryFailedWebhooks', e.target.checked)}
                  className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                />
              </label>

              {integrations.retryFailedWebhooks && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Max Retries
                  </label>
                  <input
                    type="number"
                    value={integrations.maxRetries}
                    onChange={(e) => handleInputChange('maxRetries', parseInt(e.target.value) || 0)}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    min="1"
                    max="10"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>

      {/* API Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Code" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">API Settings</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              API Rate Limit (requests/hour)
            </label>
            <input
              type="number"
              value={integrations.apiRateLimit}
              onChange={(e) => handleInputChange('apiRateLimit', parseInt(e.target.value) || 100)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="100"
              max="10000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Sync Frequency
            </label>
            <select
              value={integrations.syncFrequency}
              onChange={(e) => handleInputChange('syncFrequency', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              {syncOptions.map((option) => (
                <option key={option.value} value={option.value} className="bg-gray-800">
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="FileText" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">API Logging</div>
                <div className="text-gray-400 text-sm">Log all API requests</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={integrations.enableAPILogging}
              onChange={(e) => handleInputChange('enableAPILogging', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Key" className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">Enable OAuth</div>
                <div className="text-gray-400 text-sm">OAuth 2.0 authentication</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={integrations.enableOAuth}
              onChange={(e) => handleInputChange('enableOAuth', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>
      </motion.div>

      {/* IP Whitelist */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Shield" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">IP Whitelist</h3>
        </div>

        <p className="text-gray-400 text-sm mb-4">
          Restrict API access to specific IP addresses. Leave empty to allow all IPs.
        </p>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newIP}
            onChange={(e) => setNewIP(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addIP()}
            className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 font-mono"
            placeholder="192.168.1.1 or 10.0.0.0/24"
          />
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={addIP}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Add
          </motion.button>
        </div>

        <div className="flex flex-wrap gap-2">
          {integrations.allowedIPAddresses.map((ip) => (
            <span
              key={ip}
              className="px-3 py-1 bg-gray-700 text-gray-300 rounded-full text-sm font-mono flex items-center gap-2"
            >
              {ip}
              <button
                onClick={() => removeIP(ip)}
                className="hover:text-red-400 transition-colors"
              >
                <Icon name="X" className="w-3 h-3" />
              </button>
            </span>
          ))}
          {integrations.allowedIPAddresses.length === 0 && (
            <span className="text-gray-500 text-sm">All IPs allowed (no whitelist configured)</span>
          )}
        </div>
      </motion.div>

      {/* SSO Configuration */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="LogIn" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Single Sign-On (SSO)</h3>
        </div>

        <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer mb-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Icon name="Users" className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="text-white font-medium">Enable SSO</div>
              <div className="text-gray-400 text-sm">Allow users to sign in with SSO</div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={integrations.enableSSO}
            onChange={(e) => handleInputChange('enableSSO', e.target.checked)}
            className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
          />
        </label>

        {integrations.enableSSO && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              SSO Provider
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ssoProviders.filter(p => p.value).map((provider) => (
                <motion.div
                  key={provider.value}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleInputChange('ssoProvider', provider.value)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all text-center ${
                    integrations.ssoProvider === provider.value
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <Icon name={provider.icon} className={`w-6 h-6 mx-auto mb-2 ${
                    integrations.ssoProvider === provider.value ? 'text-purple-400' : 'text-gray-400'
                  }`} />
                  <div className="text-white text-sm">{provider.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default IntegrationSettings;
