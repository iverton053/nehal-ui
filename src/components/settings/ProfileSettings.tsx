import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore, ProfileSettings as ProfileSettingsType } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import { getAuthToken } from '../../utils/authStorage';
import Icon from '../Icon';

// Profile statistics interface
interface ProfileStats {
  daysActive: number;
  settingsChanges: number;
  sectionsConfigured: number;
  lastActive: string;
}

// API service for password change
const profileApiService = {
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Password change error:', error);
      return { success: false, error: 'Failed to change password' };
    }
  },

  async deleteAccount(password: string, confirmation: string = 'DELETE'): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/auth/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({ password, confirmation }),
      });
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Account deletion error:', error);
      return { success: false, error: 'Failed to delete account' };
    }
  },

  async resetProfile(): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/settings/reset/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
      });
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Profile reset error:', error);
      return { success: false, error: 'Failed to reset profile' };
    }
  },
};

const ProfileSettings: React.FC = () => {
  const { settings, updateSettings, resetSettings, history: settingsHistory } = useSettingsStore();
  const { profile } = settings;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(profile.avatar || '');
  const [isUploading, setIsUploading] = useState(false);

  // Sync avatarPreview with profile.avatar when it changes (e.g., loaded from API)
  useEffect(() => {
    if (profile.avatar !== avatarPreview) {
      setAvatarPreview(profile.avatar || '');
    }
  }, [profile.avatar]);

  // Password change state
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Account deletion state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Reset profile state
  const [isResetting, setIsResetting] = useState(false);

  // Profile save status state
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup save timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  // Save profile to backend with debounce
  const saveProfileToBackend = useCallback(async (data: Partial<ProfileSettingsType>) => {
    setSavingProfile(true);
    setProfileSaveError(null);
    setProfileSaveSuccess(false);

    try {
      const response = await settingsApiService.updateProfile(data);
      if (response.success) {
        setProfileSaveSuccess(true);
        setTimeout(() => setProfileSaveSuccess(false), 2000);
      } else {
        setProfileSaveError(response.error || 'Failed to save profile');
      }
    } catch (error) {
      setProfileSaveError('Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  }, []);

  // Debounced profile save
  const debouncedSaveProfile = useCallback((data: Partial<ProfileSettingsType>) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveProfileToBackend(data);
    }, 500);
  }, [saveProfileToBackend]);

  // Profile statistics - computed from real data
  const profileStats = useMemo<ProfileStats>(() => {
    // Get user creation date from localStorage
    let daysActive = 0;
    try {
      const authSession = localStorage.getItem('auth_session');
      if (authSession) {
        const { user } = JSON.parse(authSession);
        if (user?.created_at) {
          const createdDate = new Date(user.created_at);
          const now = new Date();
          daysActive = Math.max(1, Math.floor((now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)));
        }
      }
    } catch (e) {
      daysActive = 1;
    }

    // Count settings changes from history
    const settingsChanges = settingsHistory?.length || 0;

    // Count configured sections (sections with non-default values)
    const configuredSections = [
      settings.profile?.firstName || settings.profile?.lastName,
      settings.notifications?.emailNotifications !== undefined,
      settings.dashboard?.layout,
      settings.privacy?.dataCollection !== undefined,
      settings.emailMarketing?.senderName,
      settings.socialMedia?.autoSchedule !== undefined,
      settings.crm?.leadScoring !== undefined,
      settings.aiContent?.defaultTone,
      settings.integrations?.webhookEnabled !== undefined,
      settings.financial?.defaultCurrency,
    ].filter(Boolean).length;

    // Get last active time
    const lastActive = settingsHistory && settingsHistory.length > 0
      ? new Date(settingsHistory[settingsHistory.length - 1]?.timestamp || Date.now()).toLocaleDateString()
      : 'Today';

    return {
      daysActive,
      settingsChanges,
      sectionsConfigured: configuredSections,
      lastActive
    };
  }, [settings, settingsHistory]);

  const timezones = [
    'UTC',
    'America/New_York',
    'America/Los_Angeles',
    'America/Chicago',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney',
    'Pacific/Auckland',
  ];

  const locales = [
    { code: 'en-US', name: 'English (US)' },
    { code: 'en-GB', name: 'English (UK)' },
    { code: 'es-ES', name: 'Español' },
    { code: 'fr-FR', name: 'Français' },
    { code: 'de-DE', name: 'Deutsch' },
    { code: 'it-IT', name: 'Italiano' },
    { code: 'pt-BR', name: 'Português (Brasil)' },
    { code: 'ja-JP', name: '日本語' },
    { code: 'ko-KR', name: '한국어' },
    { code: 'zh-CN', name: '中文 (简体)' },
  ];

  const handleInputChange = (field: keyof typeof profile, value: string) => {
    updateSettings('profile', { [field]: value });
    // Save to backend
    debouncedSaveProfile({ [field]: value });
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB
      alert('File size must be less than 5MB');
      return;
    }

    setIsUploading(true);
    try {
      // Import API service
      const { default: settingsApiService } = await import('../../services/settingsApiService');

      // Upload to backend
      const response = await settingsApiService.uploadAvatar(file);

      if (response.success && response.data) {
        // Update with server path
        const avatarUrl = response.data.avatar;
        setAvatarPreview(avatarUrl);
        updateSettings('profile', { avatar: avatarUrl });
      } else {
        throw new Error(response.error || 'Upload failed');
      }
    } catch (error) {
      console.error('Avatar upload error:', error);
      alert('Failed to upload avatar: ' + (error instanceof Error ? error.message : 'Unknown error'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleAvatarRemove = async () => {
    try {
      // Import API service
      const { default: settingsApiService } = await import('../../services/settingsApiService');

      // Delete from backend
      await settingsApiService.deleteAvatar();

      setAvatarPreview('');
      updateSettings('profile', { avatar: '' });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Avatar delete error:', error);
      alert('Failed to delete avatar');
    }
  };

  const handlePasswordChange = async () => {
    setPasswordError(null);
    setPasswordSuccess(null);

    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All fields are required');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters');
      return;
    }

    // Check password strength
    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*]/.test(newPassword);

    if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecial) {
      setPasswordError('Password must include uppercase, lowercase, number, and special character');
      return;
    }

    setIsChangingPassword(true);
    try {
      const result = await profileApiService.changePassword(currentPassword, newPassword);

      if (result.success) {
        setPasswordSuccess('Password changed successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowPasswordForm(false);
      } else {
        setPasswordError(result.error || 'Failed to change password');
      }
    } catch (error) {
      setPasswordError('An unexpected error occurred');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleResetProfile = async () => {
    if (!confirm('Are you sure you want to reset your profile settings to default?')) {
      return;
    }

    setIsResetting(true);
    try {
      const result = await profileApiService.resetProfile();

      if (result.success) {
        resetSettings('profile');
        setAvatarPreview('');
        alert('Profile reset successfully');
      } else {
        alert(result.error || 'Failed to reset profile');
      }
    } catch (error) {
      alert('An unexpected error occurred');
    } finally {
      setIsResetting(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteError(null);

    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type DELETE to confirm');
      return;
    }

    if (!deletePassword) {
      setDeleteError('Please enter your password');
      return;
    }

    setIsDeletingAccount(true);
    try {
      const result = await profileApiService.deleteAccount(deletePassword);

      if (result.success) {
        // Clear all data and redirect to login
        localStorage.clear();
        window.location.href = '/login';
      } else {
        setDeleteError(result.error || 'Failed to delete account');
      }
    } catch (error) {
      setDeleteError('An unexpected error occurred');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Profile Save Status Indicator */}
      {(savingProfile || profileSaveError || profileSaveSuccess) && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg flex items-center space-x-2 ${
            profileSaveError
              ? 'bg-red-500/20 border border-red-500/30'
              : profileSaveSuccess
              ? 'bg-green-500/20 border border-green-500/30'
              : 'bg-blue-500/20 border border-blue-500/30'
          }`}
        >
          {savingProfile && <Icon name="Loader" className="w-4 h-4 text-blue-400 animate-spin" />}
          {profileSaveSuccess && <Icon name="CheckCircle" className="w-4 h-4 text-green-400" />}
          {profileSaveError && <Icon name="AlertCircle" className="w-4 h-4 text-red-400" />}
          <span className={`text-sm ${profileSaveError ? 'text-red-300' : profileSaveSuccess ? 'text-green-300' : 'text-blue-300'}`}>
            {savingProfile ? 'Saving...' : profileSaveSuccess ? 'Profile saved' : profileSaveError}
          </span>
        </motion.div>
      )}

      {/* Profile Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="User" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Profile Information</h3>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Avatar Section */}
          <div className="lg:col-span-1">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Profile Picture
            </label>
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Profile"
                    loading="lazy"
                    className="w-24 h-24 rounded-full object-cover border-2 border-purple-500/50"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gradient-to-br from-purple-500 to-purple-700 rounded-full flex items-center justify-center border-2 border-purple-500/50">
                    <span className="text-white font-bold text-2xl">
                      {profile.displayName?.[0]?.toUpperCase() || 'U'}
                    </span>
                  </div>
                )}
                {isUploading && (
                  <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="px-3 py-1 bg-purple-600 text-white text-sm rounded-md hover:bg-purple-700 transition-colors disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Upload'}
                </motion.button>
                {avatarPreview && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAvatarRemove}
                    className="px-3 py-1 bg-gray-700 text-white text-sm rounded-md hover:bg-gray-600 transition-colors"
                  >
                    Remove
                  </motion.button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
              <p className="text-xs text-gray-500 text-center">
                JPG, PNG up to 5MB
              </p>
            </div>
          </div>

          {/* Basic Information */}
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Display Name *
                </label>
                <input
                  type="text"
                  value={profile.displayName}
                  onChange={(e) => handleInputChange('displayName', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                  placeholder="Your display name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                  placeholder="your.email@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Job Title
                </label>
                <input
                  type="text"
                  value={profile.jobTitle}
                  onChange={(e) => handleInputChange('jobTitle', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                  placeholder="Your job title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Company
                </label>
                <input
                  type="text"
                  value={profile.company}
                  onChange={(e) => handleInputChange('company', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                  placeholder="Your company"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Bio
              </label>
              <textarea
                value={profile.bio}
                onChange={(e) => handleInputChange('bio', e.target.value)}
                rows={4}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
                placeholder="Tell us about yourself..."
              />
              <p className="text-xs text-gray-500 mt-1">
                {profile.bio.length}/500 characters
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Localization Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Globe" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Localization</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Timezone
            </label>
            <select
              value={profile.timezone}
              onChange={(e) => handleInputChange('timezone', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              {timezones.map((tz) => (
                <option key={tz} value={tz} className="bg-gray-800">
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Language
            </label>
            <select
              value={profile.locale}
              onChange={(e) => handleInputChange('locale', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              {locales.map((locale) => (
                <option key={locale.code} value={locale.code} className="bg-gray-800">
                  {locale.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 p-4 bg-blue-900/20 border border-blue-700/50 rounded-lg">
          <div className="flex items-start space-x-2">
            <Icon name="Info" className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-200">
              <p className="font-medium mb-1">Current Time & Format</p>
              <p className="text-blue-300">
                {new Date().toLocaleString(profile.locale, { 
                  timeZone: profile.timezone,
                  dateStyle: 'full',
                  timeStyle: 'medium'
                })}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Password Change Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Icon name="Lock" className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Password</h3>
          </div>
          {!showPasswordForm && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowPasswordForm(true)}
              className="px-4 py-2 bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors"
            >
              Change Password
            </motion.button>
          )}
        </div>

        {passwordSuccess && (
          <div className="mb-4 p-3 bg-green-900/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center space-x-2 text-green-400">
              <Icon name="Check" className="w-4 h-4" />
              <span className="text-sm">{passwordSuccess}</span>
            </div>
          </div>
        )}

        {showPasswordForm ? (
          <div className="space-y-4">
            {passwordError && (
              <div className="p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
                <div className="flex items-center space-x-2 text-red-400">
                  <Icon name="AlertCircle" className="w-4 h-4" />
                  <span className="text-sm">{passwordError}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Current Password
              </label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                placeholder="Enter new password"
              />
              <p className="text-xs text-gray-500 mt-1">
                Must be 8+ characters with uppercase, lowercase, number, and special character
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                placeholder="Confirm new password"
              />
            </div>

            <div className="flex space-x-3 pt-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setShowPasswordForm(false);
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmPassword('');
                  setPasswordError(null);
                }}
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handlePasswordChange}
                disabled={isChangingPassword}
                className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
              >
                {isChangingPassword ? 'Updating...' : 'Update Password'}
              </motion.button>
            </div>
          </div>
        ) : (
          <p className="text-gray-400 text-sm">
            We recommend using a strong, unique password that you don't use elsewhere.
          </p>
        )}
      </motion.div>

      {/* Profile Statistics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="BarChart3" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Profile Statistics</h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
            <div className="text-2xl font-bold text-purple-400 mb-1">
              {profileStats.daysActive}
            </div>
            <div className="text-xs text-gray-400">Days Active</div>
          </div>

          <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
            <div className="text-2xl font-bold text-green-400 mb-1">
              {profileStats.settingsChanges}
            </div>
            <div className="text-xs text-gray-400">Settings Changes</div>
          </div>

          <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
            <div className="text-2xl font-bold text-blue-400 mb-1">
              {profileStats.sectionsConfigured}
            </div>
            <div className="text-xs text-gray-400">Sections Configured</div>
          </div>

          <div className="text-center p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
            <div className="text-2xl font-bold text-yellow-400 mb-1">
              {profileStats.lastActive}
            </div>
            <div className="text-xs text-gray-400">Last Active</div>
          </div>
        </div>
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect rounded-2xl p-6 border border-red-500/20 bg-red-900/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="AlertTriangle" className="w-5 h-5 text-red-400" />
          <h3 className="text-lg font-semibold text-white">Danger Zone</h3>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-red-900/20 border border-red-700/30 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-red-200 font-medium">Reset Profile</h4>
                <p className="text-red-300 text-sm mt-1">
                  Reset all profile settings to default values
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleResetProfile}
                disabled={isResetting}
                className="px-4 py-2 bg-red-600/20 text-red-200 border border-red-500/30 rounded-lg hover:bg-red-600/30 transition-colors disabled:opacity-50"
              >
                {isResetting ? 'Resetting...' : 'Reset Profile'}
              </motion.button>
            </div>
          </div>

          <div className="p-4 bg-red-900/20 border border-red-700/30 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-red-200 font-medium">Delete Account</h4>
                <p className="text-red-300 text-sm mt-1">
                  Permanently delete your account and all associated data
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete Account
              </motion.button>
            </div>
          </div>

          {/* Delete Account Confirmation */}
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 bg-red-950/50 border border-red-700/50 rounded-lg space-y-4"
            >
              <div className="flex items-start space-x-3">
                <Icon name="AlertCircle" className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-red-200 font-medium">This action cannot be undone</h4>
                  <p className="text-red-300 text-sm mt-1">
                    All your data, including projects, clients, invoices, and settings will be permanently deleted.
                  </p>
                </div>
              </div>

              {deleteError && (
                <div className="p-3 bg-red-900/30 border border-red-500/30 rounded-lg">
                  <span className="text-red-400 text-sm">{deleteError}</span>
                </div>
              )}

              <div>
                <label className="block text-sm text-red-300 mb-2">
                  Enter your password to confirm
                </label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full px-4 py-2 bg-red-950/50 border border-red-700/50 rounded-lg text-white placeholder-red-400/50 focus:outline-none focus:ring-2 focus:ring-red-500/50"
                  placeholder="Your password"
                />
              </div>

              <div>
                <label className="block text-sm text-red-300 mb-2">
                  Type <span className="font-mono font-bold">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="w-full px-4 py-2 bg-red-950/50 border border-red-700/50 rounded-lg text-white placeholder-red-400/50 focus:outline-none focus:ring-2 focus:ring-red-500/50 font-mono"
                  placeholder="DELETE"
                />
              </div>

              <div className="flex space-x-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeletePassword('');
                    setDeleteConfirmText('');
                    setDeleteError(null);
                  }}
                  className="flex-1 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDeleteAccount}
                  disabled={isDeletingAccount || deleteConfirmText !== 'DELETE'}
                  className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDeletingAccount ? 'Deleting...' : 'Permanently Delete'}
                </motion.button>
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ProfileSettings;