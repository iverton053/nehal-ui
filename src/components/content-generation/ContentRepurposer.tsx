import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw,
  FileText,
  Video,
  Image,
  Headphones,
  MessageSquare,
  Mail,
  Hash,
  Copy,
  Download,
  Sparkles,
  Loader,
  CheckCircle,
  AlertCircle,
  Upload,
  FileCheck,
  Zap,
  X
} from 'lucide-react';
import axios from 'axios';
import LoadingProgress from './LoadingProgress';
import ErrorMessage from './ErrorMessage';
import SendForApprovalModal from './shared/SendForApprovalModal';
import { useAppNotifications } from '../../hooks/useAppNotifications';
import { useContentRepurpose, RepurposeContent } from '../../hooks/useContentRepurpose';
import { getAuthToken } from '../../utils/authStorage';
import { useFormPersistence, useResultPersistence } from '../../hooks/useFormPersistence';

interface RepurposeFormData {
  blogUrl: string;
  targetFormats: string[];
  platformSpecifics: string[];
  audienceDescription?: string;
  tone?: string;
  languagePreference?: string;
  localizationSettings?: string;
}

interface PlatformContent {
  id: string;
  platform: string;
  platformName: string;
  content: string;
  characterCount: number;
  hashtags?: string[];
  mediaType?: string;
  adaptationDetails?: {
    adapted_from_blog_title?: string;
    target_audience?: string;
    tone_applied?: string;
  } | null;
  success: boolean;
}

interface OriginalContent {
  url: string;
  title: string;
  summary?: string;
  wordCount: number;
  readingTime?: string;
}

interface RepurposedData {
  formats: PlatformContent[];
  originalContent: OriginalContent;
  summary: {
    totalFormats: number;
    platformsGenerated: string[];
    totalCharacters: number;
    operationStatus?: string;
    successRate?: string;
  };
  recommendations?: {
    content_strategy?: string[];
    cross_platform_tips?: string[];
  } | null;
  status: string;
  generated_at: string;
}

const ContentRepurposer: React.FC = () => {
  // Use form persistence to keep data across section switches
  const { formData, setFormData, resetForm } = useFormPersistence<RepurposeFormData>(
    'content-repurposer',
    {
      blogUrl: '',
      targetFormats: [],
      platformSpecifics: [],
      audienceDescription: '',
      tone: 'professional',
      languagePreference: 'English',
      localizationSettings: ''
    }
  );

  // Use result persistence to keep generated content across section switches
  const { result: repurposedData, setResult: setRepurposedData } = useResultPersistence<RepurposedData>(
    'content-repurposer'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Send for Approval state
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Imported content from Analytics (high-performing content)
  const [importedContent, setImportedContent] = useState<RepurposeContent | null>(null);

  // Notifications - only for completion/failure of long operations
  const { contentGenerated, contentGenerationFailed } = useAppNotifications();

  // Content repurpose hook for receiving content from Analytics
  const { consumePendingContent, formatEngagementSummary } = useContentRepurpose();

  // Check for pending content on mount
  useEffect(() => {
    const pending = consumePendingContent();
    if (pending) {
      setImportedContent(pending);
      // Pre-fill some fields based on imported content
      setFormData(prev => ({
        ...prev,
        audienceDescription: `Originally from ${pending.platform}. ${pending.performanceData ? `High-performing content with ${formatEngagementSummary(pending.performanceData)}.` : ''}`,
      }));
      setSuccess(`Content imported from ${pending.platform}! Select target formats to repurpose.`);
    }
  }, [consumePendingContent, formatEngagementSummary]);

  // Clear imported content
  const clearImportedContent = () => {
    setImportedContent(null);
    setFormData(prev => ({
      ...prev,
      audienceDescription: '',
    }));
  };

  const sourceFormats = [
    { id: 'blog', name: 'Blog Post', icon: <FileText className="w-5 h-5" />, color: 'bg-blue-500' },
    { id: 'video-script', name: 'Video Script', icon: <Video className="w-5 h-5" />, color: 'bg-red-500' },
    { id: 'podcast', name: 'Podcast Episode', icon: <Headphones className="w-5 h-5" />, color: 'bg-purple-500' },
    { id: 'article', name: 'Article', icon: <FileText className="w-5 h-5" />, color: 'bg-green-500' },
    { id: 'presentation', name: 'Presentation', icon: <Image className="w-5 h-5" />, color: 'bg-yellow-500' }
  ];

  const targetFormats = [
    { id: 'twitter-thread', name: 'Twitter Thread', icon: <MessageSquare className="w-4 h-4" />, maxChars: 280 },
    { id: 'linkedin-post', name: 'LinkedIn Post', icon: <MessageSquare className="w-4 h-4" />, maxChars: 3000 },
    { id: 'instagram-caption', name: 'Instagram Caption', icon: <Image className="w-4 h-4" />, maxChars: 2200 },
    { id: 'email-newsletter', name: 'Email Newsletter', icon: <Mail className="w-4 h-4" />, maxChars: null },
    { id: 'short-video-script', name: 'Short Video Script', icon: <Video className="w-4 h-4" />, maxChars: 150 },
    { id: 'youtube-description', name: 'YouTube Description', icon: <Video className="w-4 h-4" />, maxChars: 5000 },
    { id: 'facebook-post', name: 'Facebook Post', icon: <MessageSquare className="w-4 h-4" />, maxChars: 63206 },
    { id: 'pinterest-pin', name: 'Pinterest Pin Description', icon: <Image className="w-4 h-4" />, maxChars: 500 },
    { id: 'infographic-text', name: 'Infographic Text', icon: <Image className="w-4 h-4" />, maxChars: null },
    { id: 'carousel-slides', name: 'Carousel Slides', icon: <Hash className="w-4 h-4" />, maxChars: null }
  ];

  const MAX_PLATFORMS = 3;

  const handleToggleTargetFormat = (formatId: string) => {
    setFormData(prev => {
      const isSelected = prev.targetFormats.includes(formatId);

      // If trying to add and already at max, don't allow
      if (!isSelected && prev.targetFormats.length >= MAX_PLATFORMS) {
        setError(`Maximum ${MAX_PLATFORMS} platforms can be selected at once. Please deselect one first.`);
        return prev;
      }

      // Clear error when making valid selection
      setError('');

      const newTargetFormats = isSelected
        ? prev.targetFormats.filter(f => f !== formatId)
        : [...prev.targetFormats, formatId];

      return {
        ...prev,
        targetFormats: newTargetFormats,
        platformSpecifics: newTargetFormats  // Keep in sync with targetFormats
      };
    });
  };

  const handleRepurpose = async () => {
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      const token = getAuthToken();

      // Build request payload - use imported content if available
      const requestPayload = importedContent
        ? {
            ...formData,
            blogUrl: '', // Clear URL since we're using direct content
            directContent: importedContent.content,
            sourceType: importedContent.sourceType,
            sourcePlatform: importedContent.platform,
            sourcePerformance: importedContent.performanceData,
          }
        : formData;

      const response = await axios.post(
        `${''}/api/content/repurpose`,
        requestPayload,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 600000 // 10 minute timeout
        }
      );

      const data = response.data.data;
      setRepurposedData(data);

      const successCount = data.formats?.filter((f: PlatformContent) => f.success).length || 0;
      const totalCount = data.formats?.length || 0;

      if (successCount === totalCount) {
        setSuccess(`Content repurposed into ${totalCount} formats!`);
      } else {
        setSuccess(`Content repurposed: ${successCount}/${totalCount} platforms successful.`);
      }

      // Notify completion
      contentGenerated('repurposed content', {
        formats: totalCount,
        successCount,
        platforms: data.summary?.platformsGenerated || formData.targetFormats
      });
    } catch (err: any) {
      // Handle Bad Gateway and other proxy timeout errors
      let errorData;
      const responseText = typeof err.response?.data === 'string' ? err.response.data : '';
      if (responseText.includes('Bad Gateway') || responseText.includes('Gateway')) {
        errorData = {
          type: 'GATEWAY_TIMEOUT',
          message: 'The AI service is taking too long. Please try again or use a shorter content.'
        };
      } else {
        errorData = err.response?.data || {
          type: err.code === 'ERR_NETWORK' ? 'NETWORK_ERROR' : err.code === 'ECONNABORTED' ? 'TIMEOUT' : 'UNKNOWN',
          message: err.message || 'Failed to repurpose content. Please try again.'
        };
      }
      setError(errorData);
      console.error('Content repurpose error:', err);

      // Notify failure
      contentGenerationFailed('content repurpose', errorData.message || 'Repurposing failed');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSuccess('Copied to clipboard!');
    setTimeout(() => setSuccess(''), 2000);
  };

  const exportAllContent = () => {
    if (!repurposedData || !repurposedData.formats) return;

    const content = `
CONTENT REPURPOSED FROM: ${repurposedData.originalContent?.url || formData.blogUrl}
Original Title: ${repurposedData.originalContent?.title || 'N/A'}
Original Word Count: ${repurposedData.originalContent?.wordCount || 'N/A'}
Generated: ${new Date(repurposedData.generated_at).toLocaleString()}
Total Platforms: ${repurposedData.summary?.totalFormats || repurposedData.formats.length}
Success Rate: ${repurposedData.summary?.successRate || '100%'}

${repurposedData.formats.map(item => `
========================================
PLATFORM: ${item.platformName || item.platform.toUpperCase()}
Character Count: ${item.characterCount}
Status: ${item.success ? 'Success' : 'Failed'}
========================================

${item.content}

${item.adaptationDetails ? `
ADAPTATION DETAILS:
- Target Audience: ${item.adaptationDetails.target_audience || 'N/A'}
- Tone Applied: ${item.adaptationDetails.tone_applied || 'N/A'}
` : ''}
`).join('\n')}

${repurposedData.recommendations ? `
========================================
RECOMMENDATIONS
========================================

Content Strategy:
${repurposedData.recommendations.content_strategy?.map((r, i) => `${i + 1}. ${r}`).join('\n') || 'N/A'}

Cross-Platform Tips:
${repurposedData.recommendations.cross_platform_tips?.map((r, i) => `${i + 1}. ${r}`).join('\n') || 'N/A'}
` : ''}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repurposed-content-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
          <RefreshCw className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white">Content Repurposer</h2>
          <p className="text-gray-400 text-sm">Transform one piece of content into multiple formats</p>
        </div>
      </div>

      {/* Form */}
      <div className="space-y-6">
        {/* Imported Content from Analytics */}
        {importedContent && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/30 rounded-xl"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-purple-500/30 rounded-lg">
                  <Zap className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h3 className="text-white font-semibold">High-Performing Content Imported</h3>
                  <p className="text-sm text-gray-400">From {importedContent.platform} • {importedContent.sourceType}</p>
                </div>
              </div>
              <button
                onClick={clearImportedContent}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="Clear imported content"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-3 mb-3">
              <p className="text-gray-300 text-sm line-clamp-3">{importedContent.content}</p>
            </div>

            {importedContent.performanceData && (
              <div className="flex flex-wrap gap-3 text-xs">
                {importedContent.performanceData.likes !== undefined && (
                  <span className="px-2 py-1 bg-pink-500/20 text-pink-400 rounded-full">
                    {importedContent.performanceData.likes.toLocaleString()} likes
                  </span>
                )}
                {importedContent.performanceData.comments !== undefined && (
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded-full">
                    {importedContent.performanceData.comments.toLocaleString()} comments
                  </span>
                )}
                {importedContent.performanceData.shares !== undefined && (
                  <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded-full">
                    {importedContent.performanceData.shares.toLocaleString()} shares
                  </span>
                )}
                {importedContent.performanceData.reach !== undefined && (
                  <span className="px-2 py-1 bg-orange-500/20 text-orange-400 rounded-full">
                    {importedContent.performanceData.reach.toLocaleString()} reach
                  </span>
                )}
              </div>
            )}

            {importedContent.hashtags && importedContent.hashtags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {importedContent.hashtags.slice(0, 5).map((tag, i) => (
                  <span key={i} className="text-xs text-purple-400">
                    {tag.startsWith('#') ? tag : `#${tag}`}
                  </span>
                ))}
                {importedContent.hashtags.length > 5 && (
                  <span className="text-xs text-gray-500">+{importedContent.hashtags.length - 5} more</span>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* Blog URL - only show if no imported content */}
        {!importedContent && (
          <div>
            <label className="block text-white font-medium mb-2">
              Blog URL <span className="text-red-400">*</span>
            </label>
            <input
              type="url"
              value={formData.blogUrl}
              onChange={(e) => setFormData({ ...formData, blogUrl: e.target.value })}
              placeholder="https://example.com/your-blog-post"
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <p className="text-sm text-gray-400 mt-1">Enter the URL of the blog post you want to repurpose</p>
          </div>
        )}

        {/* Optional Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-white font-medium mb-2">Audience Description (Optional)</label>
            <input
              type="text"
              value={formData.audienceDescription}
              onChange={(e) => setFormData({ ...formData, audienceDescription: e.target.value })}
              placeholder="e.g., Tech-savvy professionals"
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Tone (Optional)</label>
            <select
              value={formData.tone}
              onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="professional" className="bg-gray-800">Professional</option>
              <option value="casual" className="bg-gray-800">Casual</option>
              <option value="friendly" className="bg-gray-800">Friendly</option>
              <option value="engaging" className="bg-gray-800">Engaging</option>
              <option value="authoritative" className="bg-gray-800">Authoritative</option>
            </select>
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Language Preference (Optional)</label>
            <input
              type="text"
              value={formData.languagePreference}
              onChange={(e) => setFormData({ ...formData, languagePreference: e.target.value })}
              placeholder="e.g., English"
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-white font-medium mb-2">Localization Settings (Optional)</label>
            <input
              type="text"
              value={formData.localizationSettings}
              onChange={(e) => setFormData({ ...formData, localizationSettings: e.target.value })}
              placeholder="e.g., US English"
              className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        {/* Target Formats */}
        <div>
          <label className="block text-white font-medium mb-3">
            Target Formats{' '}
            <span className={`text-sm font-normal ${formData.targetFormats.length >= MAX_PLATFORMS ? 'text-yellow-400' : 'text-gray-400'}`}>
              ({formData.targetFormats.length}/{MAX_PLATFORMS} selected)
            </span>
          </label>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {targetFormats.map(format => {
              const isSelected = formData.targetFormats.includes(format.id);
              const isDisabled = !isSelected && formData.targetFormats.length >= MAX_PLATFORMS;

              return (
              <motion.button
                key={format.id}
                whileHover={isDisabled ? {} : { scale: 1.02 }}
                whileTap={isDisabled ? {} : { scale: 0.98 }}
                onClick={() => handleToggleTargetFormat(format.id)}
                disabled={isDisabled}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  isSelected
                    ? 'border-purple-500 bg-purple-500/20'
                    : isDisabled
                    ? 'border-white/10 bg-white/5 opacity-50 cursor-not-allowed'
                    : 'border-white/20 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="mt-1">{format.icon}</div>
                  <div>
                    <p className="text-sm text-white font-medium">{format.name}</p>
                    {format.maxChars && (
                      <p className="text-xs text-gray-400">Max: {format.maxChars} chars</p>
                    )}
                  </div>
                </div>
              </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <ErrorMessage
          error={error}
          onRetry={handleRepurpose}
          onDismiss={() => setError('')}
        />
      )}

      {success && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-4 bg-green-500/20 border border-green-500/50 rounded-lg text-green-300"
        >
          <CheckCircle className="w-5 h-5" />
          {success}
        </motion.div>
      )}

      {/* Generate Button */}
      {!isLoading ? (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleRepurpose}
          disabled={(!formData.blogUrl && !importedContent) || formData.targetFormats.length === 0}
          className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold text-lg hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          <Sparkles className="w-5 h-5" />
          {importedContent ? 'Repurpose High-Performer' : 'Repurpose Content'} ({formData.targetFormats.length} formats)
        </motion.button>
      ) : (
        <LoadingProgress
          operation={importedContent ? 'Repurposing High-Performing Content' : 'Repurposing Content'}
          stages={importedContent ? [
            { id: 'analyze', label: 'Analyzing imported content', duration: 4000 },
            { id: 'extract', label: 'Extracting key messages', duration: 5000 },
            { id: 'adapt', label: `Adapting for ${formData.targetFormats.length} platform${formData.targetFormats.length > 1 ? 's' : ''}`, duration: 15000 },
            { id: 'optimize', label: 'Optimizing for each format', duration: 8000 },
            { id: 'finalize', label: 'Final formatting', duration: 3000 }
          ] : [
            { id: 'fetch', label: 'Fetching blog content from URL', duration: 4000 },
            { id: 'analyze', label: 'Analyzing content structure', duration: 5000 },
            { id: 'extract', label: 'Extracting key messages', duration: 6000 },
            { id: 'adapt', label: `Adapting for ${formData.targetFormats.length} platform${formData.targetFormats.length > 1 ? 's' : ''}`, duration: 15000 },
            { id: 'optimize', label: 'Optimizing for each format', duration: 8000 },
            { id: 'finalize', label: 'Final formatting', duration: 3000 }
          ]}
        />
      )}

      {/* Repurposed Content */}
      {repurposedData && repurposedData.formats && (
        <motion.div
          id="generated-content-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 mt-8"
        >
          {/* Original Content Summary */}
          {repurposedData.originalContent && (
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <h4 className="text-sm font-medium text-gray-400 mb-2">Source Content</h4>
              <p className="text-white font-semibold">{repurposedData.originalContent.title}</p>
              <div className="flex gap-4 text-sm text-gray-400 mt-1">
                <span>{repurposedData.originalContent.wordCount} words</span>
                {repurposedData.originalContent.readingTime && (
                  <span>{repurposedData.originalContent.readingTime} read</span>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-bold text-white">Repurposed Content</h3>
              <p className="text-sm text-gray-400">
                {repurposedData.summary?.totalFormats || repurposedData.formats.length} platforms •{' '}
                {repurposedData.summary?.successRate || '100%'} success rate
              </p>
            </div>
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowApprovalModal(true)}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-colors flex items-center gap-2"
              >
                <FileCheck className="w-4 h-4" />
                Send for Approval
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={exportAllContent}
                className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export All
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {repurposedData.formats.map((item, index) => (
              <motion.div
                key={item.id || index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`bg-white/5 rounded-xl p-6 ${!item.success ? 'border border-red-500/30' : ''}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-lg font-semibold text-white capitalize">
                        {item.platformName || item.platform.replace(/-/g, ' ')}
                      </h4>
                      {!item.success && (
                        <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-xs rounded-full">
                          Failed
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-400">{item.characterCount} characters</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(item.content)}
                    className="text-purple-400 hover:text-purple-300 transition-colors"
                    title="Copy to clipboard"
                  >
                    <Copy className="w-5 h-5" />
                  </button>
                </div>

                <div className="bg-white/5 rounded-lg p-4 mb-4 max-h-96 overflow-y-auto">
                  <p className="text-gray-300 whitespace-pre-wrap text-sm">{item.content}</p>
                </div>

                {item.adaptationDetails && (
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <p className="text-xs font-medium text-gray-400">Adaptation Details:</p>
                    <div className="text-xs text-gray-500 space-y-1">
                      {item.adaptationDetails.target_audience && (
                        <p><span className="text-purple-400">Audience:</span> {item.adaptationDetails.target_audience}</p>
                      )}
                      {item.adaptationDetails.tone_applied && (
                        <p><span className="text-purple-400">Tone:</span> {item.adaptationDetails.tone_applied}</p>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Recommendations Section */}
          {repurposedData.recommendations && (
            <div className="bg-white/5 rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-4">Recommendations</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {repurposedData.recommendations.content_strategy && repurposedData.recommendations.content_strategy.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-purple-400 mb-2">Content Strategy</p>
                    <ul className="space-y-2">
                      {repurposedData.recommendations.content_strategy.map((rec, i) => (
                        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {repurposedData.recommendations.cross_platform_tips && repurposedData.recommendations.cross_platform_tips.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-purple-400 mb-2">Cross-Platform Tips</p>
                    <ul className="space-y-2">
                      {repurposedData.recommendations.cross_platform_tips.map((tip, i) => (
                        <li key={i} className="text-sm text-gray-400 flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Send for Approval Modal */}
      <SendForApprovalModal
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        generatorType="repurposed"
        generatedData={repurposedData}
        defaultTitle={repurposedData?.originalContent?.title || 'Repurposed Content'}
        onSuccess={(contentId) => {
          setSuccess('Content sent for approval successfully!');
          setTimeout(() => setSuccess(''), 3000);
        }}
      />
    </div>
  );
};

export default ContentRepurposer;
