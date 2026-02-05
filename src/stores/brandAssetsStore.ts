import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BrandAsset,
  BrandGuidelines,
  BrandAssetCollection,
  BrandAssetFilters,
  BrandAssetSettings,
  BrandAssetAnalytics,
  BrandAssetState,
  BrandAssetType,
  AssetUsageContext,
  AssetUsageHistory,
  DEFAULT_COMPLIANCE_RULES,
  ComplianceRule
} from '../types/brandAssets';
// MIGRATED: Now using R2 storage service instead of Supabase
import { fileStorage } from '../services/fileStorageService';
// Backend API service for server persistence
import brandAssetService from '../services/brandAssetService';

interface BrandAssetActions {
  // Asset management
  setAssets: (assets: BrandAsset[]) => void;
  addAsset: (asset: Omit<BrandAsset, 'id' | 'uploadedAt' | 'updatedAt' | 'usageHistory' | 'totalDownloads'>) => void;
  updateAsset: (id: string, updates: Partial<BrandAsset>) => void;
  deleteAsset: (id: string) => void;
  deleteAssets: (ids: string[]) => void;
  approveAsset: (id: string) => void;
  rejectAsset: (id: string, reason: string) => void;
  
  // Version control
  createAssetVersion: (originalId: string, newAsset: Omit<BrandAsset, 'id' | 'uploadedAt' | 'updatedAt' | 'usageHistory' | 'totalDownloads' | 'parentAssetId' | 'versionNumber'>) => void;
  setAsPrimary: (id: string) => void;
  revertToVersion: (versionId: string) => void;
  
  // Guidelines management
  setGuidelines: (guidelines: BrandGuidelines[]) => void;
  addGuideline: (guideline: Omit<BrandGuidelines, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateGuideline: (id: string, updates: Partial<BrandGuidelines>) => void;
  deleteGuideline: (id: string) => void;
  
  // Collections management
  setCollections: (collections: BrandAssetCollection[]) => void;
  addCollection: (collection: Omit<BrandAssetCollection, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateCollection: (id: string, updates: Partial<BrandAssetCollection>) => void;
  deleteCollection: (id: string) => void;
  addAssetToCollection: (collectionId: string, assetId: string) => void;
  removeAssetFromCollection: (collectionId: string, assetId: string) => void;
  
  // Selection and filtering
  setSelectedAssets: (assetIds: string[]) => void;
  toggleAssetSelection: (assetId: string) => void;
  selectAllAssets: () => void;
  clearSelection: () => void;
  
  setFilters: (filters: Partial<BrandAssetFilters>) => void;
  clearFilters: () => void;
  
  setActiveClient: (clientId?: string) => void;
  setActiveCollection: (collectionId?: string) => void;
  
  // View controls
  setView: (view: 'grid' | 'list' | 'guidelines') => void;
  setSortBy: (sortBy: 'name' | 'date' | 'usage' | 'type' | 'size') => void;
  setSortOrder: (sortOrder: 'asc' | 'desc') => void;
  
  // Usage tracking
  trackAssetUsage: (assetId: string, context: AssetUsageContext, usedBy: string, usedIn: string) => void;
  incrementDownloadCount: (assetId: string) => void;
  
  // Settings
  updateSettings: (settings: Partial<BrandAssetSettings>) => void;
  
  // State management
  setLoading: (loading: boolean) => void;
  setError: (error?: string) => void;
  
  // Analytics and insights
  refreshAnalytics: () => void;
  getAssetsByType: (type: BrandAssetType) => BrandAsset[];
  getAssetsByClient: (clientId: string) => BrandAsset[];
  getMostUsedAssets: (limit?: number) => BrandAsset[];
  getRecentAssets: (limit?: number) => BrandAsset[];
  getAssetVersions: (parentId: string) => BrandAsset[];
  
  // Compliance
  checkCompliance: (asset: BrandAsset) => { isCompliant: boolean; issues: string[] };
  validateAssetNaming: (name: string) => boolean;
  getComplianceRate: () => number;
  
  // Search and discovery
  searchAssets: (query: string) => BrandAsset[];
  getFilteredAssets: () => BrandAsset[];
  getSuggestedTags: () => string[];
  
  // Bulk operations
  bulkApprove: (assetIds: string[]) => void;
  bulkReject: (assetIds: string[], reason: string) => void;
  bulkMove: (assetIds: string[], collectionId: string) => void;
  bulkTag: (assetIds: string[], tags: string[]) => void;
  
  // Export and sharing
  exportAssets: (assetIds: string[], format: 'zip' | 'pdf') => Promise<void>;
  generateShareLink: (assetIds: string[], expiresIn?: number) => string;

  // Missing functions referenced in components
  downloadAsset: (assetId: string) => Promise<void>;
  toggleAssetApproval: (assetId: string) => void;
  setSorting: (sortBy: 'name' | 'date' | 'usage' | 'type' | 'size', sortOrder: 'asc' | 'desc') => void;

  // Supabase integration functions
  initializeSupabase: (url: string, anonKey: string, bucketName?: string) => Promise<void>;
  uploadFileToSupabase: (file: File, assetData: Omit<BrandAsset, 'id' | 'uploadedAt' | 'updatedAt' | 'usageHistory' | 'totalDownloads' | 'url' | 'thumbnailUrl'>) => Promise<BrandAsset | null>;
  getSupabaseStatus: () => { initialized: boolean; error?: string };

  // ============================================
  // API SYNC FUNCTIONS (Server Persistence)
  // ============================================

  // Fetch data from backend
  fetchAssets: (params?: { clientId?: string; type?: BrandAssetType; search?: string }) => Promise<void>;
  fetchGuidelines: (clientId?: string) => Promise<void>;
  fetchCollections: (clientId?: string) => Promise<void>;
  fetchAnalytics: (params?: { clientId?: string; timeRange?: '7d' | '30d' | '90d' | '1y' }) => Promise<void>;

  // Create/Update/Delete with API sync
  createAssetWithSync: (asset: Partial<BrandAsset>) => Promise<BrandAsset | null>;
  updateAssetWithSync: (id: string, updates: Partial<BrandAsset>) => Promise<void>;
  deleteAssetWithSync: (id: string) => Promise<void>;

  createGuidelinesWithSync: (guidelines: Partial<BrandGuidelines>) => Promise<BrandGuidelines | null>;
  updateGuidelinesWithSync: (id: string, updates: Partial<BrandGuidelines>) => Promise<void>;
  deleteGuidelinesWithSync: (id: string) => Promise<void>;

  createCollectionWithSync: (collection: Partial<BrandAssetCollection>) => Promise<BrandAssetCollection | null>;
  updateCollectionWithSync: (id: string, updates: Partial<BrandAssetCollection>) => Promise<void>;
  deleteCollectionWithSync: (id: string) => Promise<void>;

  // Bulk operations with sync
  bulkApproveWithSync: (assetIds: string[]) => Promise<void>;
  bulkRejectWithSync: (assetIds: string[], reason?: string) => Promise<void>;
  bulkDeleteWithSync: (assetIds: string[]) => Promise<void>;
  bulkTagWithSync: (assetIds: string[], tags: string[]) => Promise<void>;

  // Share link operations
  createShareLinkWithSync: (assetIds: string[], options?: { password?: string; maxAccess?: number; expiresIn?: number }) => Promise<string | null>;
}

const defaultSettings: BrandAssetSettings = {
  autoApproval: false,
  requireGuidelines: true,
  enforceNaming: false,
  namingTemplate: '{client}_{type}_{variant}_v{version}',
  allowedFormats: [
    // Image formats
    'png', 'jpg', 'jpeg', 'webp', 'avif', 'svg', 'gif', 'tiff', 'bmp', 'ico',
    // Vector & Design formats
    'pdf', 'eps', 'ai', 'psd', 'sketch', 'figma', 'xd', 'indd', 'idml',
    // Video formats
    'mp4', 'mov', 'webm', 'avi', 'mkv',
    // Font formats
    'otf', 'ttf', 'woff', 'woff2', 'eot',
    // Archive formats
    'zip', 'rar', '7z', 'tar',
    // Document formats
    'docx', 'xlsx', 'pptx', 'txt', 'json', 'xml', 'csv',
    // CAD formats
    'dwg', 'dxf'
  ],
  maxFileSize: 100 * 1024 * 1024, // 100MB
  enableVersioning: true,
  enableUsageTracking: true,
  enableExpirationReminders: true,
  defaultTags: ['brand', 'approved'],
  compressionSettings: {
    enabled: true,
    quality: 85,
    maxWidth: 2000,
    maxHeight: 2000,
    enableWebP: true,
    enableAVIF: false, // Experimental
  },
};

const defaultAnalytics: BrandAssetAnalytics = {
  totalAssets: 0,
  assetsByType: {
    logo: 0,
    icon: 0,
    'color-palette': 0,
    font: 0,
    template: 0,
    image: 0,
    video: 0,
    document: 0,
    guideline: 0,
  },
  assetsByClient: {},
  mostUsedAssets: [],
  recentUploads: [],
  storageUsed: 0,
  complianceRate: 100,
  averageUsagePerAsset: 0,
  topPerformingFormats: [],
};

const generateId = () => `brand_asset_${Date.now()}_${Math.random().toString(36).substring(7)}`;

export const useBrandAssetsStore = create<BrandAssetState & BrandAssetActions>()(
  persist(
    (set, get) => ({
      // Initial state
      assets: [],
      guidelines: [],
      collections: [],
      filters: {},
      selectedAssets: [],
      activeClient: undefined,
      activeCollection: undefined,
      view: 'grid',
      sortBy: 'date',
      sortOrder: 'desc',
      isLoading: false,
      error: undefined,
      settings: defaultSettings,
      analytics: defaultAnalytics,

      // Supabase state
      supabase: {
        initialized: false,
        url: undefined,
        bucketName: undefined,
        error: undefined,
      },

      // Asset management
      setAssets: (assets) => set({ assets }),

      addAsset: (assetData) => {
        const { settings } = get();
        const newAsset: BrandAsset = {
          ...assetData,
          id: generateId(),
          uploadedAt: new Date(),
          updatedAt: new Date(),
          usageHistory: [],
          totalDownloads: 0,
          isApproved: settings.autoApproval,
          guidelinesCompliant: true, // Will be validated
        };

        // Validate compliance
        const { checkCompliance } = get();
        const complianceCheck = checkCompliance(newAsset);
        newAsset.guidelinesCompliant = complianceCheck.isCompliant;
        newAsset.complianceNotes = complianceCheck.issues;

        set((state) => ({
          assets: [newAsset, ...state.assets],
          error: undefined,
        }));

        // Refresh analytics
        get().refreshAnalytics();
      },

      updateAsset: (id, updates) => {
        set((state) => ({
          assets: state.assets.map((asset) =>
            asset.id === id
              ? {
                  ...asset,
                  ...updates,
                  updatedAt: new Date(),
                }
              : asset
          ),
        }));
        get().refreshAnalytics();
      },

      deleteAsset: (id) => {
        set((state) => ({
          assets: state.assets.filter((asset) => asset.id !== id),
          selectedAssets: state.selectedAssets.filter((assetId) => assetId !== id),
        }));
        get().refreshAnalytics();
      },

      deleteAssets: (ids) => {
        set((state) => ({
          assets: state.assets.filter((asset) => !ids.includes(asset.id)),
          selectedAssets: state.selectedAssets.filter((assetId) => !ids.includes(assetId)),
        }));
        get().refreshAnalytics();
      },

      approveAsset: (id) => {
        get().updateAsset(id, { isApproved: true });
      },

      rejectAsset: (id, reason) => {
        get().updateAsset(id, { 
          isApproved: false,
          complianceNotes: [reason],
        });
      },

      // Version control
      createAssetVersion: (originalId, newAssetData) => {
        const { assets } = get();
        const originalAsset = assets.find((a) => a.id === originalId);
        if (!originalAsset) return;

        const maxVersion = Math.max(
          originalAsset.versionNumber,
          ...assets
            .filter((a) => a.parentAssetId === originalId)
            .map((a) => a.versionNumber)
        );

        const newAsset: BrandAsset = {
          ...newAssetData,
          id: generateId(),
          parentAssetId: originalId,
          versionNumber: maxVersion + 1,
          uploadedAt: new Date(),
          updatedAt: new Date(),
          usageHistory: [],
          totalDownloads: 0,
          isApproved: get().settings.autoApproval,
          guidelinesCompliant: true,
        };

        set((state) => ({
          assets: [newAsset, ...state.assets],
        }));
      },

      setAsPrimary: (id) => {
        const { assets } = get();
        const asset = assets.find((a) => a.id === id);
        if (!asset) return;

        // Find all assets of the same type and client
        const relatedAssets = assets.filter(
          (a) => a.type === asset.type && a.clientId === asset.clientId
        );

        set((state) => ({
          assets: state.assets.map((a) => {
            if (relatedAssets.find((ra) => ra.id === a.id)) {
              return { ...a, isPrimary: a.id === id };
            }
            return a;
          }),
        }));
      },

      revertToVersion: (versionId) => {
        const { assets } = get();
        const versionAsset = assets.find((a) => a.id === versionId);
        if (!versionAsset) return;

        // Find the original asset (if this is a version)
        const originalId = versionAsset.parentAssetId || versionId;
        const originalAsset = assets.find((a) => a.id === originalId);
        if (!originalAsset) return;

        // Create a new version based on the selected version
        const newVersionData = {
          ...versionAsset,
          name: originalAsset.name,
          clientId: originalAsset.clientId,
        };

        // Remove id and version-specific fields to create a new version
        const { id, uploadedAt, updatedAt, usageHistory, totalDownloads, parentAssetId, versionNumber, ...cleanData } = newVersionData;

        get().createAssetVersion(originalId, cleanData);
      },

      // Guidelines management
      setGuidelines: (guidelines) => set({ guidelines }),

      addGuideline: (guidelineData) => {
        const newGuideline: BrandGuidelines = {
          ...guidelineData,
          id: generateId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        set((state) => ({
          guidelines: [newGuideline, ...state.guidelines],
        }));
      },

      updateGuideline: (id, updates) => {
        set((state) => ({
          guidelines: state.guidelines.map((guideline) =>
            guideline.id === id
              ? { ...guideline, ...updates, updatedAt: new Date() }
              : guideline
          ),
        }));
      },

      deleteGuideline: (id) => {
        set((state) => ({
          guidelines: state.guidelines.filter((guideline) => guideline.id !== id),
        }));
      },

      // Collections management
      setCollections: (collections) => set({ collections }),

      addCollection: (collectionData) => {
        const newCollection: BrandAssetCollection = {
          ...collectionData,
          id: generateId(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        set((state) => ({
          collections: [newCollection, ...state.collections],
        }));
      },

      updateCollection: (id, updates) => {
        set((state) => ({
          collections: state.collections.map((collection) =>
            collection.id === id
              ? { ...collection, ...updates, updatedAt: new Date() }
              : collection
          ),
        }));
      },

      deleteCollection: (id) => {
        set((state) => ({
          collections: state.collections.filter((collection) => collection.id !== id),
        }));
      },

      addAssetToCollection: (collectionId, assetId) => {
        const { collections } = get();
        const collection = collections.find((c) => c.id === collectionId);
        if (collection && !collection.assetIds.includes(assetId)) {
          get().updateCollection(collectionId, {
            assetIds: [...collection.assetIds, assetId],
          });
        }
      },

      removeAssetFromCollection: (collectionId, assetId) => {
        const { collections } = get();
        const collection = collections.find((c) => c.id === collectionId);
        if (collection) {
          get().updateCollection(collectionId, {
            assetIds: collection.assetIds.filter((id) => id !== assetId),
          });
        }
      },

      // Selection and filtering
      setSelectedAssets: (assetIds) => set({ selectedAssets: assetIds }),

      toggleAssetSelection: (assetId) => {
        set((state) => ({
          selectedAssets: state.selectedAssets.includes(assetId)
            ? state.selectedAssets.filter((id) => id !== assetId)
            : [...state.selectedAssets, assetId],
        }));
      },

      selectAllAssets: () => {
        const filteredAssets = get().getFilteredAssets();
        set({ selectedAssets: filteredAssets.map((asset) => asset.id) });
      },

      clearSelection: () => set({ selectedAssets: [] }),

      setFilters: (filters) => {
        set((state) => ({
          filters: { ...state.filters, ...filters },
        }));
      },

      clearFilters: () => set({ filters: {} }),

      setActiveClient: (clientId) => set({ activeClient: clientId }),
      setActiveCollection: (collectionId) => set({ activeCollection: collectionId }),

      // View controls
      setView: (view) => set({ view }),
      setSortBy: (sortBy) => set({ sortBy }),
      setSortOrder: (sortOrder) => set({ sortOrder }),

      // Usage tracking
      trackAssetUsage: (assetId, context, usedBy, usedIn) => {
        const { assets } = get();
        const asset = assets.find((a) => a.id === assetId);
        if (!asset) return;

        const usageRecord: AssetUsageHistory = {
          id: generateId(),
          assetId,
          usedBy,
          usedIn,
          context,
          usedAt: new Date(),
          downloadCount: 1,
        };

        get().updateAsset(assetId, {
          usageHistory: [...asset.usageHistory, usageRecord],
          totalDownloads: asset.totalDownloads + 1,
          lastUsed: new Date(),
        });
      },

      incrementDownloadCount: (assetId) => {
        const { assets } = get();
        const asset = assets.find((a) => a.id === assetId);
        if (asset) {
          get().updateAsset(assetId, {
            totalDownloads: asset.totalDownloads + 1,
            lastUsed: new Date(),
          });
        }
      },

      // Settings
      updateSettings: (settings) => {
        set((state) => ({
          settings: { ...state.settings, ...settings },
        }));
      },

      // State management
      setLoading: (isLoading) => set({ isLoading }),
      setError: (error) => set({ error }),

      // Analytics and insights
      refreshAnalytics: () => {
        const { assets } = get();
        
        const analytics: BrandAssetAnalytics = {
          totalAssets: assets.length,
          assetsByType: assets.reduce((acc, asset) => {
            acc[asset.type] = (acc[asset.type] || 0) + 1;
            return acc;
          }, {} as Record<any, number>),
          assetsByClient: assets.reduce((acc, asset) => {
            acc[asset.clientId] = (acc[asset.clientId] || 0) + 1;
            return acc;
          }, {} as Record<string, number>),
          mostUsedAssets: assets
            .sort((a, b) => b.totalDownloads - a.totalDownloads)
            .slice(0, 10)
            .map((asset) => ({
              asset,
              usageCount: asset.totalDownloads,
            })),
          recentUploads: assets
            .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
            .slice(0, 10),
          storageUsed: assets.reduce((total, asset) => total + asset.fileSize, 0),
          complianceRate: assets.length > 0 
            ? (assets.filter((asset) => asset.guidelinesCompliant).length / assets.length) * 100 
            : 100,
          averageUsagePerAsset: assets.length > 0 
            ? assets.reduce((total, asset) => total + asset.totalDownloads, 0) / assets.length 
            : 0,
          topPerformingFormats: Object.entries(
            assets.reduce((acc, asset) => {
              if (!acc[asset.format]) {
                acc[asset.format] = { count: 0, downloads: 0 };
              }
              acc[asset.format].count++;
              acc[asset.format].downloads += asset.totalDownloads;
              return acc;
            }, {} as Record<string, { count: number; downloads: number }>)
          ).map(([format, data]) => ({
            format: format as any,
            count: data.count,
            averageDownloads: data.downloads / data.count,
          })),
        };

        set({ analytics });
      },

      getAssetsByType: (type) => {
        const { assets } = get();
        return assets.filter((asset) => asset.type === type);
      },

      getAssetsByClient: (clientId) => {
        const { assets } = get();
        return assets.filter((asset) => asset.clientId === clientId);
      },

      getMostUsedAssets: (limit = 10) => {
        const { assets } = get();
        return assets
          .sort((a, b) => b.totalDownloads - a.totalDownloads)
          .slice(0, limit);
      },

      getRecentAssets: (limit = 10) => {
        const { assets } = get();
        return assets
          .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())
          .slice(0, limit);
      },

      getAssetVersions: (parentId) => {
        const { assets } = get();
        return assets
          .filter((asset) => asset.parentAssetId === parentId || asset.id === parentId)
          .sort((a, b) => b.versionNumber - a.versionNumber);
      },

      // Compliance
      checkCompliance: (asset) => {
        const issues: string[] = [];
        let isCompliant = true;

        DEFAULT_COMPLIANCE_RULES.forEach((rule) => {
          switch (rule.type) {
            case 'file-format':
              if (rule.rule.type === asset.type && rule.rule.requiredFormats) {
                if (!rule.rule.requiredFormats.includes(asset.format)) {
                  issues.push(`${rule.name}: Expected formats ${rule.rule.requiredFormats.join(', ')}, got ${asset.format}`);
                  if (rule.severity === 'error') isCompliant = false;
                }
              }
              break;
            case 'dimensions':
              if (rule.rule.type === asset.type && asset.dimensions) {
                if (asset.dimensions.width < rule.rule.minWidth || asset.dimensions.height < rule.rule.minHeight) {
                  issues.push(`${rule.name}: Minimum ${rule.rule.minWidth}x${rule.rule.minHeight}px required`);
                  if (rule.severity === 'error') isCompliant = false;
                }
              }
              break;
            case 'naming':
              if (!rule.rule.pattern.test(asset.name)) {
                issues.push(`${rule.name}: ${rule.description}`);
                if (rule.severity === 'error') isCompliant = false;
              }
              break;
          }
        });

        return { isCompliant, issues };
      },

      validateAssetNaming: (name) => {
        const { settings } = get();
        if (!settings.enforceNaming) return true;
        
        const namingRule = DEFAULT_COMPLIANCE_RULES.find((rule) => rule.type === 'naming');
        return namingRule ? namingRule.rule.pattern.test(name) : true;
      },

      getComplianceRate: () => {
        const { analytics } = get();
        return analytics.complianceRate;
      },

      // Search and discovery
      searchAssets: (query) => {
        const { assets } = get();
        const searchTerms = query.toLowerCase().split(' ');
        
        return assets.filter((asset) =>
          searchTerms.every((term) =>
            asset.name.toLowerCase().includes(term) ||
            asset.description?.toLowerCase().includes(term) ||
            asset.tags.some((tag) => tag.toLowerCase().includes(term)) ||
            asset.type.toLowerCase().includes(term) ||
            asset.variant?.toLowerCase().includes(term)
          )
        );
      },

      getFilteredAssets: () => {
        const { assets, filters, activeClient, activeCollection, collections } = get();
        
        let filteredAssets = assets;

        // Active client filter
        if (activeClient) {
          filteredAssets = filteredAssets.filter((asset) => asset.clientId === activeClient);
        }

        // Active collection filter
        if (activeCollection) {
          const collection = collections.find((c) => c.id === activeCollection);
          if (collection) {
            filteredAssets = filteredAssets.filter((asset) => collection.assetIds.includes(asset.id));
          }
        }

        // Apply filters
        if (filters.clientId) {
          filteredAssets = filteredAssets.filter((asset) => asset.clientId === filters.clientId);
        }

        if (filters.type && filters.type.length > 0) {
          filteredAssets = filteredAssets.filter((asset) => filters.type!.includes(asset.type));
        }

        if (filters.variant && filters.variant.length > 0) {
          filteredAssets = filteredAssets.filter((asset) => 
            asset.variant && filters.variant!.includes(asset.variant)
          );
        }

        if (filters.format && filters.format.length > 0) {
          filteredAssets = filteredAssets.filter((asset) => filters.format!.includes(asset.format));
        }

        if (filters.isApproved !== undefined) {
          filteredAssets = filteredAssets.filter((asset) => asset.isApproved === filters.isApproved);
        }

        if (filters.isPrimary !== undefined) {
          filteredAssets = filteredAssets.filter((asset) => asset.isPrimary === filters.isPrimary);
        }

        if (filters.tags && filters.tags.length > 0) {
          filteredAssets = filteredAssets.filter((asset) =>
            filters.tags!.some((tag) => asset.tags.includes(tag))
          );
        }

        if (filters.searchQuery) {
          filteredAssets = get().searchAssets(filters.searchQuery);
        }

        if (filters.usageContext && filters.usageContext.length > 0) {
          filteredAssets = filteredAssets.filter((asset) =>
            asset.allowedContexts.some((context) => filters.usageContext!.includes(context))
          );
        }

        // Sort assets
        const { sortBy, sortOrder } = get();
        filteredAssets.sort((a, b) => {
          let comparison = 0;
          
          switch (sortBy) {
            case 'name':
              comparison = a.name.localeCompare(b.name);
              break;
            case 'date':
              comparison = new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
              break;
            case 'usage':
              comparison = a.totalDownloads - b.totalDownloads;
              break;
            case 'type':
              comparison = a.type.localeCompare(b.type);
              break;
            case 'size':
              comparison = a.fileSize - b.fileSize;
              break;
          }

          return sortOrder === 'asc' ? comparison : -comparison;
        });

        return filteredAssets;
      },

      getSuggestedTags: () => {
        const { assets } = get();
        const allTags = assets.flatMap((asset) => asset.tags);
        const tagCounts = allTags.reduce((acc, tag) => {
          acc[tag] = (acc[tag] || 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        return Object.entries(tagCounts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 20)
          .map(([tag]) => tag);
      },

      // Bulk operations
      bulkApprove: (assetIds) => {
        assetIds.forEach((id) => get().approveAsset(id));
      },

      bulkReject: (assetIds, reason) => {
        assetIds.forEach((id) => get().rejectAsset(id, reason));
      },

      bulkMove: (assetIds, collectionId) => {
        assetIds.forEach((assetId) => get().addAssetToCollection(collectionId, assetId));
      },

      bulkTag: (assetIds, tags) => {
        const { assets } = get();
        assetIds.forEach((id) => {
          const asset = assets.find((a) => a.id === id);
          if (asset) {
            const newTags = [...new Set([...asset.tags, ...tags])];
            get().updateAsset(id, { tags: newTags });
          }
        });
      },

      // Export and sharing
      exportAssets: async (assetIds, format) => {
        try {
          const { assets } = get();
          const selectedAssets = assets.filter(asset => assetIds.includes(asset.id));

          if (selectedAssets.length === 0) {
            throw new Error('No assets selected for export');
          }

          set({ isLoading: true, error: undefined });

          if (format === 'zip') {
            // Create ZIP file with JSZip
            if (typeof window !== 'undefined' && window.JSZip) {
              const zip = new window.JSZip();
              const folder = zip.folder('brand-assets');

              // Add assets to ZIP - fetch actual files from R2
              for (const asset of selectedAssets) {
                try {
                  // Fetch the actual file from the asset URL
                  const response = await fetch(asset.url);
                  if (response.ok) {
                    const blob = await response.blob();
                    const fileName = `${asset.name}.${asset.format}`;
                    folder?.file(fileName, blob);
                  } else {
                    console.warn(`Failed to fetch ${asset.name}: ${response.statusText}`);
                  }
                } catch (error) {
                  console.warn(`Failed to add ${asset.name} to zip:`, error);
                }
              }

              // Generate and download ZIP
              const zipBlob = await zip.generateAsync({ type: 'blob' });
              const url = URL.createObjectURL(zipBlob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `brand-assets-${Date.now()}.zip`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
            } else {
              throw new Error('JSZip library not available. Please ensure JSZip is loaded.');
            }

          } else if (format === 'pdf') {
            // Generate PDF report using jsPDF if available, otherwise create HTML
            if (typeof window !== 'undefined' && window.jspdf) {
              const { jsPDF } = window.jspdf;
              const doc = new jsPDF();

              doc.setFontSize(18);
              doc.text('Brand Asset Export Report', 20, 20);

              doc.setFontSize(10);
              doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 30);
              doc.text(`Total Assets: ${selectedAssets.length}`, 20, 36);

              let yPos = 50;
              const pageHeight = doc.internal.pageSize.height;

              selectedAssets.forEach((asset, index) => {
                if (yPos > pageHeight - 40) {
                  doc.addPage();
                  yPos = 20;
                }

                doc.setFontSize(12);
                doc.text(`${index + 1}. ${asset.name}`, 20, yPos);
                yPos += 6;

                doc.setFontSize(9);
                doc.text(`Type: ${asset.type} | Format: ${asset.format.toUpperCase()}`, 25, yPos);
                yPos += 5;
                doc.text(`Size: ${(asset.fileSize / 1024).toFixed(2)} KB`, 25, yPos);
                yPos += 5;
                doc.text(`Tags: ${asset.tags.join(', ') || 'None'}`, 25, yPos);
                yPos += 5;
                if (asset.description) {
                  doc.text(`Description: ${asset.description.substring(0, 80)}${asset.description.length > 80 ? '...' : ''}`, 25, yPos);
                  yPos += 5;
                }
                yPos += 8;
              });

              doc.save(`brand-assets-report-${Date.now()}.pdf`);
            } else {
              // Fallback: Generate downloadable HTML report
              const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <title>Brand Asset Export Report</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
    h1 { color: #6366f1; }
    .meta { color: #666; margin-bottom: 30px; }
    .asset { border: 1px solid #ddd; padding: 15px; margin: 15px 0; border-radius: 8px; }
    .asset h3 { margin: 0 0 10px 0; color: #333; }
    .asset p { margin: 5px 0; color: #666; font-size: 14px; }
    .tags { display: flex; gap: 5px; flex-wrap: wrap; margin-top: 10px; }
    .tag { background: #f0f0ff; padding: 3px 8px; border-radius: 4px; font-size: 12px; }
  </style>
</head>
<body>
  <h1>Brand Asset Export Report</h1>
  <div class="meta">
    <p>Generated: ${new Date().toLocaleString()}</p>
    <p>Total Assets: ${selectedAssets.length}</p>
  </div>
  ${selectedAssets.map((asset, index) => `
    <div class="asset">
      <h3>${index + 1}. ${asset.name}</h3>
      <p><strong>Type:</strong> ${asset.type} | <strong>Format:</strong> ${asset.format.toUpperCase()}</p>
      <p><strong>Size:</strong> ${(asset.fileSize / 1024).toFixed(2)} KB</p>
      ${asset.description ? `<p><strong>Description:</strong> ${asset.description}</p>` : ''}
      <div class="tags">${asset.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>
    </div>
  `).join('')}
</body>
</html>`;

              const blob = new Blob([htmlContent], { type: 'text/html' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `brand-assets-report-${Date.now()}.html`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
            }
          }

          set({ isLoading: false });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Export failed';
          set({ isLoading: false, error: errorMessage });
          console.error('Export error:', error);
        }
      },

      generateShareLink: (assetIds, expiresIn = 7 * 24 * 60 * 60 * 1000) => {
        try {
          // Generate a secure share ID
          const shareId = `share_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
          const expiryDate = new Date(Date.now() + expiresIn);

          // In production, this would be stored in a database
          const shareData = {
            id: shareId,
            assetIds,
            expiresAt: expiryDate,
            createdAt: new Date(),
            accessCount: 0,
            maxAccess: undefined as number | undefined,
            password: undefined as string | undefined
          };

          // Store share data in localStorage (persisted across sessions)
          const existingShares = JSON.parse(localStorage.getItem('brandAssetShares') || '{}');
          existingShares[shareId] = shareData;
          localStorage.setItem('brandAssetShares', JSON.stringify(existingShares));

          console.log('Generated share link:', shareId, 'expires:', expiryDate);

          return `${window.location.origin}/share/${shareId}`;
        } catch (error) {
          console.error('Failed to generate share link:', error);
          return '';
        }
      },

      // Missing function implementations
      downloadAsset: async (assetId) => {
        const { assets, incrementDownloadCount } = get();
        const asset = assets.find(a => a.id === assetId);

        if (!asset) {
          set({ error: 'Asset not found' });
          return;
        }

        try {
          // Trigger browser download of the asset from R2 storage
          const link = document.createElement('a');
          link.href = asset.url;
          link.download = `${asset.name}.${asset.format}`;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          // Track the download
          incrementDownloadCount(assetId);
        } catch (error) {
          console.error('Download failed:', error);
          set({ error: 'Download failed. Please try again.' });
        }
      },

      toggleAssetApproval: (assetId) => {
        const { assets } = get();
        const asset = assets.find(a => a.id === assetId);

        if (asset) {
          get().updateAsset(assetId, {
            isApproved: !asset.isApproved
          });
        }
      },

      setSorting: (sortBy, sortOrder) => {
        set({ sortBy, sortOrder });
      },

      // R2 Storage integration - replaces Supabase
      // Note: R2 is initialized automatically by backend, no client-side init needed
      initializeSupabase: async (url, anonKey, bucketName = 'brand-assets') => {
        try {
          // R2 storage is already initialized via backend API
          // This function is kept for backwards compatibility but does nothing
          set((state) => ({
            supabase: {
              initialized: true,
              url: 'R2 Backend',
              bucketName,
              error: undefined
            }
          }));

          console.log('Storage initialized: Using R2 via backend API');
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Storage initialization failed';
          set((state) => ({
            supabase: {
              initialized: false,
              url,
              bucketName,
              error: errorMessage
            }
          }));
          console.error('Storage initialization error:', error);
        }
      },

      uploadFileToSupabase: async (file, assetData) => {
        // MIGRATED: Now uploads to R2 via backend API
        try {
          set({ isLoading: true, error: undefined });

          // Validate file first
          const validation = fileStorage.validateFile(file);
          if (!validation.valid) {
            set({ isLoading: false, error: validation.error });
            return null;
          }

          // Upload to R2 via backend API
          const uploadedFile = await fileStorage.uploadFile({
            file,
            folder: 'brand-assets',
            metadata: {
              uploadedBy: assetData.uploadedBy,
              clientId: assetData.clientId,
              assetType: assetData.type,
              tags: assetData.tags.join(',')
            }
          });

          // Create the brand asset with R2 data
          const newAsset: BrandAsset = {
            ...assetData,
            id: generateId(),
            url: uploadedFile.url,
            thumbnailUrl: uploadedFile.url, // Can generate thumbnail later
            uploadedAt: new Date(),
            updatedAt: new Date(),
            usageHistory: [],
            totalDownloads: 0,
            fileSize: uploadedFile.size,
            // Store R2 key for future operations (instead of supabasePath)
            metadata: {
              ...assetData.metadata,
              r2Key: uploadedFile.key
            }
          };

          // Add to store
          get().addAsset(newAsset);

          set({ isLoading: false, error: undefined });
          return newAsset;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Upload failed';
          set({ isLoading: false, error: errorMessage });
          console.error('R2 upload error:', error);
          return null;
        }
      },

      getSupabaseStatus: () => {
        const { supabase } = get();
        return {
          initialized: supabase.initialized,
          error: supabase.error
        };
      },

      // ============================================
      // API SYNC FUNCTIONS (Server Persistence)
      // ============================================

      fetchAssets: async (params) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.getAssets(params || {});
          if (response.success) {
            set({ assets: response.data.assets, isLoading: false });
            get().refreshAnalytics();
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to fetch assets';
          set({ isLoading: false, error: errorMessage });
          console.error('Fetch assets error:', error);
        }
      },

      fetchGuidelines: async (clientId) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.getGuidelines({ clientId });
          if (response.success) {
            set({ guidelines: response.data, isLoading: false });
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to fetch guidelines';
          set({ isLoading: false, error: errorMessage });
          console.error('Fetch guidelines error:', error);
        }
      },

      fetchCollections: async (clientId) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.getCollections(clientId);
          if (response.success) {
            set({ collections: response.data, isLoading: false });
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to fetch collections';
          set({ isLoading: false, error: errorMessage });
          console.error('Fetch collections error:', error);
        }
      },

      fetchAnalytics: async (params) => {
        try {
          const response = await brandAssetService.getAnalytics(params);
          if (response.success) {
            set((state) => ({
              analytics: {
                ...state.analytics,
                totalAssets: response.data.totalAssets,
                storageUsed: response.data.storageUsed,
                complianceRate: response.data.complianceRate,
                averageUsagePerAsset: response.data.averageDownloads,
                assetsByType: response.data.assetsByType as any,
                mostUsedAssets: response.data.topAssets,
                recentUploads: response.data.recentUploads
              }
            }));
          }
        } catch (error) {
          console.error('Fetch analytics error:', error);
        }
      },

      createAssetWithSync: async (assetData) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.createAsset(assetData);
          if (response.success) {
            set((state) => ({
              assets: [response.data, ...state.assets],
              isLoading: false
            }));
            get().refreshAnalytics();
            return response.data;
          }
          return null;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create asset';
          set({ isLoading: false, error: errorMessage });
          console.error('Create asset error:', error);
          return null;
        }
      },

      updateAssetWithSync: async (id, updates) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.updateAsset(id, updates);
          if (response.success) {
            set((state) => ({
              assets: state.assets.map((asset) =>
                asset.id === id ? { ...asset, ...response.data } : asset
              ),
              isLoading: false
            }));
            get().refreshAnalytics();
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to update asset';
          set({ isLoading: false, error: errorMessage });
          console.error('Update asset error:', error);
        }
      },

      deleteAssetWithSync: async (id) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.deleteAsset(id);
          if (response.success) {
            set((state) => ({
              assets: state.assets.filter((asset) => asset.id !== id),
              selectedAssets: state.selectedAssets.filter((assetId) => assetId !== id),
              isLoading: false
            }));
            get().refreshAnalytics();
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete asset';
          set({ isLoading: false, error: errorMessage });
          console.error('Delete asset error:', error);
        }
      },

      createGuidelinesWithSync: async (guidelinesData) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.createGuidelines(guidelinesData);
          if (response.success) {
            set((state) => ({
              guidelines: [response.data, ...state.guidelines],
              isLoading: false
            }));
            return response.data;
          }
          return null;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create guidelines';
          set({ isLoading: false, error: errorMessage });
          console.error('Create guidelines error:', error);
          return null;
        }
      },

      updateGuidelinesWithSync: async (id, updates) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.updateGuidelines(id, updates);
          if (response.success) {
            set((state) => ({
              guidelines: state.guidelines.map((g) =>
                g.id === id ? { ...g, ...response.data } : g
              ),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to update guidelines';
          set({ isLoading: false, error: errorMessage });
          console.error('Update guidelines error:', error);
        }
      },

      deleteGuidelinesWithSync: async (id) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.deleteGuidelines(id);
          if (response.success) {
            set((state) => ({
              guidelines: state.guidelines.filter((g) => g.id !== id),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete guidelines';
          set({ isLoading: false, error: errorMessage });
          console.error('Delete guidelines error:', error);
        }
      },

      createCollectionWithSync: async (collectionData) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.createCollection(collectionData);
          if (response.success) {
            set((state) => ({
              collections: [...state.collections, response.data],
              isLoading: false
            }));
            return response.data;
          }
          return null;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create collection';
          set({ isLoading: false, error: errorMessage });
          console.error('Create collection error:', error);
          return null;
        }
      },

      updateCollectionWithSync: async (id, updates) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.updateCollection(id, updates);
          if (response.success) {
            set((state) => ({
              collections: state.collections.map((c) =>
                c.id === id ? { ...c, ...response.data } : c
              ),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to update collection';
          set({ isLoading: false, error: errorMessage });
          console.error('Update collection error:', error);
        }
      },

      deleteCollectionWithSync: async (id) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.deleteCollection(id);
          if (response.success) {
            set((state) => ({
              collections: state.collections.filter((c) => c.id !== id),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to delete collection';
          set({ isLoading: false, error: errorMessage });
          console.error('Delete collection error:', error);
        }
      },

      bulkApproveWithSync: async (assetIds) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.bulkApproveAssets(assetIds);
          if (response.success) {
            set((state) => ({
              assets: state.assets.map((asset) =>
                assetIds.includes(asset.id) ? { ...asset, isApproved: true } : asset
              ),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to bulk approve';
          set({ isLoading: false, error: errorMessage });
          console.error('Bulk approve error:', error);
        }
      },

      bulkRejectWithSync: async (assetIds, reason) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.bulkRejectAssets(assetIds, reason);
          if (response.success) {
            set((state) => ({
              assets: state.assets.map((asset) =>
                assetIds.includes(asset.id)
                  ? { ...asset, isApproved: false, complianceNotes: reason ? [reason] : [] }
                  : asset
              ),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to bulk reject';
          set({ isLoading: false, error: errorMessage });
          console.error('Bulk reject error:', error);
        }
      },

      bulkDeleteWithSync: async (assetIds) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.bulkDeleteAssets(assetIds);
          if (response.success) {
            set((state) => ({
              assets: state.assets.filter((asset) => !assetIds.includes(asset.id)),
              selectedAssets: state.selectedAssets.filter((id) => !assetIds.includes(id)),
              isLoading: false
            }));
            get().refreshAnalytics();
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to bulk delete';
          set({ isLoading: false, error: errorMessage });
          console.error('Bulk delete error:', error);
        }
      },

      bulkTagWithSync: async (assetIds, tags) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.bulkTagAssets(assetIds, tags);
          if (response.success) {
            set((state) => ({
              assets: state.assets.map((asset) =>
                assetIds.includes(asset.id)
                  ? { ...asset, tags: [...new Set([...asset.tags, ...tags])] }
                  : asset
              ),
              isLoading: false
            }));
          }
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to bulk tag';
          set({ isLoading: false, error: errorMessage });
          console.error('Bulk tag error:', error);
        }
      },

      createShareLinkWithSync: async (assetIds, options) => {
        try {
          set({ isLoading: true, error: undefined });
          const response = await brandAssetService.createShareLink({
            assetIds,
            password: options?.password,
            maxAccess: options?.maxAccess,
            expiresIn: options?.expiresIn || 7 * 24 * 60 * 60 * 1000
          });
          set({ isLoading: false });
          if (response.success) {
            return `${window.location.origin}${response.data.url}`;
          }
          return null;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to create share link';
          set({ isLoading: false, error: errorMessage });
          console.error('Create share link error:', error);
          return null;
        }
      },

    }),
    {
      name: 'brand-assets-storage',
      partialize: (state) => ({
        assets: state.assets,
        guidelines: state.guidelines,
        collections: state.collections,
        settings: state.settings,
        filters: state.filters,
        view: state.view,
        sortBy: state.sortBy,
        sortOrder: state.sortOrder,
      }),
    }
  )
);