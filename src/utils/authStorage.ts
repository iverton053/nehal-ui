/**
 * Centralized Authentication Token Storage
 *
 * This module provides a single source of truth for auth token management.
 * All components and services should use these functions instead of
 * directly accessing localStorage.
 *
 * Primary storage key: 'iverton_auth_token'
 */

// The canonical storage key for auth tokens
export const AUTH_TOKEN_KEY = 'iverton_auth_token';

// Legacy keys that may still contain tokens (for migration)
const LEGACY_KEYS = ['token', 'authToken', 'auth-token'] as const;
const SESSION_KEY = 'auth_session';

/**
 * Get the current auth token
 * Checks primary key first, then falls back to legacy keys for migration
 */
export function getAuthToken(): string | null {
  // Primary key
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) return token;

  // Check legacy keys and migrate if found
  for (const legacyKey of LEGACY_KEYS) {
    const legacyToken = localStorage.getItem(legacyKey);
    if (legacyToken) {
      // Migrate to primary key
      localStorage.setItem(AUTH_TOKEN_KEY, legacyToken);
      localStorage.removeItem(legacyKey);
      return legacyToken;
    }
  }

  // Check session storage legacy key
  for (const legacyKey of LEGACY_KEYS) {
    const sessionToken = sessionStorage.getItem(legacyKey);
    if (sessionToken) {
      // Migrate to primary key in localStorage
      localStorage.setItem(AUTH_TOKEN_KEY, sessionToken);
      sessionStorage.removeItem(legacyKey);
      return sessionToken;
    }
  }

  // Check auth_session JSON object
  try {
    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
      const parsed = JSON.parse(session);
      if (parsed?.token) {
        // Migrate to primary key
        localStorage.setItem(AUTH_TOKEN_KEY, parsed.token);
        return parsed.token;
      }
    }
  } catch {
    // Invalid JSON, ignore
  }

  return null;
}

/**
 * Set the auth token
 * Clears any legacy keys to ensure single source of truth
 */
export function setAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);

  // Clean up legacy keys
  for (const legacyKey of LEGACY_KEYS) {
    localStorage.removeItem(legacyKey);
    sessionStorage.removeItem(legacyKey);
  }
}

/**
 * Clear the auth token and all legacy keys
 */
export function clearAuthToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);

  // Also clear legacy keys
  for (const legacyKey of LEGACY_KEYS) {
    localStorage.removeItem(legacyKey);
    sessionStorage.removeItem(legacyKey);
  }
}

/**
 * Check if user is authenticated (has a token)
 */
export function isAuthenticated(): boolean {
  return getAuthToken() !== null;
}

/**
 * Get authorization header for API requests
 * Returns undefined if no token, otherwise returns Bearer token header
 */
export function getAuthHeader(): { Authorization: string } | undefined {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : undefined;
}

/**
 * Create headers object with auth token included
 * Useful for fetch() calls
 */
export function getAuthHeaders(additionalHeaders?: HeadersInit): HeadersInit {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...additionalHeaders,
  };
}
