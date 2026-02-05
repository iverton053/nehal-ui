import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { CustomAuthUser, customAuthService, CustomSignInCredentials } from '../services/customAuth';
import { storage } from '../services/storage';
import { analytics } from '../services/analytics';
import { trackAuth } from '../utils/historyTracking';
import { useUserStore } from './userStore';
import { userRoleService } from '../services/userRoleService';
import { getAuthToken, setAuthToken, clearAuthToken, getAuthHeaders } from '../utils/authStorage';

interface CustomAuthState {
  // State
  user: CustomAuthUser | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;
  
  // Actions
  signIn: (credentials: CustomSignInCredentials) => Promise<boolean>;
  createUser: (userData: {
    username: string;
    password: string;
    full_name?: string;
    company?: string;
    email?: string;
  }) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
  initialize: () => Promise<void>;
  
  // Computed
  isAuthenticated: boolean;
  getUserDisplayName: () => string;
}

export const useCustomAuthStore = create<CustomAuthState>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    user: null,
    token: null,
    isLoading: false,
    isInitialized: false,
    error: null,
    isAuthenticated: false,

    // Actions
    signIn: async (credentials) => {
      set({ isLoading: true, error: null });
      
      try {
        const { user, token, error } = await customAuthService.signIn(credentials);
        
        if (error) {
          set({ error, isLoading: false });
          return false;
        }

        set({
          user,
          token,
          isAuthenticated: !!user,
          isLoading: false,
          error: null
        });

        // Store token for persistence
        if (token) {
          setAuthToken(token);
        }

        // Sync user data to userStore and roleService
        if (user) {
          useUserStore.getState().syncFromAuth(user);
          userRoleService.initializeFromUser(user);
        }

        // Track login event
        analytics.loginCompleted({
          username: credentials.username
        });

        // Track successful login in history
        trackAuth('login', {
          metadata: {
            username: credentials.username,
            userId: user?.id,
            userName: user?.name,
            loginMethod: 'credentials'
          }
        });

        return true;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Sign in failed';
        set({ error: errorMessage, isLoading: false });

        // Track failed login attempt in history
        trackAuth('failed_login', {
          metadata: {
            username: credentials.username,
            errorMessage,
            attemptTime: new Date().toISOString()
          }
        });

        return false;
      }
    },

    createUser: async (userData) => {
      set({ isLoading: true, error: null });
      
      try {
        const { user, token, error } = await customAuthService.createUser(userData);
        
        if (error) {
          set({ error, isLoading: false });
          return false;
        }

        set({
          user,
          token,
          isAuthenticated: !!user,
          isLoading: false,
          error: null
        });

        // Store token for persistence
        if (token) {
          setAuthToken(token);
        }

        // Track signup event
        analytics.signupCompleted({
          username: userData.username,
          hasCompany: !!userData.company
        });

        return true;
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'User creation failed';
        set({ error: errorMessage, isLoading: false });
        return false;
      }
    },

    signOut: async () => {
      const { token } = get();
      set({ isLoading: true, error: null });
      
      try {
        if (token) {
          await customAuthService.signOut(token);
        }

        // Track logout event
        analytics.logoutCompleted();

        // Track logout in history (before clearing user data)
        const currentUser = get().user;
        if (currentUser) {
          trackAuth('logout', {
            metadata: {
              userId: currentUser.id,
              userName: currentUser.name,
              sessionDuration: 'calculated' // Could calculate actual session duration
            }
          });
        }

        // Clear all auth-related data
        set({ 
          user: null, 
          token: null, 
          isAuthenticated: false,
          isLoading: false,
          error: null 
        });

        // Clear stored token
        clearAuthToken();

        // Clear userStore and roleService
        useUserStore.getState().clearUser();
        userRoleService.reset();

        // Clear additional storage
        storage.remove('iverton_widget_configs');
        storage.remove('iverton_dashboard_layout');
        
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Sign out failed';
        set({ error: errorMessage, isLoading: false });
      }
    },

    clearError: () => {
      set({ error: null });
    },

    initialize: async () => {
      if (get().isInitialized) return;

      set({ isLoading: true, error: null });

      try {
        // Use centralized auth token retrieval
        const token = getAuthToken();

        let cachedUser: CustomAuthUser | null = null;

        // Parse cached session if available (for user data only, token comes from centralized storage)
        const cachedSession = localStorage.getItem('auth_session');
        if (cachedSession) {
          try {
            const session = JSON.parse(cachedSession);
            cachedUser = session.user;
          } catch (e) {
            console.warn('Failed to parse cached session');
          }
        }

        // No token at all - user not logged in
        if (!token) {
          set({ isLoading: false, isInitialized: true });
          return;
        }

        // If we have a cached user, use it immediately (skip API validation)
        // This ensures the user stays logged in even if backend is unavailable
        if (cachedUser) {
          set({
            user: cachedUser,
            token: token,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
            error: null
          });

          // Sync user data to userStore and roleService
          useUserStore.getState().syncFromAuth(cachedUser);
          userRoleService.initializeFromUser(cachedUser);

          // Optionally try to refresh user data in background (non-blocking)
          customAuthService.validateSession(token).then((freshUser) => {
            if (freshUser) {
              set({ user: freshUser });
              useUserStore.getState().syncFromAuth(freshUser);
              userRoleService.initializeFromUser(freshUser);
            }
          }).catch(() => {
            // Ignore validation errors - we already have cached data
          });

          return;
        }

        // No cached user - must validate with backend
        const user = await customAuthService.validateSession(token);

        if (user) {
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
            error: null
          });

          // Sync user data to userStore and roleService
          useUserStore.getState().syncFromAuth(user);
          userRoleService.initializeFromUser(user);
        } else {
          // Token is invalid and no cached user, clear everything
          clearAuthToken();
          localStorage.removeItem('auth_session');
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            isInitialized: true,
            error: null
          });
        }
      } catch (error) {
        console.error('Auth initialization error:', error);

        // Even on error, try to use cached session
        const cachedSession = localStorage.getItem('auth_session');
        if (cachedSession) {
          try {
            const session = JSON.parse(cachedSession);
            if (session.user && session.token) {
              set({
                user: session.user,
                token: session.token,
                isAuthenticated: true,
                isLoading: false,
                isInitialized: true,
                error: null
              });
              useUserStore.getState().syncFromAuth(session.user);
              return;
            }
          } catch (e) {
            // Ignore parse errors
          }
        }

        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true,
          error: null
        });
      }
    },

    // Computed values
    getUserDisplayName: () => {
      const { user } = get();
      if (!user) return 'User';
      return user.full_name || user.username || 'User';
    },
  }))
);

// Auto-initialize when store is created
if (typeof window !== 'undefined') {
  useCustomAuthStore.getState().initialize();
}