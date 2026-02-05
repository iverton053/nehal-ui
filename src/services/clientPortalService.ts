import { API_BASE_URL } from '../config/api';
import { getAuthToken } from '../utils/authStorage';
import {
  ClientPortal,
  ClientPortalUser,
  PortalTheme,
  PortalWidgetData,
  ClientPortalDashboardData,
  ClientPortalAuthResponse,
  PortalWidgetType,
  ClientPortalActivity,
  ClientPortalListResponse
} from '../types/clientPortal';

// Retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
};

// Helper function to delay execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Calculate exponential backoff delay
const getRetryDelay = (attempt: number): number => {
  const exponentialDelay = RETRY_CONFIG.baseDelay * Math.pow(2, attempt);
  return Math.min(exponentialDelay, RETRY_CONFIG.maxDelay);
};

// Helper for API calls with retry logic
const apiCall = async (endpoint: string, options: RequestInit = {}, retryCount = 0): Promise<any> => {
  const token = getAuthToken();

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));

      // Don't retry client errors (4xx) except 429 (rate limit)
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        throw new Error(error.error || error.message || 'Request failed');
      }

      // Retry server errors (5xx) and rate limits
      if (retryCount < RETRY_CONFIG.maxRetries) {
        const retryDelay = getRetryDelay(retryCount);
        console.warn(`API call failed, retrying in ${retryDelay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
        await delay(retryDelay);
        return apiCall(endpoint, options, retryCount + 1);
      }

      throw new Error(error.error || error.message || 'Request failed after retries');
    }

    return response.json();
  } catch (error) {
    // Retry on network errors
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      if (retryCount < RETRY_CONFIG.maxRetries) {
        const retryDelay = getRetryDelay(retryCount);
        console.warn(`Network error, retrying in ${retryDelay}ms... (attempt ${retryCount + 1}/${RETRY_CONFIG.maxRetries})`);
        await delay(retryDelay);
        return apiCall(endpoint, options, retryCount + 1);
      }
      throw new Error('Network error. Please check your connection and try again.');
    }
    throw error;
  }
};

// Transform backend portal to frontend format
const transformPortal = (backendPortal: any): ClientPortal => {
  return {
    id: backendPortal._id || backendPortal.id || backendPortal.portal_id,
    agency_id: backendPortal.teamId || backendPortal.agency_id || 'current_agency',
    client_id: backendPortal.clientId || backendPortal.client_id,
    subdomain: backendPortal.subdomain || backendPortal.portalUrl || backendPortal.portal_url,
    custom_domain: backendPortal.customDomain || backendPortal.custom_domain,
    is_active: backendPortal.isActive ?? backendPortal.is_active ?? true,
    branding: {
      company_name: backendPortal.branding?.companyName || backendPortal.portalSettings?.companyName || 'Client Portal',
      logo_url: backendPortal.branding?.logoUrl || backendPortal.portalSettings?.logoUrl,
      favicon_url: backendPortal.branding?.faviconUrl,
      company_tagline: backendPortal.branding?.companyTagline || backendPortal.portalSettings?.welcomeMessage,
      social_links: backendPortal.branding?.socialLinks || {}
    },
    theme: {
      primary_color: backendPortal.theme?.primaryColor || backendPortal.portalSettings?.brandColor || '#3B82F6',
      secondary_color: backendPortal.theme?.secondaryColor || '#10B981',
      accent_color: backendPortal.theme?.accentColor || '#8B5CF6',
      background_type: backendPortal.theme?.backgroundType || 'solid',
      background_value: backendPortal.theme?.backgroundValue || '#FFFFFF',
      font_family: backendPortal.theme?.fontFamily || 'inter'
    },
    access_settings: {
      auth_method: backendPortal.accessSettings?.authMethod || 'email_link',
      require_2fa: backendPortal.accessSettings?.require2fa || false,
      session_timeout: backendPortal.accessSettings?.sessionTimeout || 3600,
      allow_downloads: backendPortal.accessSettings?.allowDownloads ?? true
    },
    dashboard_config: backendPortal.dashboardConfig || {
      enabled_widgets: ['analytics', 'projects', 'invoices'],
      widget_settings: {},
      default_layout: { grid_size: { columns: 4, rows: 4 } }
    },
    communication_settings: {
      email_notifications: backendPortal.communicationSettings?.emailNotifications ?? true,
      notification_frequency: backendPortal.communicationSettings?.notificationFrequency || 'real_time',
      enable_chat: backendPortal.communicationSettings?.enableChat ?? false
    },
    created_at: backendPortal.createdAt || backendPortal.created_at || new Date().toISOString(),
    updated_at: backendPortal.updatedAt || backendPortal.updated_at || new Date().toISOString(),
    created_by: backendPortal.userId || backendPortal.created_by || 'unknown'
  };
};

export class ClientPortalService {
  // Utility Methods
  static generateSubdomain(name: string): string {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '') // Remove special characters
      .replace(/\s+/g, '-') // Replace spaces with hyphens
      .replace(/-+/g, '-') // Replace multiple hyphens with single
      .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
      .substring(0, 63); // Max subdomain length
  }

  static validateCustomDomain(domain: string): boolean {
    if (!domain) return true; // Optional field
    // Valid domain format: alphanumeric, hyphens, dots, no leading/trailing dots or hyphens
    const domainRegex = /^(?!-)[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
    return domainRegex.test(domain);
  }

  // Portal Management
  static async getPortals(page = 1, limit = 20): Promise<ClientPortalListResponse> {
    try {
      const response = await apiCall('/client-portals');

      // Backend returns { success, data: [...], count }
      // Transform to match expected format
      const portals = (response.data || []).map(transformPortal);

      return {
        portals,
        total: response.count || portals.length,
        page,
        limit
      };
    } catch (error) {
      console.error('Error fetching client portals:', error);
      // Return empty list on error
      return {
        portals: [],
        total: 0,
        page: 1,
        limit: 20
      };
    }
  }

  static async getPortal(portalId: string): Promise<{
    success: boolean;
    data?: ClientPortal;
    error?: string;
  }> {
    try {
      // Try to get portal from the list
      const response = await ClientPortalService.getPortals(1, 100);
      const portal = response.portals.find(p => p.id === portalId);

      if (portal) {
        return { success: true, data: portal };
      }

      return { success: false, error: 'Portal not found' };
    } catch (error) {
      console.error('Error fetching portal:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch portal'
      };
    }
  }

  static async createPortal(clientId: string, config: Partial<ClientPortal>): Promise<{
    success: boolean;
    portal?: ClientPortal;
    error?: string;
  }> {
    try {
      const response = await apiCall('/client-portals/create', {
        method: 'POST',
        body: JSON.stringify({
          client_id: clientId,
          portal_settings: {
            companyName: config.branding?.company_name || 'Client Portal',
            brandColor: config.theme?.primary_color,
            logoUrl: config.branding?.logo_url,
            welcomeMessage: config.branding?.company_tagline,
            customDomain: config.custom_domain
          },
          features: {
            documentsEnabled: true,
            invoicesEnabled: true,
            projectsEnabled: true,
            messagesEnabled: true,
            reportsEnabled: true
          },
          notifications: {
            emailOnLogin: true,
            emailOnDocumentUpload: true,
            emailOnInvoice: true
          }
        })
      });

      // Transform backend response to frontend format
      if (response.success && response.data) {
        const portal = transformPortal(response.data);
        return { success: true, portal };
      }

      return { success: false, error: 'Failed to create portal' };
    } catch (error) {
      console.error('Error creating portal:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create portal'
      };
    }
  }

  static async updatePortal(portalId: string, updates: Partial<ClientPortal>): Promise<{
    success: boolean;
    portal?: Partial<ClientPortal>;
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}`, {
        method: 'PUT',
        body: JSON.stringify({
          portal_settings: updates.branding ? {
            companyName: updates.branding.company_name,
            brandColor: updates.theme?.primary_color,
            logoUrl: updates.branding.logo_url,
            welcomeMessage: updates.branding.company_tagline,
            customDomain: updates.custom_domain
          } : undefined,
          isActive: updates.is_active
        })
      });

      if (response.success) {
        return {
          success: true,
          portal: {
            id: portalId,
            ...updates
          }
        };
      }

      return { success: false, error: 'Failed to update portal' };
    } catch (error) {
      console.error('Error updating portal:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update portal'
      };
    }
  }

  static async deletePortal(portalId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}`, {
        method: 'DELETE'
      });

      return { success: response.success };
    } catch (error) {
      console.error('Error deleting portal:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete portal'
      };
    }
  }

  // Portal Users
  static async getPortalUsers(portalId: string): Promise<{
    success: boolean;
    users?: ClientPortalUser[];
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}/users`);

      if (response.success && response.data) {
        const users: ClientPortalUser[] = response.data.map((user: any) => ({
          id: user._id,
          client_portal_id: user.portalId,
          client_id: user.clientId,
          email: user.email,
          full_name: user.fullName,
          role: user.role,
          title: user.title,
          status: user.status,
          preferences: user.preferences || this.getDefaultUserPreferences(),
          created_at: user.createdAt,
          updated_at: user.updatedAt,
          invited_by: user.invitedBy,
          last_login: user.lastLogin
        }));

        return { success: true, users };
      }

      return { success: false, error: 'Failed to fetch portal users' };
    } catch (error) {
      console.error('Error fetching portal users:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch users'
      };
    }
  }

  static async invitePortalUser(portalId: string, userData: {
    email: string;
    full_name: string;
    role: 'owner' | 'manager' | 'viewer';
    title?: string;
    personal_message?: string;
  }): Promise<{
    success: boolean;
    user?: ClientPortalUser;
    error?: string;
  }> {
    try {
      const response = await apiCall('/client-portals/invitations/create', {
        method: 'POST',
        body: JSON.stringify({
          portal_id: portalId,
          email: userData.email,
          full_name: userData.full_name,
          role: userData.role,
          title: userData.title,
          personal_message: userData.personal_message
        })
      });

      if (response.success && response.data) {
        const user: ClientPortalUser = {
          id: response.data.invitation_id,
          client_portal_id: portalId,
          client_id: '',
          email: response.data.email,
          full_name: userData.full_name,
          role: userData.role,
          title: userData.title,
          status: 'pending',
          preferences: this.getDefaultUserPreferences(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          invited_by: 'current_user'
        };

        return { success: true, user };
      }

      return { success: false, error: 'Failed to send invitation' };
    } catch (error) {
      console.error('Error inviting portal user:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to invite user'
      };
    }
  }

  // Authentication with access token (from URL or email link)
  static async authenticateWithEmailLink(token: string, slug?: string): Promise<ClientPortalAuthResponse> {
    try {
      // Use relative URL for nginx proxy in production
      const apiBase = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

      // Get slug from URL if not provided
      const portalSlug = slug || window.location.pathname.split('/portal/')[1]?.split('/')[0] || '';

      if (!portalSlug) {
        return {
          success: false,
          error: 'Portal slug not found'
        };
      }

      const response = await fetch(`${apiBase}/api/public/portal/${portalSlug}/authenticate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ access_token: token })
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || 'Authentication failed'
        };
      }

      // Store token for future requests
      if (result.authenticated) {
        localStorage.setItem('portal_access_token', token);
        localStorage.setItem('portal_slug', portalSlug);
      }

      return {
        success: true,
        data: result.data
      };
    } catch (error) {
      console.error('Error authenticating with email link:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Authentication failed'
      };
    }
  }

  // Request access link to be sent via email
  static async requestAccessLink(email: string, slug: string): Promise<{ success: boolean; error?: string; accessLink?: string }> {
    try {
      const apiBase = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

      const response = await fetch(`${apiBase}/api/public/portal/${slug}/access-link`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      });

      const result = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: result.error || 'Failed to send access link'
        };
      }

      return {
        success: true,
        accessLink: result.access_link // Only returned in dev mode
      };
    } catch (error) {
      console.error('Error requesting access link:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to request access link'
      };
    }
  }

  // Password authentication is not currently supported by the backend
  static async authenticateWithPassword(
    email: string,
    password: string,
    subdomain?: string
  ): Promise<ClientPortalAuthResponse> {
    // Client portal uses access token authentication, not password
    // Redirect to email link auth flow
    console.warn('Password authentication not supported for client portal. Use email link authentication.');

    return {
      success: false,
      error: 'Password authentication not supported. Please request an access link via email.'
    };
  }

  // Portal User Authentication - sends magic link email
  static async authenticatePortalUser(email: string, portalSlug: string): Promise<ClientPortalAuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal/${portalSlug}/access-link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const data = await response.json();

      if (data.success) {
        // For email link auth, success means email was sent
        // In dev mode, backend also returns access_token directly
        if (data.access_token) {
          // Dev mode - token returned directly, fetch portal data
          const verifyResponse = await this.verifyPortalToken(data.access_token, portalSlug);
          return verifyResponse;
        }
        // Email sent successfully - return success without token (user needs to check email)
        return { success: true };
      }

      return { success: false, error: data.error || 'Failed to send access link' };
    } catch (error) {
      console.error('Error authenticating portal user:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Authentication failed' };
    }
  }

  // Verify portal access token
  static async verifyPortalToken(token: string, portalSlug: string): Promise<ClientPortalAuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal/${portalSlug}/authenticate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: token })
      });

      const data = await response.json();

      if (data.success && data.authenticated) {
        // Transform backend response to frontend format
        const portalData = data.data;

        return {
          success: true,
          token: token,
          portal: {
            id: portalData.portal_id,
            agency_id: '',
            client_id: portalData.client?.id || '',
            subdomain: portalData.portal_url,
            is_active: true,
            branding: {
              company_name: portalData.branding?.company_name || 'Client Portal',
              logo_url: portalData.branding?.logo_url,
              company_tagline: portalData.branding?.welcome_message,
              social_links: {}
            },
            theme: this.getDefaultTheme(),
            access_settings: this.getDefaultAccessSettings(),
            dashboard_config: this.getDefaultDashboardConfig(),
            communication_settings: this.getDefaultCommunicationSettings(),
            created_at: portalData.created_at || new Date().toISOString(),
            updated_at: new Date().toISOString(),
            created_by: ''
          },
          user: {
            id: portalData.client?.id || 'user_1',
            client_portal_id: portalData.portal_id,
            client_id: portalData.client?.id || '',
            email: portalData.client?.email || '',
            full_name: portalData.client?.name || 'Client User',
            role: 'owner',
            status: 'active',
            preferences: this.getDefaultUserPreferences(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        };
      }

      return { success: false, error: data.error || 'Invalid or expired token' };
    } catch (error) {
      console.error('Error verifying portal token:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Token verification failed' };
    }
  }

  // Dashboard Data
  static async getPortalDashboard(portalId: string, days: number = 30): Promise<{
    success: boolean;
    data?: ClientPortalDashboardData;
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}/dashboard?days=${days}`);

      if (response.success && response.data) {
        return {
          success: true,
          data: {
            // Portal data comes from auth state (passed as prop to dashboard), not from this endpoint
            widgets: response.data.widgets?.map((w: any) => ({
              widget_type: w.widget_type,
              config: {
                title: w.config?.title || w.widget_type,
                description: w.config?.description,
                is_visible: true,
                position: w.config?.position || { x: 0, y: 0, width: 6, height: 4 },
                refresh_rate: w.config?.refresh_rate || 60
              },
              data: w.data || {},
              last_updated: w.last_updated || new Date().toISOString()
            })) || [],
            recent_activities: response.data.recent_activities?.map((a: any) => ({
              id: a._id,
              client_portal_id: a.portalId,
              user_id: a.userId,
              activity_type: a.activityType,
              activity_description: a.activityDescription,
              metadata: a.metadata || {},
              created_at: a.createdAt
            })) || [],
            analytics_summary: response.data.analytics_summary || {
              total_visits: 0,
              unique_visitors: 0,
              average_session_duration: 0,
              most_viewed_widget: 'overview_stats'
            }
          }
        };
      }

      return { success: false, error: 'Failed to load dashboard data' };
    } catch (error) {
      console.error('Error fetching portal dashboard:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to load dashboard data. Please try again.'
      };
    }
  }

  // Templates & Settings
  static async getPortalTemplates(category?: string): Promise<{
    success: boolean;
    templates?: any[];
    error?: string;
  }> {
    try {
      const params = category ? `?category=${encodeURIComponent(category)}` : '';
      const response = await apiCall(`/client-portals/templates${params}`);

      if (response.success && response.data) {
        return {
          success: true,
          templates: response.data
        };
      }

      return { success: false, error: 'Failed to fetch templates' };
    } catch (error) {
      console.error('Error fetching portal templates:', error);
      // Return default templates when API is unavailable
      return {
        success: true,
        templates: [
          {
            id: 'default',
            name: 'Default Dashboard',
            description: 'Standard client portal template with key metrics',
            category: 'general',
            theme: {
              primary_color: '#6366f1',
              secondary_color: '#8b5cf6',
              accent_color: '#06b6d4',
              background_type: 'solid',
              background_value: '#f8fafc',
              font_family: 'inter'
            },
            dashboard_config: {
              enabled_widgets: ['overview_stats', 'seo_rankings', 'website_traffic']
            },
            is_active: true
          },
          {
            id: 'seo-focused',
            name: 'SEO Focused',
            description: 'Template optimized for SEO reporting',
            category: 'seo',
            theme: {
              primary_color: '#059669',
              secondary_color: '#10b981',
              accent_color: '#34d399',
              background_type: 'solid',
              background_value: '#f8fafc',
              font_family: 'inter'
            },
            dashboard_config: {
              enabled_widgets: ['seo_rankings', 'keyword_performance', 'backlink_growth', 'website_traffic']
            },
            is_active: true
          }
        ]
      };
    }
  }

  static async getWhiteLabelSettings(): Promise<{
    success: boolean;
    settings?: any;
    error?: string;
  }> {
    try {
      const response = await apiCall('/client-portals/white-label');

      if (response.success && response.data) {
        return {
          success: true,
          settings: response.data
        };
      }

      return { success: false, error: 'Failed to fetch settings' };
    } catch (error) {
      console.error('Error fetching white label settings:', error);
      // Return default settings when API is unavailable
      return {
        success: true,
        settings: {
          id: 'default',
          agency_id: 'default',
          company_name: 'Your Agency',
          logo_url: null,
          primary_color: '#6366f1',
          secondary_color: '#8b5cf6',
          custom_domain: null,
          show_branding: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }
      };
    }
  }

  static async updateWhiteLabelSettings(settings: any): Promise<{
    success: boolean;
    settings?: any;
    error?: string;
  }> {
    try {
      const response = await apiCall('/client-portals/white-label', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });

      if (response.success && response.data) {
        return {
          success: true,
          settings: response.data
        };
      }

      return { success: false, error: 'Failed to update settings' };
    } catch (error) {
      console.error('Error updating white label settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update settings'
      };
    }
  }

  // Analytics
  static async getPortalAnalytics(portalId: string, startDate?: string, endDate?: string): Promise<{
    success: boolean;
    analytics?: any[];
    error?: string;
  }> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('start_date', startDate);
      if (endDate) params.append('end_date', endDate);

      const response = await apiCall(`/client-portals/${portalId}/analytics?${params.toString()}`);

      if (response.success) {
        return {
          success: true,
          analytics: response.data || []
        };
      }

      return { success: false, error: 'Failed to fetch analytics' };
    } catch (error) {
      console.error('Error fetching portal analytics:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch analytics'
      };
    }
  }

  // Portal Activities
  static async getPortalActivities(portalId: string, limit = 50, offset = 0): Promise<{
    success: boolean;
    activities?: ClientPortalActivity[];
    pagination?: { total: number; limit: number; offset: number; hasMore: boolean };
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}/activities?limit=${limit}&offset=${offset}`);

      if (response.success) {
        const activities: ClientPortalActivity[] = response.data.map((activity: any) => ({
          id: activity._id,
          client_portal_id: activity.portalId,
          user_id: activity.userId,
          activity_type: activity.activityType,
          activity_description: activity.activityDescription,
          metadata: activity.metadata || {},
          ip_address: activity.ipAddress,
          user_agent: activity.userAgent,
          created_at: activity.createdAt
        }));

        return {
          success: true,
          activities,
          pagination: response.pagination
        };
      }

      return { success: false, error: 'Failed to fetch activities' };
    } catch (error) {
      console.error('Error fetching portal activities:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch activities'
      };
    }
  }

  // Portal Widgets
  static async getPortalWidgets(portalId: string): Promise<{
    success: boolean;
    widgets?: PortalWidgetData[];
    error?: string;
  }> {
    try {
      const response = await apiCall(`/client-portals/${portalId}/widgets`);

      if (response.success) {
        const widgets: PortalWidgetData[] = response.data.map((widget: any) => ({
          widget_type: widget.widgetType,
          config: {
            title: widget.title,
            description: widget.description,
            is_visible: widget.isVisible,
            position: widget.position,
            refresh_rate: widget.refreshRate,
            chart_type: widget.chartType,
            data_filters: widget.dataFilters,
            custom_settings: widget.customSettings
          },
          data: widget.cachedData || {},
          last_updated: widget.lastDataUpdate || new Date().toISOString(),
          error: widget.dataError
        }));

        return { success: true, widgets };
      }

      return { success: false, error: 'Failed to fetch widgets' };
    } catch (error) {
      console.error('Error fetching portal widgets:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch widgets'
      };
    }
  }

  // Export Dashboard Data
  static async exportDashboard(
    portalId: string,
    format: 'pdf' | 'csv' | 'excel',
    days: number = 30
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/client-portals/${portalId}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        body: JSON.stringify({ format, days })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Export failed' }));
        throw new Error(error.error || 'Export failed');
      }

      // Get the blob from response
      const blob = await response.blob();

      // Get filename from Content-Disposition header or generate one
      const contentDisposition = response.headers.get('Content-Disposition');
      let filename = `dashboard_export.${format === 'excel' ? 'xlsx' : format}`;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^";\n]+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      // Create download link and trigger download
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      console.error('Error exporting dashboard:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to export dashboard'
      };
    }
  }

  // Default configurations
  private static getDefaultTheme(): PortalTheme {
    return {
      primary_color: '#6366f1',
      secondary_color: '#8b5cf6',
      accent_color: '#06b6d4',
      background_type: 'gradient',
      background_value: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      font_family: 'inter',
      layout_style: 'modern',
      sidebar_style: 'dark'
    };
  }

  private static getDefaultAccessSettings() {
    return {
      auth_method: 'email_link' as const,
      require_2fa: false,
      session_timeout: 480,
      max_concurrent_sessions: 3,
      allow_downloads: true,
      watermark_downloads: false
    };
  }

  private static getDefaultDashboardConfig() {
    return {
      enabled_widgets: ['overview_stats', 'seo_rankings', 'website_traffic'] as PortalWidgetType[],
      widget_settings: {
        'overview_stats': {
          title: 'Overview Statistics',
          is_visible: true,
          position: { x: 0, y: 0, width: 12, height: 4 },
          refresh_rate: 60
        },
        'seo_rankings': {
          title: 'SEO Rankings',
          is_visible: true,
          position: { x: 0, y: 4, width: 6, height: 6 },
          refresh_rate: 60
        },
        'website_traffic': {
          title: 'Website Traffic',
          is_visible: true,
          position: { x: 6, y: 4, width: 6, height: 6 },
          refresh_rate: 30
        }
      },
      default_layout: {
        grid_size: { columns: 12, rows: 20 },
        widget_positions: {},
        sidebar_collapsed: false
      },
      allow_customization: true,
      data_refresh_interval: 15,
      historical_data_range: 365,
      max_users_per_portal: 10,
      available_exports: ['pdf', 'csv'] as ('pdf' | 'csv' | 'excel' | 'json')[]
    };
  }

  private static getDefaultCommunicationSettings() {
    return {
      email_notifications: true,
      notification_frequency: 'daily' as const,
      enable_chat: true,
      show_announcements: true,
      show_changelog: true,
      support_widget_enabled: true,
      support_widget_position: 'bottom_right' as const
    };
  }

  private static getDefaultUserPreferences() {
    return {
      email_notifications: true,
      notification_types: ['performance_alerts', 'reports'] as ('performance_alerts' | 'reports' | 'updates' | 'announcements')[],
      theme_preference: 'system' as const,
      timezone: 'America/New_York',
      date_format: 'US' as const,
      default_date_range: 30,
      preferred_metrics: ['traffic', 'rankings', 'conversions'],
      favorite_widgets: ['overview_stats', 'seo_rankings'] as PortalWidgetType[]
    };
  }

  // ============================================================================
  // PORTAL FEATURES - Reports, Calendar, Messages, Downloads (Client-facing)
  // ============================================================================

  static async getClientReports(portalId: string, page: number = 1, limit: number = 10): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/client/${portalId}/reports?page=${page}&limit=${limit}`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching reports:', error);
      return { success: false, error: 'Failed to load reports' };
    }
  }

  static async getClientReport(portalId: string, reportId: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/client/${portalId}/reports/${reportId}`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching report:', error);
      return { success: false, error: 'Failed to load report' };
    }
  }

  static async getClientCalendar(portalId: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/client/${portalId}/calendar`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching calendar:', error);
      return { success: false, error: 'Failed to load calendar' };
    }
  }

  static async getClientMessages(portalId: string, page: number = 1, limit: number = 20): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/client/${portalId}/messages?page=${page}&limit=${limit}`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching messages:', error);
      return { success: false, error: 'Failed to load messages' };
    }
  }

  static async sendClientMessage(portalId: string, data: { subject?: string; content: string; senderName: string; senderEmail: string; replyTo?: string }): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/client/${portalId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await response.json();
    } catch (error) {
      console.error('Error sending message:', error);
      return { success: false, error: 'Failed to send message' };
    }
  }

  static async getClientDownloads(portalId: string, category?: string, page: number = 1, limit: number = 20): Promise<any> {
    try {
      let url = `${API_BASE_URL}/portal-features/client/${portalId}/downloads?page=${page}&limit=${limit}`;
      if (category) url += `&category=${category}`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error('Error fetching downloads:', error);
      return { success: false, error: 'Failed to load downloads' };
    }
  }

  static async trackDownload(portalId: string, downloadId: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/portal-features/${portalId}/downloads/${downloadId}/track`, {
        method: 'POST'
      });
      return await response.json();
    } catch (error) {
      console.error('Error tracking download:', error);
      return { success: false };
    }
  }
}

export const clientPortalService = ClientPortalService;
