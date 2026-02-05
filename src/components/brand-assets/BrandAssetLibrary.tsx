import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Filter, Grid, List, Download, Eye, Edit2, Trash2,
  Star, CheckCircle, AlertTriangle, Calendar, User, Tag,
  MoreVertical, Share2, Copy, Archive, RefreshCw, GitBranch,
  FileArchive, Move, Settings, ChevronDown, X, Save, Image,
  FileText, Video, File
} from 'lucide-react';
import { useBrandAssetsStore } from '../../stores/brandAssetsStore';
import { BrandAsset, BrandAssetType, BrandAssetFormat, BrandAssetVariant } from '../../types/brandAssets';
import ExportShareModal from './ExportShareModal';
import BulkActionsModal from './BulkActionsModal';

// Asset Preview Modal
interface AssetPreviewModalProps {
  asset: BrandAsset | null;
  onClose: () => void;
  onDownload: (assetId: string) => void;
  onEdit: (assetId: string) => void;
}

const AssetPreviewModal: React.FC<AssetPreviewModalProps> = ({ asset, onClose, onDownload, onEdit }) => {
  if (!asset) return null;

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getPreviewContent = () => {
    const isImage = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(asset.format.toLowerCase());
    const isVideo = ['mp4', 'webm', 'mov'].includes(asset.format.toLowerCase());
    const isPDF = asset.format.toLowerCase() === 'pdf';

    if (isImage && (asset.url || asset.thumbnailUrl)) {
      return (
        <img
          src={asset.url || asset.thumbnailUrl}
          alt={asset.name}
          className="max-w-full max-h-[60vh] object-contain rounded-lg"
        />
      );
    }

    if (isVideo && asset.url) {
      return (
        <video
          src={asset.url}
          controls
          className="max-w-full max-h-[60vh] rounded-lg"
        >
          Your browser does not support video playback.
        </video>
      );
    }

    if (isPDF && asset.url) {
      return (
        <iframe
          src={asset.url}
          className="w-full h-[60vh] rounded-lg bg-white"
          title={asset.name}
        />
      );
    }

    // Fallback for non-previewable files
    const iconMap: Record<string, React.ReactNode> = {
      'document': <FileText className="w-24 h-24 text-blue-400" />,
      'video': <Video className="w-24 h-24 text-purple-400" />,
      'image': <Image className="w-24 h-24 text-green-400" />,
    };

    return (
      <div className="flex flex-col items-center justify-center py-12">
        {iconMap[asset.type] || <File className="w-24 h-24 text-gray-400" />}
        <p className="text-gray-400 mt-4">Preview not available for this file type</p>
        <p className="text-gray-500 text-sm">{asset.format.toUpperCase()} file</p>
      </div>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-4xl bg-gray-900 border border-white/10 rounded-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-white">{asset.name}</h2>
                {asset.isPrimary && <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />}
                {asset.isApproved ? (
                  <CheckCircle className="w-4 h-4 text-green-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-yellow-400" />
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 pointer-events-none" />
            </button>
          </div>

          {/* Preview Area */}
          <div className="p-6 bg-gray-950/50 flex items-center justify-center min-h-[300px]">
            {getPreviewContent()}
          </div>

          {/* Asset Details */}
          <div className="p-4 border-t border-white/10">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div>
                <span className="text-gray-400 text-sm">Type</span>
                <p className="text-white capitalize">{asset.type}</p>
              </div>
              <div>
                <span className="text-gray-400 text-sm">Format</span>
                <p className="text-white uppercase">{asset.format}</p>
              </div>
              <div>
                <span className="text-gray-400 text-sm">Size</span>
                <p className="text-white">{formatFileSize(asset.fileSize)}</p>
              </div>
              <div>
                <span className="text-gray-400 text-sm">Downloads</span>
                <p className="text-white">{asset.totalDownloads}</p>
              </div>
            </div>

            {asset.description && (
              <div className="mb-4">
                <span className="text-gray-400 text-sm">Description</span>
                <p className="text-white">{asset.description}</p>
              </div>
            )}

            {asset.tags.length > 0 && (
              <div className="mb-4">
                <span className="text-gray-400 text-sm block mb-2">Tags</span>
                <div className="flex flex-wrap gap-2">
                  {asset.tags.map((tag) => (
                    <span key={tag} className="px-2 py-1 text-sm bg-purple-500/20 text-purple-300 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                onClick={() => onEdit(asset.id)}
                className="flex items-center gap-2 px-4 py-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => onDownload(asset.id)}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// Asset Edit Modal
interface AssetEditModalProps {
  asset: BrandAsset | null;
  onClose: () => void;
  onSave: (assetId: string, updates: Partial<BrandAsset>) => void;
}

const AssetEditModal: React.FC<AssetEditModalProps> = ({ asset, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: asset?.name || '',
    description: asset?.description || '',
    type: asset?.type || 'image' as BrandAssetType,
    tags: asset?.tags.join(', ') || '',
    isPrimary: asset?.isPrimary || false,
    isApproved: asset?.isApproved || false,
  });
  const [isSaving, setIsSaving] = useState(false);

  // Update form when asset changes
  React.useEffect(() => {
    if (asset) {
      setFormData({
        name: asset.name,
        description: asset.description || '',
        type: asset.type,
        tags: asset.tags.join(', '),
        isPrimary: asset.isPrimary,
        isApproved: asset.isApproved,
      });
    }
  }, [asset]);

  if (!asset) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const updates: Partial<BrandAsset> = {
      name: formData.name,
      description: formData.description,
      type: formData.type,
      tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
      isPrimary: formData.isPrimary,
      isApproved: formData.isApproved,
    };

    onSave(asset.id, updates);
    setIsSaving(false);
    onClose();
  };

  const assetTypes: BrandAssetType[] = [
    'logo', 'icon', 'color-palette', 'font', 'template',
    'image', 'video', 'document', 'guideline'
  ];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="w-full max-w-lg bg-gray-900 border border-white/10 rounded-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">Edit Asset</h2>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5 pointer-events-none" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white resize-none"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as BrandAssetType })}
                className="w-full px-4 py-2 bg-gray-800 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
              >
                {assetTypes.map((type) => (
                  <option key={type} value={type} className="bg-gray-800 text-white">
                    {type.charAt(0).toUpperCase() + type.slice(1).replace('-', ' ')}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Tags (comma-separated)</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="e.g., brand, primary, dark-mode"
                className="w-full px-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white placeholder-gray-500"
              />
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isPrimary}
                  onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-600 text-purple-600 focus:ring-purple-500"
                />
                <span className="text-gray-300">Primary Asset</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isApproved}
                  onChange={(e) => setFormData({ ...formData, isApproved: e.target.checked })}
                  className="w-4 h-4 rounded border-gray-600 text-green-600 focus:ring-green-500"
                />
                <span className="text-gray-300">Approved</span>
              </label>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

interface BrandAssetLibraryProps {
  onViewVersions?: (assetId: string) => void;
}

const BrandAssetLibrary: React.FC<BrandAssetLibraryProps> = ({ onViewVersions }) => {
  const {
    assets,
    filters,
    selectedAssets,
    view,
    sortBy,
    sortOrder,
    isLoading,
    error,
    setFilters,
    setSelectedAssets,
    setView,
    setSorting,
    deleteAsset,
    toggleAssetApproval,
    downloadAsset,
    searchAssets
  } = useBrandAssetsStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [editingAssetId, setEditingAssetId] = useState<string | null>(null);
  const [showExportShareModal, setShowExportShareModal] = useState(false);
  const [exportShareMode, setExportShareMode] = useState<'export' | 'share'>('export');
  const [showBulkActionsModal, setShowBulkActionsModal] = useState(false);
  const [bulkAction, setBulkAction] = useState<'approve' | 'reject' | 'move' | 'tag' | 'delete' | 'edit'>('approve');
  const [showBulkDropdown, setShowBulkDropdown] = useState(false);
  const [assetMenuOpen, setAssetMenuOpen] = useState<string | null>(null);

  // Get the updateAsset function from store
  const { updateAsset } = useBrandAssetsStore();

  // Get asset objects for modals
  const previewAsset = selectedAssetId ? assets.find(a => a.id === selectedAssetId) || null : null;
  const editAsset = editingAssetId ? assets.find(a => a.id === editingAssetId) || null : null;

  // Handle edit save
  const handleEditSave = (assetId: string, updates: Partial<BrandAsset>) => {
    updateAsset(assetId, updates);
  };

  // Close dropdowns when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => {
      setShowBulkDropdown(false);
      setAssetMenuOpen(null);
    };

    if (showBulkDropdown || assetMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showBulkDropdown, assetMenuOpen]);

  // Filter and sort assets
  const filteredAssets = useMemo(() => {
    let result = searchAssets(searchQuery);
    
    // Apply additional filters
    if (filters.type && filters.type.length > 0) {
      result = result.filter(asset => filters.type!.includes(asset.type));
    }
    
    if (filters.format && filters.format.length > 0) {
      result = result.filter(asset => filters.format!.includes(asset.format));
    }
    
    if (filters.isApproved !== undefined) {
      result = result.filter(asset => asset.isApproved === filters.isApproved);
    }
    
    if (filters.isPrimary !== undefined) {
      result = result.filter(asset => asset.isPrimary === filters.isPrimary);
    }

    // Sort assets
    result.sort((a, b) => {
      let aValue: any;
      let bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'date':
          aValue = new Date(a.uploadedAt);
          bValue = new Date(b.uploadedAt);
          break;
        case 'usage':
          aValue = a.totalDownloads;
          bValue = b.totalDownloads;
          break;
        case 'type':
          aValue = a.type;
          bValue = b.type;
          break;
        case 'size':
          aValue = a.fileSize;
          bValue = b.fileSize;
          break;
        default:
          return 0;
      }
      
      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [assets, searchQuery, filters, sortBy, sortOrder, searchAssets]);

  const handleSelectAsset = (assetId: string, isShiftClick: boolean = false) => {
    if (isShiftClick && selectedAssets.length > 0) {
      // Multi-select with shift
      const currentIndex = filteredAssets.findIndex(asset => asset.id === assetId);
      const lastSelectedIndex = filteredAssets.findIndex(asset => asset.id === selectedAssets[selectedAssets.length - 1]);
      
      if (currentIndex !== -1 && lastSelectedIndex !== -1) {
        const start = Math.min(currentIndex, lastSelectedIndex);
        const end = Math.max(currentIndex, lastSelectedIndex);
        const rangeAssets = filteredAssets.slice(start, end + 1).map(asset => asset.id);
        setSelectedAssets([...new Set([...selectedAssets, ...rangeAssets])]);
      }
    } else if (selectedAssets.includes(assetId)) {
      setSelectedAssets(selectedAssets.filter(id => id !== assetId));
    } else {
      setSelectedAssets([...selectedAssets, assetId]);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getAssetIcon = (type: BrandAssetType) => {
    const icons = {
      'logo': '🏢',
      'icon': '⭐',
      'color-palette': '🎨',
      'font': '🔤',
      'template': '📄',
      'image': '🖼️',
      'video': '🎥',
      'document': '📋',
      'guideline': '📖'
    };
    return icons[type] || '📁';
  };

  const AssetCard: React.FC<{ asset: BrandAsset }> = ({ asset }) => (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`relative group border rounded-xl overflow-hidden transition-all hover:shadow-lg cursor-pointer ${
        selectedAssets.includes(asset.id)
          ? 'border-purple-500 bg-purple-500/10'
          : 'border-white/10 bg-white/5 hover:border-purple-500/50'
      }`}
      onClick={(e) => handleSelectAsset(asset.id, e.shiftKey)}
    >
      {/* Thumbnail */}
      <div className="aspect-video bg-gradient-to-br from-purple-900/20 to-indigo-900/20 flex items-center justify-center">
        {asset.thumbnailUrl ? (
          <img src={asset.thumbnailUrl} alt={asset.name} loading="lazy" className="w-full h-full object-cover" />
        ) : (
          <span className="text-4xl">{getAssetIcon(asset.type)}</span>
        )}
        
        {/* Overlay actions */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              downloadAsset(asset.id);
            }}
            className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedAssetId(asset.id);
            }}
            className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setEditingAssetId(asset.id);
            }}
            className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewVersions?.(asset.id);
            }}
            className="p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
            title="View Versions"
          >
            <GitBranch className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Asset info */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-medium text-white truncate">{asset.name}</h3>
          <div className="flex items-center gap-1 ml-2">
            {asset.isPrimary && (
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
            )}
            {asset.isApproved ? (
              <CheckCircle className="w-4 h-4 text-green-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
            )}
          </div>
        </div>
        
        <div className="flex items-center justify-between text-sm text-gray-400 mb-2">
          <span className="capitalize">{asset.type}</span>
          <span className="uppercase">{asset.format}</span>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-400">
          <span>{formatFileSize(asset.fileSize)}</span>
          <span>{asset.totalDownloads} downloads</span>
        </div>
        
        {asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {asset.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded"
              >
                {tag}
              </span>
            ))}
            {asset.tags.length > 3 && (
              <span className="px-2 py-1 text-xs bg-gray-500/20 text-gray-400 rounded">
                +{asset.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
      
      {/* Selection indicator */}
      {selectedAssets.includes(asset.id) && (
        <div className="absolute top-2 left-2">
          <CheckCircle className="w-5 h-5 text-purple-400 fill-purple-400" />
        </div>
      )}
    </motion.div>
  );

  const AssetListItem: React.FC<{ asset: BrandAsset }> = ({ asset }) => (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-all hover:shadow-lg ${
        selectedAssets.includes(asset.id)
          ? 'border-purple-500 bg-purple-500/10'
          : 'border-white/10 bg-white/5 hover:border-purple-500/50'
      }`}
      onClick={(e) => handleSelectAsset(asset.id, e.shiftKey)}
    >
      {/* Selection checkbox */}
      <div className="flex-shrink-0">
        <CheckCircle 
          className={`w-5 h-5 transition-colors ${
            selectedAssets.includes(asset.id)
              ? 'text-purple-400 fill-purple-400'
              : 'text-gray-400'
          }`}
        />
      </div>

      {/* Thumbnail */}
      <div className="w-12 h-12 rounded bg-gradient-to-br from-purple-900/20 to-indigo-900/20 flex items-center justify-center flex-shrink-0">
        {asset.thumbnailUrl ? (
          <img src={asset.thumbnailUrl} alt={asset.name} className="w-full h-full object-cover rounded" />
        ) : (
          <span className="text-lg">{getAssetIcon(asset.type)}</span>
        )}
      </div>

      {/* Asset details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h3 className="font-medium text-white truncate">{asset.name}</h3>
          {asset.isPrimary && (
            <Star className="w-4 h-4 text-yellow-400 fill-yellow-400 flex-shrink-0" />
          )}
          {asset.isApproved ? (
            <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span className="capitalize">{asset.type}</span>
          <span className="uppercase">{asset.format}</span>
          <span>{formatFileSize(asset.fileSize)}</span>
          <span>{asset.totalDownloads} downloads</span>
        </div>
      </div>

      {/* Tags */}
      <div className="hidden md:flex items-center gap-1 flex-shrink-0">
        {asset.tags.slice(0, 2).map((tag) => (
          <span
            key={tag}
            className="px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded"
          >
            {tag}
          </span>
        ))}
        {asset.tags.length > 2 && (
          <span className="px-2 py-1 text-xs bg-gray-500/20 text-gray-400 rounded">
            +{asset.tags.length - 2}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadAsset(asset.id);
          }}
          className="p-2 hover:bg-white/10 rounded transition-colors"
        >
          <Download className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedAssetId(asset.id);
          }}
          className="p-2 hover:bg-white/10 rounded transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onViewVersions?.(asset.id);
          }}
          className="p-2 hover:bg-white/10 rounded transition-colors"
          title="View Versions"
        >
          <GitBranch className="w-4 h-4" />
        </button>
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setAssetMenuOpen(assetMenuOpen === asset.id ? null : asset.id);
            }}
            className="p-2 hover:bg-white/10 rounded transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {/* Asset context menu */}
          {assetMenuOpen === asset.id && (
            <div className="absolute right-0 top-full mt-1 w-40 bg-gray-800 border border-white/10 rounded-lg shadow-lg z-50">
              <div className="p-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingAssetId(asset.id);
                    setAssetMenuOpen(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(asset.url || window.location.href + '?asset=' + asset.id);
                    setAssetMenuOpen(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  Copy Link
                </button>
                <hr className="border-white/10 my-1" />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete "${asset.name}"? This cannot be undone.`)) {
                      deleteAsset(asset.id);
                    }
                    setAssetMenuOpen(null);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Brand Asset Library</h2>
          <p className="text-gray-400">
            {filteredAssets.length} assets • {selectedAssets.length} selected
          </p>
        </div>
        
        {/* Bulk actions */}
        {selectedAssets.length > 0 && (
          <div className="flex items-center gap-2">
            {/* Quick Actions */}
            <button
              onClick={() => {
                selectedAssets.forEach(id => downloadAsset(id));
              }}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-white text-sm"
            >
              <Download className="w-4 h-4" />
              Download ({selectedAssets.length})
            </button>

            <button
              onClick={() => {
                setExportShareMode('export');
                setShowExportShareModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white text-sm"
            >
              <FileArchive className="w-4 h-4" />
              Export
            </button>

            <button
              onClick={() => {
                setExportShareMode('share');
                setShowExportShareModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg transition-colors text-white text-sm"
            >
              <Share2 className="w-4 h-4" />
              Share
            </button>

            {/* More Actions Dropdown */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowBulkDropdown(!showBulkDropdown);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors text-white text-sm"
              >
                <Settings className="w-4 h-4" />
                More
                <ChevronDown className={`w-4 h-4 transition-transform ${showBulkDropdown ? 'rotate-180' : ''}`} />
              </button>

              {showBulkDropdown && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-gray-800 border border-white/10 rounded-lg shadow-lg z-[60]">
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setBulkAction('approve');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                    >
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      Approve Assets
                    </button>

                    <button
                      onClick={() => {
                        setBulkAction('reject');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                    >
                      <AlertTriangle className="w-4 h-4 text-red-400" />
                      Reject Assets
                    </button>

                    <button
                      onClick={() => {
                        setBulkAction('move');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                    >
                      <Move className="w-4 h-4 text-blue-400" />
                      Move to Collection
                    </button>

                    <button
                      onClick={() => {
                        setBulkAction('tag');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                    >
                      <Tag className="w-4 h-4 text-purple-400" />
                      Apply Tags
                    </button>

                    <button
                      onClick={() => {
                        setBulkAction('edit');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                    >
                      <Edit2 className="w-4 h-4 text-indigo-400" />
                      Edit Properties
                    </button>

                    <hr className="border-white/10 my-1" />

                    <button
                      onClick={() => {
                        setBulkAction('delete');
                        setShowBulkActionsModal(true);
                        setShowBulkDropdown(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-300 hover:text-red-200 hover:bg-red-900/20 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Assets
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Search and filters */}
      <div className="flex items-center gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search assets..."
            className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white placeholder-gray-400"
          />
        </div>

        {/* View toggle */}
        <div className="flex border border-white/10 rounded-lg">
          <button
            onClick={() => setView('grid')}
            className={`p-2 transition-colors ${
              view === 'grid' 
                ? 'bg-purple-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setView('list')}
            className={`p-2 transition-colors ${
              view === 'list' 
                ? 'bg-purple-600 text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>

        {/* Sort */}
        <select
          value={`${sortBy}-${sortOrder}`}
          onChange={(e) => {
            const [field, order] = e.target.value.split('-');
            setSorting(field as any, order as 'asc' | 'desc');
          }}
          className="px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white"
        >
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="date-desc">Newest First</option>
          <option value="date-asc">Oldest First</option>
          <option value="usage-desc">Most Used</option>
          <option value="usage-asc">Least Used</option>
          <option value="type-asc">Type A-Z</option>
          <option value="size-desc">Largest First</option>
          <option value="size-asc">Smallest First</option>
        </select>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex items-center gap-2 px-4 py-2 border rounded-lg transition-colors ${
            showFilters 
              ? 'border-purple-500 bg-purple-500/20 text-purple-400'
              : 'border-white/10 text-gray-400 hover:text-white hover:border-white/20'
          }`}
        >
          <Filter className="w-4 h-4" />
          Filters
        </button>
      </div>

      {/* Advanced Filters */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white/5 border border-white/10 rounded-lg p-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Type filter */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Asset Type</label>
                <select
                  multiple
                  value={filters.type || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value) as BrandAssetType[];
                    setFilters({ ...filters, type: values.length > 0 ? values : undefined });
                  }}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white text-sm"
                >
                  <option value="logo">Logo</option>
                  <option value="icon">Icon</option>
                  <option value="color-palette">Color Palette</option>
                  <option value="font">Font</option>
                  <option value="template">Template</option>
                  <option value="image">Image</option>
                  <option value="video">Video</option>
                  <option value="document">Document</option>
                  <option value="guideline">Guideline</option>
                </select>
              </div>

              {/* Format filter */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Format</label>
                <select
                  multiple
                  value={filters.format || []}
                  onChange={(e) => {
                    const values = Array.from(e.target.selectedOptions, option => option.value) as BrandAssetFormat[];
                    setFilters({ ...filters, format: values.length > 0 ? values : undefined });
                  }}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white text-sm"
                >
                  <option value="png">PNG</option>
                  <option value="jpg">JPG</option>
                  <option value="svg">SVG</option>
                  <option value="pdf">PDF</option>
                  <option value="eps">EPS</option>
                  <option value="ai">AI</option>
                  <option value="psd">PSD</option>
                  <option value="sketch">Sketch</option>
                  <option value="figma">Figma</option>
                </select>
              </div>

              {/* Approval status */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
                <select
                  value={filters.isApproved === undefined ? '' : filters.isApproved.toString()}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFilters({
                      ...filters,
                      isApproved: value === '' ? undefined : value === 'true'
                    });
                  }}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white text-sm"
                >
                  <option value="">All Assets</option>
                  <option value="true">Approved</option>
                  <option value="false">Pending</option>
                </select>
              </div>

              {/* Primary assets */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Priority</label>
                <select
                  value={filters.isPrimary === undefined ? '' : filters.isPrimary.toString()}
                  onChange={(e) => {
                    const value = e.target.value;
                    setFilters({
                      ...filters,
                      isPrimary: value === '' ? undefined : value === 'true'
                    });
                  }}
                  className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white text-sm"
                >
                  <option value="">All Assets</option>
                  <option value="true">Primary Only</option>
                  <option value="false">Secondary</option>
                </select>
              </div>
            </div>
            
            <div className="flex justify-end mt-4">
              <button
                onClick={() => {
                  setFilters({});
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Clear All Filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading state */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <RefreshCw className="w-6 h-6 animate-spin text-purple-400" />
          <span className="ml-2 text-gray-400">Loading assets...</span>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 text-red-400">
          {error}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && !error && filteredAssets.length === 0 && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">📁</div>
          <h3 className="text-xl font-semibold text-white mb-2">No assets found</h3>
          <p className="text-gray-400">
            {searchQuery || Object.keys(filters).length > 0
              ? 'Try adjusting your search or filters'
              : 'Upload your first brand asset to get started'
            }
          </p>
        </div>
      )}

      {/* Asset grid/list */}
      {!isLoading && !error && filteredAssets.length > 0 && (
        <AnimatePresence mode="wait">
          {view === 'grid' ? (
            <motion.div
              key="grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {filteredAssets.map((asset) => (
                <AssetCard key={asset.id} asset={asset} />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-2"
            >
              {filteredAssets.map((asset) => (
                <AssetListItem key={asset.id} asset={asset} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Export/Share Modal */}
      <ExportShareModal
        isOpen={showExportShareModal}
        onClose={() => setShowExportShareModal(false)}
        selectedAssets={selectedAssets}
        mode={exportShareMode}
      />

      {/* Bulk Actions Modal */}
      <BulkActionsModal
        isOpen={showBulkActionsModal}
        onClose={() => setShowBulkActionsModal(false)}
        selectedAssets={selectedAssets}
        action={bulkAction}
        onComplete={() => setSelectedAssets([])}
      />

      {/* Asset Preview Modal */}
      {selectedAssetId && (
        <AssetPreviewModal
          asset={previewAsset}
          onClose={() => setSelectedAssetId(null)}
          onDownload={(id) => {
            downloadAsset(id);
            setSelectedAssetId(null);
          }}
          onEdit={(id) => {
            setSelectedAssetId(null);
            setEditingAssetId(id);
          }}
        />
      )}

      {/* Asset Edit Modal */}
      {editingAssetId && (
        <AssetEditModal
          asset={editAsset}
          onClose={() => setEditingAssetId(null)}
          onSave={handleEditSave}
        />
      )}
    </div>
  );
};

export default BrandAssetLibrary;