/**
 * FileBrowserModal
 *
 * Modal component for browsing and selecting files from File Manager
 * to attach to messages in Communication Hub.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  File,
  Image,
  FileText,
  Video,
  Music,
  Archive,
  Folder,
  CheckCircle2,
  Grid3X3,
  List,
  Star,
  Clock,
  Filter,
} from 'lucide-react';
import { useFileManagerStore } from '../../stores/fileManagerStore';
import { FileItem, FileCategory } from '../../types/fileManagement';

interface FileBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectFile: (file: FileItem) => void;
  allowMultiple?: boolean;
  allowedTypes?: string[]; // MIME types
}

const FileBrowserModal: React.FC<FileBrowserModalProps> = ({
  isOpen,
  onClose,
  onSelectFile,
  allowMultiple = false,
  allowedTypes,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<FileItem[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activeCategory, setActiveCategory] = useState<'all' | 'recent' | 'favorites' | FileCategory>('all');

  // File manager store
  const {
    files,
    favoriteFiles,
    getFilesByCategory,
    getRecentFiles,
    getFavoriteFiles,
    refreshFiles,
  } = useFileManagerStore();

  // Fetch files on mount
  // IMPORTANT: Do NOT include refreshFiles in deps - it's not a stable reference
  useEffect(() => {
    if (isOpen) {
      refreshFiles();
      setSelectedFiles([]);
      setSearchTerm('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Get display files based on category and search
  const displayFiles = useMemo(() => {
    let fileList: FileItem[] = [];

    switch (activeCategory) {
      case 'recent':
        fileList = getRecentFiles(20);
        break;
      case 'favorites':
        fileList = getFavoriteFiles();
        break;
      case 'all':
        fileList = files;
        break;
      default:
        fileList = getFilesByCategory(activeCategory);
    }

    // Filter by search term
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      fileList = fileList.filter(f =>
        f.name.toLowerCase().includes(lowerSearch) ||
        f.description?.toLowerCase().includes(lowerSearch)
      );
    }

    // Filter by allowed types
    if (allowedTypes && allowedTypes.length > 0) {
      fileList = fileList.filter(f =>
        allowedTypes.some(type => {
          if (type.endsWith('/*')) {
            return f.mimeType.startsWith(type.replace('/*', '/'));
          }
          return f.mimeType === type;
        })
      );
    }

    return fileList;
  }, [files, activeCategory, searchTerm, allowedTypes, getRecentFiles, getFavoriteFiles, getFilesByCategory]);

  // Get file icon
  const getFileIcon = (mimeType: string, size: number = 20) => {
    if (mimeType?.startsWith('image/')) return <Image size={size} className="text-blue-400" />;
    if (mimeType?.startsWith('video/')) return <Video size={size} className="text-purple-400" />;
    if (mimeType?.startsWith('audio/')) return <Music size={size} className="text-pink-400" />;
    if (mimeType?.includes('pdf')) return <FileText size={size} className="text-red-400" />;
    if (mimeType?.includes('zip') || mimeType?.includes('archive')) return <Archive size={size} className="text-yellow-400" />;
    if (mimeType?.includes('document') || mimeType?.includes('word')) return <FileText size={size} className="text-blue-400" />;
    return <File size={size} className="text-gray-400" />;
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Handle file selection
  const handleFileClick = (file: FileItem) => {
    if (allowMultiple) {
      setSelectedFiles(prev =>
        prev.some(f => f.id === file.id)
          ? prev.filter(f => f.id !== file.id)
          : [...prev, file]
      );
    } else {
      setSelectedFiles([file]);
    }
  };

  // Handle confirm selection
  const handleConfirm = () => {
    if (selectedFiles.length > 0) {
      selectedFiles.forEach(file => onSelectFile(file));
      onClose();
    }
  };

  // Categories
  const categories = [
    { id: 'all', label: 'All Files', icon: <Folder size={16} /> },
    { id: 'recent', label: 'Recent', icon: <Clock size={16} /> },
    { id: 'favorites', label: 'Favorites', icon: <Star size={16} /> },
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-900 rounded-xl border border-white/10 w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700/50">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-purple-500/20">
                <Folder className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Browse Files</h3>
                <p className="text-sm text-gray-400">Select a file to attach</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Toolbar */}
          <div className="p-4 border-b border-gray-700/50 space-y-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search files..."
                className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Categories & View Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id as any)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                      activeCategory === cat.id
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                    }`}
                  >
                    {cat.icon}
                    <span>{cat.label}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center space-x-1 bg-gray-800 rounded-lg p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <Grid3X3 size={16} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* File List */}
          <div className="flex-1 overflow-y-auto p-4">
            {displayFiles.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <Folder className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No files found</p>
                <p className="text-sm mt-1">Try a different search or category</p>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {displayFiles.map(file => (
                  <motion.button
                    key={file.id}
                    onClick={() => handleFileClick(file)}
                    className={`relative p-3 rounded-xl border transition-all text-left ${
                      selectedFiles.some(f => f.id === file.id)
                        ? 'bg-purple-500/20 border-purple-500/50'
                        : 'bg-gray-800/50 border-gray-700/50 hover:bg-gray-800 hover:border-gray-600'
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Thumbnail or Icon */}
                    <div className="aspect-square mb-2 rounded-lg bg-gray-700/50 flex items-center justify-center overflow-hidden">
                      {file.thumbnailUrl ? (
                        <img
                          src={file.thumbnailUrl}
                          alt={file.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        getFileIcon(file.mimeType, 32)
                      )}
                    </div>

                    {/* File Info */}
                    <p className="text-sm text-white font-medium truncate">{file.name}</p>
                    <p className="text-xs text-gray-400">{formatFileSize(file.size)}</p>

                    {/* Selection Indicator */}
                    {selectedFiles.some(f => f.id === file.id) && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
                        <CheckCircle2 size={14} className="text-white" />
                      </div>
                    )}

                    {/* Favorite Indicator */}
                    {favoriteFiles.includes(file.id) && (
                      <Star size={12} className="absolute top-2 left-2 text-yellow-400" fill="currentColor" />
                    )}
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="space-y-1">
                {displayFiles.map(file => (
                  <motion.button
                    key={file.id}
                    onClick={() => handleFileClick(file)}
                    className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-all ${
                      selectedFiles.some(f => f.id === file.id)
                        ? 'bg-purple-500/20 border border-purple-500/30'
                        : 'hover:bg-gray-800/50'
                    }`}
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="w-10 h-10 rounded-lg bg-gray-700/50 flex items-center justify-center flex-shrink-0">
                      {file.thumbnailUrl ? (
                        <img
                          src={file.thumbnailUrl}
                          alt={file.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        getFileIcon(file.mimeType)
                      )}
                    </div>

                    <div className="flex-1 text-left min-w-0">
                      <p className="text-white font-medium truncate">{file.name}</p>
                      <p className="text-sm text-gray-400">
                        {formatFileSize(file.size)} • {new Date(file.updatedAt).toLocaleDateString()}
                      </p>
                    </div>

                    {favoriteFiles.includes(file.id) && (
                      <Star size={14} className="text-yellow-400 flex-shrink-0" fill="currentColor" />
                    )}

                    {selectedFiles.some(f => f.id === file.id) && (
                      <CheckCircle2 size={18} className="text-purple-400 flex-shrink-0" />
                    )}
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-4 border-t border-gray-700/50 bg-gray-800/30">
            <div className="text-sm text-gray-400">
              {selectedFiles.length > 0 ? (
                <span>{selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected</span>
              ) : (
                <span>Select a file to attach</span>
              )}
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={selectedFiles.length === 0}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                Attach {selectedFiles.length > 1 ? `${selectedFiles.length} Files` : 'File'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default FileBrowserModal;
