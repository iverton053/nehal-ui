import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import {
  Shield,
  Key,
  Globe,
  Copy,
  Check,
  AlertTriangle,
  RefreshCw,
  Download,
  Upload,
  Eye,
  EyeOff,
  Save,
  TestTube,
  ExternalLink,
  Trash2,
  Plus,
  CheckCircle,
  X,
  AlertCircle
} from 'lucide-react';
import { API_BASE_URL, PORTAL_BASE_DOMAIN } from '../../config/api';
import { getAuthToken } from '../../utils/authStorage';

interface SSOProvider {
  id: string;
  name: string;
  type: 'saml' | 'oauth' | 'oidc';
  enabled: boolean;
  config: Record<string, any>;
  metadata?: string;
  created_at: string;
  last_used?: string;
}

interface ValidationResult {
  overall: 'pass' | 'fail' | 'warning';
  checks: Array<{
    name: string;
    status: 'pass' | 'fail' | 'warning';
    message: string;
    details?: any;
  }>;
}

interface SSOConfigurationProps {
  portalId: string;
  onClose: () => void;
}

const SSO_PROVIDER_TEMPLATES = {
  azure_ad: {
    name: 'Microsoft Azure AD',
    type: 'saml' as const,
    config: {
      entity_id: '',
      sso_url: '',
      slo_url: '',
      certificate: '',
      attribute_mapping: {
        email: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
        first_name: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname',
        last_name: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname',
        display_name: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'
      }
    }
  },
  google_workspace: {
    name: 'Google Workspace',
    type: 'oauth' as const,
    config: {
      client_id: '',
      client_secret: '',
      domain: '',
      scope: 'openid email profile'
    }
  },
  okta: {
    name: 'Okta',
    type: 'saml' as const,
    config: {
      entity_id: '',
      sso_url: '',
      certificate: '',
      attribute_mapping: {
        email: 'email',
        first_name: 'firstName',
        last_name: 'lastName',
        display_name: 'displayName'
      }
    }
  },
  generic_saml: {
    name: 'Generic SAML 2.0',
    type: 'saml' as const,
    config: {
      entity_id: '',
      sso_url: '',
      slo_url: '',
      certificate: '',
      attribute_mapping: {
        email: 'email',
        first_name: 'firstName',
        last_name: 'lastName'
      }
    }
  }
};

export const SSOConfiguration: React.FC<SSOConfigurationProps> = ({ portalId, onClose }) => {
  const [providers, setProviders] = useState<SSOProvider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<SSOProvider | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useTabState<'providers' | 'settings' | 'metadata'>('sso-configuration-tab', 'providers');
  const [showSecrets, setShowSecrets] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'saml' as 'saml' | 'oauth' | 'oidc',
    enabled: true,
    config: {} as Record<string, any>
  });

  // Clear messages after timeout
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  useEffect(() => {
    loadSSOProviders();
  }, [portalId]);

  const loadSSOProviders = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/sso-providers/${portalId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          setProviders([]);
          return;
        }
        throw new Error('Failed to load SSO providers');
      }

      const data = await response.json();
      const transformedProviders: SSOProvider[] = (data.providers || data.data || []).map((p: any) => ({
        id: p._id || p.id,
        name: p.name,
        type: p.type,
        enabled: p.enabled,
        config: p.config || {},
        metadata: p.metadata,
        created_at: p.created_at || p.createdAt,
        last_used: p.last_used || p.lastUsed
      }));

      setProviders(transformedProviders);
    } catch (err) {
      console.error('Error loading SSO providers:', err);
      setError('Failed to load SSO providers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setError(null);
      setSaving(true);

      if (!formData.name.trim()) {
        setError('Provider name is required');
        return;
      }

      if (formData.type === 'saml') {
        if (!formData.config.entity_id || !formData.config.sso_url) {
          setError('Entity ID and SSO URL are required for SAML');
          return;
        }
      } else if (formData.type === 'oauth' || formData.type === 'oidc') {
        if (!formData.config.client_id || !formData.config.client_secret) {
          setError('Client ID and Client Secret are required for OAuth/OIDC');
          return;
        }
      }

      const token = getAuthToken();
      const providerData = {
        name: formData.name,
        type: formData.type,
        enabled: formData.enabled,
        config: formData.config
      };

      const method = selectedProvider ? 'PUT' : 'POST';
      const endpoint = selectedProvider
        ? `${API_BASE_URL}/sso-providers/${portalId}/${selectedProvider.id}`
        : `${API_BASE_URL}/sso-providers/${portalId}`;

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify(providerData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to save SSO provider' }));
        throw new Error(errorData.error || 'Failed to save SSO provider');
      }

      const data = await response.json();
      const savedProvider: SSOProvider = {
        id: data.provider?._id || data.provider?.id || data._id || data.id,
        name: data.provider?.name || formData.name,
        type: data.provider?.type || formData.type,
        enabled: data.provider?.enabled ?? formData.enabled,
        config: data.provider?.config || formData.config,
        created_at: data.provider?.created_at || new Date().toISOString(),
        last_used: data.provider?.last_used
      };

      if (selectedProvider) {
        setProviders(prev => prev.map(p => p.id === selectedProvider.id ? savedProvider : p));
      } else {
        setProviders(prev => [...prev, savedProvider]);
      }

      setIsEditing(false);
      setSelectedProvider(savedProvider);
      resetForm();
      setSuccess('SSO provider saved successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save SSO provider');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (providerId: string) => {
    if (!window.confirm('Are you sure you want to delete this SSO provider? Users will no longer be able to sign in with this provider.')) return;

    try {
      setError(null);
      const token = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/sso-providers/${portalId}/${providerId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete SSO provider');
      }

      setProviders(prev => prev.filter(p => p.id !== providerId));
      if (selectedProvider?.id === providerId) {
        setSelectedProvider(null);
      }
      setSuccess('SSO provider deleted successfully');
    } catch (err) {
      setError('Failed to delete SSO provider');
      console.error(err);
    }
  };

  const toggleProvider = async (providerId: string) => {
    try {
      setError(null);
      const token = getAuthToken();
      const provider = providers.find(p => p.id === providerId);
      if (!provider) return;

      const response = await fetch(`${API_BASE_URL}/sso-providers/${portalId}/${providerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          ...provider,
          enabled: !provider.enabled
        })
      });

      if (!response.ok) {
        throw new Error('Failed to toggle SSO provider');
      }

      setProviders(prev => prev.map(p =>
        p.id === providerId ? { ...p, enabled: !p.enabled } : p
      ));

      if (selectedProvider?.id === providerId) {
        setSelectedProvider(prev => prev ? { ...prev, enabled: !prev.enabled } : null);
      }

      setSuccess(`SSO provider ${provider.enabled ? 'disabled' : 'enabled'} successfully`);
    } catch (err) {
      setError('Failed to toggle SSO provider');
      console.error(err);
    }
  };

  const testSSOConnection = async (provider: SSOProvider) => {
    try {
      setTesting(true);
      setError(null);
      setValidationResult(null);

      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/sso-providers/${portalId}/${provider.id}/test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      const data = await response.json();

      if (data.validation) {
        setValidationResult(data.validation);
      }

      if (data.success) {
        setSuccess(data.message || 'SSO connection test passed');
      } else {
        setError(data.message || 'SSO test failed');
      }
    } catch (err) {
      setError(`SSO test failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setTesting(false);
    }
  };

  const generateMetadata = (provider: SSOProvider) => {
    const baseUrl = `https://portal.${portalId}.${PORTAL_BASE_DOMAIN}`;

    if (provider.type === 'saml') {
      return `<?xml version="1.0"?>
<EntityDescriptor xmlns="urn:oasis:names:tc:SAML:2.0:metadata"
                  entityID="${baseUrl}/sso/saml/metadata">
  <SPSSODescriptor AuthnRequestsSigned="true" WantAssertionsSigned="true"
                   protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">
    <KeyDescriptor use="signing">
      <KeyInfo xmlns="http://www.w3.org/2000/09/xmldsig#">
        <X509Data>
          <X509Certificate><!-- SP Certificate --></X509Certificate>
        </X509Data>
      </KeyInfo>
    </KeyDescriptor>
    <SingleLogoutService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect"
                        Location="${baseUrl}/sso/saml/sls"/>
    <AssertionConsumerService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-POST"
                             Location="${baseUrl}/sso/saml/acs" index="1"/>
  </SPSSODescriptor>
</EntityDescriptor>`;
    }

    return JSON.stringify({
      issuer: baseUrl,
      authorization_endpoint: `${baseUrl}/sso/oauth/authorize`,
      token_endpoint: `${baseUrl}/sso/oauth/token`,
      userinfo_endpoint: `${baseUrl}/sso/oauth/userinfo`,
      jwks_uri: `${baseUrl}/sso/oauth/jwks`
    }, null, 2);
  };

  const copyToClipboard = async (text: string, key?: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key || 'text');
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const toggleSecretVisibility = (key: string) => {
    const newShowSecrets = new Set(showSecrets);
    if (newShowSecrets.has(key)) {
      newShowSecrets.delete(key);
    } else {
      newShowSecrets.add(key);
    }
    setShowSecrets(newShowSecrets);
  };

  const loadTemplate = (templateKey: keyof typeof SSO_PROVIDER_TEMPLATES) => {
    const template = SSO_PROVIDER_TEMPLATES[templateKey];
    setFormData({
      name: template.name,
      type: template.type,
      enabled: true,
      config: { ...template.config }
    });
    setIsEditing(true);
    setSelectedProvider(null);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'saml',
      enabled: true,
      config: {}
    });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gray-900 rounded-xl p-8 border border-gray-700"
        >
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-purple-500 mx-auto"></div>
          <p className="mt-4 text-gray-300">Loading SSO configuration...</p>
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
              <h2 className="text-xl font-bold text-white">Single Sign-On Configuration</h2>
              <p className="text-white/80 text-sm">Configure SSO providers for enterprise authentication</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors p-2 hover:bg-white/10 rounded-lg"
          >
            <X className="h-6 w-6" />
          </button>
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
              <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Validation Results */}
        <AnimatePresence>
          {validationResult && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mx-6 mt-4"
            >
              <div className={`p-4 rounded-lg border ${
                validationResult.overall === 'pass'
                  ? 'bg-green-900/20 border-green-500/50'
                  : validationResult.overall === 'warning'
                  ? 'bg-yellow-900/20 border-yellow-500/50'
                  : 'bg-red-900/20 border-red-500/50'
              }`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-white">Validation Results</h4>
                  <button
                    onClick={() => setValidationResult(null)}
                    className="text-gray-400 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2">
                  {validationResult.checks.map((check, index) => (
                    <div key={index} className="flex items-center gap-3 text-sm">
                      {check.status === 'pass' ? (
                        <CheckCircle className="h-4 w-4 text-green-400" />
                      ) : check.status === 'warning' ? (
                        <AlertTriangle className="h-4 w-4 text-yellow-400" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-400" />
                      )}
                      <span className={`${
                        check.status === 'pass' ? 'text-green-400' :
                        check.status === 'warning' ? 'text-yellow-400' : 'text-red-400'
                      }`}>
                        {check.name}:
                      </span>
                      <span className="text-gray-300">{check.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <div className="flex border-b border-gray-700 px-6">
          <button
            onClick={() => setActiveTab('providers')}
            className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
              activeTab === 'providers'
                ? 'border-b-2 border-purple-500 text-purple-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Key className="h-4 w-4" />
            Providers
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
              activeTab === 'settings'
                ? 'border-b-2 border-purple-500 text-purple-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Globe className="h-4 w-4" />
            Global Settings
          </button>
          <button
            onClick={() => setActiveTab('metadata')}
            className={`px-4 py-3 font-medium flex items-center gap-2 transition-colors ${
              activeTab === 'metadata'
                ? 'border-b-2 border-purple-500 text-purple-400'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Download className="h-4 w-4" />
            Service Provider Metadata
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {activeTab === 'providers' && (
            <>
              {/* Sidebar */}
              <div className="w-80 bg-gray-800/50 border-r border-gray-700 flex flex-col">
                <div className="p-4 border-b border-gray-700">
                  <button
                    onClick={() => {
                      setSelectedProvider(null);
                      setIsEditing(true);
                      resetForm();
                    }}
                    className="w-full bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    New Provider
                  </button>

                  {/* Quick Templates */}
                  <div className="mt-4">
                    <h3 className="text-sm font-medium text-gray-400 mb-2">Quick Setup</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(SSO_PROVIDER_TEMPLATES).map(([key, template]) => (
                        <button
                          key={key}
                          onClick={() => loadTemplate(key as any)}
                          className="p-2 text-xs bg-gray-700/50 border border-gray-600 rounded-lg hover:border-purple-500/50 hover:bg-gray-700 text-left text-gray-300 transition-colors"
                        >
                          {template.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4">
                  {providers.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Shield className="h-10 w-10 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">No SSO providers configured</p>
                      <p className="text-xs mt-1">Create one using a template above</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {providers.map(provider => (
                        <div
                          key={provider.id}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedProvider?.id === provider.id
                              ? 'border-purple-500 bg-purple-900/20'
                              : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                          }`}
                          onClick={() => {
                            setSelectedProvider(provider);
                            setIsEditing(false);
                            setValidationResult(null);
                          }}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium text-sm text-white">{provider.name}</h4>
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  provider.enabled ? 'bg-green-400' : 'bg-gray-500'
                                }`}
                              />
                              <span className="text-xs text-gray-400 uppercase bg-gray-700 px-2 py-0.5 rounded">
                                {provider.type}
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-gray-500">
                            {provider.last_used
                              ? `Last used: ${new Date(provider.last_used).toLocaleDateString()}`
                              : 'Never used'
                            }
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Main Content */}
              <div className="flex-1 flex flex-col overflow-hidden">
                {isEditing ? (
                  // Edit Mode
                  <div className="flex-1 p-6 overflow-y-auto">
                    <div className="max-w-2xl">
                      <h3 className="text-lg font-semibold text-white mb-6">
                        {selectedProvider ? 'Edit SSO Provider' : 'New SSO Provider'}
                      </h3>

                      <div className="space-y-6">
                        {/* Basic Configuration */}
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Provider Name
                            </label>
                            <input
                              type="text"
                              value={formData.name}
                              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              placeholder="Microsoft Azure AD"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Protocol Type
                            </label>
                            <select
                              value={formData.type}
                              onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as any }))}
                              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                              <option value="saml">SAML 2.0</option>
                              <option value="oauth">OAuth 2.0</option>
                              <option value="oidc">OpenID Connect</option>
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={formData.enabled}
                            onChange={(e) => setFormData(prev => ({ ...prev, enabled: e.target.checked }))}
                            className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                          />
                          <label className="text-sm text-gray-300">Enable this SSO provider</label>
                        </div>

                        {/* Protocol-specific Configuration */}
                        {formData.type === 'saml' && (
                          <div className="space-y-4">
                            <h4 className="font-medium text-white border-b border-gray-700 pb-2">SAML 2.0 Configuration</h4>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                Entity ID (Identity Provider)
                              </label>
                              <input
                                type="text"
                                value={formData.config.entity_id || ''}
                                onChange={(e) => setFormData(prev => ({
                                  ...prev,
                                  config: { ...prev.config, entity_id: e.target.value }
                                }))}
                                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                placeholder="urn:federation:MicrosoftOnline"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                SSO URL (Sign-On URL)
                              </label>
                              <input
                                type="url"
                                value={formData.config.sso_url || ''}
                                onChange={(e) => setFormData(prev => ({
                                  ...prev,
                                  config: { ...prev.config, sso_url: e.target.value }
                                }))}
                                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                placeholder="https://login.microsoftonline.com/tenant-id/saml2"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                SLO URL (Single Logout URL) - Optional
                              </label>
                              <input
                                type="url"
                                value={formData.config.slo_url || ''}
                                onChange={(e) => setFormData(prev => ({
                                  ...prev,
                                  config: { ...prev.config, slo_url: e.target.value }
                                }))}
                                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                placeholder="https://login.microsoftonline.com/tenant-id/saml2/logout"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                X.509 Certificate
                              </label>
                              <textarea
                                value={formData.config.certificate || ''}
                                onChange={(e) => setFormData(prev => ({
                                  ...prev,
                                  config: { ...prev.config, certificate: e.target.value }
                                }))}
                                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                                rows={6}
                                placeholder="-----BEGIN CERTIFICATE-----&#10;MIICXjCCAUYCAg...&#10;-----END CERTIFICATE-----"
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Paste the X.509 certificate from your identity provider
                              </p>
                            </div>
                          </div>
                        )}

                        {(formData.type === 'oauth' || formData.type === 'oidc') && (
                          <div className="space-y-4">
                            <h4 className="font-medium text-white border-b border-gray-700 pb-2">OAuth 2.0 / OIDC Configuration</h4>

                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                  Client ID
                                </label>
                                <input
                                  type="text"
                                  value={formData.config.client_id || ''}
                                  onChange={(e) => setFormData(prev => ({
                                    ...prev,
                                    config: { ...prev.config, client_id: e.target.value }
                                  }))}
                                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                  placeholder="your-client-id"
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                  Client Secret
                                </label>
                                <div className="flex gap-2">
                                  <input
                                    type={showSecrets.has('client_secret') ? 'text' : 'password'}
                                    value={formData.config.client_secret || ''}
                                    onChange={(e) => setFormData(prev => ({
                                      ...prev,
                                      config: { ...prev.config, client_secret: e.target.value }
                                    }))}
                                    className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                    placeholder="your-client-secret"
                                  />
                                  <button
                                    onClick={() => toggleSecretVisibility('client_secret')}
                                    className="p-2 text-gray-400 hover:text-white border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors"
                                  >
                                    {showSecrets.has('client_secret') ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-300 mb-2">
                                Domain (Optional)
                              </label>
                              <input
                                type="text"
                                value={formData.config.domain || ''}
                                onChange={(e) => setFormData(prev => ({
                                  ...prev,
                                  config: { ...prev.config, domain: e.target.value }
                                }))}
                                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                                placeholder="yourcompany.com"
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Restrict login to specific domain
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-3 mt-8 pt-6 border-t border-gray-700">
                        <button
                          onClick={handleSave}
                          disabled={saving}
                          className="bg-purple-600 text-white px-6 py-2 rounded-lg hover:bg-purple-700 flex items-center gap-2 disabled:opacity-50 transition-colors"
                        >
                          {saving ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Save className="h-4 w-4" />
                              Save Provider
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setIsEditing(false);
                            resetForm();
                          }}
                          className="px-6 py-2 border border-gray-600 rounded-lg text-gray-300 hover:bg-gray-800 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ) : selectedProvider ? (
                  // View Mode
                  <div className="flex-1 p-6 overflow-y-auto">
                    <div className="max-w-4xl">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h3 className="text-xl font-bold text-white flex items-center gap-3">
                            {selectedProvider.name}
                            <span
                              className={`w-3 h-3 rounded-full ${
                                selectedProvider.enabled ? 'bg-green-400' : 'bg-gray-500'
                              }`}
                            />
                          </h3>
                          <p className="text-gray-400">{selectedProvider.type.toUpperCase()} Provider</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => testSSOConnection(selectedProvider)}
                            disabled={testing}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 transition-colors"
                          >
                            {testing ? (
                              <RefreshCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <TestTube className="h-4 w-4" />
                            )}
                            Test Connection
                          </button>
                          <button
                            onClick={() => toggleProvider(selectedProvider.id)}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                              selectedProvider.enabled
                                ? 'bg-yellow-900/30 text-yellow-400 hover:bg-yellow-900/50'
                                : 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                            }`}
                          >
                            {selectedProvider.enabled ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            onClick={() => {
                              setFormData({
                                name: selectedProvider.name,
                                type: selectedProvider.type,
                                enabled: selectedProvider.enabled,
                                config: selectedProvider.config
                              });
                              setIsEditing(true);
                            }}
                            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(selectedProvider.id)}
                            className="p-2 bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-8">
                        <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                          <h4 className="font-semibold text-white mb-4">Configuration</h4>
                          <div className="space-y-4">
                            {Object.entries(selectedProvider.config).map(([key, value]) => {
                              if (typeof value === 'object') return null;

                              const isSecret = key.includes('secret') || key.includes('password');
                              const displayValue = isSecret && !showSecrets.has(key)
                                ? '••••••••••••'
                                : String(value);

                              return (
                                <div key={key}>
                                  <label className="text-sm font-medium text-gray-400 capitalize block mb-1">
                                    {key.replace(/_/g, ' ')}
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <code className="flex-1 bg-gray-900 px-3 py-2 rounded text-sm text-gray-300 break-all">
                                      {displayValue}
                                    </code>
                                    {isSecret && (
                                      <button
                                        onClick={() => toggleSecretVisibility(key)}
                                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                                      >
                                        {showSecrets.has(key) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                      </button>
                                    )}
                                    <button
                                      onClick={() => copyToClipboard(String(value), key)}
                                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                                    >
                                      {copied === key ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                          <h4 className="font-semibold text-white mb-4">Integration URLs</h4>
                          <div className="space-y-4">
                            <div>
                              <label className="text-sm font-medium text-gray-400 block mb-1">
                                Assertion Consumer Service (ACS) URL
                              </label>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 bg-gray-900 px-3 py-2 rounded text-sm text-gray-300 break-all">
                                  {`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/${selectedProvider.type}/acs`}
                                </code>
                                <button
                                  onClick={() => copyToClipboard(`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/${selectedProvider.type}/acs`, 'acs')}
                                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                                >
                                  {copied === 'acs' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="text-sm font-medium text-gray-400 block mb-1">
                                Entity ID / Audience
                              </label>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 bg-gray-900 px-3 py-2 rounded text-sm text-gray-300 break-all">
                                  {`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/saml/metadata`}
                                </code>
                                <button
                                  onClick={() => copyToClipboard(`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/saml/metadata`, 'entity')}
                                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                                >
                                  {copied === 'entity' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="text-sm font-medium text-gray-400 block mb-1">
                                Single Logout Service (SLS) URL
                              </label>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 bg-gray-900 px-3 py-2 rounded text-sm text-gray-300 break-all">
                                  {`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/${selectedProvider.type}/sls`}
                                </code>
                                <button
                                  onClick={() => copyToClipboard(`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/${selectedProvider.type}/sls`, 'sls')}
                                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                                >
                                  {copied === 'sls' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // No selection
                  <div className="flex-1 flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Shield className="h-16 w-16 mx-auto mb-4 opacity-30" />
                      <p className="text-lg mb-2 text-gray-400">No SSO provider selected</p>
                      <p className="text-sm text-gray-500">Select a provider from the sidebar or create a new one</p>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'settings' && (
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="max-w-2xl">
                <h3 className="text-lg font-semibold text-white mb-6">Global SSO Settings</h3>

                <div className="space-y-6">
                  <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
                    <h4 className="font-medium text-purple-400 mb-2">SSO Configuration Status</h4>
                    <div className="text-purple-300 text-sm space-y-1">
                      <p>Active SSO provider(s): <span className="text-white font-medium">{providers.filter(p => p.enabled).length}</span></p>
                      <p>SAML providers: <span className="text-white font-medium">{providers.filter(p => p.type === 'saml').length}</span></p>
                      <p>OAuth providers: <span className="text-white font-medium">{providers.filter(p => p.type === 'oauth').length}</span></p>
                    </div>
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50 space-y-4">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                        defaultChecked
                      />
                      <div>
                        <label className="font-medium text-white">Require SSO for all users</label>
                        <p className="text-sm text-gray-400">Force all users to authenticate via SSO providers</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                      />
                      <div>
                        <label className="font-medium text-white">Allow local authentication fallback</label>
                        <p className="text-sm text-gray-400">Permit username/password login when SSO is unavailable</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                        defaultChecked
                      />
                      <div>
                        <label className="font-medium text-white">Auto-provision users</label>
                        <p className="text-sm text-gray-400">Automatically create accounts for new SSO users</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-900"
                        defaultChecked
                      />
                      <div>
                        <label className="font-medium text-white">Update user attributes</label>
                        <p className="text-sm text-gray-400">Sync user profile data from SSO provider on each login</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Default user role for auto-provisioned users
                    </label>
                    <select className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500">
                      <option value="viewer">Viewer</option>
                      <option value="manager">Manager</option>
                      <option value="owner">Owner</option>
                    </select>
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Session timeout (minutes)
                    </label>
                    <input
                      type="number"
                      defaultValue={480}
                      min={15}
                      max={1440}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                    <p className="text-xs text-gray-500 mt-1">Maximum idle time before requiring re-authentication</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="flex-1 p-6 overflow-y-auto">
              <div className="max-w-4xl">
                <h3 className="text-lg font-semibold text-white mb-6">Service Provider Metadata</h3>

                <div className="bg-purple-900/20 border border-purple-500/30 rounded-lg p-4 mb-6">
                  <h4 className="font-medium text-purple-400 mb-2">Configuration Instructions</h4>
                  <div className="text-purple-300 text-sm space-y-1">
                    <p>Copy the metadata URL and paste it into your Identity Provider configuration</p>
                    <p>Or download the metadata file and upload it to your IdP</p>
                    <p>Make sure to configure the correct attribute mappings in your IdP</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Metadata URL
                    </label>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-gray-900 px-3 py-2 rounded text-sm text-gray-300">
                        {`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/saml/metadata`}
                      </code>
                      <button
                        onClick={() => copyToClipboard(`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/saml/metadata`, 'metadata_url')}
                        className="p-2 text-gray-400 hover:text-white border border-gray-600 rounded hover:bg-gray-700 transition-colors"
                      >
                        {copied === 'metadata_url' ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => window.open(`https://portal.${portalId}.${PORTAL_BASE_DOMAIN}/sso/saml/metadata`)}
                        className="p-2 text-gray-400 hover:text-white border border-gray-600 rounded hover:bg-gray-700 transition-colors"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-sm font-medium text-gray-300">
                        SAML Metadata XML
                      </label>
                      <button
                        onClick={() => {
                          const metadata = generateMetadata({ type: 'saml' } as SSOProvider);
                          const blob = new Blob([metadata], { type: 'application/xml' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${portalId}-saml-metadata.xml`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1"
                      >
                        <Download className="h-4 w-4" />
                        Download XML
                      </button>
                    </div>
                    <textarea
                      readOnly
                      value={generateMetadata({ type: 'saml' } as SSOProvider)}
                      className="w-full h-64 px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg font-mono text-xs text-gray-300 focus:outline-none"
                    />
                  </div>

                  <div className="bg-gray-800/50 rounded-lg p-5 border border-gray-700/50">
                    <h4 className="font-medium text-white mb-4">Required Attribute Mappings</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="font-medium text-gray-400">User Attribute</div>
                      <div className="font-medium text-gray-400">SAML Attribute (Example)</div>
                      <div className="text-gray-300">Email Address</div>
                      <div><code className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-400">http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress</code></div>
                      <div className="text-gray-300">First Name</div>
                      <div><code className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-400">http://schemas.xmlsoap.org/ws/2005/05/identity/claims/givenname</code></div>
                      <div className="text-gray-300">Last Name</div>
                      <div><code className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-400">http://schemas.xmlsoap.org/ws/2005/05/identity/claims/surname</code></div>
                      <div className="text-gray-300">Display Name</div>
                      <div><code className="text-xs bg-gray-900 px-2 py-1 rounded text-gray-400">http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name</code></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
