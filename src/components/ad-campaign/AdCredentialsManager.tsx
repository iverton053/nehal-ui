import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import {
  Key,
  Shield,
  ExternalLink,
  Check,
  X,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  Info,
  Link2,
  Save,
  Trash2
} from 'lucide-react';

interface PlatformRequirements {
  name: string;
  oauth_fields: string[];
  platform_fields: string[];
  optional_fields: string[];
  instructions: Record<string, string>;
  docs_url: string;
}

interface PlatformCredentials {
  account_name?: string;
  is_configured: boolean;
  is_custom: boolean;
  client_id: string | null;
  platform_config: Record<string, string | null>;
  is_connected: boolean;
}

const AdCredentialsManager: React.FC = () => {
  const [requirements, setRequirements] = useState<Record<string, PlatformRequirements>>({});
  const [credentials, setCredentials] = useState<Record<string, PlatformCredentials>>({});
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const platforms = [
    { id: 'google_ads', name: 'Google Ads', icon: '🔍', color: 'from-blue-500 to-blue-600' },
    { id: 'facebook_ads', name: 'Facebook Ads', icon: '📘', color: 'from-blue-600 to-blue-700' },
    { id: 'linkedin_ads', name: 'LinkedIn Ads', icon: '💼', color: 'from-blue-700 to-blue-800' },
    { id: 'twitter_ads', name: 'Twitter/X Ads', icon: '🐦', color: 'from-gray-700 to-gray-800' },
    { id: 'pinterest_ads', name: 'Pinterest Ads', icon: '📌', color: 'from-red-400 to-red-500' },
    { id: 'snapchat_ads', name: 'Snapchat Ads', icon: '👻', color: 'from-yellow-400 to-yellow-500' }
  ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const headers = { 'Authorization': `Bearer ${token}` };

      const [reqRes, credRes] = await Promise.all([
        fetch('/api/ad-credentials/requirements', { headers }),
        fetch('/api/ad-credentials', { headers })
      ]);

      if (reqRes.ok) {
        const reqData = await reqRes.json();
        setRequirements(reqData.data);
      }

      if (credRes.ok) {
        const credData = await credRes.json();
        setCredentials(credData.data);
      }
    } catch (error) {
      console.error('Failed to fetch credentials data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlatformSelect = (platformId: string) => {
    setSelectedPlatform(platformId);
    setFormData({});
    setErrors([]);
    setSuccessMessage(null);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleSecretVisibility = (field: string) => {
    setShowSecrets(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const validateForm = (): boolean => {
    if (!selectedPlatform || !requirements[selectedPlatform]) return false;

    const req = requirements[selectedPlatform];
    const newErrors: string[] = [];

    // Check required OAuth fields
    if (!formData.client_id) {
      newErrors.push('Client ID is required');
    }
    if (!formData.client_secret) {
      newErrors.push('Client Secret is required');
    }

    // Check required platform fields
    for (const field of req.platform_fields) {
      if (!formData[field]) {
        newErrors.push(`${field.replace(/_/g, ' ')} is required`);
      }
    }

    setErrors(newErrors);
    return newErrors.length === 0;
  };

  const handleSaveCredentials = async () => {
    if (!selectedPlatform || !validateForm()) return;

    setSaving(true);
    setErrors([]);
    setSuccessMessage(null);

    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ad-credentials/${selectedPlatform}`, {
        method: credentials[selectedPlatform]?.is_configured ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(data.message);
        setFormData({});
        await fetchData();
      } else {
        setErrors([data.error || 'Failed to save credentials']);
      }
    } catch (error) {
      setErrors(['Network error. Please try again.']);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCredentials = async () => {
    if (!selectedPlatform) return;

    if (!confirm('Are you sure you want to delete these credentials? This will disconnect your account.')) {
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ad-credentials/${selectedPlatform}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setSuccessMessage('Credentials deleted successfully');
        setSelectedPlatform(null);
        await fetchData();
      }
    } catch (error) {
      setErrors(['Failed to delete credentials']);
    }
  };

  const handleConnect = async () => {
    if (!selectedPlatform) return;

    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ad-oauth/${selectedPlatform}/authorize`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (response.ok && data.data?.authUrl) {
        window.location.href = data.data.authUrl;
      } else {
        setErrors([data.error || 'Failed to start OAuth flow']);
      }
    } catch (error) {
      setErrors(['Failed to connect. Please try again.']);
    }
  };

  const getStatusBadge = (platformId: string) => {
    const cred = credentials[platformId];
    if (!cred) return null;

    if (cred.is_connected) {
      return (
        <span className="flex items-center gap-1 text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded-full">
          <Check className="w-3 h-3" />
          Connected
        </span>
      );
    }

    if (cred.is_configured) {
      return (
        <span className="flex items-center gap-1 text-xs bg-yellow-500/20 text-yellow-400 px-2 py-1 rounded-full">
          <AlertTriangle className="w-3 h-3" />
          Pending
        </span>
      );
    }

    return (
      <span className="flex items-center gap-1 text-xs bg-gray-500/20 text-gray-400 px-2 py-1 rounded-full">
        <X className="w-3 h-3" />
        Not Configured
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Key className="w-5 h-5 text-purple-400" />
            Ad Platform Credentials
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Configure your own OAuth app credentials for each ad platform
          </p>
        </div>
        <button
          onClick={fetchData}
          className="p-2 text-gray-400 hover:text-white transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Platform List */}
        <div className="space-y-3">
          {platforms.map(platform => (
            <motion.button
              key={platform.id}
              onClick={() => handlePlatformSelect(platform.id)}
              className={`w-full p-4 rounded-xl border transition-all text-left ${
                selectedPlatform === platform.id
                  ? 'border-purple-500 bg-purple-500/10'
                  : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
              }`}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${platform.color} flex items-center justify-center text-xl`}>
                    {platform.icon}
                  </div>
                  <div>
                    <h3 className="font-medium text-white">{platform.name}</h3>
                    {credentials[platform.id]?.account_name && (
                      <p className="text-xs text-gray-400">{credentials[platform.id].account_name}</p>
                    )}
                  </div>
                </div>
                {getStatusBadge(platform.id)}
              </div>
            </motion.button>
          ))}
        </div>

        {/* Configuration Panel */}
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {selectedPlatform ? (
              <motion.div
                key={selectedPlatform}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-gray-800/50 rounded-xl border border-gray-700 p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-medium text-white">
                    {requirements[selectedPlatform]?.name} Configuration
                  </h3>
                  <a
                    href={requirements[selectedPlatform]?.docs_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Documentation
                  </a>
                </div>

                {/* Status & Actions */}
                <div className="mb-6 p-4 bg-gray-900/50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Shield className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-sm text-white">
                          {credentials[selectedPlatform]?.is_connected
                            ? 'Account Connected'
                            : credentials[selectedPlatform]?.is_configured
                            ? 'Credentials Saved - Ready to Connect'
                            : 'No Credentials Configured'}
                        </p>
                        {credentials[selectedPlatform]?.client_id && (
                          <p className="text-xs text-gray-400">
                            Client ID: {credentials[selectedPlatform].client_id}
                          </p>
                        )}
                      </div>
                    </div>
                    {credentials[selectedPlatform]?.is_configured && !credentials[selectedPlatform]?.is_connected && (
                      <button
                        onClick={handleConnect}
                        className="flex items-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg transition-colors"
                      >
                        <Link2 className="w-4 h-4" />
                        Connect Account
                      </button>
                    )}
                  </div>
                </div>

                {/* Success Message */}
                {successMessage && (
                  <div className="mb-4 p-3 bg-green-500/20 border border-green-500/50 rounded-lg flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-green-400">{successMessage}</span>
                  </div>
                )}

                {/* Errors */}
                {errors.length > 0 && (
                  <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg">
                    <ul className="text-sm text-red-400 space-y-1">
                      {errors.map((error, i) => (
                        <li key={i} className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4" />
                          {error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Form Fields */}
                <div className="space-y-4">
                  {/* OAuth Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Client ID *
                      </label>
                      <input
                        type="text"
                        value={formData.client_id || ''}
                        onChange={(e) => handleInputChange('client_id', e.target.value)}
                        placeholder={requirements[selectedPlatform]?.instructions.client_id}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {requirements[selectedPlatform]?.instructions.client_id}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        Client Secret *
                      </label>
                      <div className="relative">
                        <input
                          type={showSecrets.client_secret ? 'text' : 'password'}
                          value={formData.client_secret || ''}
                          onChange={(e) => handleInputChange('client_secret', e.target.value)}
                          placeholder="Enter client secret"
                          className="w-full px-3 py-2 pr-10 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => toggleSecretVisibility('client_secret')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                        >
                          {showSecrets.client_secret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Platform-Specific Fields */}
                  {requirements[selectedPlatform]?.platform_fields.map(field => (
                    <div key={field}>
                      <label className="block text-sm font-medium text-gray-300 mb-1">
                        {field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} *
                      </label>
                      <input
                        type={field.includes('token') ? 'password' : 'text'}
                        value={formData[field] || ''}
                        onChange={(e) => handleInputChange(field, e.target.value)}
                        placeholder={requirements[selectedPlatform]?.instructions[field]}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {requirements[selectedPlatform]?.instructions[field]}
                      </p>
                    </div>
                  ))}

                  {/* Optional Fields */}
                  {requirements[selectedPlatform]?.optional_fields.length > 0 && (
                    <div className="border-t border-gray-700 pt-4 mt-4">
                      <h4 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        Optional Fields
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {requirements[selectedPlatform]?.optional_fields.map(field => (
                          <div key={field}>
                            <label className="block text-sm font-medium text-gray-300 mb-1">
                              {field.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
                            </label>
                            <input
                              type="text"
                              value={formData[field] || ''}
                              onChange={(e) => handleInputChange(field, e.target.value)}
                              className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-700">
                  <button
                    onClick={handleDeleteCredentials}
                    disabled={!credentials[selectedPlatform]?.is_configured}
                    className="flex items-center gap-2 px-4 py-2 text-red-400 hover:text-red-300 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Credentials
                  </button>

                  <button
                    onClick={handleSaveCredentials}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-purple-500/50 text-white rounded-lg transition-colors"
                  >
                    {saving ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Save className="w-4 h-4" />
                    )}
                    {credentials[selectedPlatform]?.is_configured ? 'Update Credentials' : 'Save Credentials'}
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-gray-800/50 rounded-xl border border-gray-700 p-12 text-center"
              >
                <Key className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-400 mb-2">
                  Select a Platform
                </h3>
                <p className="text-sm text-gray-500">
                  Choose an ad platform from the list to configure your OAuth credentials
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-medium text-blue-400 mb-1">White-Label OAuth Setup</h4>
            <p className="text-sm text-gray-400">
              By providing your own OAuth app credentials, all ad platform integrations will use your brand identity.
              Users will see your app name when authorizing access instead of a third-party app.
              Each platform requires you to create a developer app and configure OAuth settings.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdCredentialsManager;
