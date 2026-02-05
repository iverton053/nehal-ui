import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  GitBranch, Clock, User, Download, Eye, Edit2, Plus,
  ArrowRight, MoreVertical, CheckCircle, AlertTriangle,
  Star, Copy, Archive, Undo2, X, ArrowLeftRight
} from 'lucide-react';
import { useBrandAssetsStore } from '../../stores/brandAssetsStore';
import { BrandAsset } from '../../types/brandAssets';

interface AssetVersionControlProps {
  assetId: string;
  onClose?: () => void;
}

interface AssetVersion {
  id: string;
  versionNumber: number;
  asset: BrandAsset;
  changes: string[];
  createdAt: Date;
  createdBy: string;
  notes?: string;
  isCurrent: boolean;
}

const AssetVersionControl: React.FC<AssetVersionControlProps> = ({ 
  assetId, 
  onClose 
}) => {
  const { assets, createAssetVersion, revertToVersion, downloadAsset } = useBrandAssetsStore();
  const [showCreateVersion, setShowCreateVersion] = useState(false);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [versionNotes, setVersionNotes] = useState('');
  const [selectedVersions, setSelectedVersions] = useState<string[]>([]);
  const [previewVersionId, setPreviewVersionId] = useState<string | null>(null);
  const [versionMenuOpen, setVersionMenuOpen] = useState<string | null>(null);

  // Close version menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => setVersionMenuOpen(null);
    if (versionMenuOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [versionMenuOpen]);

  // Get the primary asset and all its versions
  const primaryAsset = assets.find(asset => asset.id === assetId);
  const assetVersions = useMemo(() => {
    if (!primaryAsset) return [];

    // Get all assets that are versions of this asset (including the primary)
    const versions: AssetVersion[] = [];
    
    // Add the primary asset as the current version
    versions.push({
      id: primaryAsset.id,
      versionNumber: primaryAsset.versionNumber,
      asset: primaryAsset,
      changes: ['Initial version'],
      createdAt: primaryAsset.uploadedAt,
      createdBy: primaryAsset.uploadedBy,
      isCurrent: true
    });

    // Add all child versions
    assets
      .filter(asset => asset.parentAssetId === assetId)
      .forEach(asset => {
        versions.push({
          id: asset.id,
          versionNumber: asset.versionNumber,
          asset,
          changes: ['Version update'], // This would come from version metadata in real implementation
          createdAt: asset.uploadedAt,
          createdBy: asset.uploadedBy,
          isCurrent: false
        });
      });

    // Sort by version number (newest first)
    return versions.sort((a, b) => b.versionNumber - a.versionNumber);
  }, [assets, assetId, primaryAsset]);

  if (!primaryAsset) {
    return (
      <div className="text-center py-8">
        <div className="text-red-400 mb-2">Asset not found</div>
        <button 
          onClick={onClose}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
        >
          Close
        </button>
      </div>
    );
  }

  const handleCreateVersion = () => {
    if (versionNotes.trim() && primaryAsset) {
      // Create a new version based on the current asset with updated notes
      const newVersionData = {
        ...primaryAsset,
        notes: versionNotes.trim(),
      };

      // Remove fields that should not be copied to new version
      const { id, uploadedAt, updatedAt, usageHistory, totalDownloads, parentAssetId, versionNumber, ...cleanData } = newVersionData;

      createAssetVersion(assetId, cleanData);
      setVersionNotes('');
      setShowCreateVersion(false);
    }
  };

  const handleCompareVersions = () => {
    if (selectedVersions.length === 2) {
      setShowCompareModal(true);
    }
  };

  // Get versions for comparison
  const comparisonVersions = useMemo(() => {
    if (selectedVersions.length !== 2) return null;
    const version1 = assetVersions.find(v => v.id === selectedVersions[0]);
    const version2 = assetVersions.find(v => v.id === selectedVersions[1]);
    if (!version1 || !version2) return null;
    // Sort so older version is first
    return version1.versionNumber < version2.versionNumber
      ? [version1, version2]
      : [version2, version1];
  }, [selectedVersions, assetVersions]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date): string => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getAssetIcon = (type: string) => {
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
    return icons[type as keyof typeof icons] || '📁';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GitBranch className="w-6 h-6 text-purple-400" />
          <div>
            <h2 className="text-xl font-bold text-white">Version History</h2>
            <p className="text-gray-400">{primaryAsset.name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Compare versions button */}
          {selectedVersions.length === 2 && (
            <button
              onClick={handleCompareVersions}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Eye className="w-4 h-4" />
              Compare Versions
            </button>
          )}
          
          {/* Create new version button */}
          <button
            onClick={() => setShowCreateVersion(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Version
          </button>
          
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Current asset info */}
      <div className="bg-gradient-to-r from-purple-900/20 to-indigo-900/20 border border-purple-500/30 rounded-xl p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-purple-900/40 to-indigo-900/40 flex items-center justify-center">
            {primaryAsset.thumbnailUrl ? (
              <img 
                src={primaryAsset.thumbnailUrl} 
                alt={primaryAsset.name} 
                className="w-full h-full object-cover rounded-lg" 
              />
            ) : (
              <span className="text-2xl">{getAssetIcon(primaryAsset.type)}</span>
            )}
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold text-white">{primaryAsset.name}</h3>
              {primaryAsset.isPrimary && (
                <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
              )}
              {primaryAsset.isApproved ? (
                <CheckCircle className="w-4 h-4 text-green-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-yellow-400" />
              )}
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-300">
              <span className="capitalize">{primaryAsset.type}</span>
              <span className="uppercase">{primaryAsset.format}</span>
              <span>{formatFileSize(primaryAsset.fileSize)}</span>
              <span>v{primaryAsset.versionNumber}</span>
              <span>{primaryAsset.totalDownloads} downloads</span>
            </div>
          </div>
        </div>
      </div>

      {/* Create version modal */}
      <AnimatePresence>
        {showCreateVersion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowCreateVersion(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-white/10 rounded-xl p-6 w-full max-w-md"
            >
              <h3 className="text-lg font-semibold text-white mb-4">Create New Version</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Version Notes
                  </label>
                  <textarea
                    value={versionNotes}
                    onChange={(e) => setVersionNotes(e.target.value)}
                    placeholder="Describe what changed in this version..."
                    rows={4}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg focus:border-purple-500 focus:outline-none text-white placeholder-gray-400 resize-none"
                  />
                </div>
                
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setShowCreateVersion(false)}
                    className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateVersion}
                    disabled={!versionNotes.trim()}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-600/50 disabled:cursor-not-allowed rounded-lg transition-colors text-white"
                  >
                    Create Version
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Version Comparison Modal */}
      <AnimatePresence>
        {showCompareModal && comparisonVersions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={(e) => e.target === e.currentTarget && setShowCompareModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-white/10 rounded-xl w-full max-w-5xl max-h-[90vh] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <ArrowLeftRight className="w-5 h-5 text-blue-400" />
                  <h3 className="text-lg font-semibold text-white">Compare Versions</h3>
                </div>
                <button
                  onClick={() => setShowCompareModal(false)}
                  className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Comparison Content */}
              <div className="grid grid-cols-2 divide-x divide-white/10 overflow-auto max-h-[calc(90vh-80px)]">
                {comparisonVersions.map((version, idx) => (
                  <div key={version.id} className="p-6">
                    {/* Version Header */}
                    <div className={`text-center mb-4 pb-4 border-b ${idx === 0 ? 'border-orange-500/30' : 'border-green-500/30'}`}>
                      <span className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${
                        idx === 0 ? 'bg-orange-500/20 text-orange-300' : 'bg-green-500/20 text-green-300'
                      }`}>
                        {idx === 0 ? 'Older' : 'Newer'}
                        <span className="font-semibold">v{version.versionNumber}</span>
                      </span>
                      {version.isCurrent && (
                        <span className="ml-2 px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded">
                          Current
                        </span>
                      )}
                    </div>

                    {/* Preview */}
                    <div className="aspect-video bg-gray-950 rounded-lg flex items-center justify-center mb-4 overflow-hidden">
                      {version.asset.thumbnailUrl || version.asset.url ? (
                        <img
                          src={version.asset.url || version.asset.thumbnailUrl}
                          alt={`Version ${version.versionNumber}`}
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <span className="text-4xl">{getAssetIcon(version.asset.type)}</span>
                      )}
                    </div>

                    {/* Details */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div className="bg-white/5 p-2 rounded">
                          <span className="text-gray-400 block">Size</span>
                          <span className="text-white">{formatFileSize(version.asset.fileSize)}</span>
                        </div>
                        <div className="bg-white/5 p-2 rounded">
                          <span className="text-gray-400 block">Format</span>
                          <span className="text-white uppercase">{version.asset.format}</span>
                        </div>
                        <div className="bg-white/5 p-2 rounded">
                          <span className="text-gray-400 block">Downloads</span>
                          <span className="text-white">{version.asset.totalDownloads}</span>
                        </div>
                        <div className="bg-white/5 p-2 rounded">
                          <span className="text-gray-400 block">Status</span>
                          <span className={version.asset.isApproved ? 'text-green-400' : 'text-yellow-400'}>
                            {version.asset.isApproved ? 'Approved' : 'Pending'}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white/5 p-3 rounded">
                        <span className="text-gray-400 text-sm block mb-1">Created</span>
                        <span className="text-white text-sm">{formatDate(version.createdAt)}</span>
                        <span className="text-gray-400 text-sm block">by {version.createdBy}</span>
                      </div>

                      {version.notes && (
                        <div className="bg-white/5 p-3 rounded">
                          <span className="text-gray-400 text-sm block mb-1">Notes</span>
                          <span className="text-white text-sm">{version.notes}</span>
                        </div>
                      )}

                      {version.asset.tags.length > 0 && (
                        <div className="bg-white/5 p-3 rounded">
                          <span className="text-gray-400 text-sm block mb-2">Tags</span>
                          <div className="flex flex-wrap gap-1">
                            {version.asset.tags.map(tag => (
                              <span key={tag} className="px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={() => downloadAsset(version.id)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors text-sm"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        {!version.isCurrent && (
                          <button
                            onClick={() => {
                              revertToVersion(version.id);
                              setShowCompareModal(false);
                              setSelectedVersions([]);
                            }}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors text-sm"
                          >
                            <Undo2 className="w-4 h-4" />
                            Revert
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Comparison Summary */}
              <div className="p-4 border-t border-white/10 bg-white/5">
                <h4 className="text-sm font-medium text-white mb-2">Changes Summary</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-400">Size Change:</span>
                    <span className={`ml-2 ${
                      comparisonVersions[1].asset.fileSize > comparisonVersions[0].asset.fileSize
                        ? 'text-red-400'
                        : comparisonVersions[1].asset.fileSize < comparisonVersions[0].asset.fileSize
                        ? 'text-green-400'
                        : 'text-gray-400'
                    }`}>
                      {comparisonVersions[1].asset.fileSize > comparisonVersions[0].asset.fileSize ? '+' : ''}
                      {formatFileSize(comparisonVersions[1].asset.fileSize - comparisonVersions[0].asset.fileSize)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Version Jump:</span>
                    <span className="ml-2 text-white">
                      v{comparisonVersions[0].versionNumber} → v{comparisonVersions[1].versionNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-400">Time Between:</span>
                    <span className="ml-2 text-white">
                      {Math.ceil((new Date(comparisonVersions[1].createdAt).getTime() - new Date(comparisonVersions[0].createdAt).getTime()) / (1000 * 60 * 60 * 24))} days
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Version timeline */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-purple-400" />
          Version Timeline ({assetVersions.length} versions)
        </h3>
        
        <div className="space-y-3">
          {assetVersions.map((version, index) => (
            <motion.div
              key={version.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`relative flex items-center gap-4 p-4 border rounded-xl transition-all ${
                version.isCurrent
                  ? 'border-purple-500 bg-purple-500/10'
                  : selectedVersions.includes(version.id)
                    ? 'border-blue-500 bg-blue-900/20'
                    : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
            >
              {/* Selection checkbox for comparison */}
              <button
                onClick={() => {
                  if (selectedVersions.includes(version.id)) {
                    setSelectedVersions(selectedVersions.filter(id => id !== version.id));
                  } else if (selectedVersions.length < 2) {
                    setSelectedVersions([...selectedVersions, version.id]);
                  }
                }}
                className={`w-5 h-5 rounded border transition-colors ${
                  selectedVersions.includes(version.id)
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
                disabled={!selectedVersions.includes(version.id) && selectedVersions.length >= 2}
              >
                {selectedVersions.includes(version.id) && (
                  <CheckCircle className="w-4 h-4" />
                )}
              </button>

              {/* Timeline connector */}
              {index < assetVersions.length - 1 && (
                <div className="absolute left-6 top-16 w-0.5 h-8 bg-gray-600" />
              )}

              {/* Version info */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-white">
                    Version {version.versionNumber}
                  </span>
                  {version.isCurrent && (
                    <span className="px-2 py-1 text-xs bg-purple-500/20 text-purple-300 rounded">
                      Current
                    </span>
                  )}
                  {version.asset.isApproved ? (
                    <CheckCircle className="w-4 h-4 text-green-400" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-yellow-400" />
                  )}
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-400 mb-2">
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {version.createdBy}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {formatDate(version.createdAt)}
                  </span>
                  <span>{formatFileSize(version.asset.fileSize)}</span>
                </div>

                {/* Changes list */}
                {version.changes.length > 0 && (
                  <div className="mb-2">
                    <p className="text-sm text-gray-300">Changes:</p>
                    <ul className="list-disc list-inside text-sm text-gray-400 ml-2">
                      {version.changes.map((change, i) => (
                        <li key={i}>{change}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Version notes */}
                {version.notes && (
                  <p className="text-sm text-gray-300 italic">{version.notes}</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadAsset(version.id)}
                  className="p-2 hover:bg-white/10 rounded transition-colors"
                  title="Download this version"
                >
                  <Download className="w-4 h-4" />
                </button>
                
                <button
                  onClick={() => setPreviewVersionId(version.id)}
                  className="p-2 hover:bg-white/10 rounded transition-colors"
                  title="Preview this version"
                >
                  <Eye className="w-4 h-4" />
                </button>

                {!version.isCurrent && (
                  <button
                    onClick={() => revertToVersion(version.id)}
                    className="p-2 hover:bg-white/10 rounded transition-colors text-orange-400"
                    title="Revert to this version"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                )}

                <div className="relative">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setVersionMenuOpen(versionMenuOpen === version.id ? null : version.id);
                    }}
                    className="p-2 hover:bg-white/10 rounded transition-colors"
                    title="More options"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {versionMenuOpen === version.id && (
                    <div className="absolute right-0 top-full mt-1 w-44 bg-gray-800 border border-white/10 rounded-lg shadow-lg z-50">
                      <div className="p-1">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(version.asset.url || window.location.href);
                            setVersionMenuOpen(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                          Copy Link
                        </button>
                        <button
                          onClick={() => {
                            downloadAsset(version.id);
                            setVersionMenuOpen(null);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-white/5 rounded transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </button>
                        {!version.isCurrent && (
                          <>
                            <hr className="border-white/10 my-1" />
                            <button
                              onClick={() => {
                                revertToVersion(version.id);
                                setVersionMenuOpen(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-orange-400 hover:text-orange-300 hover:bg-orange-900/20 rounded transition-colors"
                            >
                              <Undo2 className="w-4 h-4" />
                              Revert to This
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Version statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/5 border border-white/10 rounded-lg p-4">
          <div className="text-2xl font-bold text-white">{assetVersions.length}</div>
          <div className="text-gray-400 text-sm">Total Versions</div>
        </div>
        
        <div className="bg-white/5 border border-white/10 rounded-lg p-4">
          <div className="text-2xl font-bold text-white">
            {assetVersions.filter(v => v.asset.isApproved).length}
          </div>
          <div className="text-gray-400 text-sm">Approved Versions</div>
        </div>
        
        <div className="bg-white/5 border border-white/10 rounded-lg p-4">
          <div className="text-2xl font-bold text-white">
            {assetVersions.reduce((total, v) => total + v.asset.totalDownloads, 0)}
          </div>
          <div className="text-gray-400 text-sm">Total Downloads</div>
        </div>
      </div>

      {/* Help text */}
      <div className="text-center text-sm text-gray-400">
        <p>Select up to 2 versions to compare them side by side</p>
      </div>

      {/* Version Preview Modal */}
      <AnimatePresence>
        {previewVersionId && (() => {
          const previewVersion = assetVersions.find(v => v.id === previewVersionId);
          if (!previewVersion) return null;

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setPreviewVersionId(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-gray-900 border border-white/10 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <Eye className="w-5 h-5 text-purple-400" />
                    <div>
                      <h3 className="text-lg font-semibold text-white">
                        Version {previewVersion.versionNumber} Preview
                      </h3>
                      <p className="text-sm text-gray-400">{primaryAsset?.name}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setPreviewVersionId(null)}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Preview content */}
                <div className="p-6 bg-gray-950/50 flex items-center justify-center min-h-[300px]">
                  {previewVersion.asset.thumbnailUrl || previewVersion.asset.url ? (
                    <img
                      src={previewVersion.asset.url || previewVersion.asset.thumbnailUrl}
                      alt={`Version ${previewVersion.versionNumber}`}
                      className="max-w-full max-h-[50vh] object-contain rounded-lg"
                    />
                  ) : (
                    <div className="text-center py-12">
                      <span className="text-6xl mb-4 block">{getAssetIcon(previewVersion.asset.type)}</span>
                      <p className="text-gray-400">No preview available</p>
                      <p className="text-gray-500 text-sm">{previewVersion.asset.format.toUpperCase()} file</p>
                    </div>
                  )}
                </div>

                {/* Version details */}
                <div className="p-4 border-t border-white/10">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <span className="text-gray-400 text-sm">Size</span>
                      <p className="text-white">{formatFileSize(previewVersion.asset.fileSize)}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Format</span>
                      <p className="text-white uppercase">{previewVersion.asset.format}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Created</span>
                      <p className="text-white">{formatDate(previewVersion.createdAt)}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">By</span>
                      <p className="text-white">{previewVersion.createdBy}</p>
                    </div>
                  </div>

                  {previewVersion.notes && (
                    <div className="mb-4">
                      <span className="text-gray-400 text-sm">Notes</span>
                      <p className="text-white">{previewVersion.notes}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                    {!previewVersion.isCurrent && (
                      <button
                        onClick={() => {
                          revertToVersion(previewVersion.id);
                          setPreviewVersionId(null);
                        }}
                        className="flex items-center gap-2 px-4 py-2 text-orange-400 hover:text-orange-300 hover:bg-orange-900/20 rounded-lg transition-colors"
                      >
                        <Undo2 className="w-4 h-4" />
                        Revert to This Version
                      </button>
                    )}
                    <button
                      onClick={() => {
                        downloadAsset(previewVersion.id);
                        setPreviewVersionId(null);
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};

export default AssetVersionControl;