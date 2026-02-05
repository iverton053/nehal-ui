import axios from 'axios';
import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

// Use relative URL to leverage nginx proxy - works in both dev and production
const API_BASE_URL = '/api';

export interface CustomAuthUser {
  id: string;
  username: string;
  email?: string;
  full_name?: string;
  company?: string;
  avatar_url?: string;
  created_at?: string;
  updated_at?: string;
  role?: string;
}

export interface CustomSignInCredentials {
  username?: string;
  email?: string;
  password: string;
}

export interface CustomAuthResponse {
  user: CustomAuthUser | null;
  token: string | null;
  refreshToken?: string | null;
  error: string | null;
}

/**
 * Custom Authentication service using MongoDB backend
 * Supports both username and email login
 */
export class CustomAuthService {
  private static instance: CustomAuthService;
  private token: string | null = null;
  private refreshToken: string | null = null;
  private user: CustomAuthUser | null = null;

  private constructor() {
    this.loadSession();
  }

  static getInstance(): CustomAuthService {
    if (!CustomAuthService.instance) {
      CustomAuthService.instance = new CustomAuthService();
    }
    return CustomAuthService.instance;
  }

  private loadSession(): void {
    try {
      // Use centralized auth utility for token
      const token = getAuthToken();
      if (token) {
        this.token = token;
        // Try to load full session data for user and refresh token
        const storedSession = localStorage.getItem('auth_session');
        if (storedSession) {
          const session = JSON.parse(storedSession);
          this.refreshToken = session.refreshToken;
          this.user = session.user;
        }
      }
    } catch (error) {
      console.warn('Failed to load session from storage:', error);
    }
  }

  private saveSession(token: string, refreshToken: string | null, user: CustomAuthUser): void {
    this.token = token;
    this.refreshToken = refreshToken;
    this.user = user;
    // Use centralized auth utility to set token
    setAuthToken(token);
    // Also store full session for user data and refresh token
    localStorage.setItem('auth_session', JSON.stringify({ token, refreshToken, user }));
  }

  private clearSession(): void {
    this.token = null;
    this.refreshToken = null;
    this.user = null;
    // Use centralized auth utility to clear token
    clearAuthToken();
    localStorage.removeItem('auth_session');
  }

  private mapBackendUserToCustomUser(backendUser: any): CustomAuthUser {
    return {
      id: backendUser._id || backendUser.id,
      username: backendUser.username,
      email: backendUser.email,
      full_name: backendUser.profile?.firstName && backendUser.profile?.lastName
        ? `${backendUser.profile.firstName} ${backendUser.profile.lastName}`.trim()
        : backendUser.profile?.firstName || backendUser.username,
      company: backendUser.profile?.company,
      avatar_url: backendUser.profile?.avatar,
      created_at: backendUser.createdAt,
      updated_at: backendUser.updatedAt,
      role: backendUser.role
    };
  }

  /**
   * Sign in with username/email and password
   * All authentication is handled via MongoDB backend
   */
  async signIn(credentials: CustomSignInCredentials): Promise<CustomAuthResponse> {
    try {
      // Use username for backend login (backend expects username)
      const username = credentials.username || credentials.email;

      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        username,
        password: credentials.password
      });

      if (!response.data.success) {
        return {
          user: null,
          token: null,
          error: response.data.error || 'Login failed'
        };
      }

      const { user: backendUser, token, refreshToken } = response.data.data;
      const user = this.mapBackendUserToCustomUser(backendUser);

      this.saveSession(token, refreshToken, user);

      return {
        user,
        token,
        refreshToken,
        error: null
      };
    } catch (error: any) {
      console.error('Sign in error:', error);

      let errorMessage = 'An unexpected error occurred during sign in';

      if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        errorMessage = 'Unable to connect to the server. Please check your connection.';
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = 'Server is not available. Please try again later.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      return {
        user: null,
        token: null,
        error: errorMessage
      };
    }
  }

  /**
   * Create a new user
   */
  async createUser(userData: {
    username: string;
    password: string;
    full_name?: string;
    company?: string;
    email?: string;
  }): Promise<CustomAuthResponse> {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/register`, {
        username: userData.username,
        email: userData.email || `${userData.username}@placeholder.local`,
        password: userData.password,
        firstName: userData.full_name?.split(' ')[0],
        lastName: userData.full_name?.split(' ').slice(1).join(' '),
        company: userData.company
      });

      if (!response.data.success) {
        return {
          user: null,
          token: null,
          error: response.data.error || 'Registration failed'
        };
      }

      const { user: backendUser, token, refreshToken } = response.data.data;
      const user = this.mapBackendUserToCustomUser(backendUser);

      this.saveSession(token, refreshToken, user);

      return {
        user,
        token,
        refreshToken,
        error: null
      };
    } catch (error: any) {
      console.error('Create user error:', error);

      let errorMessage = 'An unexpected error occurred during registration';

      if (error.response?.data?.error) {
        const serverError = error.response.data.error;
        if (serverError.includes('already exists')) {
          errorMessage = 'Username or email already exists. Please choose a different one.';
        } else {
          errorMessage = serverError;
        }
      } else if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        errorMessage = 'Unable to connect to the server. Please check your connection.';
      } else if (error.code === 'ECONNREFUSED') {
        errorMessage = 'Server is not available. Please try again later.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      return {
        user: null,
        token: null,
        error: errorMessage
      };
    }
  }

  /**
   * Validate session token via MongoDB backend
   */
  async validateSession(token: string): Promise<CustomAuthUser | null> {
    try {
      const response = await axios.get(`${API_BASE_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.data.success) {
        return null;
      }

      return this.mapBackendUserToCustomUser(response.data.data);
    } catch (error) {
      console.error('Validate session error:', error);
      return null;
    }
  }

  /**
   * Sign out user via MongoDB backend
   */
  async signOut(token?: string): Promise<{ error: string | null }> {
    try {
      const authToken = token || this.token;

      if (authToken) {
        await axios.post(`${API_BASE_URL}/auth/logout`, {}, {
          headers: { Authorization: `Bearer ${authToken}` }
        });
      }

      this.clearSession();

      return { error: null };
    } catch (error) {
      console.error('Sign out error:', error);
      this.clearSession();
      return { error: null };
    }
  }

  /**
   * Get current user
   */
  getCurrentUser(): CustomAuthUser | null {
    return this.user;
  }

  /**
   * Get current token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Check if authenticated
   */
  isAuthenticated(): boolean {
    return !!this.token && !!this.user;
  }
}

// Export singleton instance
export const customAuthService = CustomAuthService.getInstance();
