import { API_ENDPOINTS, getApiUrl, getAuthHeaders, COMPANY_CONFIG } from '../config/api';
import { getAuthToken, setAuthToken, clearAuthToken } from '../utils/authStorage';
import {
  ProfileSettings,
  NotificationSettings,
  DashboardPreferences,
  PrivacySettings,
  ApplicationSettings,
  SystemSettings,
  AllSettings,
  EmailMarketingSettings,
  SocialMediaSettings,
  CRMSettings,
  AIContentSettings,
  IntegrationSettings,
  FinancialSettings,
  SettingsPreset,
  SettingsHistory,
} from '../stores/settingsStore';

export interface SettingsApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class SettingsApiService {
  private async request<T>(
    url: string,
    options: RequestInit = {}
  ): Promise<SettingsApiResponse<T>> {
    try {
      const headers = getAuthHeaders();
      const response = await fetch(getApiUrl(url), {
        ...options,
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          ...options.headers,
        },
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Request failed',
        };
      }

      return data;
    } catch (error) {
      console.error('API request error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  // Get all settings - transforms backend response to frontend format
  async getAllSettings(): Promise<SettingsApiResponse<AllSettings>> {
    const response = await this.request<any>(API_ENDPOINTS.settings.get);

    if (!response.success || !response.data) {
      return response;
    }

    // Transform backend structure to frontend structure
    const backendData = response.data;
    const transformedData: AllSettings = {
      profile: {
        displayName: backendData.profile?.displayName || backendData.profile?.firstName || 'User',
        email: backendData.profile?.email || '',
        company: backendData.profile?.company || '',
        avatar: backendData.profile?.avatar || '',
        timezone: backendData.profile?.timezone || 'UTC',
        locale: backendData.profile?.locale || 'en-US',
        bio: backendData.profile?.bio || '',
        jobTitle: backendData.profile?.jobTitle || '',
      },
      // Map from preferences nested structure
      notifications: {
        emailNotifications: backendData.preferences?.notifications?.email ?? true,
        pushNotifications: backendData.preferences?.notifications?.push ?? true,
        desktopNotifications: backendData.preferences?.notifications?.desktop ?? true,
        soundEnabled: backendData.preferences?.notifications?.sound ?? true,
        campaignAlerts: backendData.preferences?.notifications?.campaign_alerts ?? true,
        performanceReports: backendData.preferences?.notifications?.performance_reports ?? true,
        budgetAlerts: backendData.preferences?.notifications?.budget_alerts ?? true,
        notificationTypes: {
          alerts: backendData.preferences?.notifications?.alerts ?? true,
          updates: backendData.preferences?.notifications?.updates ?? true,
          reminders: backendData.preferences?.notifications?.reminders ?? true,
          system: backendData.preferences?.notifications?.system ?? true,
          marketing: backendData.preferences?.notifications?.marketing ?? false,
        },
        quietHours: backendData.preferences?.notifications?.quietHours || {
          enabled: false,
          start: '22:00',
          end: '08:00',
        },
        frequency: backendData.preferences?.notifications?.frequency || 'realtime',
      },
      dashboard: {
        theme: backendData.preferences?.dashboard?.theme || 'dark',
        accentColor: backendData.preferences?.dashboard?.accentColor || '#8B5CF6',
        layout: backendData.preferences?.dashboard?.layout || 'grid',
        animationsEnabled: backendData.preferences?.dashboard?.animationsEnabled ?? true,
        compactMode: backendData.preferences?.dashboard?.compactMode ?? false,
        sidebarCollapsed: backendData.preferences?.dashboard?.sidebarCollapsed ?? false,
        defaultWidgets: backendData.preferences?.dashboard?.defaultWidgets || ['overview', 'analytics', 'tasks'],
        widgetRefreshInterval: backendData.preferences?.dashboard?.refresh_interval ? backendData.preferences.dashboard.refresh_interval * 1000 : 300000,
        autoSave: backendData.preferences?.dashboard?.autoSave ?? true,
        showTooltips: backendData.preferences?.dashboard?.showTooltips ?? true,
        gridSize: backendData.preferences?.dashboard?.gridSize || 4,
        maxWidgetsPerRow: backendData.preferences?.dashboard?.maxWidgetsPerRow || 4,
        defaultDateRange: backendData.preferences?.dashboard?.default_date_range || '7d',
        autoRefresh: backendData.preferences?.dashboard?.auto_refresh ?? true,
      },
      privacy: {
        dataSharing: backendData.preferences?.privacy?.dataSharing ?? false,
        analyticsTracking: backendData.preferences?.privacy?.analyticsTracking ?? true,
        errorReporting: backendData.preferences?.privacy?.errorReporting ?? true,
        profileVisibility: backendData.preferences?.privacy?.profileVisibility || 'private',
        activityLogging: backendData.preferences?.privacy?.activityLogging ?? true,
        sessionTimeout: backendData.preferences?.privacy?.sessionTimeout || 3600,
        twoFactorAuth: backendData.security?.two_factor_enabled ?? false,
        loginAlerts: backendData.preferences?.privacy?.loginAlerts ?? true,
        dataRetention: backendData.preferences?.privacy?.dataRetention || 90,
        cookieConsent: backendData.preferences?.privacy?.cookieConsent ?? true,
      },
      application: {
        dataRetentionDays: backendData.preferences?.application?.dataRetentionDays || 90,
        maxCacheSize: backendData.preferences?.application?.maxCacheSize || 100,
        enableDebugMode: backendData.preferences?.application?.enableDebugMode ?? false,
        performanceMode: backendData.preferences?.application?.performanceMode || 'balanced',
        autoUpdates: backendData.preferences?.application?.autoUpdates ?? true,
        betaFeatures: backendData.preferences?.application?.betaFeatures ?? false,
        backgroundSync: backendData.preferences?.application?.backgroundSync ?? true,
        offlineMode: backendData.preferences?.application?.offlineMode ?? false,
        compressionEnabled: backendData.preferences?.application?.compressionEnabled ?? true,
        maxFileSize: backendData.preferences?.application?.maxFileSize || 10,
      },
      system: backendData.systemSettings || {
        maintenanceMode: false,
        allowNewUsers: true,
        maxUsersPerOrg: 100,
        systemHealthAlerts: true,
        backupFrequency: 'daily',
        logLevel: 'info',
        rateLimiting: true,
        apiVersion: '1.0',
        securityLevel: 'standard',
        companyName: 'Iverton Dashboard',
        companyLogo: '',
        companyDomain: COMPANY_CONFIG.domain,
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
      emailMarketing: backendData.emailMarketing || {
        defaultFromName: '',
        defaultFromEmail: '',
        defaultReplyTo: '',
        emailSignature: '',
        unsubscribeMessage: 'Click here to unsubscribe from our mailing list.',
        trackOpens: true,
        trackClicks: true,
        doubleOptIn: false,
        defaultSendTime: '09:00',
        timezone: 'UTC',
        dailySendLimit: 1000,
        bounceThreshold: 5,
        spamComplaintThreshold: 0.1,
      },
      socialMedia: backendData.socialMedia || {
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
      crm: backendData.crm || {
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
      aiContent: backendData.aiContent || {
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
      integrations: backendData.integrations || {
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
      financial: backendData.financial || {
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

    return {
      success: true,
      data: transformedData,
    };
  }

  // Update profile settings
  async updateProfile(
    profile: Partial<ProfileSettings>
  ): Promise<SettingsApiResponse<ProfileSettings>> {
    return this.request<ProfileSettings>(API_ENDPOINTS.settings.profile, {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  // Update notification settings - transforms frontend to backend format
  async updateNotifications(
    notifications: Partial<NotificationSettings>
  ): Promise<SettingsApiResponse<NotificationSettings>> {
    // Transform frontend format to backend format
    const backendData: any = {};

    if (notifications.emailNotifications !== undefined) backendData.email = notifications.emailNotifications;
    if (notifications.pushNotifications !== undefined) backendData.push = notifications.pushNotifications;
    if (notifications.desktopNotifications !== undefined) backendData.desktop = notifications.desktopNotifications;
    if (notifications.soundEnabled !== undefined) backendData.sound = notifications.soundEnabled;
    if (notifications.campaignAlerts !== undefined) backendData.campaign_alerts = notifications.campaignAlerts;
    if (notifications.performanceReports !== undefined) backendData.performance_reports = notifications.performanceReports;
    if (notifications.budgetAlerts !== undefined) backendData.budget_alerts = notifications.budgetAlerts;
    if (notifications.frequency !== undefined) backendData.frequency = notifications.frequency;
    if (notifications.quietHours !== undefined) backendData.quietHours = notifications.quietHours;

    // Map notification types
    if (notifications.notificationTypes) {
      if (notifications.notificationTypes.alerts !== undefined) backendData.alerts = notifications.notificationTypes.alerts;
      if (notifications.notificationTypes.updates !== undefined) backendData.updates = notifications.notificationTypes.updates;
      if (notifications.notificationTypes.reminders !== undefined) backendData.reminders = notifications.notificationTypes.reminders;
      if (notifications.notificationTypes.system !== undefined) backendData.system = notifications.notificationTypes.system;
      if (notifications.notificationTypes.marketing !== undefined) backendData.marketing = notifications.notificationTypes.marketing;
    }

    return this.request<NotificationSettings>(
      API_ENDPOINTS.settings.notifications,
      {
        method: 'PUT',
        body: JSON.stringify(backendData),
      }
    );
  }

  // Update dashboard settings - transforms frontend to backend format
  async updateDashboard(
    dashboard: Partial<DashboardPreferences>
  ): Promise<SettingsApiResponse<DashboardPreferences>> {
    // Transform frontend format to backend format
    const backendData: any = { ...dashboard };

    // Convert widgetRefreshInterval (ms) to refresh_interval (seconds)
    if (dashboard.widgetRefreshInterval !== undefined) {
      backendData.refresh_interval = Math.floor(dashboard.widgetRefreshInterval / 1000);
      delete backendData.widgetRefreshInterval;
    }

    // Convert defaultDateRange to default_date_range
    if (dashboard.defaultDateRange !== undefined) {
      backendData.default_date_range = dashboard.defaultDateRange;
      delete backendData.defaultDateRange;
    }

    // Convert autoRefresh to auto_refresh
    if (dashboard.autoRefresh !== undefined) {
      backendData.auto_refresh = dashboard.autoRefresh;
      delete backendData.autoRefresh;
    }

    return this.request<DashboardPreferences>(
      API_ENDPOINTS.settings.dashboard,
      {
        method: 'PUT',
        body: JSON.stringify(backendData),
      }
    );
  }

  // Update privacy settings
  async updatePrivacy(
    privacy: Partial<PrivacySettings>
  ): Promise<SettingsApiResponse<PrivacySettings>> {
    return this.request<PrivacySettings>(API_ENDPOINTS.settings.privacy, {
      method: 'PUT',
      body: JSON.stringify(privacy),
    });
  }

  // Update application settings
  async updateApplication(
    application: Partial<ApplicationSettings>
  ): Promise<SettingsApiResponse<ApplicationSettings>> {
    return this.request<ApplicationSettings>(
      API_ENDPOINTS.settings.application,
      {
        method: 'PUT',
        body: JSON.stringify(application),
      }
    );
  }

  // Update system settings (Admin only)
  async updateSystem(
    system: Partial<SystemSettings>
  ): Promise<SettingsApiResponse<SystemSettings>> {
    return this.request<SystemSettings>(API_ENDPOINTS.settings.system, {
      method: 'PUT',
      body: JSON.stringify(system),
    });
  }

  // Get system settings (Admin only)
  async getSystemSettings(): Promise<SettingsApiResponse<SystemSettings>> {
    return this.request<SystemSettings>(API_ENDPOINTS.settings.system);
  }

  // Upload avatar
  async uploadAvatar(file: File): Promise<SettingsApiResponse<{ avatar: string }>> {
    const formData = new FormData();
    formData.append('avatar', file);

    // Get token from centralized auth utility
    const token = getAuthToken();

    try {
      const response = await fetch(
        getApiUrl(API_ENDPOINTS.settings.uploadAvatar),
        {
          method: 'POST',
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          body: formData,
          credentials: 'include',
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || 'Upload failed',
        };
      }

      return data;
    } catch (error) {
      console.error('Avatar upload error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed',
      };
    }
  }

  // Delete avatar
  async deleteAvatar(): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.deleteAvatar, {
      method: 'DELETE',
    });
  }

  // Reset settings section
  async resetSection(section: string): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.reset(section), {
      method: 'POST',
    });
  }

  // Send test notification
  async sendTestNotification(
    type: string
  ): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.testNotification, {
      method: 'POST',
      body: JSON.stringify({ type }),
    });
  }

  // Export settings
  async exportSettings(): Promise<Blob | null> {
    try {
      const response = await fetch(getApiUrl(API_ENDPOINTS.settings.export), {
        headers: getAuthHeaders(),
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      return await response.blob();
    } catch (error) {
      console.error('Export error:', error);
      return null;
    }
  }

  // Import settings
  async importSettings(settingsData: any): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.import, {
      method: 'POST',
      body: JSON.stringify(settingsData),
    });
  }

  // =============================================
  // EMAIL MARKETING SETTINGS
  // =============================================

  // Get email marketing settings
  async getEmailMarketing(): Promise<SettingsApiResponse<EmailMarketingSettings>> {
    return this.request<EmailMarketingSettings>(API_ENDPOINTS.settings.emailMarketing);
  }

  // Update email marketing settings
  async updateEmailMarketing(
    emailMarketing: Partial<EmailMarketingSettings>
  ): Promise<SettingsApiResponse<EmailMarketingSettings>> {
    return this.request<EmailMarketingSettings>(
      API_ENDPOINTS.settings.emailMarketing,
      {
        method: 'PUT',
        body: JSON.stringify(emailMarketing),
      }
    );
  }

  // =============================================
  // SOCIAL MEDIA SETTINGS
  // =============================================

  // Get social media settings
  async getSocialMedia(): Promise<SettingsApiResponse<SocialMediaSettings>> {
    return this.request<SocialMediaSettings>(API_ENDPOINTS.settings.socialMedia);
  }

  // Update social media settings
  async updateSocialMedia(
    socialMedia: Partial<SocialMediaSettings>
  ): Promise<SettingsApiResponse<SocialMediaSettings>> {
    return this.request<SocialMediaSettings>(
      API_ENDPOINTS.settings.socialMedia,
      {
        method: 'PUT',
        body: JSON.stringify(socialMedia),
      }
    );
  }

  // =============================================
  // CRM SETTINGS
  // =============================================

  // Get CRM settings
  async getCRM(): Promise<SettingsApiResponse<CRMSettings>> {
    return this.request<CRMSettings>(API_ENDPOINTS.settings.crm);
  }

  // Update CRM settings
  async updateCRM(
    crm: Partial<CRMSettings>
  ): Promise<SettingsApiResponse<CRMSettings>> {
    return this.request<CRMSettings>(API_ENDPOINTS.settings.crm, {
      method: 'PUT',
      body: JSON.stringify(crm),
    });
  }

  // =============================================
  // AI CONTENT SETTINGS
  // =============================================

  // Get AI content settings
  async getAIContent(): Promise<SettingsApiResponse<AIContentSettings>> {
    return this.request<AIContentSettings>(API_ENDPOINTS.settings.aiContent);
  }

  // Update AI content settings
  async updateAIContent(
    aiContent: Partial<AIContentSettings>
  ): Promise<SettingsApiResponse<AIContentSettings>> {
    return this.request<AIContentSettings>(
      API_ENDPOINTS.settings.aiContent,
      {
        method: 'PUT',
        body: JSON.stringify(aiContent),
      }
    );
  }

  // =============================================
  // INTEGRATIONS SETTINGS
  // =============================================

  // Get integrations settings
  async getIntegrations(): Promise<SettingsApiResponse<IntegrationSettings>> {
    return this.request<IntegrationSettings>(API_ENDPOINTS.settings.integrations);
  }

  // Update integrations settings
  async updateIntegrations(
    integrations: Partial<IntegrationSettings>
  ): Promise<SettingsApiResponse<IntegrationSettings>> {
    return this.request<IntegrationSettings>(
      API_ENDPOINTS.settings.integrations,
      {
        method: 'PUT',
        body: JSON.stringify(integrations),
      }
    );
  }

  // =============================================
  // FINANCIAL SETTINGS
  // =============================================

  // Get financial settings
  async getFinancial(): Promise<SettingsApiResponse<FinancialSettings>> {
    return this.request<FinancialSettings>(API_ENDPOINTS.settings.financial);
  }

  // Update financial settings
  async updateFinancial(
    financial: Partial<FinancialSettings>
  ): Promise<SettingsApiResponse<FinancialSettings>> {
    return this.request<FinancialSettings>(
      API_ENDPOINTS.settings.financial,
      {
        method: 'PUT',
        body: JSON.stringify(financial),
      }
    );
  }

  // =============================================
  // SETTINGS HISTORY
  // =============================================

  // Get settings history
  async getHistory(): Promise<SettingsApiResponse<SettingsHistory[]>> {
    return this.request<SettingsHistory[]>(API_ENDPOINTS.settings.history);
  }

  // Add history entry
  async addHistoryEntry(entry: {
    section: string;
    key: string;
    oldValue: any;
    newValue: any;
  }): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.history, {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }

  // Clear history
  async clearHistory(): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.history, {
      method: 'DELETE',
    });
  }

  // =============================================
  // SETTINGS PRESETS
  // =============================================

  // Get all presets
  async getPresets(): Promise<SettingsApiResponse<SettingsPreset[]>> {
    return this.request<SettingsPreset[]>(API_ENDPOINTS.settings.presets);
  }

  // Create preset
  async createPreset(preset: {
    name: string;
    description: string;
    userType: 'admin' | 'manager' | 'user';
    settings: Partial<AllSettings>;
  }): Promise<SettingsApiResponse<SettingsPreset>> {
    return this.request<SettingsPreset>(API_ENDPOINTS.settings.presets, {
      method: 'POST',
      body: JSON.stringify(preset),
    });
  }

  // Update preset
  async updatePreset(
    presetId: string,
    preset: {
      name: string;
      description: string;
      userType: 'admin' | 'manager' | 'user';
      settings: Partial<AllSettings>;
    }
  ): Promise<SettingsApiResponse<SettingsPreset>> {
    return this.request<SettingsPreset>(API_ENDPOINTS.settings.preset(presetId), {
      method: 'PUT',
      body: JSON.stringify(preset),
    });
  }

  // Delete preset
  async deletePreset(presetId: string): Promise<SettingsApiResponse> {
    return this.request(API_ENDPOINTS.settings.preset(presetId), {
      method: 'DELETE',
    });
  }

  // Apply preset
  async applyPreset(presetId: string): Promise<SettingsApiResponse<AllSettings>> {
    return this.request<AllSettings>(API_ENDPOINTS.settings.applyPreset(presetId), {
      method: 'POST',
    });
  }

  // =============================================
  // SYSTEM METRICS (Admin only)
  // =============================================

  // Get system metrics
  async getSystemMetrics(): Promise<SettingsApiResponse<{
    cpu: { usage: number; cores: number };
    memory: { total: number; used: number; free: number; usagePercent: number };
    disk: { usagePercent: number };
    activeUsers: number;
    uptime: number;
    platform: string;
    hostname: string;
  }>> {
    return this.request(API_ENDPOINTS.settings.systemMetrics);
  }
}

export const settingsApiService = new SettingsApiService();
export default settingsApiService;
