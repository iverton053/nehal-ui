/**
 * useContentRepurpose Hook
 *
 * Enables sending high-performing content from Analytics to Content Repurposer.
 * Stores content data for the repurposer to pick up and navigate to Content Studio.
 */

import { create } from 'zustand';
import { useCallback } from 'react';
import { useAppStore } from '../stores/appStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { SocialMediaPost } from '../types/socialMedia';

export interface RepurposeContent {
  id: string;
  content: string;
  title?: string;
  platform: string;
  hashtags?: string[];
  mediaUrls?: string[];
  performanceData?: {
    likes?: number;
    comments?: number;
    shares?: number;
    reach?: number;
    impressions?: number;
    engagementRate?: number;
  };
  sourceType: 'social-post' | 'email' | 'blog' | 'ad';
  createdAt: string;
}

interface RepurposeStore {
  pendingContent: RepurposeContent | null;
  setPendingContent: (content: RepurposeContent | null) => void;
  clearPendingContent: () => void;
}

// Store for pending repurpose content
export const useRepurposeStore = create<RepurposeStore>((set) => ({
  pendingContent: null,
  setPendingContent: (content) => set({ pendingContent: content }),
  clearPendingContent: () => set({ pendingContent: null }),
}));

export interface RepurposeResult {
  success: boolean;
  error?: string;
}

/**
 * Transform SocialMediaPost to RepurposeContent format
 */
function transformSocialPostToRepurpose(post: SocialMediaPost): RepurposeContent {
  return {
    id: post.id,
    content: post.content,
    title: post.content.substring(0, 50) + (post.content.length > 50 ? '...' : ''),
    platform: post.platform,
    hashtags: post.tags || [],
    mediaUrls: post.mediaUrls || [],
    performanceData: post.metrics ? {
      likes: post.metrics.likes,
      comments: post.metrics.comments,
      shares: post.metrics.shares,
      reach: post.metrics.reach,
      impressions: post.metrics.impressions,
      engagementRate: post.metrics.engagementRate,
    } : undefined,
    sourceType: 'social-post',
    createdAt: post.publishedAt || post.createdAt,
  };
}

/**
 * Calculate total engagement from metrics
 */
function calculateTotalEngagement(metrics?: SocialMediaPost['metrics']): number {
  if (!metrics) return 0;
  return (metrics.likes || 0) + (metrics.comments || 0) + (metrics.shares || 0);
}

export const useContentRepurpose = () => {
  const setActiveSection = useAppStore(state => state.setActiveSection);
  const addActivity = useActivityStreamStore(state => state.addActivity);
  const authUser = useCustomAuthStore(state => state.user);
  const { setPendingContent, pendingContent, clearPendingContent } = useRepurposeStore();

  /**
   * Send social post to Content Repurposer
   */
  const repurposeSocialPost = useCallback((post: SocialMediaPost): RepurposeResult => {
    try {
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Transform and store the content
      const repurposeContent = transformSocialPostToRepurpose(post);
      setPendingContent(repurposeContent);

      // Calculate engagement for activity message
      const engagement = calculateTotalEngagement(post.metrics);

      // Log activity
      addActivity({
        type: 'new',
        icon: 'RefreshCw',
        message: `Repurposing high-performer: ${repurposeContent.title}`,
        details: `${userName} is repurposing content with ${engagement.toLocaleString()} engagements from ${post.platform}`,
        sectionId: 'content-studio',
      });

      // Navigate to Content Studio (Content Repurposer tab)
      setActiveSection('content-studio');

      return { success: true };
    } catch (error: any) {
      console.error('Error setting up repurpose:', error);
      return {
        success: false,
        error: error.message || 'Failed to set up content for repurposing',
      };
    }
  }, [authUser, setPendingContent, addActivity, setActiveSection]);

  /**
   * Send generic content to Content Repurposer
   */
  const repurposeContent = useCallback((content: RepurposeContent): RepurposeResult => {
    try {
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Store the content
      setPendingContent(content);

      // Log activity
      addActivity({
        type: 'new',
        icon: 'RefreshCw',
        message: `Repurposing content: ${content.title || 'Untitled'}`,
        details: `${userName} is repurposing ${content.sourceType} content from ${content.platform}`,
        sectionId: 'content-studio',
      });

      // Navigate to Content Studio
      setActiveSection('content-studio');

      return { success: true };
    } catch (error: any) {
      console.error('Error setting up repurpose:', error);
      return {
        success: false,
        error: error.message || 'Failed to set up content for repurposing',
      };
    }
  }, [authUser, setPendingContent, addActivity, setActiveSection]);

  /**
   * Check if there's content pending for repurpose
   */
  const hasPendingContent = useCallback((): boolean => {
    return pendingContent !== null;
  }, [pendingContent]);

  /**
   * Get pending content and clear it (for ContentRepurposer to consume)
   */
  const consumePendingContent = useCallback((): RepurposeContent | null => {
    const content = pendingContent;
    if (content) {
      clearPendingContent();
    }
    return content;
  }, [pendingContent, clearPendingContent]);

  /**
   * Format engagement metrics for display
   */
  const formatEngagementSummary = useCallback((metrics?: RepurposeContent['performanceData']): string => {
    if (!metrics) return 'No performance data';

    const parts: string[] = [];
    if (metrics.likes) parts.push(`${metrics.likes.toLocaleString()} likes`);
    if (metrics.comments) parts.push(`${metrics.comments.toLocaleString()} comments`);
    if (metrics.shares) parts.push(`${metrics.shares.toLocaleString()} shares`);
    if (metrics.reach) parts.push(`${metrics.reach.toLocaleString()} reach`);

    return parts.length > 0 ? parts.join(', ') : 'No engagement data';
  }, []);

  return {
    repurposeSocialPost,
    repurposeContent,
    hasPendingContent,
    consumePendingContent,
    formatEngagementSummary,
    pendingContent,
    clearPendingContent,
  };
};

export default useContentRepurpose;
