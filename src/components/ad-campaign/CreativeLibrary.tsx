import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image, Video, Grid3X3, Trash2, Copy, Eye, Filter, Search,
  Plus, Sparkles, ExternalLink, X, Loader2, Check, Tag
} from 'lucide-react';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import { useToast } from '../../contexts/ToastContext';

interface Creative {
  _id: string;
  name: string;
  platform: string;
  format: string;
  status: 'draft' | 'active' | 'paused' | 'archived';
  content: {
    headline: string;
    description?: string;
    body_text?: string;
    cta_text: string;
    final_url: string;
  };
  assets?: {
    images?: Array<{ url: string; width: number; height: number; alt_text?: string; primary?: boolean }>;
    videos?: Array<{ url: string; duration: number; thumbnail_url?: string }>;
  };
  ai_generated?: {
    is_ai_generated: boolean;
  };
  metrics?: {
    impressions: number;
    clicks: number;
    conversions: number;
    ctr: number;
  };
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

interface CreativeLibraryProps {
  onSelectCreative?: (creative: Creative) => void;
  selectionMode?: boolean;
  selectedCreatives?: string[];
  filterPlatform?: string;
}

const CreativeLibrary: React.FC<CreativeLibraryProps> = ({
  onSelectCreative,
  selectionMode = false,
  selectedCreatives = [],
  filterPlatform
}) => {
  const toast = useToast();
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState(filterPlatform || 'all');
  const [formatFilter, setFormatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [aiFilter, setAiFilter] = useState('all');
  const [previewCreative, setPreviewCreative] = useState<Creative | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchCreatives();
  }, [platformFilter, formatFilter, statusFilter, aiFilter]);

  const fetchCreatives = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = getAuthToken();
      const params = new URLSearchParams();

      if (platformFilter !== 'all') params.set('platform', platformFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (aiFilter !== 'all') params.set('ai_generated', aiFilter === 'ai' ? 'true' : 'false');

      const response = await axios.get(`/api/creatives?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setCreatives(response.data.data || []);
    } catch (err: any) {
      console.error('Failed to fetch creatives:', err);
      setError(err.response?.data?.error || 'Failed to load creatives');
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicate = async (creativeId: string) => {
    try {
      const token = getAuthToken();
      await axios.post(`/api/creatives/${creativeId}/duplicate`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Creative duplicated');
      fetchCreatives();
    } catch (err: any) {
      console.error('Failed to duplicate creative:', err);
      toast.error('Failed to duplicate creative', 'Please try again.');
    }
  };

  const handleArchive = async (creativeId: string) => {
    if (!window.confirm('Archive this creative? It can be restored later.')) return;

    try {
      const token = getAuthToken();
      await axios.delete(`/api/creatives/${creativeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Creative archived');
      fetchCreatives();
    } catch (err: any) {
      console.error('Failed to archive creative:', err);
      toast.error('Failed to archive creative', 'Please try again.');
    }
  };

  const filteredCreatives = creatives.filter(creative => {
    const matchesSearch = creative.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      creative.content.headline.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFormat = formatFilter === 'all' || creative.format === formatFilter;
    return matchesSearch && matchesFormat;
  });

  const isSelected = (creativeId: string) => selectedCreatives.includes(creativeId);

  const getPlatformIcon = (platform: string) => {
    const icons: Record<string, string> = {
      facebook_ads: '📘',
      instagram_ads: '📷',
      google_ads: '🔍',
      linkedin_ads: '💼',
      twitter_ads: '🐦',
      pinterest_ads: '📌'
    };
    return icons[platform] || '📢';
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'single_image': return <Image className="w-4 h-4" />;
      case 'single_video': return <Video className="w-4 h-4" />;
      case 'carousel': return <Grid3X3 className="w-4 h-4" />;
      default: return <Image className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'paused': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'draft': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      case 'archived': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Creative Library</h2>
          <p className="text-gray-400">Manage your ad creatives across all platforms</p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2 rounded-lg border transition-colors flex items-center space-x-2 ${
              showFilters
                ? 'bg-purple-600 border-purple-500 text-white'
                : 'bg-gray-800 border-gray-700 text-gray-300 hover:border-gray-600'
            }`}
          >
            <Filter className="w-4 h-4" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search creatives..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-4 gap-4 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                <div>
                  <label className="block text-sm text-gray-400 mb-2">Platform</label>
                  <select
                    value={platformFilter}
                    onChange={(e) => setPlatformFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="all">All Platforms</option>
                    <option value="facebook_ads">Facebook</option>
                    <option value="instagram_ads">Instagram</option>
                    <option value="google_ads">Google Ads</option>
                    <option value="linkedin_ads">LinkedIn</option>
                    <option value="twitter_ads">Twitter</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Format</label>
                  <select
                    value={formatFilter}
                    onChange={(e) => setFormatFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="all">All Formats</option>
                    <option value="single_image">Single Image</option>
                    <option value="single_video">Single Video</option>
                    <option value="carousel">Carousel</option>
                    <option value="collection">Collection</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="paused">Paused</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-2">Type</label>
                  <select
                    value={aiFilter}
                    onChange={(e) => setAiFilter(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white"
                  >
                    <option value="all">All Types</option>
                    <option value="ai">AI Generated</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-900/20 border border-red-500/30 rounded-lg text-red-400">
          {error}
          <button onClick={fetchCreatives} className="ml-4 underline hover:no-underline">
            Retry
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredCreatives.length === 0 && (
        <div className="text-center py-12">
          <Image className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No creatives found</h3>
          <p className="text-gray-400 mb-6">
            {searchQuery || platformFilter !== 'all' || formatFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first ad creative to get started'}
          </p>
        </div>
      )}

      {/* Creative Grid */}
      {!loading && !error && filteredCreatives.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCreatives.map((creative) => (
            <motion.div
              key={creative._id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className={`bg-gray-800/50 border rounded-xl overflow-hidden group transition-all cursor-pointer hover:border-purple-500/50 ${
                isSelected(creative._id)
                  ? 'border-purple-500 ring-2 ring-purple-500/30'
                  : 'border-gray-700'
              }`}
              onClick={() => {
                if (selectionMode && onSelectCreative) {
                  onSelectCreative(creative);
                } else {
                  setPreviewCreative(creative);
                }
              }}
            >
              {/* Preview Image */}
              <div className="relative aspect-video bg-gray-900">
                {creative.assets?.images?.[0]?.url ? (
                  <img
                    src={creative.assets.images[0].url}
                    alt={creative.content.headline}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {getFormatIcon(creative.format)}
                    <span className="ml-2 text-gray-500">{creative.format.replace('_', ' ')}</span>
                  </div>
                )}

                {/* Selection indicator */}
                {selectionMode && (
                  <div className={`absolute top-3 right-3 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                    isSelected(creative._id)
                      ? 'bg-purple-600 border-purple-600'
                      : 'border-white/50 bg-black/30'
                  }`}>
                    {isSelected(creative._id) && <Check className="w-4 h-4 text-white" />}
                  </div>
                )}

                {/* AI Badge */}
                {creative.ai_generated?.is_ai_generated && (
                  <div className="absolute top-3 left-3 px-2 py-1 bg-purple-600/90 rounded-full flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 text-white" />
                    <span className="text-xs text-white font-medium">AI</span>
                  </div>
                )}

                {/* Quick Actions */}
                {!selectionMode && (
                  <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewCreative(creative);
                      }}
                      className="p-2 bg-black/70 hover:bg-black rounded-lg text-white"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicate(creative._id);
                      }}
                      className="p-2 bg-black/70 hover:bg-black rounded-lg text-white"
                      title="Duplicate"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleArchive(creative._id);
                      }}
                      className="p-2 bg-black/70 hover:bg-red-600 rounded-lg text-white"
                      title="Archive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-medium truncate">{creative.name}</h3>
                    <p className="text-gray-400 text-sm truncate">{creative.content.headline}</p>
                  </div>
                  <span className="text-xl ml-2">{getPlatformIcon(creative.platform)}</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    {getFormatIcon(creative.format)}
                    <span className="text-gray-400 capitalize">{creative.format.replace('_', ' ')}</span>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full border ${getStatusColor(creative.status)}`}>
                    {creative.status}
                  </span>
                </div>

                {/* Metrics */}
                {creative.metrics && (creative.metrics.impressions > 0 || creative.metrics.clicks > 0) && (
                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-gray-700">
                    <div className="text-center">
                      <p className="text-xs text-gray-500">Impressions</p>
                      <p className="text-sm text-white font-medium">
                        {creative.metrics.impressions.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500">Clicks</p>
                      <p className="text-sm text-white font-medium">
                        {creative.metrics.clicks.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-gray-500">CTR</p>
                      <p className="text-sm text-white font-medium">
                        {creative.metrics.ctr.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                )}

                {/* Tags */}
                {creative.tags && creative.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-2">
                    {creative.tags.slice(0, 3).map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 bg-gray-700/50 text-gray-400 text-xs rounded-full flex items-center"
                      >
                        <Tag className="w-3 h-3 mr-1" />
                        {tag}
                      </span>
                    ))}
                    {creative.tags.length > 3 && (
                      <span className="px-2 py-0.5 text-gray-500 text-xs">
                        +{creative.tags.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {previewCreative && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
              onClick={() => setPreviewCreative(null)}
            />

            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-2xl bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-700">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl">{getPlatformIcon(previewCreative.platform)}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{previewCreative.name}</h3>
                    <p className="text-sm text-gray-400 capitalize">
                      {previewCreative.format.replace('_', ' ')} - {previewCreative.platform.replace('_', ' ')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setPreviewCreative(null)}
                  className="p-2 hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              {/* Preview Content */}
              <div className="p-6 space-y-6">
                {/* Image Preview */}
                {previewCreative.assets?.images?.[0]?.url && (
                  <div className="aspect-video bg-gray-800 rounded-lg overflow-hidden">
                    <img
                      src={previewCreative.assets.images[0].url}
                      alt={previewCreative.content.headline}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                {/* Ad Copy */}
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-gray-400">Headline</label>
                    <p className="text-lg font-semibold text-white">{previewCreative.content.headline}</p>
                  </div>

                  {previewCreative.content.description && (
                    <div>
                      <label className="text-sm text-gray-400">Description</label>
                      <p className="text-white">{previewCreative.content.description}</p>
                    </div>
                  )}

                  {previewCreative.content.body_text && (
                    <div>
                      <label className="text-sm text-gray-400">Body Text</label>
                      <p className="text-gray-300">{previewCreative.content.body_text}</p>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-gray-700">
                    <span className="px-4 py-2 bg-purple-600 text-white rounded-lg font-medium">
                      {previewCreative.content.cta_text}
                    </span>
                    <a
                      href={previewCreative.content.final_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center text-blue-400 hover:text-blue-300"
                    >
                      <ExternalLink className="w-4 h-4 mr-1" />
                      View Landing Page
                    </a>
                  </div>
                </div>

                {/* Status and Tags */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-700">
                  <div className="flex items-center space-x-2">
                    <span className={`px-3 py-1 text-sm rounded-full border ${getStatusColor(previewCreative.status)}`}>
                      {previewCreative.status}
                    </span>
                    {previewCreative.ai_generated?.is_ai_generated && (
                      <span className="px-3 py-1 bg-purple-600/20 text-purple-300 text-sm rounded-full flex items-center">
                        <Sparkles className="w-3 h-3 mr-1" />
                        AI Generated
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-400">
                    Created {new Date(previewCreative.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CreativeLibrary;
