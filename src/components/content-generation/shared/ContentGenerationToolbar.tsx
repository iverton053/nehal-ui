import React, { useState } from 'react';
import {
  Copy,
  Download,
  FileText,
  Code,
  Star,
  StarOff,
  Clock,
  Save,
  FolderOpen,
  MoreVertical,
  Check,
  X,
  Loader2,
  Tag,
  ChevronDown
} from 'lucide-react';
import {
  copyToClipboard,
  downloadAsMarkdown,
  downloadAsHtml,
  downloadAsText,
  formatBlogPostAsMarkdown,
  formatBlogPostAsText,
  formatBlogPostAsHtml,
  formatScriptAsMarkdown,
  formatScriptAsText,
  formatAdCopyAsMarkdown,
  formatAdCopyAsText,
  formatLandingPageAsMarkdown,
  formatLandingPageAsHtml,
  formatLandingPageAsText,
  generateFilename,
  ContentType
} from '../../../utils/contentExport';
import { API_BASE_URL, getAuthHeaders } from '../../../config/api';

interface ContentGenerationToolbarProps {
  contentType: ContentType;
  generatedData: any;
  historyId?: string;
  isFavorite?: boolean;
  onFavoriteChange?: (isFavorite: boolean) => void;
  onShowHistory?: () => void;
  onShowTemplates?: () => void;
  title?: string;
  className?: string;
}

const ContentGenerationToolbar: React.FC<ContentGenerationToolbarProps> = ({
  contentType,
  generatedData,
  historyId,
  isFavorite = false,
  onFavoriteChange,
  onShowHistory,
  onShowTemplates,
  title = '',
  className = ''
}) => {
  const [copied, setCopied] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const getFormattedContent = (format: 'markdown' | 'html' | 'text'): string => {
    switch (contentType) {
      case 'blog':
        return format === 'markdown' ? formatBlogPostAsMarkdown(generatedData)
          : format === 'html' ? formatBlogPostAsHtml(generatedData)
          : formatBlogPostAsText(generatedData);
      case 'script':
        return format === 'markdown' ? formatScriptAsMarkdown(generatedData)
          : formatScriptAsText(generatedData);
      case 'ad-copy':
        return format === 'markdown' ? formatAdCopyAsMarkdown(generatedData)
          : formatAdCopyAsText(generatedData);
      case 'landing-page':
        return format === 'markdown' ? formatLandingPageAsMarkdown(generatedData)
          : format === 'html' ? formatLandingPageAsHtml(generatedData)
          : formatLandingPageAsText(generatedData);
      default:
        return JSON.stringify(generatedData, null, 2);
    }
  };

  const handleCopy = async () => {
    const content = getFormattedContent('text');
    const success = await copyToClipboard(content);
    if (success) {
      setCopied(true);
      showNotification('success', 'Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } else {
      showNotification('error', 'Failed to copy');
    }
  };

  const handleExport = (format: 'markdown' | 'html' | 'text') => {
    const content = getFormattedContent(format);
    const filename = generateFilename(title || contentType, contentType);

    switch (format) {
      case 'markdown':
        downloadAsMarkdown(content, filename);
        break;
      case 'html':
        downloadAsHtml(content, filename);
        break;
      case 'text':
        downloadAsText(content, filename);
        break;
    }

    setShowExportMenu(false);
    showNotification('success', `Downloaded as ${format.toUpperCase()}`);
  };

  const handleToggleFavorite = async () => {
    if (!historyId) return;

    setFavoriteLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/content/history/${historyId}/favorite`, {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        const result = await response.json();
        onFavoriteChange?.(result.data.isFavorite);
        showNotification('success', result.data.isFavorite ? 'Added to favorites' : 'Removed from favorites');
      } else {
        showNotification('error', 'Failed to update favorite');
      }
    } catch (error) {
      showNotification('error', 'Failed to update favorite');
    } finally {
      setFavoriteLoading(false);
    }
  };

  const exportOptions = [
    { format: 'markdown' as const, label: 'Markdown (.md)', icon: FileText },
    { format: 'text' as const, label: 'Plain Text (.txt)', icon: FileText },
    ...(contentType === 'blog' || contentType === 'landing-page'
      ? [{ format: 'html' as const, label: 'HTML (.html)', icon: Code }]
      : []
    )
  ];

  return (
    <div className={`flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg p-3 ${className}`}>
      {/* Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 ${
            notification.type === 'success'
              ? 'bg-green-500 text-white'
              : 'bg-red-500 text-white'
          }`}
        >
          {notification.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {notification.message}
        </div>
      )}

      {/* Left side - History & Templates */}
      <div className="flex items-center gap-2">
        {onShowHistory && (
          <button
            onClick={onShowHistory}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            <Clock className="w-4 h-4" />
            History
          </button>
        )}

        {onShowTemplates && (
          <button
            onClick={onShowTemplates}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            <FolderOpen className="w-4 h-4" />
            Templates
          </button>
        )}
      </div>

      {/* Right side - Export & Favorite */}
      <div className="flex items-center gap-2">
        {/* Copy button */}
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-green-500" />
              Copied!
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Copy
            </>
          )}
        </button>

        {/* Export dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export
            <ChevronDown className="w-3 h-3" />
          </button>

          {showExportMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowExportMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 z-20 py-1">
                {exportOptions.map((option) => (
                  <button
                    key={option.format}
                    onClick={() => handleExport(option.format)}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                  >
                    <option.icon className="w-4 h-4" />
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Favorite button */}
        {historyId && (
          <button
            onClick={handleToggleFavorite}
            disabled={favoriteLoading}
            className={`flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg border transition-colors ${
              isFavorite
                ? 'text-yellow-600 bg-yellow-50 border-yellow-200 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:border-yellow-800 dark:hover:bg-yellow-900/30'
                : 'text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600'
            }`}
          >
            {favoriteLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isFavorite ? (
              <Star className="w-4 h-4 fill-current" />
            ) : (
              <StarOff className="w-4 h-4" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default ContentGenerationToolbar;
