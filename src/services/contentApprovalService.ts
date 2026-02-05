/**
 * Content Approval API Service
 *
 * Connects the frontend to the backend content approval APIs.
 * All content operations go through this service to persist data in MongoDB.
 */

import { getAuthToken } from '../utils/authStorage';
import {
  ContentItem,
  ApprovalFilters,
  ContentApprovalStats,
  ContentVersion,
  ApprovalComment,
  ClientReviewLink,
} from '../types/contentApproval';

const API_BASE_URL = '/api/content-approval';

// Helper to get auth headers
const getHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// Helper to handle API responses
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || error.message || `HTTP ${response.status}`);
  }
  const data = await response.json();
  return data.data || data;
}

// ============= Content CRUD =============

export interface CreateContentData {
  clientId: string;
  campaignId?: string;
  title: string;
  description?: string;
  contentType: string;
  platform: string;
  status?: string;
  priority?: string;
  content: {
    title?: string;
    body: string;
    caption?: string;
    hashtags?: string[];
    callToAction?: string;
    mediaUrls?: string[];
    scheduledDate?: Date;
  };
  workflowId?: string;
  assignedTo?: string[];
  dueDate?: Date;
  scheduledPublishDate?: Date;
  tags?: string[];
  brand?: string;
  targetAudience?: string;
  objectives?: string[];
}

export async function createContent(data: CreateContentData): Promise<ContentItem> {
  const response = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  return handleResponse<ContentItem>(response);
}

export interface GetContentListOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  clientId?: string;
  status?: string[];
  contentType?: string[];
  priority?: string[];
  assignedTo?: string;
  search?: string;
  dateRange?: { start: string; end: string };
  overdue?: boolean;
  tags?: string[];
}

export interface ContentListResponse {
  contents: ContentItem[];
  total: number;
  hasMore: boolean;
  page: number;
  limit: number;
}

export async function getContentList(options: GetContentListOptions = {}): Promise<ContentListResponse> {
  const params = new URLSearchParams();

  if (options.page) params.append('page', String(options.page));
  if (options.limit) params.append('limit', String(options.limit));
  if (options.sortBy) params.append('sortBy', options.sortBy);
  if (options.sortOrder) params.append('sortOrder', options.sortOrder);
  if (options.clientId) params.append('clientId', options.clientId);
  if (options.status?.length) options.status.forEach(s => params.append('status', s));
  if (options.contentType?.length) options.contentType.forEach(t => params.append('contentType', t));
  if (options.priority?.length) options.priority.forEach(p => params.append('priority', p));
  if (options.assignedTo) params.append('assignedTo', options.assignedTo);
  if (options.search) params.append('search', options.search);
  if (options.dateRange) params.append('dateRange', JSON.stringify(options.dateRange));
  if (options.overdue) params.append('overdue', 'true');
  if (options.tags?.length) options.tags.forEach(t => params.append('tags', t));

  const url = `${API_BASE_URL}?${params.toString()}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Failed to fetch content list');
  }

  return {
    contents: result.data,
    total: result.pagination?.total || 0,
    hasMore: result.pagination?.hasMore || false,
    page: result.pagination?.page || 1,
    limit: result.pagination?.limit || 20,
  };
}

export async function getContent(id: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'GET',
    headers: getHeaders(),
  });
  return handleResponse<ContentItem>(response);
}

export async function updateContent(id: string, updates: Partial<ContentItem>): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  return handleResponse<ContentItem>(response);
}

export async function deleteContent(id: string, permanent: boolean = false): Promise<void> {
  const url = `${API_BASE_URL}/${id}${permanent ? '?permanent=true' : ''}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Delete failed' }));
    throw new Error(error.error || 'Failed to delete content');
  }
}

// ============= Approval Workflow =============

export async function approveContent(id: string, comments?: string, nextStage: boolean = true): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}/approve`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ comments, nextStage }),
  });
  return handleResponse<ContentItem>(response);
}

export async function rejectContent(id: string, reason: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}/reject`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ reason }),
  });
  return handleResponse<ContentItem>(response);
}

export async function requestRevision(id: string, feedback: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}/request-revision`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ feedback }),
  });
  return handleResponse<ContentItem>(response);
}

export async function publishContent(id: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${id}/publish`, {
    method: 'POST',
    headers: getHeaders(),
  });
  return handleResponse<ContentItem>(response);
}

// ============= Version Management =============

export interface CreateVersionData {
  title?: string;
  body: string;
  caption?: string;
  hashtags?: string[];
  callToAction?: string;
  mediaUrls?: string[];
  scheduledDate?: Date;
}

export async function createVersion(contentId: string, content: CreateVersionData, notes?: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/versions`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ content, notes }),
  });
  return handleResponse<ContentItem>(response);
}

export async function revertToVersion(contentId: string, versionId: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/versions/${versionId}/revert`, {
    method: 'PUT',
    headers: getHeaders(),
  });
  return handleResponse<ContentItem>(response);
}

// ============= Comments =============

export interface AddCommentData {
  text: string;
  type?: 'general' | 'approval' | 'revision' | 'question';
  parentId?: string;
  mentions?: string[];
  attachments?: string[];
  isPinned?: boolean;
}

export async function addComment(contentId: string, comment: AddCommentData): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/comments`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(comment),
  });
  return handleResponse<ContentItem>(response);
}

export async function updateComment(contentId: string, commentId: string, updates: Partial<AddCommentData>): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/comments/${commentId}`, {
    method: 'PUT',
    headers: getHeaders(),
    body: JSON.stringify(updates),
  });
  return handleResponse<ContentItem>(response);
}

export async function deleteComment(contentId: string, commentId: string): Promise<ContentItem> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/comments/${commentId}`, {
    method: 'DELETE',
    headers: getHeaders(),
  });
  return handleResponse<ContentItem>(response);
}

// ============= Review Links =============

export interface GenerateReviewLinkSettings {
  clientId: string;
  expirationDays?: number;
  allowComments?: boolean;
  allowDownload?: boolean;
  requirePassword?: boolean;
  password?: string;
  notifyOnAccess?: boolean;
}

export interface ReviewLinkResponse {
  url: string;
  expiresAt: Date;
}

export async function generateReviewLink(contentId: string, settings: GenerateReviewLinkSettings): Promise<ReviewLinkResponse> {
  const response = await fetch(`${API_BASE_URL}/${contentId}/review-links`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify(settings),
  });
  return handleResponse<ReviewLinkResponse>(response);
}

export interface AccessReviewLinkResponse {
  content: ContentItem;
  linkSettings: {
    settings: ClientReviewLink['settings'];
    accessCount: number;
    expiresAt: Date;
  };
}

export async function accessReviewLink(token: string, password?: string): Promise<AccessReviewLinkResponse> {
  const url = `${API_BASE_URL}/review/${token}${password ? `?password=${encodeURIComponent(password)}` : ''}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  return handleResponse<AccessReviewLinkResponse>(response);
}

// ============= Bulk Operations =============

export interface BulkUpdateResult {
  updated: number;
  failed: number;
  errors: string[];
}

export async function bulkUpdateStatus(contentIds: string[], status: string): Promise<BulkUpdateResult> {
  const response = await fetch(`${API_BASE_URL}/bulk/update-status`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ contentIds, status }),
  });
  return handleResponse<BulkUpdateResult>(response);
}

// ============= Stats =============

export async function getStats(clientId?: string): Promise<ContentApprovalStats> {
  const url = clientId ? `${API_BASE_URL}/stats?clientId=${clientId}` : `${API_BASE_URL}/stats`;
  const response = await fetch(url, {
    method: 'GET',
    headers: getHeaders(),
  });
  return handleResponse<ContentApprovalStats>(response);
}

// ============= File Upload =============

export interface UploadedFile {
  filename: string;
  originalname: string;
  url: string;
  size: number;
  mimetype: string;
}

export async function uploadFiles(files: File[], contentId?: string): Promise<UploadedFile[]> {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));
  if (contentId) {
    formData.append('contentId', contentId);
  }

  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });
  return handleResponse<UploadedFile[]>(response);
}

// ============= Export =============

export async function exportContent(filters: ApprovalFilters, format: 'csv' | 'pdf' | 'excel' = 'csv'): Promise<Blob> {
  const response = await fetch(`${API_BASE_URL}/export`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ filters, format }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Export failed' }));
    throw new Error(error.error || 'Failed to export content');
  }

  return response.blob();
}

// Default export object for convenience
const contentApprovalService = {
  // Content CRUD
  createContent,
  getContentList,
  getContent,
  updateContent,
  deleteContent,

  // Approval workflow
  approveContent,
  rejectContent,
  requestRevision,
  publishContent,

  // Version management
  createVersion,
  revertToVersion,

  // Comments
  addComment,
  updateComment,
  deleteComment,

  // Review links
  generateReviewLink,
  accessReviewLink,

  // Bulk operations
  bulkUpdateStatus,

  // Stats
  getStats,

  // File upload
  uploadFiles,

  // Export
  exportContent,
};

export default contentApprovalService;
