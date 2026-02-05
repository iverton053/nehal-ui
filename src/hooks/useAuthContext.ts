// ============================================
// AUTH CONTEXT HOOK
// Provides authenticated user and agency IDs
// ============================================

import { useCustomAuthStore } from '../stores/customAuthStore';

export interface AuthContextData {
  userId: string;
  teamId: string;
  userName: string | null;
  userEmail: string | null;
  userRole: string;
  isAuthenticated: boolean;
}

export function useAuthContext(): AuthContextData {
  const { user, isAuthenticated } = useCustomAuthStore();

  return {
    userId: user?.id || '',
    teamId: user?.teamId || user?.id || '', // Use teamId if available, fallback to userId
    userName: user?.name || user?.username || null,
    userEmail: user?.email || null,
    userRole: user?.role || 'user',
    isAuthenticated
  };
}

// Non-hook version for use in services (reads from store directly)
export function getAuthContext(): AuthContextData {
  const state = useCustomAuthStore.getState();
  const { user, isAuthenticated } = state;

  return {
    userId: user?.id || '',
    teamId: user?.teamId || user?.id || '',
    userName: user?.name || user?.username || null,
    userEmail: user?.email || null,
    userRole: user?.role || 'user',
    isAuthenticated
  };
}

export default useAuthContext;
