/**
 * useFileToBrandAsset Hook
 *
 * Promotes files from File Manager to Brand Assets library.
 * Bridges File Manager and Brand Assets sections.
 */

import { useCallback, useState } from 'react';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useBrandAssetsStore } from '../stores/brandAssetsStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { FileItem } from '../types/fileManagement';
import { getAuthToken, getAuthHeaders } from '../utils/authStorage';
import {
  BrandAsset,
  BrandAssetType,
  BrandAssetVariant,
  BrandAssetFormat,
  AssetUsageContext,
} from '../types/brandAssets';

export interface AddToBrandLibraryOptions {
  file: FileItem;
  name: string;
  description?: string;
  type: BrandAssetType;
  variant?: BrandAssetVariant;
  tags: string[];
  isPrimary?: boolean;
  isApproved?: boolean;
  allowedContexts?: AssetUsageContext[];
}

export interface AddToBrandLibraryResult {
  success: boolean;
  assetId?: string;
  error?: string;
}

/**
 * Map file type to brand asset type
 */
const mapFileTypeToBrandAssetType = (fileType: string): BrandAssetType => {
  switch (fileType.toLowerCase()) {
    case 'image':
      return 'image';
    case 'video':
      return 'video';
    case 'pdf':
    case 'document':
      return 'document';
    default:
      return 'image';
  }
};

/**
 * Map file extension to brand asset format
 */
const mapExtensionToFormat = (filename: string): BrandAssetFormat => {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const formatMap: Record<string, BrandAssetFormat> = {
    png: 'png',
    jpg: 'jpg',
    jpeg: 'jpeg',
    webp: 'webp',
    svg: 'svg',
    gif: 'gif',
    pdf: 'pdf',
    mp4: 'mp4',
    mov: 'mov',
    webm: 'webm',
    ai: 'ai',
    psd: 'psd',
    eps: 'eps',
    sketch: 'sketch',
    figma: 'figma',
  };
  return formatMap[ext] || 'png';
};

/**
 * Suggest brand asset type based on file
 */
const suggestAssetType = (file: FileItem): BrandAssetType => {
  const filename = file.name.toLowerCase();

  if (filename.includes('logo')) return 'logo';
  if (filename.includes('icon')) return 'icon';
  if (filename.includes('template')) return 'template';
  if (filename.includes('guideline') || filename.includes('guide')) return 'guideline';
  if (filename.includes('palette') || filename.includes('color')) return 'color-palette';
  if (filename.includes('font')) return 'font';

  return mapFileTypeToBrandAssetType(file.type);
};

export const useFileToBrandAsset = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const authUser = useCustomAuthStore((state) => state.user);
  const addAsset = useBrandAssetsStore((state) => state.addAsset);
  const addActivity = useActivityStreamStore((state) => state.addActivity);

  const [adding, setAdding] = useState(false);

  /**
   * Check if file can be added to brand library
   */
  const canAddToBrandLibrary = useCallback(
    (file: FileItem): { allowed: boolean; reason?: string } => {
      if (!selectedClient?.id) {
        return { allowed: false, reason: 'No client selected' };
      }

      const supportedTypes = ['image', 'video', 'pdf', 'document'];
      if (!supportedTypes.includes(file.type.toLowerCase())) {
        return { allowed: false, reason: `File type "${file.type}" not supported for brand assets` };
      }

      return { allowed: true };
    },
    [selectedClient?.id]
  );

  /**
   * Get suggested metadata for file
   */
  const getSuggestedMetadata = useCallback(
    (
      file: FileItem
    ): {
      type: BrandAssetType;
      name: string;
      tags: string[];
      variant?: BrandAssetVariant;
    } => {
      const suggestedType = suggestAssetType(file);

      // Generate a clean name from filename
      const nameWithoutExt = file.name.replace(/\.[^.]+$/, '');
      const cleanName = nameWithoutExt
        .replace(/[-_]/g, ' ')
        .replace(/\s+/g, ' ')
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');

      // Suggest tags based on filename and client
      const tags: string[] = [];
      if (selectedClient?.name) {
        tags.push(selectedClient.name.toLowerCase().replace(/\s+/g, '-'));
      }
      if (suggestedType === 'logo') tags.push('branding');
      if (suggestedType === 'template') tags.push('templates');

      // Suggest variant based on filename
      let variant: BrandAssetVariant | undefined;
      const filename = file.name.toLowerCase();
      if (filename.includes('dark')) variant = 'dark';
      else if (filename.includes('light')) variant = 'light';
      else if (filename.includes('primary')) variant = 'primary';
      else if (filename.includes('secondary')) variant = 'secondary';
      else if (filename.includes('horizontal')) variant = 'horizontal';
      else if (filename.includes('vertical')) variant = 'vertical';
      else if (filename.includes('mono')) variant = 'monochrome';

      return {
        type: suggestedType,
        name: cleanName,
        tags,
        variant,
      };
    },
    [selectedClient?.name]
  );

  /**
   * Add file to brand library
   */
  const addToBrandLibrary = useCallback(
    async (options: AddToBrandLibraryOptions): Promise<AddToBrandLibraryResult> => {
      setAdding(true);

      try {
        const userId = authUser?.id || 'unknown-user';
        const userName = authUser?.full_name || authUser?.email || 'Unknown User';

        if (!selectedClient?.id) {
          return { success: false, error: 'No client selected' };
        }

        // Generate asset ID
        const assetId = `asset-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

        // Create brand asset
        const brandAsset: BrandAsset = {
          id: assetId,
          clientId: selectedClient.id,
          name: options.name,
          description: options.description,
          type: options.type,
          variant: options.variant,
          format: mapExtensionToFormat(options.file.name),
          fileSize: options.file.size || 0,
          dimensions: options.file.metadata?.dimensions,
          url: options.file.url || '',
          thumbnailUrl: options.file.thumbnailUrl,
          tags: options.tags,
          isApproved: options.isApproved ?? false,
          isPrimary: options.isPrimary ?? false,
          versionNumber: 1,
          usageHistory: [],
          totalDownloads: 0,
          guidelinesCompliant: true,
          uploadedBy: userId,
          uploadedAt: new Date(),
          updatedAt: new Date(),
          isPublic: false,
          allowedUsers: [],
          allowedContexts: options.allowedContexts || [
            'social-media',
            'website',
            'email',
            'advertising',
          ],
        };

        // Add to store
        addAsset(brandAsset);

        // Try to sync with API
        try {
          const token = getAuthToken();

          await fetch('/api/brand-assets', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(brandAsset),
          });
        } catch (apiError) {
          console.log('API sync failed, asset saved locally');
        }

        // Log activity
        addActivity({
          type: 'new',
          icon: 'Image',
          message: `File added to Brand Library`,
          details: `${userName} added "${options.name}" as ${options.type} asset`,
          sectionId: 'brand-assets',
        });

        return {
          success: true,
          assetId,
        };
      } catch (error: any) {
        console.error('Error adding to brand library:', error);
        return {
          success: false,
          error: error.message || 'Failed to add to brand library',
        };
      } finally {
        setAdding(false);
      }
    },
    [authUser, selectedClient, addAsset, addActivity]
  );

  /**
   * Get available asset types
   */
  const getAssetTypes = useCallback(
    (): Array<{ value: BrandAssetType; label: string }> => {
      return [
        { value: 'logo', label: 'Logo' },
        { value: 'icon', label: 'Icon' },
        { value: 'image', label: 'Image' },
        { value: 'video', label: 'Video' },
        { value: 'template', label: 'Template' },
        { value: 'document', label: 'Document' },
        { value: 'guideline', label: 'Brand Guideline' },
        { value: 'color-palette', label: 'Color Palette' },
        { value: 'font', label: 'Font' },
      ];
    },
    []
  );

  /**
   * Get available variants
   */
  const getVariants = useCallback(
    (): Array<{ value: BrandAssetVariant; label: string }> => {
      return [
        { value: 'primary', label: 'Primary' },
        { value: 'secondary', label: 'Secondary' },
        { value: 'dark', label: 'Dark' },
        { value: 'light', label: 'Light' },
        { value: 'monochrome', label: 'Monochrome' },
        { value: 'full-color', label: 'Full Color' },
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
        { value: 'stacked', label: 'Stacked' },
        { value: 'icon-only', label: 'Icon Only' },
        { value: 'text-only', label: 'Text Only' },
      ];
    },
    []
  );

  return {
    // State
    adding,

    // Actions
    addToBrandLibrary,
    getSuggestedMetadata,
    canAddToBrandLibrary,

    // Data
    getAssetTypes,
    getVariants,

    // Context
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useFileToBrandAsset;
