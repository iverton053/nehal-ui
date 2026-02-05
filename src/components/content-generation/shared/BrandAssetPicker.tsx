/**
 * BrandAssetPicker
 *
 * Component for selecting brand assets to include in content generation.
 * Can be embedded in any content generator.
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Palette,
  Type,
  Image,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Sparkles,
  Info,
} from 'lucide-react';
import { useBrandAssetsForContent, ColorInfo } from '../../../hooks/useBrandAssetsForContent';
import { BrandAsset, FontDefinition } from '../../../types/brandAssets';

interface BrandAssetPickerProps {
  onBrandContextChange?: (context: string) => void;
  onAssetSelect?: (asset: BrandAsset) => void;
  onColorSelect?: (color: ColorInfo) => void;
  onFontSelect?: (font: FontDefinition) => void;
  compact?: boolean;
  showPreview?: boolean;
}

const BrandAssetPicker: React.FC<BrandAssetPickerProps> = ({
  onBrandContextChange,
  onAssetSelect,
  onColorSelect,
  onFontSelect,
  compact = false,
  showPreview = true,
}) => {
  const {
    primaryLogo,
    allLogos,
    primaryColors,
    allFonts,
    primaryFont,
    getBrandContextText,
    hasBrandAssets,
    selectedClientName,
    trackUsage,
  } = useBrandAssetsForContent();

  const [isExpanded, setIsExpanded] = useState(!compact);
  const [selectedLogo, setSelectedLogo] = useState<BrandAsset | null>(primaryLogo || null);
  const [selectedColors, setSelectedColors] = useState<Set<string>>(new Set());
  const [selectedFont, setSelectedFont] = useState<FontDefinition | null>(primaryFont || null);
  const [includeBrandContext, setIncludeBrandContext] = useState(false);

  // Auto-select primary colors
  useMemo(() => {
    if (primaryColors.length > 0 && selectedColors.size === 0) {
      const initial = new Set<string>();
      if (primaryColors[0]) initial.add(primaryColors[0].hex);
      if (primaryColors[1]) initial.add(primaryColors[1].hex);
      setSelectedColors(initial);
    }
  }, [primaryColors]);

  // Update brand context when selections change
  const brandContext = useMemo(() => {
    if (!includeBrandContext) return '';

    const lines: string[] = [];
    lines.push(`[Brand: ${selectedClientName || 'Unknown'}]`);

    if (selectedColors.size > 0) {
      lines.push(`[Colors: ${Array.from(selectedColors).join(', ')}]`);
    }

    if (selectedFont) {
      lines.push(`[Font: ${selectedFont.family}]`);
    }

    if (selectedLogo) {
      lines.push(`[Logo: ${selectedLogo.name}]`);
    }

    return lines.join(' ');
  }, [includeBrandContext, selectedClientName, selectedColors, selectedFont, selectedLogo]);

  // Notify parent of context changes
  React.useEffect(() => {
    if (onBrandContextChange) {
      onBrandContextChange(brandContext);
    }
  }, [brandContext, onBrandContextChange]);

  // Toggle color selection
  const toggleColor = (color: ColorInfo) => {
    const newSelected = new Set(selectedColors);
    if (newSelected.has(color.hex)) {
      newSelected.delete(color.hex);
    } else {
      newSelected.add(color.hex);
    }
    setSelectedColors(newSelected);
    onColorSelect?.(color);
  };

  // Select logo
  const handleLogoSelect = (logo: BrandAsset) => {
    setSelectedLogo(logo);
    trackUsage(logo.id, 'content-generation');
    onAssetSelect?.(logo);
  };

  // Select font
  const handleFontSelect = (font: FontDefinition) => {
    setSelectedFont(font);
    onFontSelect?.(font);
  };

  if (!hasBrandAssets) {
    return (
      <div className="p-3 bg-gray-800/50 rounded-lg border border-gray-700">
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <Info className="w-4 h-4" />
          <span>No brand assets available. Add assets in the Brand Assets section.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="border border-white/10 rounded-lg overflow-hidden bg-white/5">
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-medium text-white">Brand Assets</span>
          {selectedClientName && (
            <span className="text-xs text-gray-400">({selectedClientName})</span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-gray-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" />
        )}
      </button>

      {/* Content */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-white/10"
          >
            <div className="p-3 space-y-4">
              {/* Include Brand Context Toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBrandContext}
                  onChange={(e) => setIncludeBrandContext(e.target.checked)}
                  className="rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500"
                />
                <span className="text-sm text-gray-300">
                  Include brand context in generation
                </span>
              </label>

              {/* Colors Section */}
              {primaryColors.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Palette className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-400 uppercase">Colors</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {primaryColors.slice(0, 6).map((color) => (
                      <button
                        key={color.hex}
                        onClick={() => toggleColor(color)}
                        className={`group relative w-8 h-8 rounded-lg border-2 transition-all ${
                          selectedColors.has(color.hex)
                            ? 'border-white scale-110'
                            : 'border-transparent hover:border-white/50'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        title={`${color.name}: ${color.hex}`}
                      >
                        {selectedColors.has(color.hex) && (
                          <Check className="absolute inset-0 m-auto w-4 h-4 text-white drop-shadow-lg" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Fonts Section */}
              {allFonts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Type className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-400 uppercase">Fonts</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {allFonts.slice(0, 4).map((font) => (
                      <button
                        key={font.id}
                        onClick={() => handleFontSelect(font)}
                        className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                          selectedFont?.id === font.id
                            ? 'bg-purple-500/30 text-purple-300 border border-purple-500'
                            : 'bg-white/5 text-gray-400 border border-white/10 hover:border-white/30'
                        }`}
                        style={{ fontFamily: font.family }}
                      >
                        {font.name || font.family}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Logos Section */}
              {allLogos.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <Image className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-medium text-gray-400 uppercase">Logos</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {allLogos.slice(0, 4).map((logo) => (
                      <button
                        key={logo.id}
                        onClick={() => handleLogoSelect(logo)}
                        className={`relative p-2 rounded-lg border transition-all ${
                          selectedLogo?.id === logo.id
                            ? 'border-purple-500 bg-purple-500/10'
                            : 'border-white/10 bg-white/5 hover:border-white/30'
                        }`}
                      >
                        {logo.thumbnailUrl || logo.url ? (
                          <img
                            src={logo.thumbnailUrl || logo.url}
                            alt={logo.name}
                            className="w-12 h-12 object-contain"
                          />
                        ) : (
                          <div className="w-12 h-12 flex items-center justify-center bg-gray-700 rounded text-xs text-gray-400">
                            {logo.name.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        {selectedLogo?.id === logo.id && (
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-purple-500 rounded-full flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Preview */}
              {showPreview && includeBrandContext && brandContext && (
                <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
                  <p className="text-xs text-purple-300 font-mono">{brandContext}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BrandAssetPicker;
