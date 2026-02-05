import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import userRoleService from '../../services/userRoleService';
import { getAuthToken } from '../../utils/authStorage';
import Icon from '../Icon';

// Default data for initial state
const defaultSystemHealth = {
  uptime: 'Loading...',
  cpuUsage: 0,
  memoryUsage: 0,
  diskUsage: 0,
  activeUsers: 0,
  lastUpdated: new Date().toISOString(),
  status: 'healthy' as const,
  services: [
    { name: 'API Server', status: 'online' as const },
    { name: 'Database', status: 'online' as const },
    { name: 'Cache', status: 'online' as const },
    { name: 'File Storage', status: 'online' as const },
  ],
};

// System Metrics API Service - connects to backend /api/system/ endpoints
const systemApiService = {
  async getSystemHealth(): Promise<{
    uptime: string;
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
    activeUsers: number;
    lastUpdated: string;
    status: 'healthy' | 'warning' | 'critical';
    services: { name: string; status: 'online' | 'offline' | 'degraded' }[];
  }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/system/health', {
        credentials: 'include',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });
      if (!response.ok) {
        // If admin endpoint fails, try public health check
        const publicResponse = await fetch('/api/health');
        if (publicResponse.ok) {
          const data = await publicResponse.json();
          return {
            ...defaultSystemHealth,
            status: data.status === 'OK' ? 'healthy' : 'warning',
            lastUpdated: data.timestamp || new Date().toISOString(),
          };
        }
        return defaultSystemHealth;
      }
      const result = await response.json();
      return result.data || defaultSystemHealth;
    } catch (error) {
      console.warn('System health endpoint error:', error);
      return defaultSystemHealth;
    }
  },

  async getSystemLogs(level: string, limit: number = 100): Promise<{
    logs: { timestamp: string; level: string; message: string; source: string }[];
  }> {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/system/logs?level=${level}&limit=${limit}`, {
        credentials: 'include',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });
      if (!response.ok) return { logs: [] };
      const result = await response.json();
      return result.data || { logs: [] };
    } catch (error) {
      console.warn('System logs endpoint error:', error);
      return { logs: [] };
    }
  },

  async triggerBackup(): Promise<{ success: boolean; backupId: string; message: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/system/backup', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });
      if (!response.ok) {
        return { success: false, backupId: '', message: 'Failed to trigger backup. Check admin permissions.' };
      }
      const result = await response.json();
      return {
        success: result.success,
        backupId: result.data?.backupId || '',
        message: result.data?.message || 'Backup initiated',
      };
    } catch (error) {
      console.error('Backup trigger error:', error);
      return { success: false, backupId: '', message: 'Backup request failed' };
    }
  },

  async getBackupHistory(): Promise<{
    backups: { id: string; timestamp: string; size: string; status: 'completed' | 'failed' | 'in_progress' }[];
  }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/system/backups', {
        credentials: 'include',
        headers: {
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
      });
      if (!response.ok) return { backups: [] };
      const result = await response.json();
      return result.data || { backups: [] };
    } catch (error) {
      console.warn('Backup history endpoint error:', error);
      return { backups: [] };
    }
  },

  async updateSystemSettings(settings: any): Promise<{ success: boolean }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/settings/system', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify(settings),
      });
      if (!response.ok) {
        console.error('Failed to update system settings');
        return { success: false };
      }
      const result = await response.json();
      return { success: result.success };
    } catch (error) {
      console.error('System settings update error:', error);
      return { success: false };
    }
  },
};

interface SystemStats {
  uptime: string;
  cpuUsage: number;
  memoryUsage: number;
  diskUsage: number;
  activeUsers: number;
  lastUpdated: string;
  status: 'healthy' | 'warning' | 'critical';
  services: { name: string; status: 'online' | 'offline' | 'degraded' }[];
}

const SystemSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { system } = settings;
  const [activeSection, setActiveSection] = useState<'health' | 'users' | 'backup' | 'branding'>('health');
  const [logoPreview, setLogoPreview] = useState<string>('');

  // System Health State
  const [systemStats, setSystemStats] = useState<SystemStats>({
    uptime: '-',
    cpuUsage: 0,
    memoryUsage: 0,
    diskUsage: 0,
    activeUsers: 0,
    lastUpdated: '',
    status: 'healthy',
    services: [],
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [refreshInterval, setRefreshInterval] = useState(30); // seconds
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');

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
  const saveToBackend = useCallback(async (data: Partial<typeof system>) => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);

    try {
      const result = await systemApiService.updateSystemSettings(data);
      if (result.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      } else {
        setSaveError('Failed to save system settings');
      }
    } catch (error) {
      setSaveError('Failed to save system settings');
    } finally {
      setSaving(false);
    }
  }, []);

  // Debounced save
  const debouncedSave = useCallback((data: Partial<typeof system>) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveToBackend(data);
    }, 500);
  }, [saveToBackend]);

  // Fetch system health metrics
  const fetchSystemHealth = useCallback(async () => {
    try {
      setStatsError('');
      const data = await systemApiService.getSystemHealth();
      setSystemStats(data);
    } catch (error: any) {
      setStatsError(error.message || 'Failed to load system metrics');
      // Fallback to simulated data if API fails
      setSystemStats({
        uptime: 'Unavailable',
        cpuUsage: 0,
        memoryUsage: 0,
        diskUsage: 0,
        activeUsers: 0,
        lastUpdated: new Date().toISOString(),
        status: 'warning',
        services: [],
      });
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Initial fetch and auto-refresh
  useEffect(() => {
    fetchSystemHealth();

    const interval = setInterval(() => {
      fetchSystemHealth();
    }, refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [fetchSystemHealth, refreshInterval]);

  // Trigger manual backup
  const handleBackup = async () => {
    setIsBackingUp(true);
    setBackupMessage('');

    try {
      const result = await systemApiService.triggerBackup();
      setBackupMessage(result.message || 'Backup initiated successfully');
    } catch (error: any) {
      setBackupMessage(error.message || 'Failed to initiate backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleInputChange = (field: keyof typeof system, value: any) => {
    // Check permissions for company branding fields
    const brandingFields = ['companyName', 'companyLogo', 'companyDomain', 'brandPrimaryColor', 'brandSecondaryColor', 'loginPageMessage', 'customFooter', 'whiteLabel', 'customFavicon', 'companyAddress', 'companyPhone', 'supportEmail'];

    if (brandingFields.includes(field) && !userRoleService.canModifyCompanyBranding()) {
      alert('Only administrators can modify company branding settings.');
      return;
    }

    updateSettings('system', { [field]: value });
    // Save to backend
    debouncedSave({ [field]: value });
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // 2MB limit
        alert('Logo file size must be less than 2MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        const logoUrl = e.target?.result as string;
        setLogoPreview(logoUrl);
        handleInputChange('companyLogo', logoUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const canAccessSystemSettings = userRoleService.canAccessSystemSettings();
  const canModifyBranding = userRoleService.canModifyCompanyBranding();

  // Helper function to get color based on usage percentage
  const getUsageColor = (usage: number) => {
    if (usage >= 90) return 'text-red-400';
    if (usage >= 70) return 'text-yellow-400';
    return 'text-green-400';
  };

  // Helper function to get status badge color
  const getStatusColor = (status: 'healthy' | 'warning' | 'critical' | 'online' | 'offline' | 'degraded') => {
    switch (status) {
      case 'healthy':
      case 'online':
        return 'bg-green-500';
      case 'warning':
      case 'degraded':
        return 'bg-yellow-500';
      case 'critical':
      case 'offline':
        return 'bg-red-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (!canAccessSystemSettings) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Icon name="Lock" className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Access Restricted</h3>
          <p className="text-gray-400">{userRoleService.getAccessWarningMessage('System Settings')}</p>
        </div>
      </div>
    );
  }

  const sections = [
    { id: 'health', label: 'System Health', icon: 'Activity' },
    { id: 'users', label: 'User Management', icon: 'Users' },
    { id: 'backup', label: 'Backup & Security', icon: 'HardDrive' },
    { id: 'branding', label: 'Company Branding', icon: 'Palette' }
  ];

  return (
    <div className="max-w-6xl mx-auto">
      {/* Section Navigation */}
      <div className="flex flex-wrap gap-2 mb-8 p-1 bg-gray-800/50 rounded-lg">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id as any)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all text-sm font-medium ${
              activeSection === section.id
                ? 'bg-purple-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <Icon name={section.icon} className="w-4 h-4" />
            <span>{section.label}</span>
            {section.id === 'branding' && !canModifyBranding && (
              <Icon name="Lock" className="w-3 h-3" />
            )}
          </button>
        ))}
      </div>

      {/* Save Status Indicator */}
      {(saving || saveError || saveSuccess) && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-6 p-3 rounded-lg flex items-center space-x-2 ${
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

      <div className="space-y-8">
        {/* System Health */}
        {activeSection === 'health' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Main Health Card */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <Icon name="Activity" className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-semibold text-white">System Health</h3>
                  {!statsLoading && (
                    <span className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                      systemStats.status === 'healthy' ? 'bg-green-500/20 text-green-300' :
                      systemStats.status === 'warning' ? 'bg-yellow-500/20 text-yellow-300' :
                      'bg-red-500/20 text-red-300'
                    }`}>
                      <span className={`w-2 h-2 rounded-full ${getStatusColor(systemStats.status)}`}></span>
                      <span className="capitalize">{systemStats.status}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-3">
                  <select
                    value={refreshInterval}
                    onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-sm text-white focus:outline-none"
                  >
                    <option value={10}>10s refresh</option>
                    <option value={30}>30s refresh</option>
                    <option value={60}>1m refresh</option>
                    <option value={300}>5m refresh</option>
                  </select>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={fetchSystemHealth}
                    disabled={statsLoading}
                    className="p-2 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors disabled:opacity-50"
                  >
                    <Icon name="RefreshCw" className={`w-4 h-4 text-gray-300 ${statsLoading ? 'animate-spin' : ''}`} />
                  </motion.button>
                </div>
              </div>

              {statsError && (
                <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-yellow-300 text-sm flex items-center space-x-2">
                  <Icon name="AlertTriangle" className="w-4 h-4" />
                  <span>{statsError} - Showing cached data</span>
                </div>
              )}

              {statsLoading ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30 animate-pulse">
                      <div className="text-center">
                        <div className="h-8 w-16 bg-gray-700 rounded mx-auto mb-2"></div>
                        <div className="h-3 w-20 bg-gray-700 rounded mx-auto"></div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 mb-6">
                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
                      <div className="text-center">
                        <div className={`text-2xl font-bold mb-1 ${getUsageColor(systemStats.cpuUsage)}`}>
                          {systemStats.cpuUsage}%
                        </div>
                        <div className="text-xs text-gray-400">CPU Usage</div>
                        <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${systemStats.cpuUsage >= 90 ? 'bg-red-500' : systemStats.cpuUsage >= 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${systemStats.cpuUsage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
                      <div className="text-center">
                        <div className={`text-2xl font-bold mb-1 ${getUsageColor(systemStats.memoryUsage)}`}>
                          {systemStats.memoryUsage}%
                        </div>
                        <div className="text-xs text-gray-400">Memory</div>
                        <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${systemStats.memoryUsage >= 90 ? 'bg-red-500' : systemStats.memoryUsage >= 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${systemStats.memoryUsage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
                      <div className="text-center">
                        <div className={`text-2xl font-bold mb-1 ${getUsageColor(systemStats.diskUsage)}`}>
                          {systemStats.diskUsage}%
                        </div>
                        <div className="text-xs text-gray-400">Disk Usage</div>
                        <div className="mt-2 h-1 bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${systemStats.diskUsage >= 90 ? 'bg-red-500' : systemStats.diskUsage >= 70 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${systemStats.diskUsage}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-purple-400 mb-1">{systemStats.activeUsers}</div>
                        <div className="text-xs text-gray-400">Active Users</div>
                      </div>
                    </div>

                    <div className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/30">
                      <div className="text-center">
                        <div className="text-lg font-bold text-blue-400 mb-1">{systemStats.uptime}</div>
                        <div className="text-xs text-gray-400">Uptime</div>
                      </div>
                    </div>
                  </div>

                  {systemStats.lastUpdated && (
                    <div className="text-xs text-gray-500 text-right mb-4">
                      Last updated: {new Date(systemStats.lastUpdated).toLocaleString()}
                    </div>
                  )}
                </>
              )}

              {/* Services Status */}
              {systemStats.services.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-700/50">
                  <h4 className="text-sm font-medium text-gray-300 mb-3">Services Status</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {systemStats.services.map((service, index) => (
                      <div key={index} className="flex items-center space-x-2 p-2 bg-gray-800/30 rounded-lg">
                        <span className={`w-2 h-2 rounded-full ${getStatusColor(service.status)}`}></span>
                        <span className="text-sm text-gray-300">{service.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Health Settings */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Icon name="Settings" className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Health Monitoring Settings</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={system.systemHealthAlerts}
                    onChange={(e) => handleInputChange('systemHealthAlerts', e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-300">Health Alerts</div>
                    <div className="text-xs text-gray-500">Get notified when metrics exceed thresholds</div>
                  </div>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={system.rateLimiting}
                    onChange={(e) => handleInputChange('rateLimiting', e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-300">Rate Limiting</div>
                    <div className="text-xs text-gray-500">Protect API from excessive requests</div>
                  </div>
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {/* User Management */}
        {activeSection === 'users' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center space-x-3 mb-6">
              <Icon name="Users" className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-semibold text-white">User Management</h3>
            </div>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Max Users Per Organization
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="range"
                    min="10"
                    max="1000"
                    step="10"
                    value={system.maxUsersPerOrg}
                    onChange={(e) => handleInputChange('maxUsersPerOrg', parseInt(e.target.value))}
                    className="flex-1"
                  />
                  <span className="text-white font-mono w-12 text-right">{system.maxUsersPerOrg}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={system.allowNewUsers}
                    onChange={(e) => handleInputChange('allowNewUsers', e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-300">Allow New Users</div>
                    <div className="text-xs text-gray-500">Enable user registration</div>
                  </div>
                </label>

                <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800/30 transition-colors">
                  <input
                    type="checkbox"
                    checked={system.maintenanceMode}
                    onChange={(e) => handleInputChange('maintenanceMode', e.target.checked)}
                    className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-300">Maintenance Mode</div>
                    <div className="text-xs text-gray-500">Enable maintenance mode</div>
                  </div>
                </label>
              </div>
            </div>
          </motion.div>
        )}

        {/* Backup & Security */}
        {activeSection === 'backup' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Manual Backup */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <Icon name="Database" className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-semibold text-white">Manual Backup</h3>
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleBackup}
                  disabled={isBackingUp}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 flex items-center space-x-2"
                >
                  {isBackingUp ? (
                    <>
                      <Icon name="Loader" className="w-4 h-4 animate-spin" />
                      <span>Backing up...</span>
                    </>
                  ) : (
                    <>
                      <Icon name="Download" className="w-4 h-4" />
                      <span>Create Backup</span>
                    </>
                  )}
                </motion.button>
              </div>

              {backupMessage && (
                <div className={`p-3 rounded-lg text-sm ${
                  backupMessage.toLowerCase().includes('failed') || backupMessage.toLowerCase().includes('error')
                    ? 'bg-red-500/10 border border-red-500/30 text-red-300'
                    : 'bg-green-500/10 border border-green-500/30 text-green-300'
                }`}>
                  {backupMessage}
                </div>
              )}

              <p className="text-gray-400 text-sm">
                Create an instant backup of all your data including settings, clients, projects, and invoices.
              </p>
            </div>

            {/* Backup Settings */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Icon name="HardDrive" className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Backup Settings</h3>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    Automatic Backup Frequency
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {['hourly', 'daily', 'weekly'].map((freq) => (
                      <motion.div
                        key={freq}
                        whileHover={{ scale: 1.02 }}
                        onClick={() => handleInputChange('backupFrequency', freq)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all text-center ${
                          system.backupFrequency === freq
                            ? 'border-purple-500 bg-purple-500/10'
                            : 'border-gray-700 hover:border-gray-600'
                        }`}
                      >
                        <div className="font-medium text-white capitalize">{freq}</div>
                      </motion.div>
                    ))}
                  </div>
                </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Security Level
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'basic', label: 'Basic' },
                    { value: 'standard', label: 'Standard' },
                    { value: 'high', label: 'High' }
                  ].map((level) => (
                    <motion.div
                      key={level.value}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => handleInputChange('securityLevel', level.value)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all text-center ${
                        system.securityLevel === level.value
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <div className="font-medium text-white">{level.label}</div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Log Level
                </label>
                <select
                  value={system.logLevel}
                  onChange={(e) => handleInputChange('logLevel', e.target.value)}
                  className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                >
                  <option value="error">Error</option>
                  <option value="warn">Warning</option>
                  <option value="info">Info</option>
                  <option value="debug">Debug</option>
                </select>
              </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Company Branding - Admin Only */}
        {activeSection === 'branding' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {!canModifyBranding && (
              <div className="glass-effect rounded-2xl p-6 border border-red-500/20 bg-red-900/10">
                <div className="flex items-center space-x-3 mb-4">
                  <Icon name="Lock" className="w-5 h-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-red-400">Access Restricted</h3>
                </div>
                <p className="text-gray-400">{userRoleService.getAccessWarningMessage('Company Branding')}</p>
              </div>
            )}

            {/* Company Information */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Icon name="Building" className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Company Information</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Company Name</label>
                  <input
                    type="text"
                    value={system.companyName}
                    onChange={(e) => handleInputChange('companyName', e.target.value)}
                    disabled={!canModifyBranding}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="Your Company Name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Domain</label>
                  <input
                    type="text"
                    value={system.companyDomain}
                    onChange={(e) => handleInputChange('companyDomain', e.target.value)}
                    disabled={!canModifyBranding}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="company.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Support Email</label>
                  <input
                    type="email"
                    value={system.supportEmail}
                    onChange={(e) => handleInputChange('supportEmail', e.target.value)}
                    disabled={!canModifyBranding}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="support@company.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Phone</label>
                  <input
                    type="tel"
                    value={system.companyPhone}
                    onChange={(e) => handleInputChange('companyPhone', e.target.value)}
                    disabled={!canModifyBranding}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Address</label>
                  <textarea
                    value={system.companyAddress}
                    onChange={(e) => handleInputChange('companyAddress', e.target.value)}
                    disabled={!canModifyBranding}
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="Company address"
                  />
                </div>
              </div>
            </div>

            {/* Visual Branding */}
            <div className="glass-effect rounded-2xl p-6 border border-white/10">
              <div className="flex items-center space-x-3 mb-6">
                <Icon name="Palette" className="w-5 h-5 text-purple-400" />
                <h3 className="text-lg font-semibold text-white">Visual Branding</h3>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Company Logo</label>
                  <div className="space-y-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={!canModifyBranding}
                      className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-purple-600 file:text-white hover:file:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    {(system.companyLogo || logoPreview) && (
                      <div className="w-32 h-32 bg-gray-800/50 rounded-lg border border-gray-700 flex items-center justify-center overflow-hidden">
                        <img
                          src={logoPreview || system.companyLogo}
                          alt="Company Logo"
                          loading="lazy"
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Primary Brand Color</label>
                    <div className="flex items-center space-x-3">
                      <input
                        type="color"
                        value={system.brandPrimaryColor}
                        onChange={(e) => handleInputChange('brandPrimaryColor', e.target.value)}
                        disabled={!canModifyBranding}
                        className="w-12 h-12 rounded-lg border border-gray-700 bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <input
                        type="text"
                        value={system.brandPrimaryColor}
                        onChange={(e) => handleInputChange('brandPrimaryColor', e.target.value)}
                        disabled={!canModifyBranding}
                        className="flex-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed font-mono text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Secondary Brand Color</label>
                    <div className="flex items-center space-x-3">
                      <input
                        type="color"
                        value={system.brandSecondaryColor}
                        onChange={(e) => handleInputChange('brandSecondaryColor', e.target.value)}
                        disabled={!canModifyBranding}
                        className="w-12 h-12 rounded-lg border border-gray-700 bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                      <input
                        type="text"
                        value={system.brandSecondaryColor}
                        onChange={(e) => handleInputChange('brandSecondaryColor', e.target.value)}
                        disabled={!canModifyBranding}
                        className="flex-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Login Page Message</label>
                  <input
                    type="text"
                    value={system.loginPageMessage}
                    onChange={(e) => handleInputChange('loginPageMessage', e.target.value)}
                    disabled={!canModifyBranding}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="Welcome message for login page"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-sm font-medium text-gray-300 mb-2">Custom Footer</label>
                  <textarea
                    value={system.customFooter}
                    onChange={(e) => handleInputChange('customFooter', e.target.value)}
                    disabled={!canModifyBranding}
                    rows={3}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    placeholder="Custom footer content (HTML allowed)"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label className="flex items-center space-x-3 cursor-pointer p-3 rounded-lg hover:bg-gray-800/30 transition-colors">
                    <input
                      type="checkbox"
                      checked={system.whiteLabel}
                      onChange={(e) => handleInputChange('whiteLabel', e.target.checked)}
                      disabled={!canModifyBranding}
                      className="w-4 h-4 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <div>
                      <div className="text-sm font-medium text-gray-300">White Label Mode</div>
                      <div className="text-xs text-gray-500">Hide Iverton branding and use only company branding</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default SystemSettings;