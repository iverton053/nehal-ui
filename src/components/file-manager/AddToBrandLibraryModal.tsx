/**
 * AddToBrandLibraryModal
 *
 * Modal for adding files from File Manager to Brand Assets library.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Image,
  Loader2,
  CheckCircle,
  Tag,
  Info,
  Star,
  Shield,
} from 'lucide-react';
import { useFileToBrandAsset } from '../../hooks/useFileToBrandAsset';
import { FileItem } from '../../types/fileManagement';
import { BrandAssetType, BrandAssetVariant } from '../../types/brandAssets';

interface AddToBrandLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: FileItem;
}

const AddToBrandLibraryModal: React.FC<AddToBrandLibraryModalProps> = ({
  isOpen,
  onClose,
  file,
}) => {
  const {
    adding,
    addToBrandLibrary,
    getSuggestedMetadata,
    canAddToBrandLibrary,
    getAssetTypes,
    getVariants,
    selectedClientName,
  } = useFileToBrandAsset();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [assetType, setAssetType] = useState<BrandAssetType>('image');
  const [variant, setVariant] = useState<BrandAssetVariant | ''>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [addResult, setAddResult] = useState<{ success: boolean; message: string } | null>(null);

  const assetTypes = getAssetTypes();
  const variants = getVariants();

  // Initialize with suggested metadata
  useEffect(() => {
    if (isOpen && file) {
      const suggested = getSuggestedMetadata(file);
      setName(suggested.name);
      setAssetType(suggested.type);
      setTags(suggested.tags);
      if (suggested.variant) {
        setVariant(suggested.variant);
      }
    }
  }, [isOpen, file, getSuggestedMetadata]);

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setDescription('');
      setTagInput('');
      setIsPrimary(false);
      setIsApproved(false);
      setAddResult(null);
    }
  }, [isOpen]);

  const handleAddTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleAdd = async () => {
    const result = await addToBrandLibrary({
      file,
      name: name.trim(),
      description: description.trim() || undefined,
      type: assetType,
      variant: variant || undefined,
      tags,
      isPrimary,
      isApproved,
    });

    setAddResult({
      success: result.success,
      message: result.success
        ? `"${name}" added to Brand Library`
        : result.error || 'Failed to add',
    });

    if (result.success) {
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const eligibility = canAddToBrandLibrary(file);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-lg overflow-hidden max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <div className="flex items-center gap-2">
              <Image className="w-5 h-5 text-purple-400" />
              <h2 className="text-lg font-semibold text-white">Add to Brand Library</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* File Preview */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-start gap-3 bg-gray-700/50 rounded-lg p-3">
              {file.thumbnailUrl || file.url ? (
                <img
                  src={file.thumbnailUrl || file.url}
                  alt={file.name}
                  className="w-16 h-16 object-cover rounded-lg"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-gray-600 flex items-center justify-center">
                  <Image className="w-8 h-8 text-gray-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-medium truncate">{file.name}</h3>
                <p className="text-sm text-gray-400">
                  {file.size ? `${Math.round(file.size / 1024)} KB` : 'Unknown size'} •{' '}
                  {file.type}
                </p>
                {selectedClientName && (
                  <p className="text-sm text-purple-400 mt-1">
                    Client: {selectedClientName}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Not Eligible Warning */}
          {!eligibility.allowed && (
            <div className="mx-4 mt-4 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg flex items-center gap-2 text-yellow-400">
              <Info className="w-4 h-4" />
              <span className="text-sm">{eligibility.reason}</span>
            </div>
          )}

          {/* Success/Error Message */}
          {addResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mx-4 mt-4 p-3 rounded-lg flex items-center gap-2 ${
                addResult.success
                  ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                  : 'bg-red-500/10 border border-red-500/20 text-red-400'
              }`}
            >
              {addResult.success ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <X className="w-4 h-4" />
              )}
              <span className="text-sm">{addResult.message}</span>
            </motion.div>
          )}

          {/* Form */}
          {eligibility.allowed && !addResult?.success && (
            <div className="p-4 space-y-4">
              {/* Name */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Asset Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter asset name"
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              {/* Asset Type */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Asset Type *</label>
                <select
                  value={assetType}
                  onChange={(e) => setAssetType(e.target.value as BrandAssetType)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  {assetTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Variant */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Variant (optional)</label>
                <select
                  value={variant}
                  onChange={(e) => setVariant(e.target.value as BrandAssetVariant | '')}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">No specific variant</option>
                  {variants.map((v) => (
                    <option key={v.value} value={v.value}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Description (optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this asset..."
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
              </div>

              {/* Tags */}
              <div>
                <label className="text-sm text-gray-400 mb-1 block">Tags</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    placeholder="Add tags..."
                    className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    onClick={handleAddTag}
                    disabled={!tagInput.trim()}
                    className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-500 disabled:opacity-50"
                  >
                    <Tag className="w-4 h-4" />
                  </button>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tags.map((tag) => (
                      <span
                        key={tag}
                        className="flex items-center gap-1 px-2 py-1 bg-purple-500/20 text-purple-300 rounded text-sm"
                      >
                        {tag}
                        <button
                          onClick={() => handleRemoveTag(tag)}
                          className="hover:text-white"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Options */}
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPrimary}
                    onChange={(e) => setIsPrimary(e.target.checked)}
                    className="rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500"
                  />
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm text-gray-300">Primary Asset</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isApproved}
                    onChange={(e) => setIsApproved(e.target.checked)}
                    className="rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500"
                  />
                  <Shield className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-gray-300">Pre-approved for use</span>
                </label>
              </div>
            </div>
          )}

          {/* Footer */}
          {eligibility.allowed && !addResult?.success && (
            <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-700">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={!name.trim() || adding}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {adding ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Adding...
                  </>
                ) : (
                  <>
                    <Image className="w-4 h-4" />
                    Add to Library
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AddToBrandLibraryModal;
