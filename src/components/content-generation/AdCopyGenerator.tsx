import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  Send,
  Copy,
  Download,
  Sparkles,
  Loader,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Globe,
  Users,
  Image as ImageIcon,
  Clock,
  History,
  FolderOpen,
  FileCheck,
  Upload,
  X,
  Film
} from 'lucide-react';
import axios from 'axios';
import LoadingProgress from './LoadingProgress';
import ErrorMessage from './ErrorMessage';
import { API_BASE_URL, getAuthHeaders } from '../../config/api';
import ContentGenerationToolbar from './shared/ContentGenerationToolbar';
import ContentHistoryPanel from './shared/ContentHistoryPanel';
import ContentTemplatesPanel from './shared/ContentTemplatesPanel';
import AutocompleteInput from './shared/AutocompleteInput';
import SendForApprovalModal from './shared/SendForApprovalModal';
import BrandAssetPicker from './shared/BrandAssetPicker';
import { useContentDefaults } from '../../hooks/useContentDefaults';
import { useAppNotifications } from '../../hooks/useAppNotifications';
import { useBrandAssetsForContent } from '../../hooks/useBrandAssetsForContent';
import { fileStorage } from '../../services/fileStorageService';
import { useFormPersistence, useResultPersistence } from '../../hooks/useFormPersistence';

// Updated interface to match backend schema exactly
interface AdCopyFormData {
  product_name: string;
  product_description: string;
  pain_points: string;
  region: string;
  tone: string;
  language: string;
  platforms: string[];  // Changed to array
  ab_testing: 'yes' | 'no';
  ad_goal: string;
  profession?: string;
  call_to_action?: string;
  image_video_urls?: string[];
}

interface GeneratedAdCopy {
  status: string;
  timestamp?: string;
  request_id?: string;
  metadata?: {
    product_name: string;
    selected_platforms: string[];
    ab_testing_enabled: boolean;
    region: string;
    language: string;
    ad_goal: string;
    tone: string;
    target_audience?: string;
    call_to_action?: string;
    visual_references?: string[];
  };
  platforms: {
    [key: string]: {
      main_copy: {
        content: string;
        generated_at: string;
      };
      ab_variations?: Array<{
        content: string;
        generated_at: string;
      }>;
      platform_status: string;
    };
  };
  summary?: {
    total_platforms_processed: number;
    platforms_with_main_copy: number;
    platforms_with_ab_testing: number;
    total_main_copies: number;
    total_ab_variations: number;
    total_ad_copies: number;
  };
}

const AdCopyGenerator: React.FC = () => {
  // Use form persistence to keep data across section switches
  const { formData, setFormData, resetForm } = useFormPersistence<AdCopyFormData>(
    'ad-copy-generator',
    {
      product_name: '',
      product_description: '',
      pain_points: '',
      region: '',
      tone: 'professional',
      language: 'English',
      platforms: ['google'],
      ab_testing: 'no',
      ad_goal: 'conversions',
      profession: '',
      call_to_action: '',
      image_video_urls: []
    }
  );

  // Use result persistence to keep generated content across section switches
  const { result: generatedContent, setResult: setGeneratedContent } = useResultPersistence<GeneratedAdCopy>(
    'ad-copy-generator'
  );

  const [imageUrlInput, setImageUrlInput] = useState('');

  // File upload state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ file: File; url: string; preview?: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // History and Templates state
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [showTemplatesPanel, setShowTemplatesPanel] = useState(false);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | undefined>(undefined);
  const [isFavorite, setIsFavorite] = useState(false);
  const [defaultsApplied, setDefaultsApplied] = useState(false);

  // Send for Approval state
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // Brand Assets integration
  const [brandContext, setBrandContext] = useState('');
  const { getBrandContextText, hasBrandAssets } = useBrandAssetsForContent();

  // Load user defaults
  const { merged: defaults, isLoading: defaultsLoading, getFieldDefault } = useContentDefaults('ad-copy');

  // Notifications - only for completion/failure of long operations
  const { contentGenerated, contentGenerationFailed } = useAppNotifications();

  // Apply defaults on initial load
  useEffect(() => {
    if (!defaultsLoading && !defaultsApplied && defaults) {
      setFormData(prev => ({
        ...prev,
        product_name: prev.product_name || getFieldDefault('product_name', ''),
        region: prev.region || getFieldDefault('region', ''),
        tone: prev.tone || getFieldDefault('tone', 'professional'),
        language: prev.language || getFieldDefault('language', 'English'),
        platforms: prev.platforms.length > 0 ? prev.platforms : (getFieldDefault('platforms', ['google']) || ['google']),
        ad_goal: prev.ad_goal || getFieldDefault('ad_goal', 'conversions'),
        profession: prev.profession || getFieldDefault('target_audience', '')
      }));
      setDefaultsApplied(true);
    }
  }, [defaultsLoading, defaultsApplied, defaults, getFieldDefault]);

  const availablePlatforms = [
    { id: 'google', name: 'Google Ads', icon: '🔍' },
    { id: 'facebook', name: 'Facebook Ads', icon: '📘' },
    { id: 'instagram', name: 'Instagram Ads', icon: '📸' },
    { id: 'linkedin', name: 'LinkedIn Ads', icon: '💼' }
  ];

  const tones = [
    { value: 'friendly', label: 'Friendly' },
    { value: 'professional', label: 'Professional' },
    { value: 'humorous', label: 'Humorous' },
    { value: 'urgent', label: 'Urgent' },
    { value: 'inspirational', label: 'Inspirational' }
  ];

  const adGoals = [
    { value: 'awareness', label: 'Brand Awareness' },
    { value: 'lead generation', label: 'Lead Generation' },
    { value: 'conversions', label: 'Conversions' },
    { value: 'engagement', label: 'Engagement' },
    { value: 'event promotion', label: 'Event Promotion' }
  ];

  const languages = [
    'English', 'Spanish', 'French', 'German', 'Italian',
    'Portuguese', 'Hindi', 'Hinglish', 'Chinese', 'Japanese'
  ];

  const handleInputChange = (field: keyof AdCopyFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Handler for loading content from history
  const handleLoadFromHistory = (data: any, parameters: any, historyId: string, favorite: boolean) => {
    // Load the form data from history parameters
    setFormData({
      product_name: parameters.product_name || '',
      product_description: parameters.product_description || '',
      pain_points: parameters.pain_points || '',
      region: parameters.region || '',
      tone: parameters.tone || 'professional',
      language: parameters.language || 'English',
      platforms: parameters.platforms || ['google'],
      ab_testing: parameters.ab_testing || 'no',
      ad_goal: parameters.ad_goal || 'conversions',
      profession: parameters.profession || '',
      call_to_action: parameters.call_to_action || '',
      image_video_urls: parameters.image_video_urls || []
    });

    // Load the generated result
    if (data) {
      setGeneratedContent(data);
    }

    setCurrentHistoryId(historyId);
    setIsFavorite(favorite);
  };

  // Handler for loading template
  const handleLoadTemplate = (inputConfig: any, _templateId: string) => {
    setFormData({
      product_name: inputConfig.product_name || '',
      product_description: inputConfig.product_description || '',
      pain_points: inputConfig.pain_points || '',
      region: inputConfig.region || '',
      tone: inputConfig.tone || 'professional',
      language: inputConfig.language || 'English',
      platforms: inputConfig.platforms || ['google'],
      ab_testing: inputConfig.ab_testing || 'no',
      ad_goal: inputConfig.ad_goal || 'conversions',
      profession: inputConfig.profession || '',
      call_to_action: inputConfig.call_to_action || '',
      image_video_urls: inputConfig.image_video_urls || []
    });
    setSuccess('Template loaded successfully!');
    setTimeout(() => setSuccess(''), 3000);
  };

  const handlePlatformToggle = (platformId: string) => {
    setFormData(prev => {
      const platforms = prev.platforms.includes(platformId)
        ? prev.platforms.filter(p => p !== platformId)
        : [...prev.platforms, platformId];
      return { ...prev, platforms };
    });
  };

  const handleAddImageUrl = () => {
    if (imageUrlInput.trim()) {
      setFormData(prev => ({
        ...prev,
        image_video_urls: [...(prev.image_video_urls || []), imageUrlInput.trim()]
      }));
      setImageUrlInput('');
    }
  };

  const handleRemoveImageUrl = (url: string) => {
    setFormData(prev => ({
      ...prev,
      image_video_urls: (prev.image_video_urls || []).filter(u => u !== url)
    }));
    // Also remove from uploadedFiles if it exists there
    setUploadedFiles(prev => prev.filter(f => f.url !== url));
  };

  // File upload handlers
  const allowedFileTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
    'video/mp4', 'video/webm', 'video/quicktime'
  ];

  const validateUploadFile = (file: File): string | null => {
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return `File "${file.name}" exceeds 50MB limit`;
    }
    if (!allowedFileTypes.includes(file.type)) {
      return `File type "${file.type}" is not supported. Use images (JPG, PNG, GIF, WEBP, SVG) or videos (MP4, WEBM, MOV)`;
    }
    return null;
  };

  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const currentCount = (formData.image_video_urls || []).length;
    const maxFiles = 10;

    if (currentCount + fileArray.length > maxFiles) {
      setError(`Maximum ${maxFiles} files allowed. You have ${currentCount} and trying to add ${fileArray.length}.`);
      return;
    }

    // Validate files
    for (const file of fileArray) {
      const validationError = validateUploadFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setUploadingFiles(fileArray);

    // Upload files one by one
    for (const file of fileArray) {
      const fileId = `${file.name}_${Date.now()}`;
      setUploadProgress(prev => ({ ...prev, [fileId]: 0 }));

      try {
        const uploadedFile = await fileStorage.uploadFile({
          file,
          folder: 'ad-copy-assets',
          onProgress: (progress) => {
            setUploadProgress(prev => ({ ...prev, [fileId]: progress }));
          }
        });

        // Create preview URL for images
        let preview: string | undefined;
        if (file.type.startsWith('image/')) {
          preview = URL.createObjectURL(file);
        }

        // Add to uploaded files list
        setUploadedFiles(prev => [...prev, { file, url: uploadedFile.url, preview }]);

        // Add URL to form data
        setFormData(prev => ({
          ...prev,
          image_video_urls: [...(prev.image_video_urls || []), uploadedFile.url]
        }));

        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[fileId];
          return newProgress;
        });
      } catch (err: any) {
        setError(`Failed to upload "${file.name}": ${err.message}`);
        setUploadProgress(prev => {
          const newProgress = { ...prev };
          delete newProgress[fileId];
          return newProgress;
        });
      }
    }

    setUploadingFiles([]);
  }, [formData.image_video_urls]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const isUploading = Object.keys(uploadProgress).length > 0;

  const handleGenerate = async () => {
    setError('');
    setSuccess('');
    setIsLoading(true);
    setCurrentHistoryId(undefined);
    setIsFavorite(false);

    try {
      // Prepare data matching backend schema
      const requestData = {
        product_name: formData.product_name,
        product_description: formData.product_description,
        pain_points: formData.pain_points,
        region: formData.region,
        tone: formData.tone,
        language: formData.language,
        platforms: formData.platforms,
        ab_testing: formData.ab_testing,
        ad_goal: formData.ad_goal,
        ...(formData.profession && { profession: formData.profession }),
        ...(formData.call_to_action && { call_to_action: formData.call_to_action }),
        ...(formData.image_video_urls && formData.image_video_urls.length > 0 && {
          image_video_urls: formData.image_video_urls
        })
      };

      const response = await axios.post(
        `${API_BASE_URL}/content/generate-ad-copy`,
        requestData,
        {
          headers: getAuthHeaders(),
          withCredentials: true,
          timeout: 600000 // 10 minute timeout
        }
      );

      setGeneratedContent(response.data.data || response.data);
      setSuccess('Ad copy generated successfully!');

      // Notify completion
      const resultData = response.data.data || response.data;
      const totalAds = resultData.summary?.total_ad_copies || formData.platforms.length;
      contentGenerated('ad copy', {
        platforms: formData.platforms.length,
        totalAds,
        productName: formData.product_name
      });
    } catch (err: any) {
      // Handle Bad Gateway and other proxy timeout errors
      let errorData;
      const responseText = typeof err.response?.data === 'string' ? err.response.data : '';
      if (responseText.includes('Bad Gateway') || responseText.includes('Gateway')) {
        errorData = {
          type: 'GATEWAY_TIMEOUT',
          message: 'The AI service is taking too long. Please try again or use a shorter prompt.'
        };
      } else {
        errorData = err.response?.data || {
          type: err.code === 'ERR_NETWORK' ? 'NETWORK_ERROR' : err.code === 'ECONNABORTED' ? 'TIMEOUT' : 'UNKNOWN',
          message: err.message || 'Failed to generate ad copy. Please try again.'
        };
      }
      setError(errorData);
      console.error('Ad copy generation error:', err);

      // Notify failure
      contentGenerationFailed('ad copy', errorData.message || 'Generation failed');
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setSuccess('Copied to clipboard!');
    setTimeout(() => setSuccess(''), 2000);
  };

  const exportContent = () => {
    if (!generatedContent) return;

    let content = `AD COPY GENERATED FOR: ${formData.product_name}\n`;
    content += `Region: ${formData.region}\n`;
    content += `Tone: ${formData.tone}\n`;
    content += `Language: ${formData.language}\n`;
    content += `Goal: ${formData.ad_goal}\n`;
    content += `A/B Testing: ${formData.ab_testing}\n\n`;

    Object.entries(generatedContent.platforms || {}).forEach(([platform, data]) => {
      content += `\n=== ${platform.toUpperCase()} ===\n\n`;
      if (data.main_copy) {
        content += `Main Copy:\n${data.main_copy.content}\n\n`;
      }
      if (data.ab_variations && data.ab_variations.length > 0) {
        content += `A/B Test Variations:\n`;
        data.ab_variations.forEach((variation, idx) => {
          content += `\nVariation ${idx + 1}:\n${variation.content}\n`;
        });
      }
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ad-copy-${formData.product_name.replace(/\s+/g, '-').toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const isFormValid = () => {
    return formData.product_name &&
           formData.product_description &&
           formData.pain_points &&
           formData.region &&
           formData.platforms.length > 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Target className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">Ad Copy Generator</h2>
            <p className="text-gray-400 text-sm">Create compelling ad copy for multiple platforms with A/B testing</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistoryPanel(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-200 bg-white/10 rounded-lg border border-white/20 hover:bg-white/20 transition-colors"
          >
            <History className="w-4 h-4" />
            History
          </button>
          <button
            onClick={() => setShowTemplatesPanel(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-200 bg-white/10 rounded-lg border border-white/20 hover:bg-white/20 transition-colors"
          >
            <FolderOpen className="w-4 h-4" />
            Templates
          </button>
        </div>
      </div>

      {/* Brand Assets Integration */}
      {hasBrandAssets && (
        <div className="mb-6">
          <BrandAssetPicker
            onBrandContextChange={setBrandContext}
            compact={true}
            showPreview={true}
          />
        </div>
      )}

      {/* Form */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Product Name */}
        <div>
          <AutocompleteInput
            value={formData.product_name}
            onChange={(value) => handleInputChange('product_name', value)}
            field="product_name"
            contentType="ad-copy"
            label="Product/Service Name"
            placeholder="e.g., ProFit Smart Watch Ultra"
            required
          />
        </div>

        {/* Region */}
        <div>
          <AutocompleteInput
            value={formData.region}
            onChange={(value) => handleInputChange('region', value)}
            field="region"
            contentType="ad-copy"
            label="Region/Location"
            placeholder="e.g., San Francisco, California, USA"
            required
          />
        </div>

        {/* Product Description */}
        <div className="lg:col-span-2">
          <label className="block text-white font-medium mb-2">
            Product Description <span className="text-red-400">*</span>
          </label>
          <textarea
            value={formData.product_description}
            onChange={(e) => handleInputChange('product_description', e.target.value)}
            placeholder="e.g., Advanced fitness tracking smartwatch with GPS, heart rate monitoring, sleep analysis, and 7-day battery life. Compatible with iOS and Android."
            rows={3}
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* Pain Points */}
        <div className="lg:col-span-2">
          <label className="block text-white font-medium mb-2">
            Pain Points <span className="text-red-400">*</span>
          </label>
          <textarea
            value={formData.pain_points}
            onChange={(e) => handleInputChange('pain_points', e.target.value)}
            placeholder="e.g., Lack of fitness motivation, inaccurate health tracking, short battery life in current devices"
            rows={2}
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* Target Audience/Profession */}
        <div>
          <AutocompleteInput
            value={formData.profession || ''}
            onChange={(value) => handleInputChange('profession', value)}
            field="target_audience"
            contentType="ad-copy"
            label="Target Audience (Optional)"
            placeholder="e.g., Busy professionals aged 25-45"
          />
        </div>

        {/* Call to Action */}
        <div>
          <label className="block text-white font-medium mb-2">Call to Action (Optional)</label>
          <input
            type="text"
            value={formData.call_to_action}
            onChange={(e) => handleInputChange('call_to_action', e.target.value)}
            placeholder="e.g., Start Your Fitness Journey Today"
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        {/* Tone */}
        <div>
          <label className="block text-white font-medium mb-2">Tone</label>
          <select
            value={formData.tone}
            onChange={(e) => handleInputChange('tone', e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {tones.map(tone => (
              <option key={tone.value} value={tone.value} className="bg-gray-800">
                {tone.label}
              </option>
            ))}
          </select>
        </div>

        {/* Language */}
        <div>
          <label className="block text-white font-medium mb-2">Language</label>
          <select
            value={formData.language}
            onChange={(e) => handleInputChange('language', e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {languages.map(lang => (
              <option key={lang} value={lang} className="bg-gray-800">
                {lang}
              </option>
            ))}
          </select>
        </div>

        {/* Ad Goal */}
        <div>
          <label className="block text-white font-medium mb-2">Ad Goal</label>
          <select
            value={formData.ad_goal}
            onChange={(e) => handleInputChange('ad_goal', e.target.value)}
            className="w-full bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {adGoals.map(goal => (
              <option key={goal.value} value={goal.value} className="bg-gray-800">
                {goal.label}
              </option>
            ))}
          </select>
        </div>

        {/* A/B Testing */}
        <div>
          <label className="block text-white font-medium mb-2">A/B Testing</label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="ab_testing"
                value="yes"
                checked={formData.ab_testing === 'yes'}
                onChange={(e) => handleInputChange('ab_testing', 'yes')}
                className="w-4 h-4 text-purple-600"
              />
              <span className="text-white">Yes</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="ab_testing"
                value="no"
                checked={formData.ab_testing === 'no'}
                onChange={(e) => handleInputChange('ab_testing', 'no')}
                className="w-4 h-4 text-purple-600"
              />
              <span className="text-white">No</span>
            </label>
          </div>
        </div>

        {/* Platforms - Multi-select */}
        <div className="lg:col-span-2">
          <label className="block text-white font-medium mb-2">
            Platforms <span className="text-red-400">*</span> (Select 1-4)
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {availablePlatforms.map(platform => (
              <motion.div
                key={platform.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => handlePlatformToggle(platform.id)}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                  formData.platforms.includes(platform.id)
                    ? 'border-purple-500 bg-purple-500/20'
                    : 'border-white/20 bg-white/5 hover:border-white/40'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{platform.icon}</span>
                  <span className="text-white font-medium text-sm">{platform.name}</span>
                </div>
                {formData.platforms.includes(platform.id) && (
                  <CheckCircle className="w-5 h-5 text-purple-400 mt-2" />
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Image/Video Upload */}
        <div className="lg:col-span-2">
          <label className="block text-white font-medium mb-2">
            Images/Videos (Optional)
            <span className="text-gray-400 text-sm font-normal ml-2">Max 10 files, 50MB each</span>
          </label>

          {/* Upload Dropzone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
              isDragOver
                ? 'border-purple-400 bg-purple-500/10'
                : 'border-white/30 hover:border-purple-400/50 hover:bg-white/5'
            } ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/mp4,video/webm,video/quicktime"
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
            />
            <Upload className={`w-10 h-10 mx-auto mb-3 ${isDragOver ? 'text-purple-400' : 'text-gray-400'}`} />
            <p className="text-white font-medium mb-1">
              {isDragOver ? 'Drop files here' : 'Drag & drop files or click to browse'}
            </p>
            <p className="text-gray-400 text-sm">
              Supports JPG, PNG, GIF, WEBP, SVG, MP4, WEBM, MOV
            </p>
          </div>

          {/* Upload Progress */}
          {Object.keys(uploadProgress).length > 0 && (
            <div className="mt-4 space-y-2">
              {Object.entries(uploadProgress).map(([fileId, progress]) => (
                <div key={fileId} className="bg-white/5 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-300 truncate max-w-[70%]">
                      {fileId.split('_')[0]}
                    </span>
                    <span className="text-sm text-purple-400">{Math.round(progress)}%</span>
                  </div>
                  <div className="w-full bg-white/10 rounded-full h-2">
                    <motion.div
                      className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Uploaded Files Preview */}
          {uploadedFiles.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {uploadedFiles.map((uploadedFile, index) => (
                <div
                  key={index}
                  className="relative group bg-white/5 rounded-lg overflow-hidden border border-white/10"
                >
                  {uploadedFile.preview ? (
                    <img
                      src={uploadedFile.preview}
                      alt={uploadedFile.file.name}
                      className="w-full h-24 object-cover"
                    />
                  ) : (
                    <div className="w-full h-24 flex items-center justify-center bg-purple-500/10">
                      <Film className="w-8 h-8 text-purple-400" />
                    </div>
                  )}
                  <div className="p-2">
                    <p className="text-xs text-gray-300 truncate" title={uploadedFile.file.name}>
                      {uploadedFile.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(uploadedFile.file.size)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveImageUrl(uploadedFile.url);
                    }}
                    className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Show count */}
          {(formData.image_video_urls || []).length > 0 && (
            <p className="mt-2 text-sm text-gray-400">
              {(formData.image_video_urls || []).length} of 10 files uploaded
            </p>
          )}
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <ErrorMessage
          error={error}
          onRetry={handleGenerate}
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
          onClick={handleGenerate}
          disabled={!isFormValid() || isUploading}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold text-lg hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
        >
          <Sparkles className="w-5 h-5" />
          Generate Ad Copy for {formData.platforms.length} Platform{formData.platforms.length > 1 ? 's' : ''}
        </motion.button>
      ) : (
        <LoadingProgress
          operation={`Generating Ad Copy${formData.ab_testing === 'yes' ? ' with A/B Testing' : ''}`}
          stages={[
            { id: 'init', label: 'Initializing request', duration: 2000 },
            { id: 'ai', label: 'AI analyzing your requirements', duration: 8000 },
            { id: 'generate', label: `Generating content for ${formData.platforms.length} platform${formData.platforms.length > 1 ? 's' : ''}`, duration: 15000 },
            ...(formData.ab_testing === 'yes' ? [{ id: 'ab', label: 'Creating A/B test variations', duration: 10000 }] : []),
            { id: 'finalize', label: 'Finalizing and formatting', duration: 3000 }
          ]}
        />
      )}

      {/* Generated Content */}
      {generatedContent && generatedContent.platforms && (
        <motion.div
          id="generated-content-section"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 mt-8"
        >
          {/* Toolbar with History, Templates, Export, Favorite */}
          <ContentGenerationToolbar
            contentType="ad-copy"
            generatedData={generatedContent}
            historyId={currentHistoryId}
            isFavorite={isFavorite}
            onFavoriteChange={setIsFavorite}
            onShowHistory={() => setShowHistoryPanel(true)}
            onShowTemplates={() => setShowTemplatesPanel(true)}
            title={formData.product_name || 'Ad Copy'}
          />

          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-white">Generated Ad Copy</h3>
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
                onClick={exportContent}
                className="px-4 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export
              </motion.button>
            </div>
          </div>

          {/* Metadata Display */}
          {generatedContent.metadata && (
            <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 rounded-xl p-6 border border-blue-500/20">
              <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-blue-400" />
                Campaign Details
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-gray-400 text-xs">
                    <Globe className="w-3 h-3" />
                    Region
                  </div>
                  <div className="text-white text-sm">{generatedContent.metadata.region || 'N/A'}</div>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1 text-gray-400 text-xs">
                    <Users className="w-3 h-3" />
                    Target Audience
                  </div>
                  <div className="text-white text-sm truncate" title={generatedContent.metadata.target_audience}>
                    {generatedContent.metadata.target_audience || 'N/A'}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-gray-400 text-xs">Ad Goal</div>
                  <div className="text-white text-sm capitalize">{generatedContent.metadata.ad_goal || 'N/A'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-gray-400 text-xs">Tone</div>
                  <div className="text-white text-sm capitalize">{generatedContent.metadata.tone || 'N/A'}</div>
                </div>
              </div>

              {/* CTA and Visual References */}
              <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                {generatedContent.metadata.call_to_action && (
                  <div className="space-y-1">
                    <div className="text-gray-400 text-xs">Call to Action</div>
                    <div className="text-purple-300 text-sm font-medium">"{generatedContent.metadata.call_to_action}"</div>
                  </div>
                )}
                {generatedContent.metadata.visual_references && generatedContent.metadata.visual_references.length > 0 && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-gray-400 text-xs">
                      <ImageIcon className="w-3 h-3" />
                      Visual References
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {generatedContent.metadata.visual_references.map((ref, idx) => (
                        <a
                          key={idx}
                          href={ref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 bg-purple-500/20 text-purple-300 rounded text-xs hover:bg-purple-500/30 transition-colors truncate max-w-[150px]"
                          title={ref}
                        >
                          Asset {idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Timestamp */}
              {generatedContent.timestamp && (
                <div className="mt-3 pt-3 border-t border-white/10 flex items-center gap-2 text-gray-500 text-xs">
                  <Clock className="w-3 h-3" />
                  Generated at {new Date(generatedContent.timestamp).toLocaleString()}
                </div>
              )}
            </div>
          )}

          {/* Platform Results */}
          {Object.entries(generatedContent.platforms).map(([platform, data]) => (
            <div key={platform} className="bg-white/5 rounded-xl p-6 space-y-4">
              <h4 className="text-lg font-semibold text-white capitalize flex items-center gap-2">
                {availablePlatforms.find(p => p.id === platform)?.icon} {platform} Ads
              </h4>

              {/* Main Copy */}
              {data.main_copy && (
                <div className="bg-white/5 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-400">Main Copy</span>
                    <button
                      onClick={() => copyToClipboard(data.main_copy.content)}
                      className="text-purple-400 hover:text-purple-300 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <pre className="text-gray-300 whitespace-pre-wrap text-sm">{data.main_copy.content}</pre>
                </div>
              )}

              {/* A/B Variations */}
              {data.ab_variations && data.ab_variations.length > 0 && (
                <div className="space-y-3">
                  <h5 className="text-sm font-semibold text-gray-400">A/B Test Variations</h5>
                  {data.ab_variations.map((variation, idx) => (
                    <div key={idx} className="bg-white/5 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-400">Variation {idx + 1}</span>
                        <button
                          onClick={() => copyToClipboard(variation.content)}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                      <pre className="text-gray-300 whitespace-pre-wrap text-sm">{variation.content}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {/* Summary Stats */}
          {generatedContent.summary && (
            <div className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-xl p-6 border border-purple-500/20">
              <h4 className="text-lg font-semibold text-white mb-4">Summary</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-2xl font-bold text-purple-400">
                    {generatedContent.summary.total_platforms_processed || 0}
                  </div>
                  <div className="text-sm text-gray-400">Platforms</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-pink-400">
                    {generatedContent.summary.total_ad_copies || 0}
                  </div>
                  <div className="text-sm text-gray-400">Total Ads</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-blue-400">
                    {generatedContent.summary.total_main_copies || 0}
                  </div>
                  <div className="text-sm text-gray-400">Main Copies</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-green-400">
                    {generatedContent.summary.total_ab_variations || 0}
                  </div>
                  <div className="text-sm text-gray-400">A/B Variations</div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* History Panel */}
      <ContentHistoryPanel
        contentType="ad-copy"
        isOpen={showHistoryPanel}
        onClose={() => setShowHistoryPanel(false)}
        onLoadContent={handleLoadFromHistory}
      />

      {/* Templates Panel */}
      <ContentTemplatesPanel
        contentType="ad-copy"
        isOpen={showTemplatesPanel}
        onClose={() => setShowTemplatesPanel(false)}
        onLoadTemplate={handleLoadTemplate}
        currentInputConfig={formData}
      />

      {/* Send for Approval Modal */}
      <SendForApprovalModal
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        generatorType="ad-copy"
        generatedData={generatedContent}
        defaultTitle={formData.product_name ? `${formData.product_name} - Ad Copy` : 'Ad Copy'}
        defaultPlatform={formData.platforms.length === 1 ? formData.platforms[0] : undefined}
        onSuccess={(contentId) => {
          setSuccess('Content sent for approval successfully!');
          setTimeout(() => setSuccess(''), 3000);
        }}
      />
    </div>
  );
};

export default AdCopyGenerator;
