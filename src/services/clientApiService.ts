import { API_BASE_URL, API_ENDPOINTS, getAuthHeaders } from '../config/api';
import { ComprehensiveClient } from '../types/comprehensiveClient';

/**
 * Normalize client data from backend (camelCase) to frontend types (snake_case)
 * Also preserves camelCase properties for backward compatibility
 */
function normalizeClientData(client: any): ComprehensiveClient {
  if (!client) return client;

  return {
    ...client,
    // Preserve both formats for compatibility
    id: client.id || client._id?.toString(),
    company_size: client.companySize || client.company_size,
    companySize: client.companySize || client.company_size,

    // Contact normalization - preserve both formats
    contact: client.contact ? {
      ...client.contact,
      primary_name: client.contact.primaryName || client.contact.primary_name,
      primaryName: client.contact.primaryName || client.contact.primary_name,
      primary_email: client.contact.primaryEmail || client.contact.primary_email,
      primaryEmail: client.contact.primaryEmail || client.contact.primary_email,
      primary_phone: client.contact.primaryPhone || client.contact.primary_phone,
      primaryPhone: client.contact.primaryPhone || client.contact.primary_phone,
      secondary_name: client.contact.secondaryName || client.contact.secondary_name,
      secondaryName: client.contact.secondaryName || client.contact.secondary_name,
      secondary_email: client.contact.secondaryEmail || client.contact.secondary_email,
      secondaryEmail: client.contact.secondaryEmail || client.contact.secondary_email,
      secondary_phone: client.contact.secondaryPhone || client.contact.secondary_phone,
      secondaryPhone: client.contact.secondaryPhone || client.contact.secondary_phone,
      address: client.contact.address ? {
        ...client.contact.address,
        postal_code: client.contact.address.postalCode || client.contact.address.postal_code,
        postalCode: client.contact.address.postalCode || client.contact.address.postal_code,
      } : undefined,
    } : undefined,

    // Business normalization - preserve both formats
    business: client.business ? {
      ...client.business,
      monthly_retainer: client.business.monthlyRetainer || client.business.monthly_retainer,
      monthlyRetainer: client.business.monthlyRetainer || client.business.monthly_retainer,
      contract_start: client.business.contractStart || client.business.contract_start,
      contractStart: client.business.contractStart || client.business.contract_start,
      contract_end: client.business.contractEnd || client.business.contract_end,
      contractEnd: client.business.contractEnd || client.business.contract_end,
      target_keywords: client.business.targetKeywords || client.business.target_keywords || [],
      targetKeywords: client.business.targetKeywords || client.business.target_keywords || [],
      target_audience: client.business.targetAudience || client.business.target_audience,
      targetAudience: client.business.targetAudience || client.business.target_audience,
    } : undefined,

    // Social media normalization - preserve both formats
    social_media: client.socialMedia || client.social_media,
    socialMedia: client.socialMedia || client.social_media,

    // Analytics normalization
    analytics: client.analytics ? {
      ...client.analytics,
      traffic_data: client.analytics.trafficData || client.analytics.traffic_data || [],
      trafficData: client.analytics.trafficData || client.analytics.traffic_data || [],
      conversion_data: client.analytics.conversionData || client.analytics.conversion_data || [],
      conversionData: client.analytics.conversionData || client.analytics.conversion_data || [],
      performance_metrics: client.analytics.performanceMetrics || client.analytics.performance_metrics,
      performanceMetrics: client.analytics.performanceMetrics || client.analytics.performance_metrics,
      google_analytics_id: client.analytics.googleAnalyticsId || client.analytics.google_analytics_id,
      googleAnalyticsId: client.analytics.googleAnalyticsId || client.analytics.google_analytics_id,
      google_ads_id: client.analytics.googleAdsId || client.analytics.google_ads_id,
      googleAdsId: client.analytics.googleAdsId || client.analytics.google_ads_id,
      facebook_pixel_id: client.analytics.facebookPixelId || client.analytics.facebook_pixel_id,
      facebookPixelId: client.analytics.facebookPixelId || client.analytics.facebook_pixel_id,
    } : undefined,

    // Dashboard normalization
    dashboard: client.dashboard ? {
      ...client.dashboard,
      enabled_widgets: client.dashboard.enabledWidgets || client.dashboard.enabled_widgets || [],
      enabledWidgets: client.dashboard.enabledWidgets || client.dashboard.enabled_widgets || [],
      widget_configurations: client.dashboard.widgetConfigurations || client.dashboard.widget_configurations || [],
      widgetConfigurations: client.dashboard.widgetConfigurations || client.dashboard.widget_configurations || [],
      custom_dashboard: client.dashboard.customDashboard || client.dashboard.custom_dashboard,
      customDashboard: client.dashboard.customDashboard || client.dashboard.custom_dashboard,
    } : undefined,

    // Status fields normalization
    onboarding_completed: client.onboardingCompleted ?? client.onboarding_completed,
    onboardingCompleted: client.onboardingCompleted ?? client.onboarding_completed,
    onboarding_step: client.onboardingStep ?? client.onboarding_step ?? 0,
    onboardingStep: client.onboardingStep ?? client.onboarding_step ?? 0,
    access_count: client.accessCount ?? client.access_count ?? 0,
    accessCount: client.accessCount ?? client.access_count ?? 0,
    last_accessed: client.lastAccessed || client.last_accessed,
    lastAccessed: client.lastAccessed || client.last_accessed,
    created_at: client.createdAt || client.created_at,
    createdAt: client.createdAt || client.created_at,
    updated_at: client.updatedAt || client.updated_at,
    updatedAt: client.updatedAt || client.updated_at,
    archived_at: client.archivedAt || client.archived_at,
    archivedAt: client.archivedAt || client.archived_at,
    created_by: client.createdBy || client.created_by,
    createdBy: client.createdBy || client.created_by,
  } as ComprehensiveClient;
}

export interface ClientApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface ClientListResponse {
  success: boolean;
  clients: ComprehensiveClient[];
  pagination: {
    total: number;
    limit: number;
    skip: number;
    hasMore: boolean;
  };
}

export interface ClientStatsResponse {
  success: boolean;
  stats: {
    total: number;
    byStatus: Record<string, number>;
    byIndustry: Record<string, number>;
    recentlyAdded: number;
    totalMonthlyRevenue: number;
  };
}

/**
 * Client API Service
 * Handles all client-related API operations
 */
class ClientApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  /**
   * Get authorization headers
   */
  private getHeaders(): HeadersInit {
    return getAuthHeaders();
  }

  /**
   * Handle API response
   */
  private async handleResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error occurred' }));
      throw new Error(error.error || error.message || `HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  /**
   * Get all clients
   */
  async getClients(params?: {
    status?: string;
    search?: string;
    industry?: string;
    limit?: number;
    skip?: number;
  }): Promise<ClientListResponse> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.status) queryParams.append('status', params.status);
      if (params?.search) queryParams.append('search', params.search);
      if (params?.industry) queryParams.append('industry', params.industry);
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.skip) queryParams.append('skip', params.skip.toString());

      const url = `${this.baseUrl}${API_ENDPOINTS.clients.list}?${queryParams.toString()}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      const result = await this.handleResponse<ClientListResponse>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        clients: result.clients?.map(normalizeClientData) || [],
      };
    } catch (error) {
      console.error('Error fetching clients:', error);
      throw error;
    }
  }

  /**
   * Get a single client by ID
   */
  async getClientById(id: string): Promise<{ success: boolean; client: ComprehensiveClient }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.get(id)}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      const result = await this.handleResponse<{ success: boolean; client: any }>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        client: normalizeClientData(result.client),
      };
    } catch (error) {
      console.error('Error fetching client:', error);
      throw error;
    }
  }

  /**
   * Create a new client
   */
  async createClient(clientData: Partial<ComprehensiveClient>): Promise<{ success: boolean; client: ComprehensiveClient; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.create}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include',
        body: JSON.stringify(clientData),
      });

      const result = await this.handleResponse<{ success: boolean; client: any; message: string }>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        client: normalizeClientData(result.client),
      };
    } catch (error) {
      console.error('Error creating client:', error);
      throw error;
    }
  }

  /**
   * Update a client
   */
  async updateClient(id: string, updates: Partial<ComprehensiveClient>): Promise<{ success: boolean; client: ComprehensiveClient; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.update(id)}`;
      const response = await fetch(url, {
        method: 'PUT',
        headers: this.getHeaders(),
        credentials: 'include',
        body: JSON.stringify(updates),
      });

      const result = await this.handleResponse<{ success: boolean; client: any; message: string }>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        client: normalizeClientData(result.client),
      };
    } catch (error) {
      console.error('Error updating client:', error);
      throw error;
    }
  }

  /**
   * Delete (archive) a client
   */
  async deleteClient(id: string): Promise<{ success: boolean; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.delete(id)}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      return this.handleResponse(response);
    } catch (error) {
      console.error('Error deleting client:', error);
      throw error;
    }
  }

  /**
   * Permanently delete a client
   */
  async permanentlyDeleteClient(id: string): Promise<{ success: boolean; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.permanentDelete(id)}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      return this.handleResponse(response);
    } catch (error) {
      console.error('Error permanently deleting client:', error);
      throw error;
    }
  }

  /**
   * Restore an archived client
   */
  async restoreClient(id: string): Promise<{ success: boolean; client: ComprehensiveClient; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.restore(id)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      const result = await this.handleResponse<{ success: boolean; client: any; message: string }>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        client: normalizeClientData(result.client),
      };
    } catch (error) {
      console.error('Error restoring client:', error);
      throw error;
    }
  }

  /**
   * Duplicate a client
   */
  async duplicateClient(id: string, newName?: string): Promise<{ success: boolean; client: ComprehensiveClient; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.duplicate(id)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ newName }),
      });

      const result = await this.handleResponse<{ success: boolean; client: any; message: string }>(response);

      // Normalize client data to support both camelCase and snake_case
      return {
        ...result,
        client: normalizeClientData(result.client),
      };
    } catch (error) {
      console.error('Error duplicating client:', error);
      throw error;
    }
  }

  /**
   * Get client statistics
   */
  async getClientStats(): Promise<ClientStatsResponse> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.stats}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
        credentials: 'include',
      });

      return this.handleResponse(response);
    } catch (error) {
      console.error('Error fetching client stats:', error);
      throw error;
    }
  }

  /**
   * Bulk update clients
   */
  async bulkUpdateClients(clientIds: string[], updates: Partial<ComprehensiveClient>): Promise<{ success: boolean; modified: number; message: string }> {
    try {
      const url = `${this.baseUrl}${API_ENDPOINTS.clients.bulkUpdate}`;
      const response = await fetch(url, {
        method: 'PUT',
        headers: this.getHeaders(),
        credentials: 'include',
        body: JSON.stringify({ clientIds, updates }),
      });

      return this.handleResponse(response);
    } catch (error) {
      console.error('Error bulk updating clients:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const clientApiService = new ClientApiService();
export default clientApiService;
