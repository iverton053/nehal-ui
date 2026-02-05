import { create } from 'zustand';
import { persist } from 'zustand/middleware';
// MIGRATED: Now using R2 storage via backend API + MongoDB for metadata
import { fileStorage } from '../services/fileStorageService';
import { apiClient } from '../services/api';
import { useCustomAuthStore } from './customAuthStore';
import { trackFile } from '../utils/historyTracking';
import {
  FileItem,
  FileFolder,
  FileUploadProgress,
  FileSearchFilters,
  FileManagerSettings,
  StorageQuota,
  FileManagerState,
  FileCategory,
  FileType
} from '../types/fileManagement';

interface FileManagerActions {
  setFiles: (files: FileItem[]) => void;
  addFile: (file: FileItem) => void;
  updateFile: (id: string, updates: Partial<FileItem>) => void;
  deleteFile: (id: string) => void;
  deleteFiles: (ids: string[]) => void;
  renameFile: (id: string, newName: string) => Promise<void>;

  setFolders: (folders: FileFolder[]) => void;
  addFolder: (folder: FileFolder) => void;
  updateFolder: (id: string, updates: Partial<FileFolder>) => void;
  deleteFolder: (id: string) => void;

  setSelectedFiles: (fileIds: string[]) => void;
  toggleFileSelection: (fileId: string) => void;
  selectAllFiles: () => void;
  clearSelection: () => void;

  setCurrentFolder: (folderId?: string) => void;
  navigateToFolder: (folderId?: string) => void;

  setSearchFilters: (filters: Partial<FileSearchFilters>) => void;
  clearFilters: () => void;

  setView: (view: 'grid' | 'list' | 'gallery') => void;
  setSortBy: (sortBy: 'name' | 'date' | 'size' | 'type') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;

  addUpload: (upload: FileUploadProgress) => void;
  updateUpload: (fileId: string, updates: Partial<FileUploadProgress>) => void;
  removeUpload: (fileId: string) => void;
  clearUploads: () => void;

  setLoading: (loading: boolean) => void;
  setError: (error?: string) => void;

  updateSettings: (settings: Partial<FileManagerSettings>) => void;
  updateQuota: (quota: StorageQuota) => void;

  addToFavorites: (fileId: string) => void;
  removeFromFavorites: (fileId: string) => void;

  refreshFiles: () => Promise<void>;
  searchFiles: (query: string) => Promise<FileItem[]>;
  uploadFiles: (files: File[], folderId?: string) => Promise<void>;
  downloadFile: (fileId: string) => Promise<void>;
  shareFile: (fileId: string, userIds: string[], permissions: any) => Promise<void>;

  getFilesByCategory: (category: FileCategory) => FileItem[];
  getFilesByType: (type: FileType) => FileItem[];
  getRecentFiles: (limit?: number) => FileItem[];
  getSharedFiles: () => FileItem[];
  getFavoriteFiles: () => FileItem[];
  getFileSize: (fileId: string) => number;
  getTotalStorageUsed: () => number;

  // Folder operations
  createFolder: (name: string, parentId?: string) => Promise<void>;
  refreshFolders: () => Promise<void>;
  fetchStats: () => Promise<void>;
}

const defaultSettings: FileManagerSettings = {
  defaultView: 'grid',
  itemsPerPage: 20,
  autoGenerateThumbnails: true,
  allowedFileTypes: [
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
    'jpg', 'jpeg', 'png', 'gif', 'svg', 'webp',
    'mp4', 'mov', 'avi', 'mkv',
    'mp3', 'wav', 'flac',
    'zip', 'rar', '7z',
    'txt', 'md', 'csv', 'json'
  ],
  maxFileSize: 100 * 1024 * 1024, // 100MB
  compressionEnabled: true,
  versioningEnabled: true,
  retentionPeriod: 365,
  watermarkEnabled: false,
  virusScanEnabled: true,
};

const defaultQuota: StorageQuota = {
  used: 0,
  limit: 10 * 1024 * 1024 * 1024, // 10GB
  percentage: 0,
  breakdown: [],
};

// Helper function to determine file type
const getFileType = (file: File): FileType => {
  const mimeType = file.type;
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  if (mimeType.includes('pdf')) return 'pdf';
  if (mimeType.includes('document') || mimeType.includes('word')) return 'document';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'spreadsheet';
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return 'presentation';
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('7z')) return 'archive';
  return 'other';
};

// API helper for file manager
const fileManagerApi = {
  async getFiles(params?: { parentId?: string; category?: string; type?: string; search?: string }) {
    const response = await apiClient.get('/file-manager/files', { params });
    return response.data;
  },

  async createFile(fileData: any) {
    const response = await apiClient.post('/file-manager/files', fileData);
    return response.data;
  },

  async updateFile(id: string, updates: any) {
    const response = await apiClient.put(`/file-manager/files/${id}`, updates);
    return response.data;
  },

  async deleteFile(id: string) {
    const response = await apiClient.delete(`/file-manager/files/${id}`);
    return response.data;
  },

  async recordDownload(id: string) {
    const response = await apiClient.post(`/file-manager/files/${id}/download`);
    return response.data;
  },

  async shareFile(id: string, shareData: any) {
    const response = await apiClient.post(`/file-manager/files/${id}/share`, shareData);
    return response.data;
  },

  async getFolders(parentId?: string) {
    const response = await apiClient.get('/file-manager/folders', { params: { parentId } });
    return response.data;
  },

  async createFolder(folderData: any) {
    const response = await apiClient.post('/file-manager/folders', folderData);
    return response.data;
  },

  async updateFolder(id: string, updates: any) {
    const response = await apiClient.put(`/file-manager/folders/${id}`, updates);
    return response.data;
  },

  async deleteFolder(id: string, recursive?: boolean) {
    const response = await apiClient.delete(`/file-manager/folders/${id}`, { params: { recursive } });
    return response.data;
  },

  async getStats() {
    const response = await apiClient.get('/file-manager/stats');
    return response.data;
  },

  async getRecentFiles(limit?: number) {
    const response = await apiClient.get('/file-manager/recent', { params: { limit } });
    return response.data;
  },

  async getSharedFiles() {
    const response = await apiClient.get('/file-manager/shared');
    return response.data;
  }
};

export const useFileManagerStore = create<FileManagerState & FileManagerActions>()(
  persist(
    (set, get) => ({
      files: [],
      folders: [],
      uploads: [],
      selectedFiles: [],
      currentFolder: undefined,
      searchFilters: {},
      view: 'grid',
      sortBy: 'date',
      sortOrder: 'desc',
      isLoading: false,
      error: undefined,
      settings: defaultSettings,
      quota: defaultQuota,
      recentFiles: [],
      sharedFiles: [],
      favoriteFiles: [],

      setFiles: (files) => set({ files }),

      addFile: (file) => set((state) => ({
        files: [...state.files, file],
        recentFiles: [file.id, ...state.recentFiles.slice(0, 9)]
      })),

      updateFile: (id, updates) => set((state) => ({
        files: state.files.map(file =>
          file.id === id ? { ...file, ...updates } : file
        )
      })),

      deleteFile: (id) => {
        const { files } = get();
        const fileToDelete = files.find(f => f.id === id);

        set((state) => ({
          files: state.files.filter(file => file.id !== id),
          selectedFiles: state.selectedFiles.filter(fileId => fileId !== id),
          favoriteFiles: state.favoriteFiles.filter(fileId => fileId !== id)
        }));

        // Track file deletion in history
        if (fileToDelete) {
          trackFile(id, fileToDelete.name, 'deleted', {
            metadata: {
              fileType: fileToDelete.type,
              fileSize: fileToDelete.size,
              category: fileToDelete.category
            }
          });
        }
      },

      deleteFiles: (ids) => set((state) => ({
        files: state.files.filter(file => !ids.includes(file.id)),
        selectedFiles: state.selectedFiles.filter(fileId => !ids.includes(fileId)),
        favoriteFiles: state.favoriteFiles.filter(fileId => !ids.includes(fileId))
      })),

      renameFile: async (id, newName) => {
        const { files, updateFile } = get();
        const file = files.find(f => f.id === id);

        if (!file) {
          throw new Error('File not found');
        }

        const oldName = file.name;

        try {
          // Update via backend API (MongoDB)
          await fileManagerApi.updateFile(id, { name: newName });

          // Update local state
          updateFile(id, {
            name: newName,
            updatedAt: new Date()
          });

          // Track file rename in history
          trackFile(id, newName, 'renamed', {
            changes: [{ field: 'name', oldValue: oldName, newValue: newName }],
            metadata: { oldName, newName, fileType: file.type }
          });
        } catch (error) {
          console.error('Rename failed:', error);
          throw new Error(`Failed to rename file: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
      },

      setFolders: (folders) => set({ folders }),

      addFolder: (folder) => set((state) => ({
        folders: [...state.folders, folder]
      })),

      updateFolder: (id, updates) => set((state) => ({
        folders: state.folders.map(folder =>
          folder.id === id ? { ...folder, ...updates } : folder
        )
      })),

      deleteFolder: (id) => set((state) => ({
        folders: state.folders.filter(folder => folder.id !== id),
        currentFolder: state.currentFolder === id ? undefined : state.currentFolder
      })),

      setSelectedFiles: (fileIds) => set({ selectedFiles: fileIds }),

      toggleFileSelection: (fileId) => set((state) => ({
        selectedFiles: state.selectedFiles.includes(fileId)
          ? state.selectedFiles.filter(id => id !== fileId)
          : [...state.selectedFiles, fileId]
      })),

      selectAllFiles: () => set((state) => ({
        selectedFiles: state.files.map(file => file.id)
      })),

      clearSelection: () => set({ selectedFiles: [] }),

      setCurrentFolder: (folderId) => set({ currentFolder: folderId }),

      navigateToFolder: (folderId) => set({
        currentFolder: folderId,
        selectedFiles: []
      }),

      setSearchFilters: (filters) => set((state) => ({
        searchFilters: { ...state.searchFilters, ...filters }
      })),

      clearFilters: () => set({ searchFilters: {} }),

      setView: (view) => set({ view }),
      setSortBy: (sortBy) => set({ sortBy }),
      setSortOrder: (sortOrder) => set({ sortOrder }),

      addUpload: (upload) => set((state) => ({
        uploads: [...state.uploads, upload]
      })),

      updateUpload: (fileId, updates) => set((state) => ({
        uploads: state.uploads.map(upload =>
          upload.fileId === fileId ? { ...upload, ...updates } : upload
        )
      })),

      removeUpload: (fileId) => set((state) => ({
        uploads: state.uploads.filter(upload => upload.fileId !== fileId)
      })),

      clearUploads: () => set({ uploads: [] }),

      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      updateSettings: (settings) => set((state) => ({
        settings: { ...state.settings, ...settings }
      })),

      updateQuota: (quota) => set({ quota }),

      addToFavorites: (fileId) => set((state) => ({
        favoriteFiles: [...state.favoriteFiles, fileId]
      })),

      removeFromFavorites: (fileId) => set((state) => ({
        favoriteFiles: state.favoriteFiles.filter(id => id !== fileId)
      })),

      refreshFiles: async () => {
        set({ isLoading: true, error: undefined });
        try {
          const { currentFolder, searchFilters } = get();

          // Fetch from backend API (MongoDB)
          const response = await fileManagerApi.getFiles({
            parentId: currentFolder,
            category: searchFilters.category?.[0],
            type: searchFilters.type?.[0],
            search: searchFilters.query
          });

          if (response.success && response.data?.files) {
            const transformedFiles = response.data.files.map((file: any) => ({
              ...file,
              uploadedAt: new Date(file.uploadedAt || file.createdAt),
              updatedAt: new Date(file.updatedAt),
              lastAccessed: file.lastAccessed ? new Date(file.lastAccessed) : undefined,
              sharedWith: file.sharedWith || []
            }));

            set({ files: transformedFiles });
          }
        } catch (error) {
          console.error('Failed to refresh files:', error);
          set({ error: `Failed to refresh files: ${error instanceof Error ? error.message : 'Unknown error'}` });
        } finally {
          set({ isLoading: false });
        }
      },

      refreshFolders: async () => {
        try {
          const { currentFolder } = get();
          const response = await fileManagerApi.getFolders(currentFolder);

          if (response.success && response.data) {
            set({ folders: response.data });
          }
        } catch (error) {
          console.error('Failed to refresh folders:', error);
        }
      },

      fetchStats: async () => {
        try {
          const response = await fileManagerApi.getStats();
          if (response.success && response.data) {
            const { overview, byCategory } = response.data;
            set({
              quota: {
                used: overview.totalSize || 0,
                limit: 10 * 1024 * 1024 * 1024, // 10GB
                percentage: ((overview.totalSize || 0) / (10 * 1024 * 1024 * 1024)) * 100,
                breakdown: byCategory.map((cat: any) => ({
                  category: cat._id,
                  size: cat.size
                }))
              }
            });
          }
        } catch (error) {
          console.error('Failed to fetch stats:', error);
        }
      },

      searchFiles: async (query) => {
        try {
          const response = await fileManagerApi.getFiles({ search: query });
          if (response.success && response.data?.files) {
            return response.data.files;
          }
          return [];
        } catch (error) {
          console.error('Search failed:', error);
          // Fallback to local search
          const { files } = get();
          return files.filter(file =>
            file.name.toLowerCase().includes(query.toLowerCase()) ||
            file.description?.toLowerCase().includes(query.toLowerCase()) ||
            file.tags.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
          );
        }
      },

      createFolder: async (name, parentId) => {
        try {
          const response = await fileManagerApi.createFolder({
            name,
            parentId: parentId || get().currentFolder
          });

          if (response.success && response.data) {
            const { addFolder } = get();
            addFolder(response.data);
          }
        } catch (error) {
          console.error('Failed to create folder:', error);
          throw error;
        }
      },

      uploadFiles: async (files, folderId) => {
        const { currentFolder, updateQuota, getTotalStorageUsed, quota } = get();
        set({ isLoading: true, error: undefined });

        try {
          for (const file of files) {
            const fileId = `upload_${Date.now()}_${Math.random().toString(36).substring(7)}`;

            try {
              // Check storage quota before upload
              const totalSize = getTotalStorageUsed() + file.size;
              if (totalSize > quota.limit) {
                throw new Error('Storage quota exceeded. Please upgrade your plan or delete some files.');
              }

              // Add upload progress
              const { addUpload, updateUpload, removeUpload } = get();
              addUpload({
                fileId,
                fileName: file.name,
                progress: 0,
                status: 'uploading'
              });

              // Generate file path
              const fileExt = file.name.split('.').pop();
              const userId = useCustomAuthStore.getState().user?.id || 'anonymous';
              const timestamp = Date.now();
              const random = Math.random().toString(36).substring(7);

              // Upload to R2 via backend API
              updateUpload(fileId, { progress: 10, status: 'uploading' });

              const uploadedFile = await fileStorage.uploadFile({
                file,
                folder: `file-manager/${userId}`,
                onProgress: (progress) => {
                  updateUpload(fileId, { progress: Math.floor(progress * 0.7), status: 'uploading' });
                }
              });

              // Update progress
              updateUpload(fileId, { progress: 75, status: 'processing' });

              // Thumbnail URL (for now, same as file URL for images)
              const thumbnailUrl = file.type.startsWith('image/') ? uploadedFile.url : undefined;

              updateUpload(fileId, { progress: 90, status: 'processing' });

              // Create file metadata in MongoDB via backend API
              const fileData = {
                name: file.name,
                originalName: file.name,
                type: getFileType(file),
                category: get().searchFilters.category?.[0] || 'uncategorized',
                size: file.size,
                mimeType: file.type,
                url: uploadedFile.url,
                thumbnailUrl,
                r2Key: uploadedFile.key,
                parentId: folderId || currentFolder,
                tags: [],
                description: '',
                metadata: {
                  originalName: file.name,
                }
              };

              const response = await fileManagerApi.createFile(fileData);

              if (!response.success) {
                // Rollback: Delete the uploaded file from R2 storage
                await fileStorage.deleteFile(uploadedFile.key);
                throw new Error(response.error || 'Failed to save file metadata');
              }

              // Add to local store
              const newFile: FileItem = {
                ...response.data,
                uploadedAt: new Date(response.data.uploadedAt || response.data.createdAt),
                updatedAt: new Date(response.data.updatedAt),
                uploadedBy: userId,
                permissions: {
                  canView: true,
                  canEdit: true,
                  canDelete: true,
                  canShare: true,
                  canDownload: true,
                  canComment: true,
                },
                sharedWith: [],
                isShared: false,
                downloadCount: 0,
              };

              const { addFile } = get();
              addFile(newFile);

              // Track file upload in history
              trackFile(newFile.id, newFile.name, 'uploaded', {
                metadata: {
                  fileType: newFile.type,
                  fileSize: newFile.size,
                  category: newFile.category,
                  mimeType: file.type
                }
              });

              // Update quota
              const newUsed = getTotalStorageUsed();
              updateQuota({
                ...quota,
                used: newUsed,
                percentage: (newUsed / quota.limit) * 100
              });

              updateUpload(fileId, { progress: 100, status: 'completed' });

              // Remove upload progress after 2 seconds
              setTimeout(() => removeUpload(fileId), 2000);

            } catch (error) {
              console.error('Upload error:', error);
              const { updateUpload } = get();
              updateUpload(fileId, {
                status: 'error',
                error: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
              });
            }
          }
        } catch (error) {
          console.error('Upload batch error:', error);
          set({ error: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
        } finally {
          set({ isLoading: false });
        }
      },

      downloadFile: async (fileId) => {
        try {
          const { files, updateFile } = get();
          const file = files.find(f => f.id === fileId);

          if (!file) {
            throw new Error('File not found');
          }

          // Record download via backend API (MongoDB)
          try {
            await fileManagerApi.recordDownload(fileId);
          } catch (error) {
            console.error('Failed to record download:', error);
          }

          // Update local state
          updateFile(fileId, {
            downloadCount: (file.downloadCount || 0) + 1,
            lastAccessed: new Date()
          });

          // Track file download in history
          trackFile(fileId, file.name, 'downloaded', {
            metadata: {
              fileType: file.type,
              fileSize: file.size,
              downloadCount: (file.downloadCount || 0) + 1
            }
          });

          // Trigger download
          const link = document.createElement('a');
          link.href = file.url;
          link.download = file.name;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

        } catch (error) {
          console.error('Download error:', error);
          set({ error: `Download failed: ${error instanceof Error ? error.message : 'Unknown error'}` });
        }
      },

      shareFile: async (fileId, userIds, permissions) => {
        try {
          for (const userId of userIds) {
            await fileManagerApi.shareFile(fileId, {
              userId,
              permission: permissions.permission || 'view'
            });
          }

          // Update local state
          const { updateFile, files } = get();
          const file = files.find(f => f.id === fileId);
          if (file) {
            updateFile(fileId, {
              isShared: true,
              sharedWith: [
                ...(file.sharedWith || []),
                ...userIds.map(uid => ({
                  userId: uid,
                  permission: permissions.permission || 'view',
                  sharedAt: new Date()
                }))
              ]
            });
          }
        } catch (error) {
          console.error('Share failed:', error);
          throw error;
        }
      },

      getFilesByCategory: (category) => {
        const { files } = get();
        return files.filter(file => file.category === category);
      },

      getFilesByType: (type) => {
        const { files } = get();
        return files.filter(file => file.type === type);
      },

      getRecentFiles: (limit = 10) => {
        const { files } = get();
        return files
          .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
          .slice(0, limit);
      },

      getSharedFiles: () => {
        const { files } = get();
        return files.filter(file => file.isShared);
      },

      getFavoriteFiles: () => {
        const { files, favoriteFiles } = get();
        return files.filter(file => favoriteFiles.includes(file.id));
      },

      getFileSize: (fileId) => {
        const { files } = get();
        const file = files.find(f => f.id === fileId);
        return file?.size || 0;
      },

      getTotalStorageUsed: () => {
        const { files } = get();
        return files.reduce((total, file) => total + file.size, 0);
      },
    }),
    {
      name: 'file-manager-storage',
      partialize: (state) => ({
        settings: state.settings,
        view: state.view,
        sortBy: state.sortBy,
        sortOrder: state.sortOrder,
        favoriteFiles: state.favoriteFiles,
      }),
    }
  )
);
