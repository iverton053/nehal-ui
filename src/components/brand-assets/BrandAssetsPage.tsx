import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload, BookOpen, GitBranch, BarChart3, Settings,
  Plus, Search, Filter, Grid, List
} from 'lucide-react';
import BrandAssetUpload from './BrandAssetUpload';
import BrandAssetLibrary from './BrandAssetLibrary';
import BrandGuidelinesManager from './BrandGuidelinesManager';
import AssetVersionControl from './AssetVersionControl';
import SupabaseConfig from './SupabaseConfig';
import { useBrandAssetsStore } from '../../stores/brandAssetsStore';
import { useTabState } from '../../hooks/useSectionState';

type TabType = 'library' | 'upload' | 'guidelines' | 'analytics' | 'settings';

const BrandAssetsPage: React.FC = () => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<TabType>('brand-assets', 'library');
  const [selectedAssetForVersions, setSelectedAssetForVersions] = useState<string | null>(null);
  const { assets, guidelines, analytics, fetchAssets, fetchGuidelines, fetchCollections, fetchAnalytics, isLoading } = useBrandAssetsStore();

  // Fetch data from backend on component mount
  React.useEffect(() => {
    const loadData = async () => {
      try {
        // Fetch all data from backend API
        await Promise.all([
          fetchAssets(),
          fetchGuidelines(),
          fetchCollections(),
          fetchAnalytics()
        ]);
      } catch {
        // Error handling is managed by the store
      }
    };
    loadData();
  }, [fetchAssets, fetchGuidelines, fetchCollections, fetchAnalytics]);

  const tabs = [
    {
      id: 'library' as TabType,
      label: 'Asset Library',
      icon: Grid,
      count: assets.length
    },
    {
      id: 'upload' as TabType,
      label: 'Upload',
      icon: Upload,
      count: null
    },
    {
      id: 'guidelines' as TabType,
      label: 'Brand Guidelines',
      icon: BookOpen,
      count: guidelines.length
    },
    {
      id: 'analytics' as TabType,
      label: 'Analytics',
      icon: BarChart3,
      count: null
    },
    {
      id: 'settings' as TabType,
      label: 'Settings',
      icon: Settings,
      count: null
    }
  ];

  const renderTabContent = () => {
    if (selectedAssetForVersions) {
      return (
        <AssetVersionControl
          assetId={selectedAssetForVersions}
          onClose={() => setSelectedAssetForVersions(null)}
        />
      );
    }

    switch (activeTab) {
      case 'library':
        return <BrandAssetLibrary onViewVersions={setSelectedAssetForVersions} />;
      case 'upload':
        return <BrandAssetUpload />;
      case 'guidelines':
        return <BrandGuidelinesManager />;
      case 'analytics':
        return <BrandAnalytics />;
      case 'settings':
        return <BrandAssetSettings />;
      default:
        return <BrandAssetLibrary />;
    }
  };

  return (
    <div className="min-h-screen text-white">
      <div className="max-w-7xl mx-auto p-6">
        {/* Enhanced Page Header */}
        <div className="mb-8">
          <div className="glass-effect rounded-2xl p-6 border border-gray-700/50 relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute inset-0 opacity-30">
              <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-orange-500/20 to-amber-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
            </div>
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3.5 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl shadow-lg shadow-orange-500/25">
                  <Upload className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-white tracking-tight">Brand Asset Management</h1>
                  <p className="text-gray-400 mt-1">
                    Centralized hub for managing brand assets, guidelines, and compliance
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 bg-gradient-to-r from-orange-500/15 to-amber-500/15 rounded-xl border border-orange-500/30">
                  <span className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                    <Grid className="w-4 h-4" />
                    {assets.length} Assets
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Navigation Tabs */}
        <div className="mb-8">
          <div className="flex flex-wrap gap-2 p-1.5 glass-effect rounded-2xl border border-gray-700/50">
            {tabs.map((tab) => {
              const IconComponent = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <motion.button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative flex items-center gap-2.5 px-5 py-3 rounded-xl transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  <span className="font-medium">{tab.label}</span>
                  {tab.count !== null && (
                    <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-700/50 text-gray-300'
                    }`}>
                      {tab.count}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedAssetForVersions ? 'versions' : activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

// Analytics component - displays brand asset metrics and insights
const BrandAnalytics: React.FC = () => {
  const { analytics } = useBrandAssetsStore();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-xl border border-cyan-500/30">
            <BarChart3 className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Brand Asset Analytics</h2>
            <p className="text-gray-400 text-sm">Track usage and performance metrics</p>
          </div>
        </div>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6 border border-purple-500/30 hover:border-purple-500/50 transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg shadow-purple-500/25">
              <Grid className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="text-4xl font-bold text-white mb-1">{analytics.totalAssets}</div>
          <div className="text-sm text-gray-400">Total Assets</div>
          <div className="text-xs text-purple-400 mt-2">Across all clients</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-2xl p-6 border border-green-500/30 hover:border-green-500/50 transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg shadow-green-500/25">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="text-4xl font-bold text-white mb-1">
            {(analytics.storageUsed / (1024 * 1024)).toFixed(1)}<span className="text-lg text-gray-400 ml-1">MB</span>
          </div>
          <div className="text-sm text-gray-400">Storage Used</div>
          <div className="text-xs text-green-400 mt-2">Of available space</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-2xl p-6 border border-blue-500/30 hover:border-blue-500/50 transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg shadow-blue-500/25">
              <Search className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="text-4xl font-bold text-white mb-1">{analytics.complianceRate}<span className="text-lg text-gray-400">%</span></div>
          <div className="text-sm text-gray-400">Compliance Rate</div>
          <div className="text-xs text-blue-400 mt-2">Meeting guidelines</div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-2xl p-6 border border-orange-500/30 hover:border-orange-500/50 transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-2.5 bg-gradient-to-br from-orange-500 to-amber-600 rounded-xl shadow-lg shadow-orange-500/25">
              <BarChart3 className="w-5 h-5 text-white" />
            </div>
          </div>
          <div className="text-4xl font-bold text-white mb-1">{analytics.averageUsagePerAsset}</div>
          <div className="text-sm text-gray-400">Avg. Downloads</div>
          <div className="text-xs text-orange-400 mt-2">Per asset</div>
        </motion.div>
      </div>

      {/* Most Used Assets */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-effect border border-gray-700/50 rounded-2xl p-6"
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold text-white">Most Used Assets</h3>
          <span className="text-sm text-gray-400">Top 5</span>
        </div>
        <div className="space-y-3">
          {analytics.mostUsedAssets.slice(0, 5).map((item, index) => (
            <motion.div
              key={item.asset.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 * index }}
              className="flex items-center gap-4 p-4 bg-gray-800/30 hover:bg-gray-800/50 rounded-xl border border-gray-700/30 transition-all group"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                index === 0 ? 'bg-gradient-to-br from-yellow-500 to-amber-600 text-white' :
                index === 1 ? 'bg-gradient-to-br from-gray-400 to-gray-500 text-white' :
                index === 2 ? 'bg-gradient-to-br from-orange-600 to-orange-700 text-white' :
                'bg-gray-700 text-gray-300'
              }`}>
                {index + 1}
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-xl flex items-center justify-center border border-purple-500/30">
                <span className="text-xl">
                  {item.asset.type === 'logo' ? '🏢' :
                   item.asset.type === 'image' ? '🖼️' : '📁'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-white truncate group-hover:text-purple-400 transition-colors">{item.asset.name}</div>
                <div className="text-sm text-gray-400 capitalize">{item.asset.type}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-white text-lg">{item.usageCount}</div>
                <div className="text-xs text-gray-500">downloads</div>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Format Performance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-effect border border-gray-700/50 rounded-2xl p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-5">Top Performing Formats</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {analytics.topPerformingFormats.slice(0, 6).map((format, index) => (
            <motion.div
              key={format.format}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 * index }}
              className="p-5 bg-gray-800/30 hover:bg-gray-800/50 rounded-xl border border-gray-700/30 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 bg-purple-500/20 text-purple-400 text-sm font-bold uppercase rounded-lg border border-purple-500/30">
                  {format.format}
                </span>
                <span className="text-sm text-gray-500">{format.count} assets</span>
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {format.averageDownloads}
              </div>
              <div className="text-sm text-gray-400">avg. downloads</div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

const BrandAssetSettings: React.FC = () => {
  const { settings, updateSettings } = useBrandAssetsStore();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-gray-500/20 to-slate-500/20 rounded-xl border border-gray-500/30">
            <Settings className="w-5 h-5 text-gray-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Brand Asset Settings</h2>
            <p className="text-gray-400 text-sm">Configure asset upload and management preferences</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect border border-gray-700/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Settings className="w-4 h-4 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">General Settings</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Auto Approval</label>
                <p className="text-sm text-gray-400">Automatically approve uploaded assets</p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoApproval}
                onChange={(e) => updateSettings({ autoApproval: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Require Guidelines</label>
                <p className="text-sm text-gray-400">Require brand guidelines before uploading</p>
              </div>
              <input
                type="checkbox"
                checked={settings.requireGuidelines}
                onChange={(e) => updateSettings({ requireGuidelines: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Enforce Naming</label>
                <p className="text-sm text-gray-400">Use naming convention template</p>
              </div>
              <input
                type="checkbox"
                checked={settings.enforceNaming}
                onChange={(e) => updateSettings({ enforceNaming: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Max File Size (MB)</label>
              <input
                type="number"
                value={settings.maxFileSize / (1024 * 1024)}
                onChange={(e) => updateSettings({
                  maxFileSize: parseInt(e.target.value) * 1024 * 1024
                })}
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
              />
            </div>

            {settings.enforceNaming && (
              <div>
                <label className="block text-white font-medium mb-2">Naming Template</label>
                <input
                  type="text"
                  value={settings.namingTemplate}
                  onChange={(e) => updateSettings({ namingTemplate: e.target.value })}
                  placeholder="{client}_{type}_{variant}_v{version}"
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white placeholder-gray-500"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Variables: {'{client}'}, {'{type}'}, {'{variant}'}, {'{version}'}, {'{date}'}
                </p>
              </div>
            )}
          </div>
        </motion.div>

        {/* Feature Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect border border-gray-700/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <Plus className="w-4 h-4 text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Feature Settings</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Enable Versioning</label>
                <p className="text-sm text-gray-400">Track version history for all assets</p>
              </div>
              <input
                type="checkbox"
                checked={settings.enableVersioning}
                onChange={(e) => updateSettings({ enableVersioning: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Usage Tracking</label>
                <p className="text-sm text-gray-400">Track where assets are being used</p>
              </div>
              <input
                type="checkbox"
                checked={settings.enableUsageTracking}
                onChange={(e) => updateSettings({ enableUsageTracking: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Expiration Reminders</label>
                <p className="text-sm text-gray-400">Get notified when assets expire</p>
              </div>
              <input
                type="checkbox"
                checked={settings.enableExpirationReminders}
                onChange={(e) => updateSettings({ enableExpirationReminders: e.target.checked })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            <div>
              <label className="block text-white font-medium mb-2">Default Tags</label>
              <input
                type="text"
                value={settings.defaultTags?.join(', ') || ''}
                onChange={(e) => updateSettings({
                  defaultTags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)
                })}
                placeholder="brand, approved, 2024"
                className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white placeholder-gray-500"
              />
              <p className="text-xs text-gray-400 mt-1">Comma-separated tags applied to new uploads</p>
            </div>
          </div>
        </motion.div>

        {/* Compression Settings */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect border border-gray-700/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Filter className="w-4 h-4 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Compression Settings</h3>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Enable Compression</label>
                <p className="text-sm text-gray-400">Automatically compress uploaded images</p>
              </div>
              <input
                type="checkbox"
                checked={settings.compressionSettings.enabled}
                onChange={(e) => updateSettings({
                  compressionSettings: {
                    ...settings.compressionSettings,
                    enabled: e.target.checked
                  }
                })}
                className="w-4 h-4 rounded accent-purple-500"
              />
            </div>

            {settings.compressionSettings.enabled && (
              <>
                <div>
                  <label className="block text-white font-medium mb-2">Quality ({settings.compressionSettings.quality}%)</label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={settings.compressionSettings.quality}
                    onChange={(e) => updateSettings({
                      compressionSettings: {
                        ...settings.compressionSettings,
                        quality: parseInt(e.target.value)
                      }
                    })}
                    className="w-full accent-purple-500"
                  />
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span>Smaller file</span>
                    <span>Better quality</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-white font-medium mb-2">Max Width (px)</label>
                    <input
                      type="number"
                      value={settings.compressionSettings.maxWidth}
                      onChange={(e) => updateSettings({
                        compressionSettings: {
                          ...settings.compressionSettings,
                          maxWidth: parseInt(e.target.value)
                        }
                      })}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white font-medium mb-2">Max Height (px)</label>
                    <input
                      type="number"
                      value={settings.compressionSettings.maxHeight}
                      onChange={(e) => updateSettings({
                        compressionSettings: {
                          ...settings.compressionSettings,
                          maxHeight: parseInt(e.target.value)
                        }
                      })}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Enable WebP</label>
                    <p className="text-sm text-gray-400">Convert to WebP format</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.compressionSettings.enableWebP}
                    onChange={(e) => updateSettings({
                      compressionSettings: {
                        ...settings.compressionSettings,
                        enableWebP: e.target.checked
                      }
                    })}
                    className="w-4 h-4 rounded accent-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-white font-medium">Enable AVIF</label>
                    <p className="text-sm text-gray-400">Convert to AVIF format (smaller)</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.compressionSettings.enableAVIF}
                    onChange={(e) => updateSettings({
                      compressionSettings: {
                        ...settings.compressionSettings,
                        enableAVIF: e.target.checked
                      }
                    })}
                    className="w-4 h-4 rounded accent-purple-500"
                  />
                </div>
              </>
            )}
          </div>
        </motion.div>

        {/* Allowed Formats Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect border border-gray-700/50 rounded-2xl p-6"
        >
          <div className="flex items-center gap-3 mb-5">
            <div className="p-2 bg-orange-500/20 rounded-lg">
              <Upload className="w-4 h-4 text-orange-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Allowed File Formats</h3>
          </div>
          <div className="space-y-3">
            <div>
              <span className="text-sm text-gray-400 block mb-2">Images</span>
              <div className="flex flex-wrap gap-1">
                {['PNG', 'JPG', 'JPEG', 'WebP', 'AVIF', 'SVG', 'GIF', 'TIFF'].map(fmt => (
                  <span key={fmt} className="px-2 py-1 text-xs bg-green-500/20 text-green-300 rounded">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm text-gray-400 block mb-2">Design Files</span>
              <div className="flex flex-wrap gap-1">
                {['PDF', 'EPS', 'AI', 'PSD', 'Sketch', 'Figma', 'XD'].map(fmt => (
                  <span key={fmt} className="px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm text-gray-400 block mb-2">Video</span>
              <div className="flex flex-wrap gap-1">
                {['MP4', 'MOV', 'WebM', 'AVI'].map(fmt => (
                  <span key={fmt} className="px-2 py-1 text-xs bg-blue-500/20 text-blue-300 rounded">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm text-gray-400 block mb-2">Fonts</span>
              <div className="flex flex-wrap gap-1">
                {['OTF', 'TTF', 'WOFF', 'WOFF2'].map(fmt => (
                  <span key={fmt} className="px-2 py-1 text-xs bg-orange-500/20 text-orange-300 rounded">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Supabase Configuration */}
      <div className="mt-8">
        <SupabaseConfig />
      </div>
    </div>
  );
};

export default BrandAssetsPage;