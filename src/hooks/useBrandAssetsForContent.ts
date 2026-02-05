/**
 * useBrandAssetsForContent Hook
 *
 * Provides brand assets for use in content generation.
 * Bridges Brand Assets and Content Studio sections.
 */

import { useCallback, useMemo } from 'react';
import { useBrandAssetsStore } from '../stores/brandAssetsStore';
import { useComprehensiveClientStore } from '../stores/comprehensiveClientStore';
import { BrandAsset, ColorPalette, FontDefinition, BrandGuidelines } from '../types/brandAssets';

export interface BrandAssetsForContent {
  // Logos
  primaryLogo?: BrandAsset;
  allLogos: BrandAsset[];

  // Colors
  primaryColors: ColorInfo[];
  colorPalettes: ColorPalette[];

  // Fonts
  primaryFont?: FontDefinition;
  allFonts: FontDefinition[];

  // Guidelines
  guidelines?: BrandGuidelines;

  // Templates
  templates: BrandAsset[];

  // All approved assets
  approvedAssets: BrandAsset[];
}

export interface ColorInfo {
  name: string;
  hex: string;
  usage: string;
}

export interface BrandContextForGeneration {
  brandName: string;
  primaryColor?: string;
  secondaryColor?: string;
  fontFamily?: string;
  logoUrl?: string;
  tagline?: string;
  toneOfVoice?: string[];
  keywords?: string[];
}

export const useBrandAssetsForContent = () => {
  const selectedClient = useComprehensiveClientStore((state) => state.selectedClient);
  const assets = useBrandAssetsStore((state) => state.assets);
  const guidelines = useBrandAssetsStore((state) => state.guidelines);
  const trackAssetUsage = useBrandAssetsStore((state) => state.trackAssetUsage);
  const getAssetsByType = useBrandAssetsStore((state) => state.getAssetsByType);

  /**
   * Get assets for current client
   */
  const clientAssets = useMemo(() => {
    if (!selectedClient?.id) return [];
    return assets.filter((a) => a.clientId === selectedClient.id && a.isApproved);
  }, [assets, selectedClient?.id]);

  /**
   * Get client guidelines
   */
  const clientGuidelines = useMemo(() => {
    if (!selectedClient?.id) return undefined;
    return guidelines.find((g) => g.clientId === selectedClient.id);
  }, [guidelines, selectedClient?.id]);

  /**
   * Get primary logo
   */
  const primaryLogo = useMemo(() => {
    return clientAssets.find((a) => a.type === 'logo' && a.isPrimary) ||
           clientAssets.find((a) => a.type === 'logo');
  }, [clientAssets]);

  /**
   * Get all logos
   */
  const allLogos = useMemo(() => {
    return clientAssets.filter((a) => a.type === 'logo');
  }, [clientAssets]);

  /**
   * Get templates
   */
  const templates = useMemo(() => {
    return clientAssets.filter((a) => a.type === 'template');
  }, [clientAssets]);

  /**
   * Extract primary colors from guidelines or color palette assets
   */
  const primaryColors = useMemo((): ColorInfo[] => {
    const colors: ColorInfo[] = [];

    // From guidelines
    if (clientGuidelines?.colorPalettes && clientGuidelines.colorPalettes.length > 0) {
      const palette = clientGuidelines.colorPalettes[0];
      if (palette.primary) {
        colors.push({ name: 'Primary', hex: palette.primary, usage: 'Main brand color' });
      }
      if (palette.secondary) {
        colors.push({ name: 'Secondary', hex: palette.secondary, usage: 'Supporting color' });
      }
      if (palette.accent) {
        colors.push({ name: 'Accent', hex: palette.accent, usage: 'Highlight color' });
      }
      palette.colors?.forEach((c) => {
        colors.push({ name: c.name, hex: c.hex, usage: c.usage || '' });
      });
    }

    return colors;
  }, [clientGuidelines]);

  /**
   * Get fonts from guidelines
   */
  const allFonts = useMemo((): FontDefinition[] => {
    return clientGuidelines?.fonts || [];
  }, [clientGuidelines]);

  /**
   * Get primary font
   */
  const primaryFont = useMemo((): FontDefinition | undefined => {
    if (!clientGuidelines?.fonts || clientGuidelines.fonts.length === 0) return undefined;
    return clientGuidelines.fonts.find((f) => f.usage === 'headers') || clientGuidelines.fonts[0];
  }, [clientGuidelines]);

  /**
   * Get brand assets summary for content generation
   */
  const getBrandAssets = useCallback((): BrandAssetsForContent => {
    return {
      primaryLogo,
      allLogos,
      primaryColors,
      colorPalettes: clientGuidelines?.colorPalettes || [],
      primaryFont,
      allFonts,
      guidelines: clientGuidelines,
      templates,
      approvedAssets: clientAssets,
    };
  }, [primaryLogo, allLogos, primaryColors, primaryFont, allFonts, clientGuidelines, templates, clientAssets]);

  /**
   * Get brand context for AI generation
   */
  const getBrandContext = useCallback((): BrandContextForGeneration => {
    const brandName = selectedClient?.name || selectedClient?.company || 'Brand';

    return {
      brandName,
      primaryColor: primaryColors[0]?.hex,
      secondaryColor: primaryColors[1]?.hex,
      fontFamily: primaryFont?.family,
      logoUrl: primaryLogo?.url,
      tagline: clientGuidelines?.usage?.approvedUses?.[0],
      toneOfVoice: clientGuidelines?.usage?.approvedUses || [],
      keywords: clientGuidelines?.doNotUse?.map((d) => `Avoid: ${d}`) || [],
    };
  }, [selectedClient, primaryColors, primaryFont, primaryLogo, clientGuidelines]);

  /**
   * Get brand context as text for prompts
   */
  const getBrandContextText = useCallback((): string => {
    const context = getBrandContext();
    const lines: string[] = [];

    lines.push(`Brand: ${context.brandName}`);

    if (context.primaryColor) {
      lines.push(`Primary Color: ${context.primaryColor}`);
    }
    if (context.secondaryColor) {
      lines.push(`Secondary Color: ${context.secondaryColor}`);
    }
    if (context.fontFamily) {
      lines.push(`Font: ${context.fontFamily}`);
    }
    if (context.tagline) {
      lines.push(`Tagline: ${context.tagline}`);
    }
    if (context.toneOfVoice && context.toneOfVoice.length > 0) {
      lines.push(`Tone: ${context.toneOfVoice.join(', ')}`);
    }
    if (context.keywords && context.keywords.length > 0) {
      lines.push(`Guidelines: ${context.keywords.join('; ')}`);
    }

    return lines.join('\n');
  }, [getBrandContext]);

  /**
   * Track when an asset is used in content
   */
  const trackUsage = useCallback(
    (assetId: string, contentType: string, contentId?: string) => {
      trackAssetUsage(
        assetId,
        'content-generation',
        selectedClient?.id || 'unknown',
        `${contentType}${contentId ? `:${contentId}` : ''}`
      );
    },
    [trackAssetUsage, selectedClient?.id]
  );

  /**
   * Get asset by ID
   */
  const getAsset = useCallback(
    (assetId: string): BrandAsset | undefined => {
      return assets.find((a) => a.id === assetId);
    },
    [assets]
  );

  /**
   * Get assets by type
   */
  const getByType = useCallback(
    (type: string): BrandAsset[] => {
      return clientAssets.filter((a) => a.type === type);
    },
    [clientAssets]
  );

  /**
   * Check if brand assets are available
   */
  const hasBrandAssets = useMemo(() => {
    return clientAssets.length > 0 || !!clientGuidelines;
  }, [clientAssets, clientGuidelines]);

  return {
    // Data
    primaryLogo,
    allLogos,
    primaryColors,
    allFonts,
    primaryFont,
    templates,
    guidelines: clientGuidelines,
    approvedAssets: clientAssets,

    // Functions
    getBrandAssets,
    getBrandContext,
    getBrandContextText,
    trackUsage,
    getAsset,
    getByType,

    // Status
    hasBrandAssets,
    selectedClientId: selectedClient?.id,
    selectedClientName: selectedClient?.name || selectedClient?.company,
  };
};

export default useBrandAssetsForContent;
