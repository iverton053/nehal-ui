import axios from 'axios';
import { getAuthToken } from '../utils/authStorage';

const API_BASE_URL = '/api';

/**
 * Service for updating user preferences on the backend
 * These preferences persist across devices and logins
 */

/**
 * Mark the cookie banner as seen for the current user
 */
export async function markCookieBannerSeen(): Promise<boolean> {
  try {
    const token = getAuthToken();
    if (!token) return false;

    await axios.put(
      `${API_BASE_URL}/settings/privacy`,
      { hasSeenCookieBanner: true },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return true;
  } catch (error) {
    console.error('Failed to update cookie banner preference:', error);
    return false;
  }
}

/**
 * Mark the welcome modal as seen for the current user
 */
export async function markWelcomeSeen(): Promise<boolean> {
  try {
    const token = getAuthToken();
    if (!token) return false;

    await axios.put(
      `${API_BASE_URL}/settings/privacy`,
      { hasSeenWelcome: true },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return true;
  } catch (error) {
    console.error('Failed to update welcome preference:', error);
    return false;
  }
}

/**
 * Get current user's privacy preferences
 */
export async function getPrivacyPreferences(): Promise<{
  hasSeenCookieBanner?: boolean;
  hasSeenWelcome?: boolean;
} | null> {
  try {
    const token = getAuthToken();
    if (!token) return null;

    const response = await axios.get(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    if (response.data.success) {
      return response.data.data.preferences?.privacy || {};
    }
    return null;
  } catch (error) {
    console.error('Failed to get user preferences:', error);
    return null;
  }
}

export default {
  markCookieBannerSeen,
  markWelcomeSeen,
  getPrivacyPreferences,
};
