/**
 * Google Analytics Data Service
 * Frontend service for fetching GA4 analytics data
 */

import apiClient from './api';

export interface GAProperty {
  id: string;
  name: string;
}

export interface GAOverview {
  totalUsers: number;
  newUsers: number;
  sessions: number;
  pageviews: number;
  avgSessionDuration: number;
  bounceRate: number;
  engagementRate: number;
  sessionsPerUser: number;
}

export interface GATrafficData {
  date: string;
  sessions: number;
  users: number;
  pageviews: number;
  bounce_rate: number;
  avg_session_duration: number;
  source: 'organic' | 'direct' | 'social' | 'referral' | 'paid';
}

export interface GAConversionData {
  date: string;
  conversions: number;
  conversion_rate: number;
  conversion_value: number;
  goal_type: string;
}

export interface GAPerformanceMetrics {
  website: {
    traffic_growth: number;
    bounce_rate: number;
    avg_session_duration: number;
    page_load_speed: number;
  };
  current_period: {
    sessions: number;
    users: number;
    pageviews: number;
    new_users: number;
  };
  previous_period: {
    sessions: number;
    users: number;
    pageviews: number;
    new_users: number;
  };
}

export interface GATopPage {
  path: string;
  title: string;
  pageviews: number;
  avgTimeOnPage: number;
}

export interface GATrafficSource {
  source: string;
  sessions: number;
  users: number;
  percentage: number;
}

export interface GADeviceBreakdown {
  device: string;
  sessions: number;
  percentage: number;
}

export interface GAGeoData {
  country: string;
  sessions: number;
  users: number;
}

export interface GADashboardData {
  overview: GAOverview;
  trafficData: GATrafficData[];
  performanceMetrics: GAPerformanceMetrics;
  topPages: GATopPage[];
  sources: GATrafficSource[];
  devices: GADeviceBreakdown[];
}

export interface GAConnectionStatus {
  configured: boolean;
  connected: boolean;
  propertyId?: string;
  propertyName?: string;
  message?: string;
}

class GoogleAnalyticsDataService {
  private static instance: GoogleAnalyticsDataService;

  private constructor() {}

  static getInstance(): GoogleAnalyticsDataService {
    if (!GoogleAnalyticsDataService.instance) {
      GoogleAnalyticsDataService.instance = new GoogleAnalyticsDataService();
    }
    return GoogleAnalyticsDataService.instance;
  }

  /**
   * Check if the GA service is configured on the backend
   */
  async checkStatus(): Promise<{ configured: boolean; message: string }> {
    try {
      const response = await apiClient.get('/google-analytics/status');
      return response.data.data;
    } catch (error) {
      console.error('Error checking GA status:', error);
      return { configured: false, message: 'Failed to check GA status' };
    }
  }

  /**
   * Initiate OAuth flow for a client
   * Returns the auth URL to redirect the user to
   */
  async initiateAuth(clientId: string): Promise<string> {
    try {
      const response = await apiClient.get(`/google-analytics/auth/${clientId}`);
      if (response.data.success) {
        return response.data.data.authUrl;
      }
      throw new Error(response.data.error || 'Failed to initiate auth');
    } catch (error: any) {
      console.error('Error initiating GA auth:', error);
      throw new Error(error.response?.data?.error || 'Failed to initiate Google Analytics authentication');
    }
  }

  /**
   * List available GA4 properties for a connected client
   */
  async listProperties(clientId: string): Promise<GAProperty[]> {
    try {
      const response = await apiClient.get(`/google-analytics/properties/${clientId}`);
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error listing GA properties:', error);
      throw new Error(error.response?.data?.error || 'Failed to list GA properties');
    }
  }

  /**
   * Set the GA4 property for a client
   */
  async setProperty(clientId: string, propertyId: string, propertyName: string): Promise<void> {
    try {
      const response = await apiClient.post(`/google-analytics/properties/${clientId}`, {
        propertyId,
        propertyName,
      });
      if (!response.data.success) {
        throw new Error(response.data.error);
      }
    } catch (error: any) {
      console.error('Error setting GA property:', error);
      throw new Error(error.response?.data?.error || 'Failed to set GA property');
    }
  }

  /**
   * Get analytics overview for a client
   */
  async getOverview(clientId: string, startDate?: string, endDate?: string): Promise<GAOverview> {
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await apiClient.get(`/google-analytics/overview/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error: any) {
      console.error('Error fetching GA overview:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch analytics overview');
    }
  }

  /**
   * Get traffic data for a client
   */
  async getTrafficData(clientId: string, startDate?: string, endDate?: string): Promise<GATrafficData[]> {
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await apiClient.get(`/google-analytics/traffic/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA traffic data:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch traffic data');
    }
  }

  /**
   * Get conversion data for a client
   */
  async getConversionData(clientId: string, startDate?: string, endDate?: string): Promise<GAConversionData[]> {
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await apiClient.get(`/google-analytics/conversions/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA conversion data:', error);
      return []; // Conversions might not be configured
    }
  }

  /**
   * Get performance metrics for a client
   */
  async getPerformanceMetrics(clientId: string): Promise<GAPerformanceMetrics> {
    try {
      const response = await apiClient.get(`/google-analytics/performance/${clientId}`);
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error: any) {
      console.error('Error fetching GA performance metrics:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch performance metrics');
    }
  }

  /**
   * Get top pages for a client
   */
  async getTopPages(clientId: string, limit?: number): Promise<GATopPage[]> {
    try {
      const params: any = {};
      if (limit) params.limit = limit;

      const response = await apiClient.get(`/google-analytics/pages/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA top pages:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch top pages');
    }
  }

  /**
   * Get traffic sources for a client
   */
  async getTrafficSources(clientId: string): Promise<GATrafficSource[]> {
    try {
      const response = await apiClient.get(`/google-analytics/sources/${clientId}`);
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA traffic sources:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch traffic sources');
    }
  }

  /**
   * Get geographic data for a client
   */
  async getGeographicData(clientId: string, limit?: number): Promise<GAGeoData[]> {
    try {
      const params: any = {};
      if (limit) params.limit = limit;

      const response = await apiClient.get(`/google-analytics/geo/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA geographic data:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch geographic data');
    }
  }

  /**
   * Get device breakdown for a client
   */
  async getDeviceBreakdown(clientId: string): Promise<GADeviceBreakdown[]> {
    try {
      const response = await apiClient.get(`/google-analytics/devices/${clientId}`);
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA device data:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch device data');
    }
  }

  /**
   * Get realtime data for a client
   */
  async getRealtimeData(clientId: string): Promise<{ activeUsers: number; pageTitle: string; activeUsersOnPage: number }[]> {
    try {
      const response = await apiClient.get(`/google-analytics/realtime/${clientId}`);
      if (response.data.success) {
        return response.data.data;
      }
      return [];
    } catch (error: any) {
      console.error('Error fetching GA realtime data:', error);
      return [];
    }
  }

  /**
   * Get all dashboard data in one call
   */
  async getDashboardData(clientId: string, startDate?: string, endDate?: string): Promise<GADashboardData> {
    try {
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const response = await apiClient.get(`/google-analytics/dashboard/${clientId}`, { params });
      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error);
    } catch (error: any) {
      console.error('Error fetching GA dashboard data:', error);
      throw new Error(error.response?.data?.error || 'Failed to fetch dashboard data');
    }
  }

  /**
   * Disconnect Google Analytics for a client
   */
  async disconnect(clientId: string): Promise<void> {
    try {
      const response = await apiClient.delete(`/google-analytics/disconnect/${clientId}`);
      if (!response.data.success) {
        throw new Error(response.data.error);
      }
    } catch (error: any) {
      console.error('Error disconnecting GA:', error);
      throw new Error(error.response?.data?.error || 'Failed to disconnect Google Analytics');
    }
  }

  /**
   * Check connection status for a client
   */
  async getConnectionStatus(clientId: string): Promise<GAConnectionStatus> {
    try {
      // First check if service is configured
      const statusResponse = await this.checkStatus();

      if (!statusResponse.configured) {
        return {
          configured: false,
          connected: false,
          message: 'Google Analytics API not configured on server',
        };
      }

      // Try to fetch overview to check if connected
      try {
        await this.getOverview(clientId);
        // If we get here, we're connected
        return {
          configured: true,
          connected: true,
        };
      } catch (error: any) {
        if (error.message?.includes('not connected') || error.response?.data?.needsAuth) {
          return {
            configured: true,
            connected: false,
            message: 'Google Analytics not connected for this client',
          };
        }
        if (error.message?.includes('No GA4 property') || error.response?.data?.needsProperty) {
          return {
            configured: true,
            connected: true,
            message: 'Connected but no GA4 property selected',
          };
        }
        throw error;
      }
    } catch (error: any) {
      console.error('Error checking GA connection status:', error);
      return {
        configured: false,
        connected: false,
        message: error.message || 'Failed to check connection status',
      };
    }
  }
}

export const googleAnalyticsDataService = GoogleAnalyticsDataService.getInstance();
export default googleAnalyticsDataService;
