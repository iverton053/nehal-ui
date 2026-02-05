/**
 * Profitability API Service
 *
 * Frontend API service for interacting with profitability intelligence endpoints.
 * All data is auto-derived from usage and payment data - no manual input required.
 *
 * Created: January 2026
 */

import axios from 'axios';
import {
  AgencyProfitabilitySummary,
  ClientProfitability,
  ClientProfitabilityListResponse,
  FeatureCostAnalysisResponse,
  ProfitabilityTrendsData,
  ProfitabilityAlertsResponse,
  ProfitabilityInsights,
  CostRates,
} from '../types/profitability';
import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001/api');

// Create axios instance with auth header
const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle response errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearAuthToken();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface DateRange {
  startDate?: Date;
  endDate?: Date;
}

export interface ClientProfitabilityFilters extends DateRange {
  sortBy?: 'profit' | 'margin' | 'revenue' | 'cost' | 'name';
  sortOrder?: 'asc' | 'desc';
  status?: 'active' | 'paused' | 'churned' | 'all';
  profitability?: 'healthy' | 'warning' | 'critical' | 'loss' | 'all';
}

export const profitabilityApiService = {
  /**
   * Get agency-wide profitability summary
   */
  async getSummary(
    period?: 'week' | 'month' | 'quarter' | 'year',
    dateRange?: DateRange
  ): Promise<AgencyProfitabilitySummary> {
    const params: Record<string, string> = {};

    if (period) {
      params.period = period;
    }
    if (dateRange?.startDate) {
      params.start_date = dateRange.startDate.toISOString();
    }
    if (dateRange?.endDate) {
      params.end_date = dateRange.endDate.toISOString();
    }

    const response = await apiClient.get('/profitability/summary', { params });
    return response.data.data;
  },

  /**
   * Get all clients ranked by profitability
   */
  async getClientProfitability(
    filters?: ClientProfitabilityFilters
  ): Promise<ClientProfitabilityListResponse> {
    const params: Record<string, string> = {};

    if (filters?.startDate) {
      params.start_date = filters.startDate.toISOString();
    }
    if (filters?.endDate) {
      params.end_date = filters.endDate.toISOString();
    }
    if (filters?.sortBy) {
      params.sort_by = filters.sortBy;
    }
    if (filters?.sortOrder) {
      params.sort_order = filters.sortOrder;
    }
    if (filters?.status) {
      params.status = filters.status;
    }
    if (filters?.profitability) {
      params.profitability = filters.profitability;
    }

    const response = await apiClient.get('/profitability/clients', { params });
    return response.data.data;
  },

  /**
   * Get profitability details for a single client
   */
  async getClientProfitabilityById(
    clientId: string,
    dateRange?: DateRange
  ): Promise<ClientProfitability & { period: { start: string; end: string } }> {
    const params: Record<string, string> = {};

    if (dateRange?.startDate) {
      params.start_date = dateRange.startDate.toISOString();
    }
    if (dateRange?.endDate) {
      params.end_date = dateRange.endDate.toISOString();
    }

    const response = await apiClient.get(`/profitability/clients/${clientId}`, { params });
    return response.data.data;
  },

  /**
   * Get cost breakdown by feature/service
   */
  async getFeatureCostAnalysis(dateRange?: DateRange): Promise<FeatureCostAnalysisResponse> {
    const params: Record<string, string> = {};

    if (dateRange?.startDate) {
      params.start_date = dateRange.startDate.toISOString();
    }
    if (dateRange?.endDate) {
      params.end_date = dateRange.endDate.toISOString();
    }

    const response = await apiClient.get('/profitability/costs/features', { params });
    return response.data.data;
  },

  /**
   * Get current cost rates
   */
  async getCostRates(): Promise<{
    rates: CostRates;
    description: Record<string, string>;
  }> {
    const response = await apiClient.get('/profitability/costs/rates');
    return response.data.data;
  },

  /**
   * Get profitability trends over time
   */
  async getTrends(months?: number): Promise<ProfitabilityTrendsData> {
    const params: Record<string, string> = {};

    if (months) {
      params.months = months.toString();
    }

    const response = await apiClient.get('/profitability/trends', { params });
    return response.data.data;
  },

  /**
   * Get active profitability alerts
   */
  async getAlerts(
    severity?: 'info' | 'warning' | 'critical' | 'all',
    type?: string
  ): Promise<ProfitabilityAlertsResponse> {
    const params: Record<string, string> = {};

    if (severity) {
      params.severity = severity;
    }
    if (type) {
      params.type = type;
    }

    const response = await apiClient.get('/profitability/alerts', { params });
    return response.data.data;
  },

  /**
   * Get quick insights for dashboard widgets
   */
  async getInsights(): Promise<ProfitabilityInsights> {
    const response = await apiClient.get('/profitability/insights');
    return response.data.data;
  },
};

export default profitabilityApiService;
