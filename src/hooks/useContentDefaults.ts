import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL, getAuthHeaders } from '../config/api';

export interface ContentGenerationDefaults {
  // Common fields
  language: string;
  region: string;
  tone: string;
  defaultProductName: string;
  defaultProductDescription: string;
  brandContext: string;
  defaultTargetAudience: string;
  preferredPlatforms: string[];
  preferredFormats: string[];
}

export interface SmartDefaults {
  // Common
  language?: string;
  region?: string;
  tone?: string;
  target_audience?: string;

  // Ad Copy
  product_name?: string;
  platforms?: string[];
  ad_goal?: string;

  // Script
  platform?: string;
  script_length?: string;
  brand_context?: string;
  industry?: string;

  // Blog
  word_count?: number;
  tone_style?: string;

  // Landing Page
  productName?: string;
  pageLength?: string;
  toneStyle?: string;

  // Repurpose
  targetFormats?: string[];
  platformSpecifics?: string[];
}

export interface MergedDefaults {
  profileDefaults: ContentGenerationDefaults | null;
  smartDefaults: SmartDefaults | null;
  merged: SmartDefaults;
  isLoading: boolean;
  error: string | null;
}

/**
 * Hook to fetch and merge user profile defaults with smart defaults from history
 * Profile defaults take precedence over smart defaults
 */
export function useContentDefaults(contentType: string): MergedDefaults & {
  refetch: () => Promise<void>;
  getFieldDefault: (field: string, fallback?: any) => any;
} {
  const [profileDefaults, setProfileDefaults] = useState<ContentGenerationDefaults | null>(null);
  const [smartDefaults, setSmartDefaults] = useState<SmartDefaults | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDefaults = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch both profile defaults and smart defaults in parallel
      const [profileResponse, smartResponse] = await Promise.all([
        axios.get(
          `${API_BASE_URL}/settings/content-generation-defaults`,
          { headers: getAuthHeaders() }
        ).catch(() => ({ data: { success: false } })),
        axios.get(
          `${API_BASE_URL}/content/smart-defaults/${contentType}`,
          { headers: getAuthHeaders() }
        ).catch(() => ({ data: { success: false } }))
      ]);

      if (profileResponse.data.success) {
        setProfileDefaults(profileResponse.data.data);
      }

      if (smartResponse.data.success) {
        setSmartDefaults(smartResponse.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch content defaults:', err);
      setError(err.message || 'Failed to load defaults');
    } finally {
      setIsLoading(false);
    }
  }, [contentType]);

  // Fetch on mount and when content type changes
  useEffect(() => {
    fetchDefaults();
  }, [fetchDefaults]);

  // Merge defaults with profile taking precedence
  const getMergedDefaults = useCallback((): SmartDefaults => {
    const merged: SmartDefaults = {};

    // Start with smart defaults
    if (smartDefaults) {
      Object.assign(merged, smartDefaults);
    }

    // Override with profile defaults where set
    if (profileDefaults) {
      if (profileDefaults.language) merged.language = profileDefaults.language;
      if (profileDefaults.region) merged.region = profileDefaults.region;
      if (profileDefaults.tone) {
        merged.tone = profileDefaults.tone;
        merged.tone_style = profileDefaults.tone;
        merged.toneStyle = profileDefaults.tone;
      }
      if (profileDefaults.defaultTargetAudience) {
        merged.target_audience = profileDefaults.defaultTargetAudience;
      }
      if (profileDefaults.defaultProductName) {
        merged.product_name = profileDefaults.defaultProductName;
        merged.productName = profileDefaults.defaultProductName;
      }
      if (profileDefaults.brandContext) {
        merged.brand_context = profileDefaults.brandContext;
      }
      if (profileDefaults.preferredPlatforms && profileDefaults.preferredPlatforms.length > 0) {
        merged.platforms = profileDefaults.preferredPlatforms;
        merged.platform = profileDefaults.preferredPlatforms[0];
      }
      if (profileDefaults.preferredFormats && profileDefaults.preferredFormats.length > 0) {
        merged.targetFormats = profileDefaults.preferredFormats;
        merged.platformSpecifics = profileDefaults.preferredFormats;
      }
    }

    return merged;
  }, [profileDefaults, smartDefaults]);

  // Helper function to get a specific field default
  const getFieldDefault = useCallback((field: string, fallback: any = ''): any => {
    const merged = getMergedDefaults();

    // Field name mapping for different naming conventions
    const fieldMappings: { [key: string]: string[] } = {
      'product_name': ['product_name', 'productName', 'defaultProductName'],
      'productName': ['productName', 'product_name', 'defaultProductName'],
      'target_audience': ['target_audience', 'defaultTargetAudience'],
      'language': ['language'],
      'region': ['region'],
      'tone': ['tone', 'tone_style', 'toneStyle'],
      'tone_style': ['tone_style', 'tone', 'toneStyle'],
      'toneStyle': ['toneStyle', 'tone_style', 'tone'],
      'brand_context': ['brand_context', 'brandContext'],
      'platforms': ['platforms', 'preferredPlatforms'],
      'platform': ['platform'],
      'word_count': ['word_count'],
      'ad_goal': ['ad_goal'],
      'script_length': ['script_length'],
      'industry': ['industry'],
      'pageLength': ['pageLength'],
      'targetFormats': ['targetFormats', 'preferredFormats'],
      'platformSpecifics': ['platformSpecifics', 'preferredFormats']
    };

    const possibleFields = fieldMappings[field] || [field];

    for (const f of possibleFields) {
      const value = (merged as any)[f];
      if (value !== undefined && value !== null && value !== '') {
        return value;
      }
    }

    return fallback;
  }, [getMergedDefaults]);

  return {
    profileDefaults,
    smartDefaults,
    merged: getMergedDefaults(),
    isLoading,
    error,
    refetch: fetchDefaults,
    getFieldDefault
  };
}

/**
 * Hook to update user's content generation defaults
 */
export function useUpdateContentDefaults() {
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateDefaults = useCallback(async (updates: Partial<ContentGenerationDefaults>): Promise<boolean> => {
    setIsUpdating(true);
    setError(null);

    try {
      const response = await axios.put(
        `${API_BASE_URL}/settings/content-generation-defaults`,
        updates,
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        return true;
      } else {
        setError(response.data.error || 'Failed to update defaults');
        return false;
      }
    } catch (err: any) {
      console.error('Failed to update content defaults:', err);
      setError(err.response?.data?.error || err.message || 'Failed to update defaults');
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, []);

  const resetDefaults = useCallback(async (): Promise<boolean> => {
    setIsUpdating(true);
    setError(null);

    try {
      const response = await axios.post(
        `${API_BASE_URL}/settings/reset/contentGenerationDefaults`,
        {},
        { headers: getAuthHeaders() }
      );

      return response.data.success;
    } catch (err: any) {
      console.error('Failed to reset content defaults:', err);
      setError(err.response?.data?.error || err.message || 'Failed to reset defaults');
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, []);

  return {
    updateDefaults,
    resetDefaults,
    isUpdating,
    error
  };
}

export default useContentDefaults;
