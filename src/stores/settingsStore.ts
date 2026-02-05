import { create } from 'zustand';
import { subscribeWithSelector, persist } from 'zustand/middleware';
import { storage } from '../services/storage';
import { ValidationUtils } from '../utils/validation';
import { trackSettings } from '../utils/historyTracking';
import settingsApiService from '../services/settingsApiService';
import { COMPANY_CONFIG } from '../config/api';

// Settings interfaces
export interface ProfileSettings {
  displayName: string;
  email: string;
  company: string;
  avatar: string;
  timezone: string;
  locale: string;
  bio: string;
  jobTitle: string;
}

export interface DashboardPreferences {
  theme: 'dark' | 'light' | 'auto';
  accentColor: string;
  layout: 'grid' | 'masonry' | 'list';
  animationsEnabled: boolean;
  compactMode: boolean;
  sidebarCollapsed: boolean;
  defaultWidgets: string[];
  widgetRefreshInterval: number;
  autoSave: boolean;
  showTooltips: boolean;
  gridSize: number;
  maxWidgetsPerRow: number;
  defaultDateRange: string;
  autoRefresh: boolean;
}

export interface NotificationSettings {
  emailNotifications: boolean;
  pushNotifications: boolean;
  desktopNotifications: boolean;
  soundEnabled: boolean;
  // Business notification preferences
  campaignAlerts: boolean;
  performanceReports: boolean;
  budgetAlerts: boolean;
  notificationTypes: {
    alerts: boolean;
    updates: boolean;
    reminders: boolean;
    system: boolean;
    marketing: boolean;
  };
  quietHours: {
    enabled: boolean;
    start: string;
    end: string;
  };
  frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
}

export interface PrivacySettings {
  dataSharing: boolean;
  analyticsTracking: boolean;
  errorReporting: boolean;
  profileVisibility: 'public' | 'private' | 'team';
  activityLogging: boolean;
  sessionTimeout: number;
  twoFactorAuth: boolean;
  loginAlerts: boolean;
  dataRetention: number; // in days
  cookieConsent: boolean;
}

export interface ApplicationSettings {
  dataRetentionDays: number;
  maxCacheSize: number;
  enableDebugMode: boolean;
  performanceMode: 'balanced' | 'performance' | 'battery';
  autoUpdates: boolean;
  betaFeatures: boolean;
  backgroundSync: boolean;
  offlineMode: boolean;
  compressionEnabled: boolean;
  maxFileSize: number;
}

export interface SystemSettings {
  maintenanceMode: boolean;
  allowNewUsers: boolean;
  maxUsersPerOrg: number;
  systemHealthAlerts: boolean;
  backupFrequency: 'hourly' | 'daily' | 'weekly';
  logLevel: 'error' | 'warn' | 'info' | 'debug';
  rateLimiting: boolean;
  apiVersion: string;
  securityLevel: 'basic' | 'standard' | 'high';
  // Company Branding (Admin-only)
  companyName: string;
  companyLogo: string;
  companyDomain: string;
  brandPrimaryColor: string;
  brandSecondaryColor: string;
  loginPageMessage: string;
  customFooter: string;
  whiteLabel: boolean;
  customFavicon: string;
  companyAddress: string;
  companyPhone: string;
  supportEmail: string;
}

// Email Marketing Settings
export interface EmailMarketingSettings {
  defaultFromName: string;
  defaultFromEmail: string;
  defaultReplyTo: string;
  emailSignature: string;
  unsubscribeMessage: string;
  trackOpens: boolean;
  trackClicks: boolean;
  doubleOptIn: boolean;
  defaultSendTime: string;
  timezone: string;
  dailySendLimit: number;
  bounceThreshold: number;
  spamComplaintThreshold: number;
}

// Social Media Settings
export interface SocialMediaSettings {
  defaultHashtags: string[];
  autoSchedule: boolean;
  bestTimeToPost: boolean;
  crossPost: boolean;
  shortenUrls: boolean;
  watermarkImages: boolean;
  watermarkPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  defaultCaptionLength: number;
  autoApprove: boolean;
  contentCategories: string[];
}

// CRM Settings
export interface CRMSettings {
  defaultPipelineId: string;
  leadScoring: boolean;
  autoAssignment: boolean;
  assignmentRules: 'round-robin' | 'load-balanced' | 'manual';
  dealRotting: boolean;
  dealRottingDays: number;
  duplicateDetection: boolean;
  activityReminders: boolean;
  reminderFrequency: 'daily' | 'weekly';
  defaultDealCurrency: string;
  defaultTaxRate: number;
  quoteValidityDays: number;
  quoteTerms: string;
}

// AI Content Settings
export interface AIContentSettings {
  defaultTone: 'professional' | 'casual' | 'formal' | 'friendly' | 'persuasive';
  brandVoice: string;
  targetAudience: string;
  defaultLanguage: string;
  maxTokens: number;
  creativityLevel: number; // 0-100
  includeEmoji: boolean;
  includeCTA: boolean;
  defaultCTA: string;
  plagiarismCheck: boolean;
  autoSuggestHashtags: boolean;
  seoOptimization: boolean;
  keywordsToInclude: string[];
  keywordsToAvoid: string[];
}

// Integration Settings
export interface IntegrationSettings {
  enableWebhooks: boolean;
  webhookSecret: string;
  apiRateLimit: number;
  enableAPILogging: boolean;
  allowedIPAddresses: string[];
  enableOAuth: boolean;
  enableSSO: boolean;
  ssoProvider: 'google' | 'microsoft' | 'okta' | 'custom' | '';
  syncFrequency: 'realtime' | '5min' | '15min' | 'hourly' | 'daily';
  retryFailedWebhooks: boolean;
  maxRetries: number;
}

// Financial Settings
export interface FinancialSettings {
  defaultCurrency: string;
  taxEnabled: boolean;
  defaultTaxRate: number;
  taxNumber: string;
  invoicePrefix: string;
  invoiceStartNumber: number;
  paymentTermsDays: number;
  lateFeeEnabled: boolean;
  lateFeePercentage: number;
  autoReminders: boolean;
  reminderDays: number[];
  bankDetails: string;
  paymentInstructions: string;
  invoiceFooter: string;
}

export interface SettingsPreset {
  id: string;
  name: string;
  description: string;
  userType: 'admin' | 'manager' | 'user';
  settings: Partial<AllSettings>;
  createdAt: string;
  updatedAt: string;
}

export interface SettingsHistory {
  id: string;
  timestamp: string;
  changes: Array<{
    section: string;
    key: string;
    oldValue: any;
    newValue: any;
  }>;
  user: string;
  reason?: string;
}

export interface AllSettings {
  profile: ProfileSettings;
  dashboard: DashboardPreferences;
  notifications: NotificationSettings;
  privacy: PrivacySettings;
  application: ApplicationSettings;
  system: SystemSettings;
  emailMarketing: EmailMarketingSettings;
  socialMedia: SocialMediaSettings;
  crm: CRMSettings;
  aiContent: AIContentSettings;
  integrations: IntegrationSettings;
  financial: FinancialSettings;
}

interface SettingsState {
  settings: AllSettings;
  presets: SettingsPreset[];
  history: SettingsHistory[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  activeTab: string;
  hasUnsavedChanges: boolean;
  lastSaved: string | null;
  
  // Actions
  updateSettings: <T extends keyof AllSettings>(section: T, updates: Partial<AllSettings[T]>) => void;
  resetSettings: (section?: keyof AllSettings) => void;
  exportSettings: () => string;
  importSettings: (settingsJson: string) => Promise<boolean>;
  savePreset: (name: string, description: string, userType: 'admin' | 'manager' | 'user') => Promise<void>;
  loadPreset: (presetId: string) => Promise<void>;
  deletePreset: (presetId: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  setActiveTab: (tab: string) => void;
  validateSettings: () => { isValid: boolean; errors: Record<string, string[]> };
  saveSettings: () => Promise<boolean>;
  loadSettings: () => Promise<void>;
  getFilteredSettings: () => AllSettings;
  undoLastChange: () => void;
}

// Default settings
const defaultSettings: AllSettings = {
  profile: {
    displayName: 'User',
    email: '',
    company: '',
    avatar: '',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    locale: navigator.language || 'en-US',
    bio: '',
    jobTitle: '',
  },
  dashboard: {
    theme: 'dark',
    accentColor: '#8B5CF6',
    layout: 'grid',
    animationsEnabled: true,
    compactMode: false,
    sidebarCollapsed: false,
    defaultWidgets: ['overview', 'analytics', 'tasks'],
    widgetRefreshInterval: 300000, // 5 minutes (300 seconds) - matches backend default
    autoSave: true,
    showTooltips: true,
    gridSize: 4,
    maxWidgetsPerRow: 4,
    defaultDateRange: '7d',
    autoRefresh: true,
  },
  notifications: {
    emailNotifications: true,
    pushNotifications: true,
    desktopNotifications: true,
    soundEnabled: true,
    campaignAlerts: true,
    performanceReports: true,
    budgetAlerts: true,
    notificationTypes: {
      alerts: true,
      updates: true,
      reminders: true,
      system: true,
      marketing: false,
    },
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00',
    },
    frequency: 'realtime',
  },
  privacy: {
    dataSharing: false,
    analyticsTracking: true,
    errorReporting: true,
    profileVisibility: 'private',
    activityLogging: true,
    sessionTimeout: 3600, // 1 hour
    twoFactorAuth: false,
    loginAlerts: true,
    dataRetention: 90,
    cookieConsent: true,
  },
  application: {
    dataRetentionDays: 90,
    maxCacheSize: 100, // MB
    enableDebugMode: false,
    performanceMode: 'balanced',
    autoUpdates: true,
    betaFeatures: false,
    backgroundSync: true,
    offlineMode: false,
    compressionEnabled: true,
    maxFileSize: 10, // MB
  },
  system: {
    maintenanceMode: false,
    allowNewUsers: true,
    maxUsersPerOrg: 100,
    systemHealthAlerts: true,
    backupFrequency: 'daily',
    logLevel: 'info',
    rateLimiting: true,
    apiVersion: '1.0',
    securityLevel: 'standard',
    // Company Branding defaults
    companyName: 'Iverton Dashboard',
    companyLogo: '',
    companyDomain: 'iverton.com',
    brandPrimaryColor: '#8B5CF6',
    brandSecondaryColor: '#06B6D4',
    loginPageMessage: 'Welcome to your dashboard',
    customFooter: '',
    whiteLabel: false,
    customFavicon: '',
    companyAddress: COMPANY_CONFIG.address,
    companyPhone: COMPANY_CONFIG.phone,
    supportEmail: COMPANY_CONFIG.emails.support,
  },
  emailMarketing: {
    defaultFromName: '',
    defaultFromEmail: '',
    defaultReplyTo: '',
    emailSignature: '',
    unsubscribeMessage: 'Click here to unsubscribe from our mailing list.',
    trackOpens: true,
    trackClicks: true,
    doubleOptIn: false,
    defaultSendTime: '09:00',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    dailySendLimit: 1000,
    bounceThreshold: 5,
    spamComplaintThreshold: 0.1,
  },
  socialMedia: {
    defaultHashtags: [],
    autoSchedule: false,
    bestTimeToPost: true,
    crossPost: false,
    shortenUrls: true,
    watermarkImages: false,
    watermarkPosition: 'bottom-right',
    defaultCaptionLength: 280,
    autoApprove: false,
    contentCategories: ['General', 'Promotional', 'Educational', 'Entertainment'],
  },
  crm: {
    defaultPipelineId: '',
    leadScoring: true,
    autoAssignment: false,
    assignmentRules: 'round-robin',
    dealRotting: true,
    dealRottingDays: 30,
    duplicateDetection: true,
    activityReminders: true,
    reminderFrequency: 'daily',
    defaultDealCurrency: 'USD',
    defaultTaxRate: 0,
    quoteValidityDays: 30,
    quoteTerms: 'Payment is due within the specified terms. All prices are subject to applicable taxes.',
  },
  aiContent: {
    defaultTone: 'professional',
    brandVoice: '',
    targetAudience: '',
    defaultLanguage: 'en',
    maxTokens: 2000,
    creativityLevel: 70,
    includeEmoji: false,
    includeCTA: true,
    defaultCTA: 'Learn More',
    plagiarismCheck: false,
    autoSuggestHashtags: true,
    seoOptimization: true,
    keywordsToInclude: [],
    keywordsToAvoid: [],
  },
  integrations: {
    enableWebhooks: false,
    webhookSecret: '',
    apiRateLimit: 1000,
    enableAPILogging: true,
    allowedIPAddresses: [],
    enableOAuth: false,
    enableSSO: false,
    ssoProvider: '',
    syncFrequency: '15min',
    retryFailedWebhooks: true,
    maxRetries: 3,
  },
  financial: {
    defaultCurrency: 'USD',
    taxEnabled: false,
    defaultTaxRate: 0,
    taxNumber: '',
    invoicePrefix: 'INV-',
    invoiceStartNumber: 1001,
    paymentTermsDays: 30,
    lateFeeEnabled: false,
    lateFeePercentage: 1.5,
    autoReminders: true,
    reminderDays: [7, 3, 1],
    bankDetails: '',
    paymentInstructions: '',
    invoiceFooter: 'Thank you for your business!',
  },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    subscribeWithSelector((set, get) => ({
    settings: { ...defaultSettings },
    presets: [],
    history: [],
    isLoading: false,
    error: null,
    searchQuery: '',
    activeTab: 'profile',
    hasUnsavedChanges: false,
    lastSaved: null,

    updateSettings: (section, updates) => {
      const currentSettings = get().settings;
      const oldValues = { ...currentSettings[section] };
      const newValues = { ...oldValues, ...updates };
      
      // Create history entry
      const changes = Object.keys(updates).map(key => ({
        section,
        key,
        oldValue: oldValues[key as keyof typeof oldValues],
        newValue: newValues[key as keyof typeof newValues],
      }));

      const historyEntry: SettingsHistory = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        changes,
        user: currentSettings.profile.displayName || 'User',
      };

      // Track settings changes in unified history system
      changes.forEach(change => {
        trackSettings(
          change.key,
          change.oldValue,
          change.newValue,
          section.charAt(0).toUpperCase() + section.slice(1) // Capitalize section name
        );
      });

      set({
        settings: {
          ...currentSettings,
          [section]: newValues,
        },
        history: [historyEntry, ...get().history.slice(0, 49)], // Keep last 50 changes
        hasUnsavedChanges: true,
      });

      // Auto-save if enabled
      if (currentSettings.dashboard.autoSave) {
        setTimeout(() => get().saveSettings(), 1000);
      }
    },

    resetSettings: (section) => {
      const currentSettings = get().settings;
      
      if (section) {
        set({
          settings: {
            ...currentSettings,
            [section]: { ...defaultSettings[section] },
          },
          hasUnsavedChanges: true,
        });
      } else {
        set({
          settings: { ...defaultSettings },
          hasUnsavedChanges: true,
        });
      }
    },

    exportSettings: () => {
      const exportData = {
        settings: get().settings,
        presets: get().presets,
        exportDate: new Date().toISOString(),
        version: '1.0',
      };
      return JSON.stringify(exportData, null, 2);
    },

    importSettings: async (settingsJson) => {
      try {
        const importData = JSON.parse(settingsJson);
        
        // Validate import data structure
        if (!importData.settings || !importData.version) {
          throw new Error('Invalid settings file format');
        }

        // Merge with current settings to avoid breaking the app
        const currentSettings = get().settings;
        const mergedSettings: AllSettings = {
          profile: { ...currentSettings.profile, ...importData.settings.profile },
          dashboard: { ...currentSettings.dashboard, ...importData.settings.dashboard },
          notifications: { ...currentSettings.notifications, ...importData.settings.notifications },
          privacy: { ...currentSettings.privacy, ...importData.settings.privacy },
          application: { ...currentSettings.application, ...importData.settings.application },
          system: { ...currentSettings.system, ...importData.settings.system },
          emailMarketing: { ...currentSettings.emailMarketing, ...(importData.settings.emailMarketing || {}) },
          socialMedia: { ...currentSettings.socialMedia, ...(importData.settings.socialMedia || {}) },
          crm: { ...currentSettings.crm, ...(importData.settings.crm || {}) },
          aiContent: { ...currentSettings.aiContent, ...(importData.settings.aiContent || {}) },
          integrations: { ...currentSettings.integrations, ...(importData.settings.integrations || {}) },
          financial: { ...currentSettings.financial, ...(importData.settings.financial || {}) },
        };

        set({
          settings: mergedSettings,
          presets: importData.presets || [],
          hasUnsavedChanges: true,
          error: null,
        });

        await get().saveSettings();
        return true;
      } catch (error) {
        console.error('Import settings error:', error);
        set({ error: 'Failed to import settings. Please check the file format.' });
        return false;
      }
    },

    savePreset: async (name, description, userType) => {
      const preset: SettingsPreset = {
        id: crypto.randomUUID(),
        name,
        description,
        userType,
        settings: { ...get().settings },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Save to backend
      try {
        const response = await settingsApiService.createPreset({
          name,
          description,
          userType,
          settings: preset.settings,
        });

        if (response.success && response.data) {
          set({
            presets: [...get().presets, response.data],
          });
          storage.set('settings_presets', get().presets);
        } else {
          // Fallback to local storage if backend fails
          set({
            presets: [...get().presets, preset],
          });
          storage.set('settings_presets', get().presets);
        }
      } catch (error) {
        console.error('Failed to save preset to backend:', error);
        // Fallback to local storage
        set({
          presets: [...get().presets, preset],
        });
        storage.set('settings_presets', get().presets);
      }
    },

    loadPreset: async (presetId) => {
      const preset = get().presets.find(p => p.id === presetId);
      if (preset) {
        // Apply preset settings locally
        set({
          settings: { ...get().settings, ...preset.settings },
          hasUnsavedChanges: true,
        });

        // Also call backend to apply preset (for server-side sync)
        try {
          await settingsApiService.applyPreset(presetId);
        } catch (error) {
          console.error('Failed to apply preset on backend:', error);
        }
      }
    },

    deletePreset: async (presetId) => {
      const updatedPresets = get().presets.filter(p => p.id !== presetId);
      set({ presets: updatedPresets });
      storage.set('settings_presets', updatedPresets);

      // Also delete from backend
      try {
        await settingsApiService.deletePreset(presetId);
      } catch (error) {
        console.error('Failed to delete preset from backend:', error);
      }
    },

    setSearchQuery: (query) => {
      set({ searchQuery: query });
    },

    setActiveTab: (tab) => {
      set({ activeTab: tab });
    },

    validateSettings: () => {
      const settings = get().settings;
      const errors: Record<string, string[]> = {};

      // Profile validation
      if (!settings.profile.displayName.trim()) {
        errors.profile = errors.profile || [];
        errors.profile.push('Display name is required');
      }

      // Dashboard validation - matches backend limits
      // Backend: refresh_interval min 60, max 3600 seconds
      if (settings.dashboard.widgetRefreshInterval < 60000) {
        errors.dashboard = errors.dashboard || [];
        errors.dashboard.push('Widget refresh interval must be at least 1 minute');
      }
      if (settings.dashboard.widgetRefreshInterval > 3600000) {
        errors.dashboard = errors.dashboard || [];
        errors.dashboard.push('Widget refresh interval cannot exceed 1 hour');
      }

      if (settings.dashboard.gridSize < 1 || settings.dashboard.gridSize > 12) {
        errors.dashboard = errors.dashboard || [];
        errors.dashboard.push('Grid size must be between 1 and 12');
      }

      if (settings.dashboard.maxWidgetsPerRow < 1 || settings.dashboard.maxWidgetsPerRow > 8) {
        errors.dashboard = errors.dashboard || [];
        errors.dashboard.push('Max widgets per row must be between 1 and 8');
      }

      // Privacy validation - matches backend limits
      // Backend: sessionTimeout min 300 (5 min), max 86400 (24 hours)
      if (settings.privacy.sessionTimeout < 300) {
        errors.privacy = errors.privacy || [];
        errors.privacy.push('Session timeout must be at least 5 minutes');
      }
      if (settings.privacy.sessionTimeout > 86400) {
        errors.privacy = errors.privacy || [];
        errors.privacy.push('Session timeout cannot exceed 24 hours');
      }

      // Backend: dataRetention 7-365 days
      if (settings.privacy.dataRetention < 7 || settings.privacy.dataRetention > 365) {
        errors.privacy = errors.privacy || [];
        errors.privacy.push('Data retention must be between 7 and 365 days');
      }

      // Application validation - matches backend limits
      // Backend: dataRetentionDays 7-365
      if (settings.application.dataRetentionDays < 7 || settings.application.dataRetentionDays > 365) {
        errors.application = errors.application || [];
        errors.application.push('Data retention must be between 7 and 365 days');
      }

      // Backend: maxCacheSize 10-1000 MB
      if (settings.application.maxCacheSize < 10 || settings.application.maxCacheSize > 1000) {
        errors.application = errors.application || [];
        errors.application.push('Max cache size must be between 10 and 1000 MB');
      }

      // Backend: maxFileSize 1-100 MB
      if (settings.application.maxFileSize < 1 || settings.application.maxFileSize > 100) {
        errors.application = errors.application || [];
        errors.application.push('Max file size must be between 1 and 100 MB');
      }

      // Email Marketing validation
      if (settings.emailMarketing.bounceThreshold < 0 || settings.emailMarketing.bounceThreshold > 100) {
        errors.emailMarketing = errors.emailMarketing || [];
        errors.emailMarketing.push('Bounce threshold must be between 0 and 100%');
      }

      if (settings.emailMarketing.spamComplaintThreshold < 0 || settings.emailMarketing.spamComplaintThreshold > 1) {
        errors.emailMarketing = errors.emailMarketing || [];
        errors.emailMarketing.push('Spam complaint threshold must be between 0 and 1%');
      }

      // Financial validation
      if (settings.financial.defaultTaxRate < 0 || settings.financial.defaultTaxRate > 100) {
        errors.financial = errors.financial || [];
        errors.financial.push('Tax rate must be between 0 and 100%');
      }

      if (settings.financial.paymentTermsDays < 0 || settings.financial.paymentTermsDays > 365) {
        errors.financial = errors.financial || [];
        errors.financial.push('Payment terms must be between 0 and 365 days');
      }

      return {
        isValid: Object.keys(errors).length === 0,
        errors,
      };
    },

    saveSettings: async () => {
      const { isValid, errors } = get().validateSettings();

      if (!isValid) {
        set({ error: 'Settings validation failed: ' + Object.values(errors).flat().join(', ') });
        return false;
      }

      try {
        set({ isLoading: true, error: null });

        const settings = get().settings;

        // Save to backend API
        try {
          // Save all settings sections in parallel for better performance
          const savePromises = [
            // Core settings
            settingsApiService.updateProfile(settings.profile),
            settingsApiService.updateNotifications(settings.notifications as any),
            settingsApiService.updateDashboard(settings.dashboard as any),
            settingsApiService.updatePrivacy(settings.privacy),
            settingsApiService.updateApplication(settings.application),
            settingsApiService.updateSystem(settings.system),
            // Additional settings sections
            settingsApiService.updateEmailMarketing(settings.emailMarketing),
            settingsApiService.updateSocialMedia(settings.socialMedia),
            settingsApiService.updateCRM(settings.crm),
            settingsApiService.updateAIContent(settings.aiContent),
            settingsApiService.updateIntegrations(settings.integrations),
            settingsApiService.updateFinancial(settings.financial),
          ];

          await Promise.allSettled(savePromises);
        } catch (apiError) {
          console.warn('API save failed, saving locally only:', apiError);
        }

        // Always save to localStorage as backup
        storage.set('user_settings', settings);
        storage.set('settings_history', get().history);

        set({
          isLoading: false,
          hasUnsavedChanges: false,
          lastSaved: new Date().toISOString(),
        });

        return true;
      } catch (error) {
        console.error('Save settings error:', error);
        set({
          isLoading: false,
          error: 'Failed to save settings',
        });
        return false;
      }
    },

    loadSettings: async () => {
      try {
        set({ isLoading: true, error: null });

        // Try to load from backend API first
        let apiSettings: AllSettings | null = null;
        try {
          const response = await settingsApiService.getAllSettings();
          if (response.success && response.data) {
            apiSettings = response.data as any;
          }
        } catch (apiError) {
          console.warn('Failed to load settings from API, using localStorage:', apiError);
        }

        // Load from localStorage as fallback
        const savedSettings = apiSettings || storage.get('user_settings');
        const savedHistory = storage.get('settings_history') || [];
        const savedPresets = storage.get('settings_presets') || [];

        if (savedSettings) {
          // Merge with defaults to ensure all properties exist
          const mergedSettings: AllSettings = {
            profile: { ...defaultSettings.profile, ...(savedSettings.profile || {}) },
            dashboard: { ...defaultSettings.dashboard, ...(savedSettings.dashboard ||  {}) },
            notifications: { ...defaultSettings.notifications, ...(savedSettings.notifications || {}) },
            privacy: { ...defaultSettings.privacy, ...(savedSettings.privacy || {}) },
            application: { ...defaultSettings.application, ...(savedSettings.application || {}) },
            system: { ...defaultSettings.system, ...(savedSettings.system || {}) },
            emailMarketing: { ...defaultSettings.emailMarketing, ...(savedSettings.emailMarketing || {}) },
            socialMedia: { ...defaultSettings.socialMedia, ...(savedSettings.socialMedia || {}) },
            crm: { ...defaultSettings.crm, ...(savedSettings.crm || {}) },
            aiContent: { ...defaultSettings.aiContent, ...(savedSettings.aiContent || {}) },
            integrations: { ...defaultSettings.integrations, ...(savedSettings.integrations || {}) },
            financial: { ...defaultSettings.financial, ...(savedSettings.financial || {}) },
          };

          set({
            settings: mergedSettings,
            history: savedHistory,
            presets: savedPresets,
            isLoading: false,
            lastSaved: storage.get('settings_last_saved'),
          });

          // Save to localStorage if we got it from API
          if (apiSettings) {
            storage.set('user_settings', mergedSettings);
          }
        } else {
          set({ isLoading: false });
        }
      } catch (error) {
        console.error('Load settings error:', error);
        set({
          isLoading: false,
          error: 'Failed to load settings',
        });
      }
    },

    getFilteredSettings: () => {
      const { settings, searchQuery } = get();
      
      if (!searchQuery.trim()) {
        return settings;
      }

      const query = searchQuery.toLowerCase();
      const filteredSettings: AllSettings = { ...settings };

      // Simple search implementation - in a real app you might want more sophisticated filtering
      Object.keys(filteredSettings).forEach(sectionKey => {
        const section = filteredSettings[sectionKey as keyof AllSettings];
        const filteredSection: any = {};
        
        Object.keys(section).forEach(key => {
          if (key.toLowerCase().includes(query) || 
              String(section[key as keyof typeof section]).toLowerCase().includes(query)) {
            filteredSection[key] = section[key as keyof typeof section];
          }
        });
        
        (filteredSettings as any)[sectionKey] = filteredSection;
      });

      return filteredSettings;
    },

    undoLastChange: () => {
      const history = get().history;
      if (history.length === 0) return;

      const lastChange = history[0];
      const currentSettings = { ...get().settings };

      // Revert the changes
      lastChange.changes.forEach(change => {
        const section = currentSettings[change.section as keyof AllSettings];
        if (section) {
          (section as any)[change.key] = change.oldValue;
        }
      });

      set({
        settings: currentSettings,
        history: history.slice(1),
        hasUnsavedChanges: true,
      });
    },
  })),
  {
    name: 'iverton-settings-storage',
    version: 1,
  }
));

// Initialize settings on app start - deferred to prevent blocking
if (typeof window !== 'undefined') {
  const initSettingsStore = () => {
    useSettingsStore.getState().loadSettings();
  };

  if ('requestIdleCallback' in window) {
    (window as any).requestIdleCallback(initSettingsStore, { timeout: 2000 });
  } else {
    setTimeout(initSettingsStore, 500);
  }
}