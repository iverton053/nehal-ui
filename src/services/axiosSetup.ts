import axios from 'axios';
import { clearAuthToken } from '../utils/authStorage';

/**
 * Setup axios interceptors for global error handling
 * Specifically handles session invalidation for single-session enforcement
 */
export function setupAxiosInterceptors() {
  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      // Check for session invalidation errors
      if (error.response?.status === 401) {
        const errorCode = error.response?.data?.code;

        if (errorCode === 'SESSION_INVALIDATED') {
          console.warn('Session invalidated - another device signed in');

          // Clear stored auth data
          clearAuthToken();

          // Show message to user
          alert('Your session has been invalidated because another device signed in with your account.');

          // Redirect to login
          window.location.href = '/login';
        }
      }

      return Promise.reject(error);
    }
  );
}

export default setupAxiosInterceptors;
