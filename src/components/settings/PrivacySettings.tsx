import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore, PrivacySettings as PrivacySettingsType } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import { getAuthToken } from '../../utils/authStorage';
import { COMPANY_CONFIG } from '../../config/api';
import Icon from '../Icon';
import { consentManager, useConsent } from '../../services/consentManager';

// 2FA Feature Flag - Set to false until backend is implemented
const TWO_FACTOR_ENABLED = false;

// 2FA API Service
// NOTE: Backend endpoints not yet implemented. Feature disabled for production.
const twoFactorApiService = {
  isEnabled(): boolean {
    return TWO_FACTOR_ENABLED;
  },

  async generateSecret(): Promise<{ secret: string; qrCodeUrl: string; backupCodes: string[] }> {
    if (!TWO_FACTOR_ENABLED) {
      throw new Error('Two-factor authentication is coming soon');
    }
    const response = await fetch('/api/auth/2fa/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to generate 2FA secret');
    return await response.json();
  },

  async verify(code: string): Promise<{ success: boolean; backupCodes?: string[] }> {
    if (!TWO_FACTOR_ENABLED) {
      throw new Error('Two-factor authentication is coming soon');
    }
    const response = await fetch('/api/auth/2fa/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ code }),
    });
    if (!response.ok) throw new Error('Invalid verification code');
    return await response.json();
  },

  async disable(code: string): Promise<{ success: boolean }> {
    if (!TWO_FACTOR_ENABLED) {
      throw new Error('Two-factor authentication is coming soon');
    }
    const response = await fetch('/api/auth/2fa/disable', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ code }),
    });
    if (!response.ok) throw new Error('Failed to disable 2FA');
    return await response.json();
  },

  async getStatus(): Promise<{ enabled: boolean; method: string }> {
    if (!TWO_FACTOR_ENABLED) {
      // Return disabled status when feature is not available
      return { enabled: false, method: 'none' };
    }
    const response = await fetch('/api/auth/2fa/status', {
      credentials: 'include',
    });
    if (!response.ok) throw new Error('Failed to get 2FA status');
    return await response.json();
  },

  async regenerateBackupCodes(code: string): Promise<{ backupCodes: string[] }> {
    if (!TWO_FACTOR_ENABLED) {
      throw new Error('Two-factor authentication is coming soon');
    }
    const response = await fetch('/api/auth/2fa/backup-codes/regenerate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ code }),
    });
    if (!response.ok) throw new Error('Failed to regenerate backup codes');
    return await response.json();
  },
};

const PrivacySettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { privacy } = settings;
  const { preferences: consentPreferences, hasConsented } = useConsent();

  const [showConfirmDialog, setShowConfirmDialog] = useState<string | null>(null);
  const [twoFactorSetup, setTwoFactorSetup] = useState(false);

  // State for dangerous actions that require password
  const [actionPassword, setActionPassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  // Sync settings store with consent manager on mount and when consent changes
  useEffect(() => {
    if (hasConsented) {
      // Update settings store to reflect actual consent state
      const shouldUpdate =
        privacy.analyticsTracking !== consentPreferences.analytics ||
        privacy.dataSharing !== consentPreferences.marketing ||
        privacy.cookieConsent !== (consentPreferences.analytics || consentPreferences.marketing || consentPreferences.personalization);

      if (shouldUpdate) {
        updateSettings('privacy', {
          analyticsTracking: consentPreferences.analytics,
          dataSharing: consentPreferences.marketing,
          cookieConsent: consentPreferences.analytics || consentPreferences.marketing || consentPreferences.personalization,
        });
      }
    }
  }, [consentPreferences, hasConsented]);

  // 2FA State
  const [twoFactorSecret, setTwoFactorSecret] = useState('');
  const [twoFactorQrCode, setTwoFactorQrCode] = useState('');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState('');
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [showDisable2FA, setShowDisable2FA] = useState(false);
  const [disableCode, setDisableCode] = useState('');
  const [setupStep, setSetupStep] = useState<'qr' | 'verify' | 'backup'>('qr');

  // Save status state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup save timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Save to backend with debounce
  const saveToBackend = useCallback(async (data: Partial<PrivacySettingsType>) => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const response = await settingsApiService.updatePrivacy(data);
      if (response.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      } else {
        setSaveError(response.error || 'Failed to save privacy settings');
      }
    } catch (error) {
      setSaveError('Failed to save privacy settings');
    } finally {
      setSaving(false);
    }
  }, []);

  // Debounced save
  const debouncedSave = useCallback((data: Partial<PrivacySettingsType>) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveToBackend(data);
    }, 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof privacy, value: any) => {
    updateSettings('privacy', { [field]: value });
    // Save to backend
    debouncedSave({ [field]: value });

    // Sync with consent manager for cookie/tracking related settings
    if (field === 'cookieConsent') {
      if (value) {
        consentManager.acceptAll();
      } else {
        consentManager.rejectNonEssential();
      }
    } else if (field === 'analyticsTracking') {
      consentManager.setConsent('analytics', value);
    } else if (field === 'dataSharing') {
      consentManager.setConsent('marketing', value);
    }
  };

  const handleDangerousAction = (action: string) => {
    setShowConfirmDialog(action);
  };

  const confirmAction = async (action: string) => {
    setActionError('');

    switch (action) {
      case 'clearData':
        // Requires password - call backend API
        if (!actionPassword) {
          setActionError('Password is required');
          return;
        }
        setActionLoading(true);
        try {
          const response = await fetch('/api/auth/clear-user-data', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${getAuthToken()}`,
            },
            credentials: 'include',
            body: JSON.stringify({ password: actionPassword }),
          });
          const result = await response.json();
          if (result.success) {
            // Also clear local storage after server-side clearing
            localStorage.clear();
            sessionStorage.clear();
            // Redirect to login
            window.location.href = '/login?message=data_cleared';
          } else {
            setActionError(result.error || 'Failed to clear data');
            setActionLoading(false);
            return;
          }
        } catch (error) {
          setActionError('Failed to clear data. Please try again.');
          setActionLoading(false);
          return;
        }
        break;

      case 'resetCookies':
        // Reset cookie preferences - will trigger consent banner to show again
        consentManager.revokeConsent();
        break;

      case 'downloadData':
        // Download user data
        const userData = {
          settings: settings,
          exportDate: new Date().toISOString(),
          dataType: 'user-data-export'
        };
        const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `user-data-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        break;

      case 'deleteAccount':
        // Requires password and confirmation text
        if (!actionPassword) {
          setActionError('Password is required');
          return;
        }
        if (deleteConfirmText !== 'DELETE') {
          setActionError('Please type DELETE to confirm');
          return;
        }
        setActionLoading(true);
        try {
          const response = await fetch('/api/auth/delete-account', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${getAuthToken()}`,
            },
            credentials: 'include',
            body: JSON.stringify({
              password: actionPassword,
              confirmation: deleteConfirmText,
            }),
          });
          const result = await response.json();
          if (result.success) {
            // Clear local storage and redirect
            localStorage.clear();
            sessionStorage.clear();
            window.location.href = '/login?message=account_deleted';
          } else {
            setActionError(result.error || 'Failed to delete account');
            setActionLoading(false);
            return;
          }
        } catch (error) {
          setActionError('Failed to delete account. Please try again.');
          setActionLoading(false);
          return;
        }
        break;
    }

    // Reset state and close dialog
    setShowConfirmDialog(null);
    setActionPassword('');
    setDeleteConfirmText('');
    setActionLoading(false);
  };

  // Start 2FA Setup
  const start2FASetup = async () => {
    setTwoFactorLoading(true);
    setTwoFactorError('');
    setSetupStep('qr');
    setTwoFactorCode('');

    try {
      const data = await twoFactorApiService.generateSecret();
      setTwoFactorSecret(data.secret);
      setTwoFactorQrCode(data.qrCodeUrl);
      setBackupCodes(data.backupCodes);
      setTwoFactorSetup(true);
    } catch (error: any) {
      setTwoFactorError(error.message || 'Failed to start 2FA setup');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Verify 2FA Code and Enable
  const verify2FACode = async () => {
    if (twoFactorCode.length !== 6) {
      setTwoFactorError('Please enter a 6-digit code');
      return;
    }

    setTwoFactorLoading(true);
    setTwoFactorError('');

    try {
      const result = await twoFactorApiService.verify(twoFactorCode);
      if (result.success) {
        handleInputChange('twoFactorAuth', true);
        setSetupStep('backup');
        if (result.backupCodes) {
          setBackupCodes(result.backupCodes);
        }
      }
    } catch (error: any) {
      setTwoFactorError(error.message || 'Invalid verification code');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Disable 2FA
  const disable2FA = async () => {
    if (disableCode.length !== 6) {
      setTwoFactorError('Please enter a 6-digit code');
      return;
    }

    setTwoFactorLoading(true);
    setTwoFactorError('');

    try {
      await twoFactorApiService.disable(disableCode);
      handleInputChange('twoFactorAuth', false);
      setShowDisable2FA(false);
      setDisableCode('');
    } catch (error: any) {
      setTwoFactorError(error.message || 'Failed to disable 2FA');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  // Close 2FA Setup Modal
  const close2FASetup = () => {
    setTwoFactorSetup(false);
    setTwoFactorSecret('');
    setTwoFactorQrCode('');
    setTwoFactorCode('');
    setTwoFactorError('');
    setSetupStep('qr');
  };

  // Copy backup codes to clipboard
  const copyBackupCodes = () => {
    const codesText = backupCodes.join('\n');
    navigator.clipboard.writeText(codesText);
  };

  // Download backup codes
  const downloadBackupCodes = () => {
    const codesText = `Iverton AI - 2FA Backup Codes\n\nKeep these codes safe. Each code can only be used once.\n\n${backupCodes.join('\n')}\n\nGenerated: ${new Date().toISOString()}`;
    const blob = new Blob([codesText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iverton-ai-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const visibilityOptions = [
    { value: 'public', label: 'Public', description: 'Visible to everyone' },
    { value: 'team', label: 'Team Only', description: 'Visible to team members' },
    { value: 'private', label: 'Private', description: 'Only visible to you' },
  ];

  const securityLevels = [
    { value: 'basic', label: 'Basic', description: 'Standard security measures' },
    { value: 'standard', label: 'Standard', description: 'Enhanced security with additional checks' },
    { value: 'high', label: 'High', description: 'Maximum security with strict validation' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Save Status Indicator */}
      {(saving || saveError || saveSuccess) && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg flex items-center space-x-2 ${
            saveError
              ? 'bg-red-500/20 border border-red-500/30'
              : saveSuccess
              ? 'bg-green-500/20 border border-green-500/30'
              : 'bg-blue-500/20 border border-blue-500/30'
          }`}
        >
          {saving && <Icon name="Loader" className="w-4 h-4 text-blue-400 animate-spin" />}
          {saveSuccess && <Icon name="CheckCircle" className="w-4 h-4 text-green-400" />}
          {saveError && <Icon name="AlertCircle" className="w-4 h-4 text-red-400" />}
          <span className={`text-sm ${saveError ? 'text-red-300' : saveSuccess ? 'text-green-300' : 'text-blue-300'}`}>
            {saving ? 'Saving...' : saveSuccess ? 'Settings saved' : saveError}
          </span>
        </motion.div>
      )}

      {/* Data Privacy */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Shield" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Data Privacy</h3>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Icon name="Share2" className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-white font-medium">Data Sharing</div>
                <div className="text-gray-400 text-sm">Allow sharing of anonymized usage data</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.dataSharing}
              onChange={(e) => handleInputChange('dataSharing', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="BarChart3" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Analytics Tracking</div>
                <div className="text-gray-400 text-sm">Help improve the product with usage analytics</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.analyticsTracking}
              onChange={(e) => handleInputChange('analyticsTracking', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Icon name="Bug" className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <div className="text-white font-medium">Error Reporting</div>
                <div className="text-gray-400 text-sm">Automatically send error reports to help fix issues</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.errorReporting}
              onChange={(e) => handleInputChange('errorReporting', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="Activity" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Activity Logging</div>
                <div className="text-gray-400 text-sm">Keep logs of your dashboard activity</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.activityLogging}
              onChange={(e) => handleInputChange('activityLogging', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Cookie" className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">Cookie Consent</div>
                <div className="text-gray-400 text-sm">Accept cookies for enhanced functionality</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.cookieConsent}
              onChange={(e) => handleInputChange('cookieConsent', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>
      </motion.div>

      {/* Profile Visibility */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Eye" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Profile Visibility</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {visibilityOptions.map((option) => (
            <motion.div
              key={option.value}
              whileHover={{ scale: 1.02 }}
              onClick={() => handleInputChange('profileVisibility', option.value)}
              className={`p-4 rounded-xl border cursor-pointer transition-all ${
                privacy.profileVisibility === option.value
                  ? 'border-purple-500 bg-purple-500/10'
                  : 'border-gray-700 hover:border-gray-600'
              }`}
            >
              <div className="text-center">
                <div className="font-medium text-white mb-1">{option.label}</div>
                <div className="text-xs text-gray-400">{option.description}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Security Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Lock" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Security Settings</h3>
        </div>

        <div className="space-y-6">
          {/* Session Timeout */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Session Timeout
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="300"
                max="86400"
                step="300"
                value={privacy.sessionTimeout}
                onChange={(e) => handleInputChange('sessionTimeout', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-white font-mono text-sm w-20 text-right">
                {Math.floor(privacy.sessionTimeout / 60)}m
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Automatically log out after {Math.floor(privacy.sessionTimeout / 60)} minutes of inactivity
            </p>
          </div>

          {/* Data Retention */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Data Retention Period
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="7"
                max="365"
                step="7"
                value={privacy.dataRetention}
                onChange={(e) => handleInputChange('dataRetention', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-white font-mono text-sm w-16 text-right">
                {privacy.dataRetention}d
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Delete old data after {privacy.dataRetention} days
            </p>
          </div>

          {/* Two-Factor Authentication */}
          <div className="p-4 rounded-xl border border-gray-700/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className={`p-2 ${privacy.twoFactorAuth ? 'bg-green-500/20' : 'bg-gray-500/20'} rounded-lg`}>
                  <Icon name="Smartphone" className={`w-5 h-5 ${privacy.twoFactorAuth ? 'text-green-400' : 'text-gray-400'}`} />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-white font-medium">Two-Factor Authentication</span>
                    {!TWO_FACTOR_ENABLED && (
                      <span className="px-2 py-0.5 text-xs font-medium bg-purple-500/20 text-purple-300 rounded-full">
                        Coming Soon
                      </span>
                    )}
                  </div>
                  <div className="text-gray-400 text-sm">
                    {privacy.twoFactorAuth
                      ? 'Enabled - Your account is protected'
                      : TWO_FACTOR_ENABLED
                        ? 'Add an extra layer of security'
                        : 'Enhanced security feature coming soon'}
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {!privacy.twoFactorAuth ? (
                  <motion.button
                    whileHover={{ scale: TWO_FACTOR_ENABLED ? 1.05 : 1 }}
                    whileTap={{ scale: TWO_FACTOR_ENABLED ? 0.95 : 1 }}
                    onClick={TWO_FACTOR_ENABLED ? start2FASetup : undefined}
                    disabled={twoFactorLoading || !TWO_FACTOR_ENABLED}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      TWO_FACTOR_ENABLED
                        ? 'bg-green-600 text-white hover:bg-green-700 disabled:opacity-50'
                        : 'bg-gray-600/50 text-gray-400 cursor-not-allowed'
                    }`}
                    title={!TWO_FACTOR_ENABLED ? 'Two-factor authentication is coming soon' : undefined}
                  >
                    {twoFactorLoading ? 'Loading...' : 'Setup 2FA'}
                  </motion.button>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowDisable2FA(true)}
                    className="px-4 py-2 bg-red-600/20 text-red-400 border border-red-600/30 rounded-lg hover:bg-red-600/30 transition-colors"
                  >
                    Disable 2FA
                  </motion.button>
                )}
              </div>
            </div>

            {twoFactorError && !twoFactorSetup && !showDisable2FA && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                {twoFactorError}
              </div>
            )}

            {privacy.twoFactorAuth && (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-green-300 text-sm">
                  <Icon name="CheckCircle" className="w-4 h-4" />
                  <span>Authenticator app enabled</span>
                </div>
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowBackupCodes(true)}
                    className="px-3 py-1.5 bg-gray-700 text-gray-300 rounded-lg text-sm hover:bg-gray-600 transition-colors"
                  >
                    <div className="flex items-center space-x-2">
                      <Icon name="Key" className="w-3.5 h-3.5" />
                      <span>View Backup Codes</span>
                    </div>
                  </motion.button>
                </div>
              </div>
            )}
          </div>

          {/* Login Alerts */}
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-500/20 rounded-lg">
                <Icon name="AlertCircle" className="w-5 h-5 text-orange-400" />
              </div>
              <div>
                <div className="text-white font-medium">Login Alerts</div>
                <div className="text-gray-400 text-sm">Get notified of new login attempts</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacy.loginAlerts}
              onChange={(e) => handleInputChange('loginAlerts', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>
      </motion.div>

      {/* Data Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Database" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Data Management</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleDangerousAction('downloadData')}
            className="p-4 bg-blue-600/20 border border-blue-600/30 rounded-lg text-blue-200 hover:bg-blue-600/30 transition-colors"
          >
            <div className="flex flex-col items-center space-y-2">
              <Icon name="Download" className="w-6 h-6" />
              <span className="font-medium">Export Data</span>
              <span className="text-xs text-blue-300">Download all your data</span>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleDangerousAction('clearData')}
            className="p-4 bg-yellow-600/20 border border-yellow-600/30 rounded-lg text-yellow-200 hover:bg-yellow-600/30 transition-colors"
          >
            <div className="flex flex-col items-center space-y-2">
              <Icon name="Trash2" className="w-6 h-6" />
              <span className="font-medium">Clear Data</span>
              <span className="text-xs text-yellow-300">Remove all stored data</span>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleDangerousAction('resetCookies')}
            className="p-4 bg-orange-600/20 border border-orange-600/30 rounded-lg text-orange-200 hover:bg-orange-600/30 transition-colors"
          >
            <div className="flex flex-col items-center space-y-2">
              <Icon name="Cookie" className="w-6 h-6" />
              <span className="font-medium">Reset Cookies</span>
              <span className="text-xs text-orange-300">Show consent banner again</span>
            </div>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleDangerousAction('deleteAccount')}
            className="p-4 bg-red-600/20 border border-red-600/30 rounded-lg text-red-200 hover:bg-red-600/30 transition-colors"
          >
            <div className="flex flex-col items-center space-y-2">
              <Icon name="UserX" className="w-6 h-6" />
              <span className="font-medium">Delete Account</span>
              <span className="text-xs text-red-300">Permanently delete</span>
            </div>
          </motion.button>
        </div>
      </motion.div>

      {/* Legal & Compliance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="FileText" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Legal & Compliance</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="p-4 border border-gray-700/50 rounded-lg text-left hover:border-gray-600/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <Icon name="Shield" className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <div className="text-white font-medium">Privacy Policy</div>
                  <div className="text-gray-400 text-sm">Read our privacy policy</div>
                </div>
                <Icon name="ExternalLink" className="w-4 h-4 text-gray-500" />
              </div>
            </motion.div>
          </a>

          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="p-4 border border-gray-700/50 rounded-lg text-left hover:border-gray-600/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <Icon name="FileText" className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <div className="text-white font-medium">Terms of Service</div>
                  <div className="text-gray-400 text-sm">View terms and conditions</div>
                </div>
                <Icon name="ExternalLink" className="w-4 h-4 text-gray-500" />
              </div>
            </motion.div>
          </a>

          <a
            href="/gdpr"
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <motion.div
              whileHover={{ scale: 1.02 }}
              className="p-4 border border-gray-700/50 rounded-lg text-left hover:border-gray-600/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center space-x-3">
                <Icon name="Globe" className="w-5 h-5 text-gray-400" />
                <div className="flex-1">
                  <div className="text-white font-medium">GDPR Compliance</div>
                  <div className="text-gray-400 text-sm">Your rights under GDPR</div>
                </div>
                <Icon name="ExternalLink" className="w-4 h-4 text-gray-500" />
              </div>
            </motion.div>
          </a>

          <motion.button
            whileHover={{ scale: 1.02 }}
            onClick={() => {
              const subject = encodeURIComponent('Data Request - GDPR');
              const body = encodeURIComponent(`Hello,\n\nI would like to request a copy of my personal data as per my rights under GDPR.\n\nAccount Email: [Your registered email]\n\nThank you.`);
              window.location.href = `mailto:${COMPANY_CONFIG.emails.support}?subject=${subject}&body=${body}`;
            }}
            className="p-4 border border-gray-700/50 rounded-lg text-left hover:border-gray-600/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center space-x-3">
              <Icon name="HelpCircle" className="w-5 h-5 text-gray-400" />
              <div className="flex-1">
                <div className="text-white font-medium">Data Request</div>
                <div className="text-gray-400 text-sm">Request your data report via email</div>
              </div>
              <Icon name="Mail" className="w-4 h-4 text-gray-500" />
            </div>
          </motion.button>
        </div>
      </motion.div>

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4"
          >
            <div className="flex items-center space-x-3 mb-4">
              <Icon
                name={showConfirmDialog === 'deleteAccount' ? 'Trash2' : 'AlertTriangle'}
                className={`w-6 h-6 ${showConfirmDialog === 'deleteAccount' ? 'text-red-400' : 'text-yellow-400'}`}
              />
              <h3 className="text-lg font-semibold text-white">
                {showConfirmDialog === 'deleteAccount' ? 'Delete Account' : 'Confirm Action'}
              </h3>
            </div>

            <p className="text-gray-300 mb-4">
              {showConfirmDialog === 'clearData' && 'This will remove all your stored data including settings, preferences, and history. Your account will remain active. This action cannot be undone.'}
              {showConfirmDialog === 'downloadData' && 'This will download all your personal data in JSON format.'}
              {showConfirmDialog === 'deleteAccount' && 'This will permanently delete your account and all associated data. You will lose access to all your projects, settings, and subscription. This action cannot be undone.'}
              {showConfirmDialog === 'resetCookies' && 'This will reset your cookie preferences and show the consent banner again. Analytics tracking will be paused until you make a new choice.'}
            </p>

            {/* Error message */}
            {actionError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                {actionError}
              </div>
            )}

            {/* Password input for clearData and deleteAccount */}
            {(showConfirmDialog === 'clearData' || showConfirmDialog === 'deleteAccount') && (
              <div className="space-y-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Enter your password to confirm
                  </label>
                  <input
                    type="password"
                    value={actionPassword}
                    onChange={(e) => setActionPassword(e.target.value)}
                    placeholder="Your password"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none"
                    disabled={actionLoading}
                  />
                </div>

                {/* DELETE confirmation text for deleteAccount */}
                {showConfirmDialog === 'deleteAccount' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Type <span className="text-red-400 font-bold">DELETE</span> to confirm
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder="Type DELETE"
                      className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-red-500 focus:ring-1 focus:ring-red-500 outline-none"
                      disabled={actionLoading}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowConfirmDialog(null);
                  setActionPassword('');
                  setDeleteConfirmText('');
                  setActionError('');
                }}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                disabled={actionLoading}
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: actionLoading ? 1 : 1.05 }}
                whileTap={{ scale: actionLoading ? 1 : 0.95 }}
                onClick={() => confirmAction(showConfirmDialog)}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg transition-colors flex items-center space-x-2 ${
                  showConfirmDialog === 'deleteAccount' || showConfirmDialog === 'clearData'
                    ? 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-800'
                    : showConfirmDialog === 'resetCookies'
                    ? 'bg-orange-600 text-white hover:bg-orange-700 disabled:bg-orange-800'
                    : 'bg-purple-600 text-white hover:bg-purple-700 disabled:bg-purple-800'
                } ${actionLoading ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                {actionLoading && <Icon name="Loader" className="w-4 h-4 animate-spin" />}
                <span>{actionLoading ? 'Processing...' : 'Confirm'}</span>
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}

      {/* 2FA Setup Modal */}
      {twoFactorSetup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-lg w-full mx-4"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">
                {setupStep === 'qr' && 'Setup Two-Factor Authentication'}
                {setupStep === 'verify' && 'Verify Your Code'}
                {setupStep === 'backup' && 'Save Your Backup Codes'}
              </h3>
              <button
                onClick={close2FASetup}
                className="text-gray-400 hover:text-white"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>

            {twoFactorError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                {twoFactorError}
              </div>
            )}

            {/* Step 1: QR Code */}
            {setupStep === 'qr' && (
              <div className="space-y-4">
                <div className="p-4 bg-gray-700/50 rounded-lg">
                  <div className="flex justify-center mb-4">
                    {twoFactorQrCode ? (
                      <img
                        src={twoFactorQrCode}
                        alt="2FA QR Code"
                        className="w-48 h-48 rounded-lg bg-white p-2"
                      />
                    ) : (
                      <div className="w-48 h-48 bg-gray-600 rounded-lg flex items-center justify-center">
                        <Icon name="Loader" className="w-8 h-8 text-gray-400 animate-spin" />
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-300 text-center">
                    Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                  </p>
                </div>

                {twoFactorSecret && (
                  <div className="p-3 bg-gray-700/30 rounded-lg">
                    <p className="text-xs text-gray-400 mb-1">Can't scan? Enter this code manually:</p>
                    <div className="flex items-center justify-between">
                      <code className="text-sm text-purple-300 font-mono break-all">{twoFactorSecret}</code>
                      <button
                        onClick={() => navigator.clipboard.writeText(twoFactorSecret)}
                        className="ml-2 text-gray-400 hover:text-white"
                      >
                        <Icon name="Copy" className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={close2FASetup}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSetupStep('verify')}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Continue
                  </motion.button>
                </div>
              </div>
            )}

            {/* Step 2: Verify Code */}
            {setupStep === 'verify' && (
              <div className="space-y-4">
                <p className="text-gray-300 text-sm">
                  Enter the 6-digit code from your authenticator app to verify the setup.
                </p>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Verification Code
                  </label>
                  <input
                    type="text"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white text-center tracking-[0.5em] font-mono text-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                    maxLength={6}
                    autoFocus
                  />
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => setSetupStep('qr')}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Back
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={verify2FACode}
                    disabled={twoFactorLoading || twoFactorCode.length !== 6}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {twoFactorLoading ? 'Verifying...' : 'Verify & Enable'}
                  </motion.button>
                </div>
              </div>
            )}

            {/* Step 3: Backup Codes */}
            {setupStep === 'backup' && (
              <div className="space-y-4">
                <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <div className="flex items-center space-x-2 text-green-300 mb-2">
                    <Icon name="CheckCircle" className="w-5 h-5" />
                    <span className="font-medium">2FA Enabled Successfully!</span>
                  </div>
                  <p className="text-gray-300 text-sm">
                    Save these backup codes in a safe place. You can use them to access your account if you lose your authenticator device.
                  </p>
                </div>

                <div className="p-4 bg-gray-700/50 rounded-lg">
                  <div className="grid grid-cols-2 gap-2">
                    {backupCodes.map((code, index) => (
                      <code key={index} className="p-2 bg-gray-800 rounded text-center text-sm font-mono text-white">
                        {code}
                      </code>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={copyBackupCodes}
                    className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <Icon name="Copy" className="w-4 h-4" />
                      <span>Copy Codes</span>
                    </div>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={downloadBackupCodes}
                    className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <Icon name="Download" className="w-4 h-4" />
                      <span>Download</span>
                    </div>
                  </motion.button>
                </div>

                <div className="flex justify-end mt-6">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={close2FASetup}
                    className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                  >
                    Done
                  </motion.button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}

      {/* Disable 2FA Modal */}
      {showDisable2FA && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">Disable Two-Factor Authentication</h3>
              <button
                onClick={() => {
                  setShowDisable2FA(false);
                  setDisableCode('');
                  setTwoFactorError('');
                }}
                className="text-gray-400 hover:text-white"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg mb-4">
              <div className="flex items-start space-x-3">
                <Icon name="AlertTriangle" className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-300 font-medium">Warning</p>
                  <p className="text-gray-300 text-sm mt-1">
                    Disabling 2FA will make your account less secure. You'll need to set it up again if you want to re-enable it.
                  </p>
                </div>
              </div>
            </div>

            {twoFactorError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 text-sm">
                {twoFactorError}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Enter your 2FA code to confirm
              </label>
              <input
                type="text"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white text-center tracking-[0.5em] font-mono text-xl focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                maxLength={6}
                autoFocus
              />
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowDisable2FA(false);
                  setDisableCode('');
                  setTwoFactorError('');
                }}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={disable2FA}
                disabled={twoFactorLoading || disableCode.length !== 6}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {twoFactorLoading ? 'Disabling...' : 'Disable 2FA'}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}

      {/* View Backup Codes Modal */}
      {showBackupCodes && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">Backup Codes</h3>
              <button
                onClick={() => setShowBackupCodes(false)}
                className="text-gray-400 hover:text-white"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>

            <p className="text-gray-300 text-sm mb-4">
              Use these codes to access your account if you lose your authenticator device. Each code can only be used once.
            </p>

            <div className="p-4 bg-gray-700/50 rounded-lg mb-4">
              {backupCodes.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {backupCodes.map((code, index) => (
                    <code key={index} className="p-2 bg-gray-800 rounded text-center text-sm font-mono text-white">
                      {code}
                    </code>
                  ))}
                </div>
              ) : (
                <p className="text-gray-400 text-center text-sm">
                  Backup codes are not available. Regenerate them if needed.
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={copyBackupCodes}
                disabled={backupCodes.length === 0}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                <div className="flex items-center justify-center space-x-2">
                  <Icon name="Copy" className="w-4 h-4" />
                  <span>Copy</span>
                </div>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={downloadBackupCodes}
                disabled={backupCodes.length === 0}
                className="flex-1 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                <div className="flex items-center justify-center space-x-2">
                  <Icon name="Download" className="w-4 h-4" />
                  <span>Download</span>
                </div>
              </motion.button>
            </div>

            <div className="flex justify-end mt-6">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowBackupCodes(false)}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
              >
                Close
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default PrivacySettings;