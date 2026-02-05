/**
 * useContentToApproval Hook
 *
 * Enables content generators to send AI-generated content directly to Content Approval.
 * Transforms generator output into ContentItem format and creates approval items.
 */

import { useCallback } from 'react';
import { useContentApprovalStore } from '../stores/contentApprovalStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { ContentType, PlatformType, Priority } from '../types/contentApproval';

// Content type mappings from generators to approval system
export type GeneratorType = 'ad-copy' | 'blog' | 'script' | 'landing-page' | 'repurposed';

export interface ContentToApprovalOptions {
  generatorType: GeneratorType;
  generatedData: any;
  title: string;
  platform?: string;
  assignees?: string[];
  dueDate?: Date;
  priority?: Priority;
  tags?: string[];
  description?: string;
}

export interface SendForApprovalResult {
  success: boolean;
  contentId?: string;
  error?: string;
}

// Map generator types to ContentItem contentType
const GENERATOR_TO_CONTENT_TYPE: Record<GeneratorType, ContentType> = {
  'ad-copy': 'advertisement',
  'blog': 'blog-article',
  'script': 'video-script',
  'landing-page': 'landing-page',
  'repurposed': 'marketing-copy', // Default, can be overridden
};

// Map platform strings from generators to PlatformType
const PLATFORM_MAPPING: Record<string, PlatformType> = {
  // Ad platforms
  'google': 'other',
  'facebook': 'facebook',
  'instagram': 'instagram',
  'twitter': 'twitter',
  'linkedin': 'linkedin',
  'youtube': 'youtube',
  'pinterest': 'other',
  'snapchat': 'other',
  // General platforms
  'website': 'website',
  'email': 'email',
  'print': 'print',
  'other': 'other',
};

/**
 * Extracts content body from different generator output formats
 */
function extractContentBody(generatorType: GeneratorType, generatedData: any, platform?: string): string {
  if (!generatedData) return '';

  switch (generatorType) {
    case 'ad-copy': {
      // Ad copy has platform-specific content
      if (generatedData.platforms && platform) {
        const platformData = generatedData.platforms[platform];
        if (platformData?.main_copy?.content) {
          let content = platformData.main_copy.content;
          // Include A/B variations if present
          if (platformData.ab_variations?.length > 0) {
            content += '\n\n--- A/B VARIATIONS ---\n';
            platformData.ab_variations.forEach((v: any, i: number) => {
              content += `\nVariation ${i + 1}:\n${v.content}`;
            });
          }
          return content;
        }
      }
      // Fallback: concatenate all platform content
      if (generatedData.platforms) {
        return Object.entries(generatedData.platforms)
          .map(([p, data]: [string, any]) => `--- ${p.toUpperCase()} ---\n${data?.main_copy?.content || ''}`)
          .join('\n\n');
      }
      return '';
    }

    case 'blog': {
      // Blog posts have structured content
      if (typeof generatedData === 'string') return generatedData;
      if (generatedData.content) return generatedData.content;
      if (generatedData.blogPost) return generatedData.blogPost;
      if (generatedData.body) return generatedData.body;
      // Handle structured blog post
      if (generatedData.sections) {
        return generatedData.sections.map((s: any) =>
          `## ${s.heading || s.title || ''}\n${s.content || s.body || ''}`
        ).join('\n\n');
      }
      return JSON.stringify(generatedData, null, 2);
    }

    case 'script': {
      // Scripts may have scenes or segments
      if (typeof generatedData === 'string') return generatedData;
      if (generatedData.script) return generatedData.script;
      if (generatedData.content) return generatedData.content;
      if (generatedData.scenes) {
        return generatedData.scenes.map((s: any, i: number) =>
          `SCENE ${i + 1}: ${s.title || ''}\n${s.content || s.dialogue || ''}`
        ).join('\n\n');
      }
      return JSON.stringify(generatedData, null, 2);
    }

    case 'landing-page': {
      // Landing pages have sections
      if (typeof generatedData === 'string') return generatedData;
      if (generatedData.content) return generatedData.content;
      if (generatedData.sections) {
        return generatedData.sections.map((s: any) =>
          `### ${s.heading || s.sectionName || ''}\n${s.content || s.copy || ''}`
        ).join('\n\n');
      }
      if (generatedData.headline && generatedData.subheadline) {
        let content = `# ${generatedData.headline}\n## ${generatedData.subheadline}`;
        if (generatedData.body) content += `\n\n${generatedData.body}`;
        if (generatedData.cta) content += `\n\n**CTA:** ${generatedData.cta}`;
        return content;
      }
      return JSON.stringify(generatedData, null, 2);
    }

    case 'repurposed': {
      // Repurposed content varies by output format
      if (typeof generatedData === 'string') return generatedData;
      if (generatedData.repurposedContent) return generatedData.repurposedContent;
      if (generatedData.content) return generatedData.content;
      if (generatedData.outputs && Array.isArray(generatedData.outputs)) {
        return generatedData.outputs.map((o: any) =>
          `--- ${o.format || o.platform || 'OUTPUT'} ---\n${o.content || ''}`
        ).join('\n\n');
      }
      return JSON.stringify(generatedData, null, 2);
    }

    default:
      return typeof generatedData === 'string' ? generatedData : JSON.stringify(generatedData, null, 2);
  }
}

/**
 * Extracts metadata from generated content
 */
function extractMetadata(generatorType: GeneratorType, generatedData: any): Record<string, any> {
  const metadata: Record<string, any> = {};

  if (generatorType === 'ad-copy' && generatedData.metadata) {
    Object.assign(metadata, {
      productName: generatedData.metadata.product_name,
      targetAudience: generatedData.metadata.target_audience,
      adGoal: generatedData.metadata.ad_goal,
      tone: generatedData.metadata.tone,
      region: generatedData.metadata.region,
      callToAction: generatedData.metadata.call_to_action,
    });
  }

  if (generatedData.metadata) {
    Object.assign(metadata, generatedData.metadata);
  }

  return metadata;
}

export const useContentToApproval = () => {
  const addContent = useContentApprovalStore(state => state.addContent);
  const selectedClient = useComprehensiveClientStore(state => state.selectedClient);
  const authUser = useCustomAuthStore(state => state.user);
  const addActivity = useActivityStreamStore(state => state.addActivity);

  /**
   * Transform generated content and send it to Content Approval
   */
  const sendForApproval = useCallback(async (
    options: ContentToApprovalOptions
  ): Promise<SendForApprovalResult> => {
    const {
      generatorType,
      generatedData,
      title,
      platform,
      assignees = [],
      dueDate,
      priority = 'medium',
      tags = [],
      description,
    } = options;

    try {
      // Validate required data
      if (!selectedClient?.id) {
        return { success: false, error: 'No client selected. Please select a client first.' };
      }

      if (!generatedData) {
        return { success: false, error: 'No generated content to send.' };
      }

      if (!title.trim()) {
        return { success: false, error: 'Content title is required.' };
      }

      const userId = authUser?.id || 'unknown-user';
      const userName = authUser?.full_name || authUser?.email || 'Unknown User';

      // Determine content type
      const contentType = GENERATOR_TO_CONTENT_TYPE[generatorType];

      // Determine platform
      const mappedPlatform: PlatformType = platform
        ? (PLATFORM_MAPPING[platform.toLowerCase()] || 'other')
        : 'other';

      // Extract content body
      const contentBody = extractContentBody(generatorType, generatedData, platform);

      // Extract metadata
      const metadata = extractMetadata(generatorType, generatedData);

      // Build initial version content
      const versionContent: {
        title?: string;
        body: string;
        caption?: string;
        hashtags?: string[];
        callToAction?: string;
        mediaUrls?: string[];
      } = {
        title: title,
        body: contentBody,
      };

      // Add optional fields based on metadata
      if (metadata.callToAction || metadata.call_to_action) {
        versionContent.callToAction = metadata.callToAction || metadata.call_to_action;
      }

      if (metadata.visual_references?.length > 0) {
        versionContent.mediaUrls = metadata.visual_references;
      }

      // Create the content item
      const contentId = addContent({
        clientId: selectedClient.id,
        title: title.trim(),
        description: description || `AI-generated ${generatorType.replace('-', ' ')} content`,
        contentType,
        platform: mappedPlatform,
        status: 'draft',
        priority,
        versions: [{
          id: `v-${Date.now()}`,
          versionNumber: 1,
          content: versionContent,
          changes: ['Initial version from AI generator'],
          createdAt: new Date(),
          createdBy: userId,
          notes: `Generated via ${generatorType} generator`,
        }],
        currentVersionId: `v-${Date.now()}`,
        assignedTo: assignees,
        approvedBy: [],
        dueDate: dueDate,
        tags: [...tags, 'ai-generated', generatorType],
        targetAudience: metadata.targetAudience || metadata.target_audience,
        objectives: metadata.adGoal ? [metadata.adGoal] : undefined,
        createdBy: userId,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastActivityAt: new Date(),
        comments: [],
        totalComments: 0,
        unresolvedComments: 0,
        reviewLinks: [],
        actions: [{
          id: `action-${Date.now()}`,
          contentId: '',
          actionType: 'status_change',
          toStatus: 'draft',
          performedBy: userId,
          performedAt: new Date(),
          details: `Content created from ${generatorType} generator by ${userName}`,
          metadata: {
            source: 'content-generator',
            generatorType,
            originalPlatform: platform,
          },
        }],
        remindersSent: 0,
      });

      // Log activity
      addActivity({
        type: 'new',
        icon: 'FileCheck',
        message: `Content sent for approval: ${title}`,
        details: `${userName} sent ${generatorType.replace('-', ' ')} content to approval queue`,
        sectionId: 'content-approval',
      });

      return { success: true, contentId };

    } catch (error: any) {
      console.error('Error sending content for approval:', error);
      return {
        success: false,
        error: error.message || 'Failed to send content for approval'
      };
    }
  }, [selectedClient, authUser, addContent, addActivity]);

  /**
   * Get available platforms for a specific generator type
   */
  const getAvailablePlatforms = useCallback((generatorType: GeneratorType): PlatformType[] => {
    switch (generatorType) {
      case 'ad-copy':
        return ['facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'other'];
      case 'blog':
        return ['website'];
      case 'script':
        return ['youtube', 'instagram', 'other'];
      case 'landing-page':
        return ['website'];
      case 'repurposed':
        return ['facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'email', 'website', 'other'];
      default:
        return ['other'];
    }
  }, []);

  /**
   * Check if content can be sent for approval
   */
  const canSendForApproval = useCallback((): { allowed: boolean; reason?: string } => {
    if (!selectedClient?.id) {
      return { allowed: false, reason: 'Please select a client first' };
    }
    if (!authUser) {
      return { allowed: false, reason: 'Please log in to send content for approval' };
    }
    return { allowed: true };
  }, [selectedClient, authUser]);

  return {
    sendForApproval,
    getAvailablePlatforms,
    canSendForApproval,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useContentToApproval;
