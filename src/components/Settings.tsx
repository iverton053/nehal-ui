import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSettingsStore } from '../stores/settingsStore';
import Icon from './Icon';
import { ChevronDown } from 'lucide-react';

// Settings category components
import ProfileSettings from './settings/ProfileSettings';
import BillingSettings from './settings/BillingSettings';
import DashboardSettings from './settings/DashboardSettings';
import NotificationSettings from './settings/NotificationSettings';
import PrivacySettings from './settings/PrivacySettings';
import ApplicationSettings from './settings/ApplicationSettings';
import SystemSettings from './settings/SystemSettings';
import SettingsHistory from './settings/SettingsHistory';
import SettingsPresets from './settings/SettingsPresets';
import BackupManager from './enterprise/BackupManager';
import UsageSettings from './settings/UsageSettings';
import { AlertManagementCenter } from './alert-management';
import { SystemMonitoringDashboard } from './system-monitoring';
import EmailMarketingSettings from './settings/EmailMarketingSettings';
import SocialMediaSettings from './settings/SocialMediaSettings';
import CRMSettings from './settings/CRMSettings';
import AIContentSettings from './settings/AIContentSettings';
import IntegrationSettings from './settings/IntegrationSettings';
import FinancialSettings from './settings/FinancialSettings';

interface SettingsTab {
  id: string;
  label: string;
  icon: string;
  component: React.ComponentType;
  description: string;
  permission?: 'admin' | 'manager' | 'user';
  category: 'account' | 'business' | 'platform' | 'admin';
}

interface SettingsCategory {
  id: string;
  label: string;
  color: string;
  iconColor: string;
}

const settingsCategories: SettingsCategory[] = [
  { id: 'account', label: 'Account', color: 'from-blue-500/20 to-transparent', iconColor: 'text-blue-400' },
  { id: 'business', label: 'Business Tools', color: 'from-purple-500/20 to-transparent', iconColor: 'text-purple-400' },
  { id: 'platform', label: 'Platform', color: 'from-emerald-500/20 to-transparent', iconColor: 'text-emerald-400' },
  { id: 'admin', label: 'Administration', color: 'from-amber-500/20 to-transparent', iconColor: 'text-amber-400' },
];

const settingsTabs: SettingsTab[] = [
  // Account Settings
  {
    id: 'profile',
    label: 'Profile',
    icon: 'UserCircle',
    component: ProfileSettings,
    description: 'Manage your personal information and preferences',
    category: 'account',
  },
  {
    id: 'billing',
    label: 'Billing & Subscription',
    icon: 'CreditCard',
    component: BillingSettings,
    description: 'View plan details, payment history, and upgrade options',
    category: 'account',
  },
  {
    id: 'usage',
    label: 'Usage & Limits',
    icon: 'TrendingUp',
    component: UsageSettings,
    description: 'Monitor usage, quotas, and AI credits',
    category: 'account',
  },
  // Business Tools
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'LayoutDashboard',
    component: DashboardSettings,
    description: 'Customize your dashboard appearance and behavior',
    category: 'business',
  },
  {
    id: 'email-marketing',
    label: 'Email Marketing',
    icon: 'Send',
    component: EmailMarketingSettings,
    description: 'Configure email sender settings and tracking',
    category: 'business',
  },
  {
    id: 'social-media',
    label: 'Social Media',
    icon: 'Globe2',
    component: SocialMediaSettings,
    description: 'Manage social posting preferences and defaults',
    category: 'business',
  },
  {
    id: 'crm',
    label: 'CRM & Sales',
    icon: 'Target',
    component: CRMSettings,
    description: 'Configure lead management and deal settings',
    category: 'business',
  },
  {
    id: 'ai-content',
    label: 'AI Content',
    icon: 'Sparkles',
    component: AIContentSettings,
    description: 'Set AI generation tone, voice, and preferences',
    category: 'business',
  },
  {
    id: 'financial',
    label: 'Financial',
    icon: 'Wallet',
    component: FinancialSettings,
    description: 'Invoice settings, tax, and payment configuration',
    category: 'business',
  },
  // Platform Settings
  {
    id: 'notifications',
    label: 'Notifications',
    icon: 'BellRing',
    component: NotificationSettings,
    description: 'Configure notification preferences and delivery',
    category: 'platform',
  },
  {
    id: 'privacy',
    label: 'Privacy & Security',
    icon: 'ShieldCheck',
    component: PrivacySettings,
    description: 'Manage privacy settings and security options',
    category: 'platform',
  },
  {
    id: 'integrations',
    label: 'Integrations & API',
    icon: 'Puzzle',
    component: IntegrationSettings,
    description: 'Webhooks, API settings, and SSO configuration',
    category: 'platform',
  },
  {
    id: 'application',
    label: 'Application',
    icon: 'SlidersHorizontal',
    component: ApplicationSettings,
    description: 'Configure application behavior and performance',
    category: 'platform',
  },
  // Administration
  {
    id: 'system',
    label: 'System',
    icon: 'Server',
    component: SystemSettings,
    description: 'System-wide settings and administration',
    permission: 'admin',
    category: 'admin',
  },
  {
    id: 'presets',
    label: 'Presets',
    icon: 'Layers',
    component: SettingsPresets,
    description: 'Manage settings presets and templates',
    category: 'admin',
  },
  {
    id: 'history',
    label: 'History',
    icon: 'Clock',
    component: SettingsHistory,
    description: 'View settings changes and version history',
    category: 'admin',
  },
  {
    id: 'backup',
    label: 'Backup & Restore',
    icon: 'HardDrive',
    component: BackupManager,
    description: 'Enterprise backup and restore functionality',
    permission: 'admin',
    category: 'admin',
  },
  {
    id: 'alerts',
    label: 'Alert Management',
    icon: 'Bell',
    component: AlertManagementCenter,
    description: 'Manage alerts, notifications, and alert rules',
    permission: 'admin',
    category: 'admin',
  },
  {
    id: 'monitoring',
    label: 'System Monitoring',
    icon: 'Activity',
    component: SystemMonitoringDashboard,
    description: 'Monitor system health, metrics, and performance',
    permission: 'admin',
    category: 'admin',
  },
];

const Settings: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    hasUnsavedChanges,
    lastSaved,
    saveSettings,
    exportSettings,
    importSettings,
    undoLastChange,
    history,
    isLoading,
    error,
  } = useSettingsStore();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportModal, setShowImportModal] = useState(false);

  // Handle tab query parameter from URL
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      // Validate that the tab exists
      const validTabs = ['profile', 'billing', 'usage', 'dashboard', 'notifications', 'privacy',
                         'email-marketing', 'social-media', 'crm', 'ai-content', 'integrations',
                         'financial', 'application', 'system', 'presets', 'history', 'backup'];
      if (validTabs.includes(tabParam)) {
        setActiveTab(tabParam);
      }
      // Clear the tab param from URL after applying
      searchParams.delete('tab');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, setActiveTab]);

  // Mobile detection
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Filter tabs based on user permissions
  const availableTabs = settingsTabs.filter(tab => {
    if (!tab.permission) return true;
    // For now, hardcoded as admin, but this would come from auth store in production
    return tab.permission === 'admin';
  });

  const activeTabData = availableTabs.find(tab => tab.id === activeTab) || availableTabs[0];
  const ActiveComponent = activeTabData.component;

  const handleSave = async () => {
    const success = await saveSettings();
    if (success) {
      console.log('Settings saved successfully');
    }
  };

  const handleExport = () => {
    const settingsData = exportSettings();
    const blob = new Blob([settingsData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iverton-settings-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const success = await importSettings(text);
      if (success) {
        console.log('Settings imported successfully');
      }
    } catch (error) {
      console.error('Failed to import settings:', error);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`flex ${isMobile ? 'flex-col' : ''} h-full overflow-hidden bg-gray-900`}>
      {/* Mobile Header */}
      {isMobile ? (
        <div className="p-4 border-b border-gray-700/50">
          {/* Title and Actions */}
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-bold text-white">Settings</h1>
            <div className="flex items-center space-x-2">
              {hasUnsavedChanges && (
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSave}
                  className="px-3 py-2 min-h-[44px] bg-purple-600 text-white text-sm rounded-lg hover:bg-purple-700 transition-colors"
                  disabled={isLoading}
                >
                  {isLoading ? 'Saving...' : 'Save'}
                </motion.button>
              )}
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowImportModal(true)}
                className="p-3 min-w-[44px] min-h-[44px] text-gray-400 hover:text-white bg-gray-700/50 rounded-lg transition-colors"
                title="Import/Export Settings"
              >
                <Icon name="Download" className="w-5 h-5" />
              </motion.button>
            </div>
          </div>

          {/* Mobile Tab Selector */}
          {(() => {
            const activeCategory = settingsCategories.find(c => c.id === activeTabData.category);
            return (
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="w-full flex items-center justify-between p-3 min-h-[44px] bg-gray-800 border border-gray-700 rounded-lg text-white"
              >
                <div className="flex items-center space-x-3">
                  <Icon name={activeTabData.icon} className={`w-5 h-5 ${activeCategory?.iconColor || 'text-purple-400'}`} />
                  <span className="font-medium">{activeTabData.label}</span>
                  {activeTabData.permission === 'admin' && (
                    <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/20 text-amber-400 rounded">
                      Admin
                    </span>
                  )}
                </div>
                <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${showMobileMenu ? 'rotate-180' : ''}`} />
              </button>
            );
          })()}

          {/* Mobile Dropdown Menu - Grouped by Category */}
          <AnimatePresence>
            {showMobileMenu && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-2 bg-gray-800 border border-gray-700 rounded-lg overflow-hidden max-h-[60vh] overflow-y-auto"
              >
                {settingsCategories.map((category) => {
                  const categoryTabs = availableTabs.filter(tab => tab.category === category.id);
                  if (categoryTabs.length === 0) return null;

                  return (
                    <div key={category.id}>
                      {/* Category Header */}
                      <div className={`px-3 py-2 bg-gradient-to-r ${category.color} border-b border-gray-700/50`}>
                        <span className={`text-xs font-semibold uppercase tracking-wider ${category.iconColor}`}>
                          {category.label}
                        </span>
                      </div>
                      {/* Category Tabs */}
                      {categoryTabs.map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setShowMobileMenu(false);
                          }}
                          className={`w-full flex items-center space-x-3 p-3 min-h-[44px] text-left transition-colors ${
                            activeTab === tab.id
                              ? `bg-gradient-to-r ${category.color.replace('/20', '/40')} text-white`
                              : 'text-gray-400 hover:bg-gray-700/50 hover:text-white'
                          }`}
                        >
                          <Icon name={tab.icon} className={`w-5 h-5 flex-shrink-0 ${activeTab === tab.id ? category.iconColor : ''}`} />
                          <span className="font-medium flex-1">{tab.label}</span>
                          {tab.permission === 'admin' && (
                            <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/20 text-amber-400 rounded">
                              Admin
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        /* Desktop Sidebar - Fixed/Sticky with independent scroll */
        <div className="w-80 h-full glass-effect border-r border-white/10 flex flex-col flex-shrink-0 shadow-xl shadow-black/20">
          {/* Header */}
          <div className="p-6 border-b border-gray-700/50 flex-shrink-0">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-2xl font-bold text-white">Settings</h1>
              <div className="flex items-center space-x-2">
                {hasUnsavedChanges && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSave}
                    className="px-3 py-1 bg-purple-600 text-white text-xs rounded-md hover:bg-purple-700 transition-colors"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Saving...' : 'Save'}
                  </motion.button>
                )}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowImportModal(true)}
                  className="p-2 text-gray-400 hover:text-white transition-colors"
                  title="Import/Export Settings"
                >
                  <Icon name="Download" className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            {/* Search */}
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings..."
                className="w-full px-4 py-2 pl-10 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              />
              <Icon name="Search" className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
            </div>
          </div>

          {/* Navigation Tabs - Grouped by Category */}
          <nav className="flex-1 p-4 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500">
            <div className="space-y-6">
              {settingsCategories.map((category) => {
                const categoryTabs = availableTabs.filter(tab => tab.category === category.id);
                if (categoryTabs.length === 0) return null;

                return (
                  <div key={category.id}>
                    {/* Category Header */}
                    <div className={`flex items-center space-x-2 px-3 py-2 mb-2 rounded-lg bg-gradient-to-r ${category.color}`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${category.iconColor.replace('text-', 'bg-')}`} />
                      <span className={`text-xs font-semibold uppercase tracking-wider ${category.iconColor}`}>
                        {category.label}
                      </span>
                    </div>

                    {/* Category Tabs */}
                    <div className="space-y-1">
                      {categoryTabs.map((tab) => (
                        <motion.button
                          key={tab.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setActiveTab(tab.id)}
                          className={`w-full flex items-start space-x-3 px-4 py-3 rounded-xl text-left transition-all ${
                            activeTab === tab.id
                              ? `bg-gradient-to-r ${category.color.replace('/20', '/40')} border border-white/10 text-white shadow-lg`
                              : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                          }`}
                        >
                          <Icon
                            name={tab.icon}
                            className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                              activeTab === tab.id ? category.iconColor : ''
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-medium">{tab.label}</span>
                              {tab.permission === 'admin' && (
                                <span className="px-1.5 py-0.5 text-[10px] font-medium bg-amber-500/20 text-amber-400 rounded border border-amber-500/30">
                                  Admin
                                </span>
                              )}
                            </div>
                            <div className="text-xs opacity-75 mt-1 line-clamp-1">
                              {tab.description}
                            </div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </nav>

          {/* Footer Info */}
          <div className="p-4 border-t border-gray-700/50 text-xs text-gray-500 flex-shrink-0 bg-gray-900/50">
            <div className="flex items-center justify-between mb-2">
              <span>Last saved:</span>
              <span>{lastSaved ? new Date(lastSaved).toLocaleString() : 'Never'}</span>
            </div>
            {history.length > 0 && (
              <div className="flex items-center justify-between">
                <span>Changes:</span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  onClick={undoLastChange}
                  className="text-purple-400 hover:text-purple-300"
                >
                  Undo last ({history.length})
                </motion.button>
              </div>
            )}
            {error && (
              <div className="text-red-400 mt-2 p-2 bg-red-900/20 rounded border border-red-800">
                {error}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content - Independent scroll context */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Content Header - only on desktop */}
        {!isMobile && (
          <div className="p-6 border-b border-gray-700/50 bg-gray-900/80 backdrop-blur-sm flex-shrink-0 shadow-sm">
            {(() => {
              const activeCategory = settingsCategories.find(c => c.id === activeTabData.category);
              return (
                <>
                  <div className="flex items-center space-x-3 mb-2">
                    <div className={`p-2 rounded-lg bg-gradient-to-br ${activeCategory?.color || 'from-purple-500/20 to-transparent'}`}>
                      <Icon name={activeTabData.icon} className={`w-6 h-6 ${activeCategory?.iconColor || 'text-purple-400'}`} />
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <h2 className="text-xl font-semibold text-white">{activeTabData.label}</h2>
                        {activeTabData.permission === 'admin' && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-amber-500/20 text-amber-400 rounded-full border border-amber-500/30">
                            Admin Only
                          </span>
                        )}
                      </div>
                      <p className="text-gray-400 text-sm">{activeTabData.description}</p>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* Settings Content */}
        <div className={`flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent hover:scrollbar-thumb-gray-500 ${isMobile ? 'p-4' : 'p-6'}`}>
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <ActiveComponent />
          </motion.div>
        </div>
      </div>

      {/* Import/Export Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-2xl p-6 max-w-md w-full mx-4"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Import/Export Settings</h3>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <Icon name="X" className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Export Settings
                </label>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleExport}
                  className="w-full px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center justify-center space-x-2"
                >
                  <Icon name="Download" className="w-4 h-4" />
                  <span>Download Settings</span>
                </motion.button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Import Settings
                </label>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleImport}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors flex items-center justify-center space-x-2"
                >
                  <Icon name="Upload" className="w-4 h-4" />
                  <span>Upload Settings File</span>
                </motion.button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <p className="text-xs text-gray-500 mt-2">
                  Import settings from a previously exported JSON file
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Settings;