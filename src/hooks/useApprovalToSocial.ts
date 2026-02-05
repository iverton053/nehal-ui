/**
 * useApprovalToSocial Hook
 *
 * Enables approved content to be scheduled directly to Social Media.
 * Transforms ContentItem to SocialMediaPost format and creates posts.
 */

import { useCallback } from 'react';
import { useSocialMediaStore } from '../stores/socialMediaStore';
import { useContentApprovalStore } from '../stores/contentApprovalStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { ContentItem, ContentType, PlatformType } from '../types/contentApproval';
import { SocialPlatform, PostType, CreatePostForm } from '../types/socialMedia';

export interface ApprovalToSocialOptions {
  contentItem: ContentItem;
  platforms: SocialPlatform[];
  scheduledAt?: string;
  timezone: string;
  postType?: PostType;
  tags?: string[];
  campaignId?: string;
}

export interface ScheduleToSocialResult {
  success: boolean;
  postIds?: string[];
  error?: string;
}

// Map ContentType to eligible social platforms
const CONTENT_TYPE_TO_PLATFORMS: Record<ContentType, SocialPlatform[]> = {
  'social-post': ['facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'threads', 'pinterest', 'reddit'],
  'advertisement': ['facebook', 'instagram', 'linkedin'],
  'video-script': ['youtube', 'instagram', 'facebook'],
  'blog-article': ['linkedin', 'twitter', 'facebook'],
  'email-campaign': [], // Not suitable for social
  'press-release': ['linkedin', 'twitter'],
  'newsletter': ['linkedin'],
  'landing-page': ['facebook', 'linkedin', 'twitter'],
  'product-description': ['instagram', 'facebook', 'pinterest'],
  'marketing-copy': ['facebook', 'instagram', 'twitter', 'linkedin'],
};

// Map ContentItem platform to SocialPlatform
const PLATFORM_MAPPING: Record<PlatformType, SocialPlatform | null> = {
  facebook: 'facebook',
  instagram: 'instagram',
  twitter: 'twitter',
  linkedin: 'linkedin',
  youtube: 'youtube',
  website: null,
  email: null,
  print: null,
  other: null,
};

// Determine PostType based on ContentType
const CONTENT_TYPE_TO_POST_TYPE: Record<ContentType, PostType> = {
  'social-post': 'feed_post',
  'advertisement': 'feed_post',
  'video-script': 'video',
  'blog-article': 'article',
  'email-campaign': 'feed_post',
  'press-release': 'article',
  'newsletter': 'article',
  'landing-page': 'feed_post',
  'product-description': 'feed_post',
  'marketing-copy': 'feed_post',
};

/**
 * Extract content body from ContentItem's current version
 */
function extractContentBody(contentItem: ContentItem): string {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  if (!currentVersion) {
    // Fallback to latest version
    const latestVersion = contentItem.versions[contentItem.versions.length - 1];
    return latestVersion?.content?.body || '';
  }
  return currentVersion.content.body || '';
}

/**
 * Extract hashtags from content
 */
function extractHashtags(contentItem: ContentItem): string[] {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  if (currentVersion?.content?.hashtags?.length) {
    return currentVersion.content.hashtags;
  }

  // Try to extract hashtags from body
  const body = extractContentBody(contentItem);
  const hashtagRegex = /#[\w]+/g;
  const matches = body.match(hashtagRegex);
  return matches || [];
}

/**
 * Extract media URLs from content
 */
function extractMediaUrls(contentItem: ContentItem): string[] {
  const currentVersion = contentItem.versions.find(v => v.id === contentItem.currentVersionId);
  return currentVersion?.content?.mediaUrls || [];
}

export const useApprovalToSocial = () => {
  const addPost = useSocialMediaStore(state => state.addPost);
  const updateContent = useContentApprovalStore(state => state.updateContent);
  const selectedClient = useComprehensiveClientStore(state => state.selectedClient);
  const authUser = useCustomAuthStore(state => state.user);
  const addActivity = useActivityStreamStore(state => state.addActivity);

  /**
   * Get eligible platforms for a content item
   */
  const getEligiblePlatforms = useCallback((contentItem: ContentItem): SocialPlatform[] => {
    const baseEligible = CONTENT_TYPE_TO_PLATFORMS[contentItem.contentType] || [];

    // If content has a specific platform, prioritize it
    if (contentItem.platform) {
      const mappedPlatform = PLATFORM_MAPPING[contentItem.platform];
      if (mappedPlatform && baseEligible.includes(mappedPlatform)) {
        // Move the original platform to the front
        return [mappedPlatform, ...baseEligible.filter(p => p !== mappedPlatform)];
      }
    }

    return baseEligible;
  }, []);

  /**
   * Check if content can be scheduled to social media
   */
  const canScheduleToSocial = useCallback((contentItem: ContentItem): { allowed: boolean; reason?: string } => {
    if (!selectedClient?.id) {
      return { allowed: false, reason: 'Please select a client first' };
    }

    if (contentItem.status !== 'approved') {
      return { allowed: false, reason: 'Content must be approved before scheduling to social media' };
    }

    const eligiblePlatforms = getEligiblePlatforms(contentItem);
    if (eligiblePlatforms.length === 0) {
      return { allowed: false, reason: `Content type "${contentItem.contentType}" is not suitable for social media` };
    }

    return { allowed: true };
  }, [selectedClient, getEligiblePlatforms]);

  /**
   * Schedule approved content to social media
   */
  const scheduleToSocial = useCallback(async (
    options: ApprovalToSocialOptions
  ): Promise<ScheduleToSocialResult> => {
    const {
      contentItem,
      platforms,
      scheduledAt,
      timezone,
      postType,
      tags = [],
      campaignId,
    } = options;

    try {
      // Validate
      const { allowed, reason } = canScheduleToSocial(contentItem);
      if (!allowed) {
        return { success: false, error: reason };
      }

      if (platforms.length === 0) {
        return { success: false, error: 'Please select at least one platform' };
      }

      const userId = authUser?.id || 'unknown-user';
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Extract content data
      const contentBody = extractContentBody(contentItem);
      const hashtags = extractHashtags(contentItem);
      const mediaUrls = extractMediaUrls(contentItem);

      // Determine post type
      const finalPostType = postType || CONTENT_TYPE_TO_POST_TYPE[contentItem.contentType] || 'feed_post';

      // Create posts for each platform
      const postIds: string[] = [];
      const errors: string[] = [];

      for (const platform of platforms) {
        try {
          // Create post form data
          const postForm: CreatePostForm = {
            content: contentBody,
            mediaFiles: [], // We use mediaUrls from content instead
            platforms: [platform],
            scheduledAt: scheduledAt,
            timezone: timezone,
            postType: finalPostType,
            tags: [...contentItem.tags, ...tags],
            campaignId: campaignId,
            requiresApproval: false, // Already approved
          };

          // Add post to social media store
          const createdPost = await addPost(postForm);

          // Use the returned post ID if available, otherwise generate a fallback
          const postId = createdPost?.id || `social-${Date.now()}-${platform}`;
          postIds.push(postId);

        } catch (err: any) {
          errors.push(`Failed to schedule to ${platform}: ${err.message}`);
        }
      }

      if (postIds.length === 0) {
        return {
          success: false,
          error: errors.length > 0 ? errors.join('; ') : 'Failed to create any posts'
        };
      }

      // Update content item status to 'scheduled'
      updateContent(contentItem.id, {
        status: 'scheduled',
        scheduledPublishDate: scheduledAt ? new Date(scheduledAt) : undefined,
        updatedAt: new Date(),
        lastActivityAt: new Date(),
      });

      // Log activity
      const platformNames = platforms.join(', ');
      addActivity({
        type: 'new',
        icon: 'Calendar',
        message: `Content scheduled to ${platformNames}`,
        details: `${userName} scheduled "${contentItem.title}" to social media`,
        sectionId: 'social-media',
      });

      return {
        success: true,
        postIds,
      };

    } catch (error: any) {
      console.error('Error scheduling to social:', error);
      return {
        success: false,
        error: error.message || 'Failed to schedule content to social media'
      };
    }
  }, [selectedClient, authUser, addPost, updateContent, addActivity, canScheduleToSocial]);

  /**
   * Transform ContentItem to social post preview
   */
  const getPostPreview = useCallback((contentItem: ContentItem): {
    content: string;
    hashtags: string[];
    mediaUrls: string[];
    characterCount: number;
  } => {
    const content = extractContentBody(contentItem);
    const hashtags = extractHashtags(contentItem);
    const mediaUrls = extractMediaUrls(contentItem);

    return {
      content,
      hashtags,
      mediaUrls,
      characterCount: content.length,
    };
  }, []);

  return {
    scheduleToSocial,
    canScheduleToSocial,
    getEligiblePlatforms,
    getPostPreview,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useApprovalToSocial;
