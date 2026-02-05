import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import { getAuthToken, getAuthHeaders, setAuthToken, clearAuthToken } from '../utils/authStorage';

// Create axios instance with default configuration
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
// SECURITY NOTE: Primary authentication now uses httpOnly cookies (set by server)
// The centralized auth utility token is for backwards compatibility during migration
// Cookies are automatically sent with withCredentials: true
apiClient.interceptors.request.use(
  (config) => {
    // Use centralized auth utility for token retrieval
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized - could redirect to login
      console.warn('Unauthorized request - token may be expired');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
