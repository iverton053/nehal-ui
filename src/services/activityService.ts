import { API_BASE_URL } from '../config/api';
import { getAuthToken } from '../utils/authStorage';

// Activity types matching backend
export type ActivityType = 'success' | 'new' | 'ai' | 'task' | 'alert';
export type ActivityCategory = 'campaign' | 'crm' | 'automation' | 'content' | 'system' | 'billing';

export interface Activity {
  id: string;
  userId: string;
  teamId?: string;
  type: ActivityType;
  category: ActivityCategory;
  title: string;
  message: string;
  metadata?: Record<string, any>;
  actionUrl?: string;
  sectionId?: string;
  read: boolean;
  createdAt: string;
  timestamp?: number;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface GetActivitiesResponse {
  success: boolean;
  data: Activity[];
  pagination: PaginationInfo;
}

export interface GetUnreadCountResponse {
  success: boolean;
  data: { count: number };
}

export interface GetActivitiesParams {
  page?: number;
  limit?: number;
  type?: ActivityType;
  category?: ActivityCategory;
  read?: boolean;
  startDate?: string;
  endDate?: string;
}


// Helper for API calls
const apiCall = async <T>(endpoint: string, options: RequestInit = {}): Promise<T> => {
  const token = getAuthToken();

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
    throw new Error(error.error || error.message || 'Request failed');
  }

  return response.json();
};

// Transform backend activity to frontend format
const transformActivity = (backendActivity: any): Activity => {
  return {
    id: backendActivity._id || backendActivity.id,
    userId: backendActivity.userId,
    teamId: backendActivity.teamId,
    type: backendActivity.type,
    category: backendActivity.category,
    title: backendActivity.title,
    message: backendActivity.message,
    metadata: backendActivity.metadata || {},
    actionUrl: backendActivity.actionUrl,
    sectionId: backendActivity.sectionId,
    read: backendActivity.read ?? false,
    createdAt: backendActivity.createdAt,
    timestamp: new Date(backendActivity.createdAt).getTime()
  };
};

export const activityService = {
  /**
   * Get activities for the current user
   */
  async getActivities(params: GetActivitiesParams = {}): Promise<{ activities: Activity[]; pagination: PaginationInfo }> {
    const queryParams = new URLSearchParams();

    if (params.page) queryParams.append('page', String(params.page));
    if (params.limit) queryParams.append('limit', String(params.limit));
    if (params.type) queryParams.append('type', params.type);
    if (params.category) queryParams.append('category', params.category);
    if (params.read !== undefined) queryParams.append('read', String(params.read));
    if (params.startDate) queryParams.append('startDate', params.startDate);
    if (params.endDate) queryParams.append('endDate', params.endDate);

    const queryString = queryParams.toString();
    const endpoint = `/activities${queryString ? `?${queryString}` : ''}`;

    const response = await apiCall<GetActivitiesResponse>(endpoint);

    return {
      activities: (response.data || []).map(transformActivity),
      pagination: response.pagination
    };
  },

  /**
   * Get unread activity count
   */
  async getUnreadCount(): Promise<number> {
    const response = await apiCall<GetUnreadCountResponse>('/activities/unread-count');
    return response.data?.count || 0;
  },

  /**
   * Mark a single activity as read
   */
  async markAsRead(activityId: string): Promise<Activity> {
    const response = await apiCall<{ success: boolean; data: any }>(`/activities/${activityId}/read`, {
      method: 'PATCH'
    });
    return transformActivity(response.data);
  },

  /**
   * Mark all activities as read
   */
  async markAllAsRead(): Promise<number> {
    const response = await apiCall<{ success: boolean; data: { modifiedCount: number } }>('/activities/read-all', {
      method: 'PATCH'
    });
    return response.data?.modifiedCount || 0;
  }
};

export default activityService;
