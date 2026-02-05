import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  FileText,
  Image,
  File,
  FileSpreadsheet,
  Film,
  Music,
  Archive,
  Search,
  Filter,
  Loader2,
  AlertCircle,
  FolderOpen
} from 'lucide-react';
import { clientPortalService } from '../../services/clientPortalService';
import { portalCrmSyncService } from '../../services/portalCrmSyncService';
import { format } from 'date-fns';

interface PortalDownloadsProps {
  portalId: string;
  userEmail?: string;
  userName?: string;
}

interface DownloadItem {
  _id: string;
  title: string;
  description?: string;
  category: string;
  filename: string;
  size: number;
  mimeType: string;
  downloadCount: number;
  createdAt: string;
}

const PortalDownloads: React.FC<PortalDownloadsProps> = ({ portalId, userEmail, userName }) => {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const categories = [
    { value: null, label: 'All Files' },
    { value: 'report', label: 'Reports' },
    { value: 'invoice', label: 'Invoices' },
    { value: 'contract', label: 'Contracts' },
    { value: 'asset', label: 'Assets' },
    { value: 'resource', label: 'Resources' }
  ];

  useEffect(() => {
    loadDownloads();
  }, [portalId, selectedCategory]);

  const loadDownloads = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await clientPortalService.getClientDownloads(
        portalId,
        selectedCategory || undefined
      );
      if (result.success) {
        setDownloads(result.data || []);
      } else {
        setError(result.error || 'Failed to load downloads');
      }
    } catch (err) {
      setError('Failed to load downloads');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (download: DownloadItem) => {
    // Track the download
    await clientPortalService.trackDownload(portalId, download._id);

    // Sync to CRM
    if (userEmail) {
      portalCrmSyncService.onFileDownloaded({
        portalId,
        userEmail,
        userName,
        fileName: download.filename,
        fileCategory: download.category,
        fileSize: download.size
      }).catch(err => console.warn('CRM sync failed:', err));
    }

    // Trigger download (in a real app, this would be a signed URL)
    const link = document.createElement('a');
    link.href = `/api/portal-features/${portalId}/downloads/${download._id}/file`;
    link.download = download.filename;
    link.click();
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return <Image className="w-6 h-6" />;
    if (mimeType.startsWith('video/')) return <Film className="w-6 h-6" />;
    if (mimeType.startsWith('audio/')) return <Music className="w-6 h-6" />;
    if (mimeType.includes('pdf')) return <FileText className="w-6 h-6" />;
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return <FileSpreadsheet className="w-6 h-6" />;
    if (mimeType.includes('zip') || mimeType.includes('rar')) return <Archive className="w-6 h-6" />;
    return <File className="w-6 h-6" />;
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'report': return 'bg-blue-100 text-blue-700';
      case 'invoice': return 'bg-green-100 text-green-700';
      case 'contract': return 'bg-purple-100 text-purple-700';
      case 'asset': return 'bg-orange-100 text-orange-700';
      case 'resource': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const filteredDownloads = downloads.filter(download =>
    download.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    download.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Downloads</h2>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
          {categories.map(cat => (
            <button
              key={cat.value || 'all'}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
                selectedCategory === cat.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Downloads List */}
      {filteredDownloads.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500 bg-white rounded-xl border">
          <FolderOpen className="w-12 h-12 mb-4" />
          <p className="text-lg font-medium">No files available</p>
          <p className="text-sm">
            {searchQuery
              ? 'No files match your search.'
              : 'Files shared by your agency will appear here.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          <div className="grid gap-px bg-gray-200">
            {filteredDownloads.map(download => (
              <motion.div
                key={download._id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gray-100 rounded-lg text-gray-600">
                    {getFileIcon(download.mimeType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{download.title}</h3>
                    {download.description && (
                      <p className="text-sm text-gray-500 truncate">{download.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-400">
                      <span className={`px-2 py-0.5 rounded-full ${getCategoryColor(download.category)}`}>
                        {download.category}
                      </span>
                      <span>{formatFileSize(download.size)}</span>
                      <span>{download.downloadCount} downloads</span>
                      <span>{format(new Date(download.createdAt), 'MMM d, yyyy')}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownload(download)}
                    className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex-shrink-0"
                    title="Download file"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Download Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="text-2xl font-bold text-gray-900">{downloads.length}</div>
          <div className="text-sm text-gray-500">Total Files</div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="text-2xl font-bold text-gray-900">
            {formatFileSize(downloads.reduce((sum, d) => sum + d.size, 0))}
          </div>
          <div className="text-sm text-gray-500">Total Size</div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="text-2xl font-bold text-gray-900">
            {downloads.filter(d => d.category === 'report').length}
          </div>
          <div className="text-sm text-gray-500">Reports</div>
        </div>
        <div className="bg-white rounded-xl border p-4">
          <div className="text-2xl font-bold text-gray-900">
            {downloads.reduce((sum, d) => sum + d.downloadCount, 0)}
          </div>
          <div className="text-sm text-gray-500">Total Downloads</div>
        </div>
      </div>
    </div>
  );
};

export default PortalDownloads;
