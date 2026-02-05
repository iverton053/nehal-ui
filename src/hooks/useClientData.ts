/**
 * useClientData Hook
 *
 * Provides access to the selected client's data for auto-loading in tool components.
 * Use this hook in any tool component that needs to auto-populate with client data.
 *
 * Usage Example:
 * ```tsx
 * const {
 *   client,
 *   clientName,
 *   website,
 *   competitors,
 *   targetKeywords,
 *   industry,
 *   location,
 *   socialPlatforms,
 *   hasClientData
 * } = useClientData();
 * ```
 */

import { useMemo } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';

interface ClientDataHook {
  // Client info
  client: any | null;
  clientId: string | null;
  clientName: string;

  // Core fields for tools
  website: string;
  competitors: string[];
  targetKeywords: string[];
  industry: string;
  location: string;

  // Social media platforms (for hashtag tool)
  socialPlatforms: string[];
  connectedPlatforms: string[];

  // Helper flags
  hasClientData: boolean;
  hasWebsite: boolean;
  hasCompetitors: boolean;
  hasKeywords: boolean;
}

export const useClientData = (): ClientDataHook => {
  const { selectedClient } = useComprehensiveClientStore();

  return useMemo(() => {
    // Extract data with safe defaults
    const client = selectedClient;
    const clientId = selectedClient?.id || null;
    const clientName = selectedClient?.name || selectedClient?.company || '';

    // Core data fields
    const website = selectedClient?.website || '';
    const competitors = selectedClient?.business?.competitors || [];
    const targetKeywords = selectedClient?.business?.target_keywords || selectedClient?.business?.targetKeywords || [];
    const industry = selectedClient?.industry || '';
    const location = selectedClient?.contact?.address?.country || 'United States';

    // Social media platforms
    const socialMedia = selectedClient?.social_media || selectedClient?.socialMedia || {};
    const connectedPlatforms = Object.entries(socialMedia)
      .filter(([_, data]: [string, any]) => data?.accessToken || data?.accountId || data?.pageId || data?.channelId)
      .map(([platform]) => platform);

    const socialPlatforms = connectedPlatforms.length > 0
      ? connectedPlatforms
      : ['instagram', 'facebook']; // Default platforms

    // Helper flags
    const hasClientData = !!selectedClient;
    const hasWebsite = !!website;
    const hasCompetitors = competitors.length > 0;
    const hasKeywords = targetKeywords.length > 0;

    return {
      client,
      clientId,
      clientName,
      website,
      competitors,
      targetKeywords,
      industry,
      location,
      socialPlatforms,
      connectedPlatforms,
      hasClientData,
      hasWebsite,
      hasCompetitors,
      hasKeywords
    };
  }, [selectedClient]);
};

/**
 * useAutoAnalysis Hook
 *
 * Manages auto-loading state for tool components.
 * Tracks whether analysis has been auto-triggered and handles mode switching.
 *
 * Usage:
 * ```tsx
 * const {
 *   isCustomMode,
 *   hasAutoLoaded,
 *   setCustomMode,
 *   markAsLoaded,
 *   resetForNewClient
 * } = useAutoAnalysis(clientId);
 * ```
 */

import { useState, useEffect, useCallback } from 'react';

export const useAutoAnalysis = (clientId: string | null) => {
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [hasAutoLoaded, setHasAutoLoaded] = useState(false);

  // Reset state when client changes
  useEffect(() => {
    setHasAutoLoaded(false);
    setIsCustomMode(false);
  }, [clientId]);

  const markAsLoaded = useCallback(() => {
    setHasAutoLoaded(true);
  }, []);

  const setCustomMode = useCallback((custom: boolean) => {
    setIsCustomMode(custom);
    if (!custom) {
      // When switching back to client mode, allow re-analysis
      setHasAutoLoaded(false);
    }
  }, []);

  const resetForNewClient = useCallback(() => {
    setHasAutoLoaded(false);
    setIsCustomMode(false);
  }, []);

  return {
    isCustomMode,
    hasAutoLoaded,
    setCustomMode,
    markAsLoaded,
    resetForNewClient
  };
};

export default useClientData;
