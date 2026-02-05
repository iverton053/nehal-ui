import React, { useState, useEffect } from 'react';
import {
  X,
  Clock,
  Star,
  StarOff,
  Trash2,
  Eye,
  Search,
  Filter,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle,
  Tag
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../../../config/api';
import { ContentType } from '../../../utils/contentExport';

interface HistoryItem {
  _id: string;
  requestId: string;
  operationType: string;
  parameters: any;
  result: any;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  isFavorite: boolean;
  tags: string[];
  responseTime?: number;
  createdAt: string;
}

interface ContentHistoryPanelProps {
  contentType: ContentType;
  isOpen: boolean;
  onClose: () => void;
  onLoadContent: (data: any, parameters: any, historyId: string, isFavorite: boolean) => void;
}

const operationTypeMap: Record<ContentType, string> = {
  'blog': 'generate-blog',
  'script': 'generate-script',
  'ad-copy': 'generate-ad-copy',
  'landing-page': 'generate-landing-page',
  'repurposed': 'repurpose-content'
};

const ContentHistoryPanel: React.FC<ContentHistoryPanelProps> = ({
  contentType,
  isOpen,
  onClose,
  onLoadContent
}) => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    if (isOpen) {
      loadHistory(1, true);
    }
  }, [isOpen, contentType, showFavoritesOnly]);

  const loadHistory = async (pageNum: number, reset: boolean = false) => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '20',
        operation: operationTypeMap[contentType],
        ...(showFavoritesOnly && { favorite: 'true' }),
        ...(search && { search })
      });

      const response = await fetch(`${API_BASE_URL}/content/history?${params}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (!response.ok) throw new Error('Failed to load history');

      const result = await response.json();
      const items = result.data.items || [];
      const pagination = result.data.pagination;

      if (reset) {
        setHistory(items);
      } else {
        setHistory(prev => [...prev, ...items]);
      }

      setPage(pageNum);
      setTotalCount(pagination.total);
      setHasMore(pageNum < pagination.pages);
    } catch (err) {
      setError('Failed to load history. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    loadHistory(1, true);
  };

  const handleToggleFavorite = async (item: HistoryItem, e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      const response = await fetch(`${API_BASE_URL}/content/history/${item._id}/favorite`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        setHistory(prev =>
          prev.map(h =>
            h._id === item._id ? { ...h, isFavorite: result.data.isFavorite } : h
          )
        );
      }
    } catch (err) {
      console.error('Failed to toggle favorite:', err);
    }
  };

  const handleDelete = async (item: HistoryItem, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/content/history/${item._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        setHistory(prev => prev.filter(h => h._id !== item._id));
        setTotalCount(prev => prev - 1);
      }
    } catch (err) {
      console.error('Failed to delete item:', err);
    }
  };

  const handleLoadItem = (item: HistoryItem) => {
    if (item.status === 'completed' && item.result) {
      onLoadContent(item.result, item.parameters, item._id, item.isFavorite);
      onClose();
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays === 1) {
      return `Yesterday at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    }
  };

  const getItemTitle = (item: HistoryItem): string => {
    const params = item.parameters || {};
    switch (contentType) {
      case 'blog':
        return params.topic || 'Blog Post';
      case 'script':
        return params.purpose || params.key_message?.substring(0, 50) || 'Video Script';
      case 'ad-copy':
        return params.product_name || 'Ad Copy';
      case 'landing-page':
        return params.product_name || params.productName || 'Landing Page';
      default:
        return 'Content';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />

      {/* Panel */}
      <div className="absolute right-0 top-0 h-full w-full max-w-lg bg-white dark:bg-gray-900 shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-indigo-500" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Generation History
            </h2>
            {totalCount > 0 && (
              <span className="text-sm text-gray-500 dark:text-gray-400">
                ({totalCount})
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search history..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 outline-none text-gray-900 dark:text-white"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600 text-sm font-medium"
            >
              Search
            </button>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={showFavoritesOnly}
                onChange={(e) => setShowFavoritesOnly(e.target.checked)}
                className="w-4 h-4 text-indigo-500 bg-gray-50 border-gray-300 rounded focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Favorites only</span>
            </label>

            <button
              onClick={() => loadHistory(1, true)}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading && history.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <AlertCircle className="w-12 h-12 text-red-400" />
              <p className="text-gray-500 dark:text-gray-400">{error}</p>
              <button
                onClick={() => loadHistory(1, true)}
                className="text-indigo-500 hover:text-indigo-600 text-sm font-medium"
              >
                Try again
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <Clock className="w-12 h-12 text-gray-300 dark:text-gray-600" />
              <p className="text-gray-500 dark:text-gray-400">No history found</p>
              <p className="text-sm text-gray-400 dark:text-gray-500">
                Generate some content to see it here
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {history.map((item) => (
                <div
                  key={item._id}
                  onClick={() => handleLoadItem(item)}
                  className={`p-4 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors ${
                    item.status !== 'completed' ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(item.status)}
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {getItemTitle(item)}
                        </h3>
                        {item.isFavorite && (
                          <Star className="w-4 h-4 text-yellow-500 fill-current flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {formatDate(item.createdAt)}
                        {item.responseTime && ` - ${(item.responseTime / 1000).toFixed(1)}s`}
                      </p>
                      {item.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {item.tags.slice(0, 3).map((tag, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded"
                            >
                              {tag}
                            </span>
                          ))}
                          {item.tags.length > 3 && (
                            <span className="text-xs text-gray-400">+{item.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleToggleFavorite(item, e)}
                        className="p-1.5 text-gray-400 hover:text-yellow-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        title={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      >
                        {item.isFavorite ? (
                          <Star className="w-4 h-4 fill-current text-yellow-500" />
                        ) : (
                          <StarOff className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={(e) => handleDelete(item, e)}
                        className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Load more */}
              {hasMore && (
                <div className="p-4">
                  <button
                    onClick={() => loadHistory(page + 1, false)}
                    disabled={loading}
                    className="w-full py-2 text-sm text-indigo-500 hover:text-indigo-600 font-medium flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Load more'
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContentHistoryPanel;
