/**
 * Brand Asset Service
 * Handles all API calls for brand assets, guidelines, collections, and sharing
 */

import {
  BrandAsset,
  BrandGuidelines,
  BrandAssetCollection,
  BrandAssetFilters,
  BrandAssetType,
  BrandAssetFormat,
  AssetUsageContext
} from '../types/brandAssets';
import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

const API_BASE = '/api/brand-assets';

// Helper for API requests
const apiRequest = async <T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> => {
  const token = getAuthToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `API error: ${response.status}`);
  }

  return data;
};

// ============================================
// ASSET OPERATIONS
// ============================================

export interface GetAssetsParams {
  clientId?: string;
  type?: BrandAssetType | BrandAssetType[];
  variant?: string | string[];
  format?: BrandAssetFormat | BrandAssetFormat[];
  isApproved?: boolean;
  isPrimary?: boolean;
  tags?: string[];
  search?: string;
  collectionId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface GetAssetsResponse {
  success: boolean;
  data: {
    assets: BrandAsset[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export const getAssets = async (params: GetAssetsParams = {}): Promise<GetAssetsResponse> => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        value.forEach(v => searchParams.append(key, v));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });

  return apiRequest<GetAssetsResponse>(`?${searchParams.toString()}`);
};

export const getAssetById = async (id: string): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest(`/${id}`);
};

export const createAsset = async (asset: Partial<BrandAsset>): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest('/', {
    method: 'POST',
    body: JSON.stringify(asset)
  });
};

export const updateAsset = async (id: string, updates: Partial<BrandAsset>): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest(`/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  });
};

export const deleteAsset = async (id: string): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/${id}`, {
    method: 'DELETE'
  });
};

export const downloadAsset = async (
  id: string,
  context?: AssetUsageContext,
  usedIn?: string
): Promise<{ success: boolean; data: { url: string; totalDownloads: number } }> => {
  return apiRequest(`/${id}/download`, {
    method: 'POST',
    body: JSON.stringify({ context, usedIn })
  });
};

export const approveAsset = async (id: string): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest(`/${id}/approve`, {
    method: 'POST'
  });
};

export const rejectAsset = async (id: string, reason?: string): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest(`/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  });
};

// ============================================
// VERSION OPERATIONS
// ============================================

export const createAssetVersion = async (
  id: string,
  versionData: Partial<BrandAsset>
): Promise<{ success: boolean; data: BrandAsset }> => {
  return apiRequest(`/${id}/version`, {
    method: 'POST',
    body: JSON.stringify(versionData)
  });
};

export const getAssetVersions = async (id: string): Promise<{ success: boolean; data: BrandAsset[] }> => {
  return apiRequest(`/${id}/versions`);
};

// ============================================
// BULK OPERATIONS
// ============================================

export const bulkApproveAssets = async (assetIds: string[]): Promise<{ success: boolean; data: { modifiedCount: number } }> => {
  return apiRequest('/bulk/approve', {
    method: 'POST',
    body: JSON.stringify({ assetIds })
  });
};

export const bulkRejectAssets = async (
  assetIds: string[],
  reason?: string
): Promise<{ success: boolean; data: { modifiedCount: number } }> => {
  return apiRequest('/bulk/reject', {
    method: 'POST',
    body: JSON.stringify({ assetIds, reason })
  });
};

export const bulkTagAssets = async (
  assetIds: string[],
  tags: string[]
): Promise<{ success: boolean; data: { modifiedCount: number } }> => {
  return apiRequest('/bulk/tag', {
    method: 'POST',
    body: JSON.stringify({ assetIds, tags })
  });
};

export const bulkDeleteAssets = async (assetIds: string[]): Promise<{ success: boolean; data: { deletedCount: number } }> => {
  return apiRequest('/bulk/delete', {
    method: 'POST',
    body: JSON.stringify({ assetIds })
  });
};

// ============================================
// GUIDELINES OPERATIONS
// ============================================

export const getGuidelines = async (params: {
  clientId?: string;
  search?: string;
} = {}): Promise<{ success: boolean; data: BrandGuidelines[] }> => {
  const searchParams = new URLSearchParams();
  if (params.clientId) searchParams.append('clientId', params.clientId);
  if (params.search) searchParams.append('search', params.search);

  return apiRequest(`/guidelines/list?${searchParams.toString()}`);
};

export const getGuidelinesById = async (id: string): Promise<{ success: boolean; data: BrandGuidelines }> => {
  return apiRequest(`/guidelines/${id}`);
};

export const createGuidelines = async (guidelines: Partial<BrandGuidelines>): Promise<{ success: boolean; data: BrandGuidelines }> => {
  return apiRequest('/guidelines', {
    method: 'POST',
    body: JSON.stringify(guidelines)
  });
};

export const updateGuidelines = async (
  id: string,
  updates: Partial<BrandGuidelines>
): Promise<{ success: boolean; data: BrandGuidelines }> => {
  return apiRequest(`/guidelines/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  });
};

export const deleteGuidelines = async (id: string): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/guidelines/${id}`, {
    method: 'DELETE'
  });
};

// ============================================
// COLLECTION OPERATIONS
// ============================================

export const getCollections = async (clientId?: string): Promise<{ success: boolean; data: BrandAssetCollection[] }> => {
  const searchParams = new URLSearchParams();
  if (clientId) searchParams.append('clientId', clientId);

  return apiRequest(`/collections/list?${searchParams.toString()}`);
};

export const createCollection = async (
  collection: Partial<BrandAssetCollection>
): Promise<{ success: boolean; data: BrandAssetCollection }> => {
  return apiRequest('/collections', {
    method: 'POST',
    body: JSON.stringify(collection)
  });
};

export const updateCollection = async (
  id: string,
  updates: Partial<BrandAssetCollection>
): Promise<{ success: boolean; data: BrandAssetCollection }> => {
  return apiRequest(`/collections/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates)
  });
};

export const deleteCollection = async (id: string): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/collections/${id}`, {
    method: 'DELETE'
  });
};

export const addAssetsToCollection = async (
  collectionId: string,
  assetIds: string[]
): Promise<{ success: boolean; data: BrandAssetCollection }> => {
  return apiRequest(`/collections/${collectionId}/assets`, {
    method: 'POST',
    body: JSON.stringify({ assetIds })
  });
};

export const removeAssetFromCollection = async (
  collectionId: string,
  assetId: string
): Promise<{ success: boolean; data: BrandAssetCollection }> => {
  return apiRequest(`/collections/${collectionId}/assets/${assetId}`, {
    method: 'DELETE'
  });
};

// ============================================
// SHARE OPERATIONS
// ============================================

export interface CreateShareParams {
  assetIds: string[];
  password?: string;
  maxAccess?: number;
  expiresIn?: number; // milliseconds
}

export interface ShareLinkResponse {
  success: boolean;
  data: {
    shareId: string;
    url: string;
    expiresAt: string;
    hasPassword: boolean;
  };
}

export const createShareLink = async (params: CreateShareParams): Promise<ShareLinkResponse> => {
  return apiRequest('/share', {
    method: 'POST',
    body: JSON.stringify(params)
  });
};

export const getSharedAssets = async (
  shareId: string,
  password?: string
): Promise<{
  success: boolean;
  data: {
    assets: BrandAsset[];
    expiresAt: string;
    accessCount: number;
    maxAccess?: number;
  };
  requiresPassword?: boolean;
}> => {
  const searchParams = new URLSearchParams();
  if (password) searchParams.append('password', password);

  return apiRequest(`/share/${shareId}?${searchParams.toString()}`);
};

export const deleteShareLink = async (shareId: string): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/share/${shareId}`, {
    method: 'DELETE'
  });
};

// ============================================
// ANALYTICS OPERATIONS
// ============================================

export interface AnalyticsParams {
  clientId?: string;
  timeRange?: '7d' | '30d' | '90d' | '1y';
}

export interface AnalyticsResponse {
  success: boolean;
  data: {
    totalAssets: number;
    totalDownloads: number;
    storageUsed: number;
    complianceRate: number;
    averageDownloads: number;
    assetsByType: Record<string, number>;
    topAssets: BrandAsset[];
    recentUploads: BrandAsset[];
  };
}

export const getAnalytics = async (params: AnalyticsParams = {}): Promise<AnalyticsResponse> => {
  const searchParams = new URLSearchParams();
  if (params.clientId) searchParams.append('clientId', params.clientId);
  if (params.timeRange) searchParams.append('timeRange', params.timeRange);

  return apiRequest(`/analytics/overview?${searchParams.toString()}`);
};

// Export service object for convenience
const brandAssetService = {
  // Assets
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  deleteAsset,
  downloadAsset,
  approveAsset,
  rejectAsset,

  // Versions
  createAssetVersion,
  getAssetVersions,

  // Bulk
  bulkApproveAssets,
  bulkRejectAssets,
  bulkTagAssets,
  bulkDeleteAssets,

  // Guidelines
  getGuidelines,
  getGuidelinesById,
  createGuidelines,
  updateGuidelines,
  deleteGuidelines,

  // Collections
  getCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  addAssetsToCollection,
  removeAssetFromCollection,

  // Sharing
  createShareLink,
  getSharedAssets,
  deleteShareLink,

  // Analytics
  getAnalytics
};

export default brandAssetService;
