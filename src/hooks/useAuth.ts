import { useCustomAuthStore } from '../stores/customAuthStore';

/**
 * Hook for accessing authentication state and user information
 * Use this instead of hardcoded 'current_user' or 'current-user-id'
 */
export function useAuth() {
  const user = useCustomAuthStore(state => state.user);
  const isAuthenticated = useCustomAuthStore(state => state.isAuthenticated);
  const isLoading = useCustomAuthStore(state => state.isLoading);

  return {
    user,
    userId: user?.id || 'anonymous',
    username: user?.username || 'anonymous',
    fullName: user?.full_name || 'Anonymous User',
    company: user?.company || '',
    isAuthenticated,
    isLoading,

    // Helper functions
    getUserId: () => user?.id || 'anonymous',
    getUserName: () => user?.username || 'anonymous',
    isLoggedIn: () => isAuthenticated && !!user,
  };
}

/**
 * Hook for getting just the user ID (most common use case)
 * Returns 'anonymous' if not logged in
 */
export function useUserId(): string {
  const user = useCustomAuthStore(state => state.user);
  return user?.id || 'anonymous';
}

/**
 * Hook for getting user ID with required check
 * Throws error if user is not authenticated (use for protected actions)
 */
export function useRequiredUserId(): string {
  const user = useCustomAuthStore(state => state.user);
  const isAuthenticated = useCustomAuthStore(state => state.isAuthenticated);

  if (!isAuthenticated || !user?.id) {
    throw new Error('User must be authenticated to perform this action');
  }

  return user.id;
}
