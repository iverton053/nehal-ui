import axios from 'axios';
import { customAuthService } from './customAuth';

// Use relative URL for nginx proxy in production, fallback for development
const API_BASE_URL = import.meta.env.PROD
  ? '/api'
  : (import.meta.env.VITE_API_URL || 'http://localhost:3001/api');

// Create axios instance with auth interceptor
const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/admin/users`
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Types
export interface UserProfile {
  firstName?: string;
  lastName?: string;
  displayName?: string;
  company?: string;
  phone?: string;
  timezone?: string;
  locale?: string;
  avatar?: string;
  bio?: string;
  jobTitle?: string;
}

export interface User {
  _id: string;
  username: string;
  email: string;
  role: 'user' | 'manager' | 'admin';
  isActive: boolean;
  emailVerified: boolean;
  profile?: UserProfile;
  createdAt: string;
  updatedAt: string;
  teamsCount?: number;
  status: 'active' | 'inactive' | 'suspended';
  security?: {
    lastLogin?: string;
    accountLocked?: boolean;
  };
}

export interface UserStats {
  overview: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    suspendedUsers: number;
    verifiedUsers: number;
    unverifiedUsers: number;
  };
  roleDistribution: Array<{
    role: string;
    count: number;
    percentage: number;
  }>;
  recentRegistrations: number;
  registrationTrend: Array<{
    _id: string;
    count: number;
  }>;
}

export interface UserFilters {
  page?: number;
  limit?: number;
  search?: string;
  role?: 'user' | 'manager' | 'admin' | 'all';
  status?: 'active' | 'inactive' | 'suspended' | 'all';
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  teamId?: string;
}

export interface PaginatedResponse<T> {
  users: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface UserActivity {
  user: {
    id: string;
    username: string;
    email: string;
    lastLogin?: string;
    createdAt: string;
    updatedAt: string;
  };
  teamMemberships: Array<{
    teamId: string;
    teamName: string;
    teamType: string;
    teamStatus: string;
    role: string;
    permissions?: Record<string, boolean>;
    joinedAt?: string;
    lastActiveAt?: string;
  }>;
  summary: {
    totalTeams: number;
    activeTeams: number;
    roles: string[];
  };
}

export interface CreateUserData {
  username: string;
  email: string;
  password: string;
  role?: 'user' | 'manager' | 'admin';
  profile?: Partial<UserProfile>;
  isActive?: boolean;
  emailVerified?: boolean;
}

export interface UpdateUserData {
  username?: string;
  email?: string;
  role?: 'user' | 'manager' | 'admin';
  isActive?: boolean;
  emailVerified?: boolean;
  profile?: Partial<UserProfile>;
}

export interface BulkActionData {
  userIds: string[];
  action: 'activate' | 'deactivate' | 'suspend' | 'delete' | 'changeRole';
  role?: 'user' | 'manager' | 'admin';
  reason?: string;
}

class UserManagementService {
  /**
   * Get all users with pagination and filters
   */
  async getUsers(filters: UserFilters = {}): Promise<PaginatedResponse<User>> {
    try {
      const params = new URLSearchParams();

      if (filters.page) params.append('page', String(filters.page));
      if (filters.limit) params.append('limit', String(filters.limit));
      if (filters.search) params.append('search', filters.search);
      if (filters.role && filters.role !== 'all') params.append('role', filters.role);
      if (filters.status && filters.status !== 'all') params.append('status', filters.status);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      if (filters.teamId) params.append('teamId', filters.teamId);

      const response = await apiClient.get(`/?${params.toString()}`);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to fetch users');
    } catch (error: any) {
      console.error('Error fetching users:', error);
      throw error;
    }
  }

  /**
   * Get user statistics
   */
  async getStats(): Promise<UserStats> {
    try {
      const response = await apiClient.get('/stats');

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to fetch stats');
    } catch (error: any) {
      console.error('Error fetching user stats:', error);
      throw error;
    }
  }

  /**
   * Get single user by ID
   */
  async getUser(id: string): Promise<User> {
    try {
      const response = await apiClient.get(`/${id}`);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'User not found');
    } catch (error: any) {
      console.error('Error fetching user:', error);
      throw error;
    }
  }

  /**
   * Create new user
   */
  async createUser(data: CreateUserData): Promise<User> {
    try {
      const response = await apiClient.post('/', data);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to create user');
    } catch (error: any) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(id: string, data: UpdateUserData): Promise<User> {
    try {
      const response = await apiClient.put(`/${id}`, data);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to update user');
    } catch (error: any) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  /**
   * Change user role
   */
  async changeRole(id: string, role: 'user' | 'manager' | 'admin', reason?: string): Promise<{ previousRole: string; newRole: string }> {
    try {
      const response = await apiClient.put(`/${id}/role`, { role, reason });

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to change role');
    } catch (error: any) {
      console.error('Error changing user role:', error);
      throw error;
    }
  }

  /**
   * Change user status
   */
  async changeStatus(id: string, status: 'active' | 'inactive' | 'suspended', reason?: string): Promise<{ previousStatus: string; newStatus: string }> {
    try {
      const response = await apiClient.put(`/${id}/status`, { status, reason });

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to change status');
    } catch (error: any) {
      console.error('Error changing user status:', error);
      throw error;
    }
  }

  /**
   * Force password reset
   */
  async resetPassword(id: string, newPassword?: string, sendEmail: boolean = true): Promise<{ resetToken?: string }> {
    try {
      const response = await apiClient.post(`/${id}/reset-password`, { newPassword, sendEmail });

      if (response.data.success) {
        return response.data.data || {};
      }
      throw new Error(response.data.error || 'Failed to reset password');
    } catch (error: any) {
      console.error('Error resetting password:', error);
      throw error;
    }
  }

  /**
   * Get user activity
   */
  async getUserActivity(id: string): Promise<UserActivity> {
    try {
      const response = await apiClient.get(`/${id}/activity`);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to fetch activity');
    } catch (error: any) {
      console.error('Error fetching user activity:', error);
      throw error;
    }
  }

  /**
   * Delete user
   */
  async deleteUser(id: string, permanent: boolean = false): Promise<void> {
    try {
      const response = await apiClient.delete(`/${id}?permanent=${permanent}`);

      if (!response.data.success) {
        throw new Error(response.data.error || 'Failed to delete user');
      }
    } catch (error: any) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  /**
   * Bulk actions on multiple users
   */
  async bulkAction(data: BulkActionData): Promise<{ affectedUsers: number }> {
    try {
      const response = await apiClient.post('/bulk', data);

      if (response.data.success) {
        return response.data.data;
      }
      throw new Error(response.data.error || 'Failed to perform bulk action');
    } catch (error: any) {
      console.error('Error performing bulk action:', error);
      throw error;
    }
  }

  /**
   * Export users to CSV
   */
  async exportUsers(): Promise<Blob> {
    try {
      const response = await apiClient.get('/export/csv', {
        responseType: 'blob'
      });
      return response.data;
    } catch (error: any) {
      console.error('Error exporting users:', error);
      throw error;
    }
  }

  /**
   * Download exported users
   */
  async downloadExport(): Promise<void> {
    try {
      const blob = await this.exportUsers();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users-export-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      console.error('Error downloading export:', error);
      throw error;
    }
  }
}

export const userManagementService = new UserManagementService();
export default userManagementService;
