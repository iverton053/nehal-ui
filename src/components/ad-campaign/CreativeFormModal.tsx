import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Save, Image, Video, Type, Link, Sparkles, Loader2, AlertTriangle, Upload, Trash2, CheckCircle
} from 'lucide-react';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';

interface CreativeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: () => void;
  creativeId?: string | null; // If provided, edit mode
  campaignId?: string; // Pre-fill campaign assignment
  platform?: string; // Pre-fill platform
}

interface UploadedFile {
  url: string;
  width: number;
  height: number;
  file_size: number;
  name: string;
  primary: boolean;
}

interface FormData {
  name: string;
  platform: string;
  format: string;
  headline: string;
  description: string;
  body_text: string;
  cta_text: string;
  final_url: string;
  display_url: string;
  image_url: string;
  uploaded_images: UploadedFile[];
  tags: string[];
}

const CreativeFormModal: React.FC<CreativeFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  creativeId,
  campaignId,
  platform: initialPlatform
}) => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    platform: initialPlatform || 'facebook_ads',
    format: 'single_image',
    headline: '',
    description: '',
    body_text: '',
    cta_text: 'Learn More',
    final_url: '',
    display_url: '',
    image_url: '',
    uploaded_images: [],
    tags: []
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tagInput, setTagInput] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEditMode = !!creativeId;

  // Fetch creative data if editing
  useEffect(() => {
    if (isOpen && creativeId) {
      fetchCreative();
    } else if (isOpen && !creativeId) {
      // Reset form for new creative
      setFormData({
        name: '',
        platform: initialPlatform || 'facebook_ads',
        format: 'single_image',
        headline: '',
        description: '',
        body_text: '',
        cta_text: 'Learn More',
        final_url: '',
        display_url: '',
        image_url: '',
        uploaded_images: [],
        tags: []
      });
      setErrors({});
      setUploadProgress(0);
    }
  }, [isOpen, creativeId, initialPlatform]);

  const fetchCreative = async () => {
    if (!creativeId) return;

    setLoading(true);
    try {
      const token = getAuthToken();
      const response = await axios.get(`/api/creatives/${creativeId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const creative = response.data.data;
      const existingImages: UploadedFile[] = (creative.assets?.images || []).map((img: any, idx: number) => ({
        url: img.url,
        width: img.width || 0,
        height: img.height || 0,
        file_size: img.file_size || 0,
        name: img.alt_text || `Image ${idx + 1}`,
        primary: img.primary || idx === 0
      }));

      setFormData({
        name: creative.name || '',
        platform: creative.platform || 'facebook_ads',
        format: creative.format || 'single_image',
        headline: creative.content?.headline || '',
        description: creative.content?.description || '',
        body_text: creative.content?.body_text || '',
        cta_text: creative.content?.cta_text || 'Learn More',
        final_url: creative.content?.final_url || '',
        display_url: creative.content?.display_url || '',
        image_url: creative.assets?.images?.[0]?.url || '',
        uploaded_images: existingImages,
        tags: creative.tags || []
      });
    } catch (err: any) {
      console.error('Failed to fetch creative:', err);
      setErrors({ fetch: 'Failed to load creative data' });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof FormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      handleChange('tags', [...formData.tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tag: string) => {
    handleChange('tags', formData.tags.filter(t => t !== tag));
  };

  // File upload handler
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setErrors(prev => ({ ...prev, upload: 'Please upload a valid image (JPG, PNG, GIF, or WebP)' }));
      return;
    }

    // Validate file size (max 30MB)
    const maxSize = 30 * 1024 * 1024;
    if (file.size > maxSize) {
      setErrors(prev => ({ ...prev, upload: 'File size must be less than 30MB' }));
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setErrors(prev => ({ ...prev, upload: '' }));

    try {
      const token = getAuthToken();
      const formDataUpload = new FormData();
      formDataUpload.append('file', file);

      const response = await axios.post('/api/files/upload', formDataUpload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const progress = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(progress);
        }
      });

      // Get image dimensions
      const img = new window.Image();
      const imageUrl = response.data.url || response.data.data?.url;

      img.onload = () => {
        const newImage: UploadedFile = {
          url: imageUrl,
          width: img.width,
          height: img.height,
          file_size: file.size,
          name: file.name,
          primary: formData.uploaded_images.length === 0
        };

        setFormData(prev => ({
          ...prev,
          uploaded_images: [...prev.uploaded_images, newImage],
          image_url: prev.uploaded_images.length === 0 ? imageUrl : prev.image_url
        }));
      };

      img.onerror = () => {
        // Still add the image even if we can't get dimensions
        const newImage: UploadedFile = {
          url: imageUrl,
          width: 1200,
          height: 628,
          file_size: file.size,
          name: file.name,
          primary: formData.uploaded_images.length === 0
        };

        setFormData(prev => ({
          ...prev,
          uploaded_images: [...prev.uploaded_images, newImage],
          image_url: prev.uploaded_images.length === 0 ? imageUrl : prev.image_url
        }));
      };

      img.src = imageUrl;
    } catch (err: any) {
      console.error('Upload failed:', err);
      setErrors(prev => ({ ...prev, upload: err.response?.data?.error || 'Upload failed' }));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeUploadedImage = (index: number) => {
    setFormData(prev => {
      const newImages = prev.uploaded_images.filter((_, i) => i !== index);
      // If removing primary, make first remaining image primary
      if (prev.uploaded_images[index]?.primary && newImages.length > 0) {
        newImages[0].primary = true;
      }
      return {
        ...prev,
        uploaded_images: newImages,
        image_url: newImages.length > 0 ? newImages[0].url : ''
      };
    });
  };

  const setPrimaryImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      uploaded_images: prev.uploaded_images.map((img, i) => ({
        ...img,
        primary: i === index
      })),
      image_url: prev.uploaded_images[index]?.url || prev.image_url
    }));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (!formData.headline.trim()) {
      newErrors.headline = 'Headline is required';
    }
    if (!formData.cta_text.trim()) {
      newErrors.cta_text = 'CTA text is required';
    }
    if (!formData.final_url.trim()) {
      newErrors.final_url = 'Landing page URL is required';
    } else if (!formData.final_url.match(/^https?:\/\//)) {
      newErrors.final_url = 'URL must start with http:// or https://';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    setSaving(true);
    try {
      const token = getAuthToken();
      // Use uploaded images if available, otherwise fall back to URL input
      const images = formData.uploaded_images.length > 0
        ? formData.uploaded_images.map(img => ({
            url: img.url,
            width: img.width,
            height: img.height,
            file_size: img.file_size,
            alt_text: img.name,
            primary: img.primary
          }))
        : formData.image_url
          ? [{
              url: formData.image_url,
              width: 1200,
              height: 628,
              file_size: 100000,
              primary: true
            }]
          : [];

      const payload = {
        name: formData.name,
        platform: formData.platform,
        format: formData.format,
        content: {
          headline: formData.headline,
          description: formData.description,
          body_text: formData.body_text,
          cta_text: formData.cta_text,
          final_url: formData.final_url,
          display_url: formData.display_url
        },
        assets: images.length > 0 ? { images } : undefined,
        tags: formData.tags,
        campaignId
      };

      if (isEditMode) {
        await axios.put(`/api/creatives/${creativeId}`, payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post('/api/creatives', payload, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }

      if (onSave) onSave();
      onClose();
    } catch (err: any) {
      console.error('Failed to save creative:', err);
      setErrors({ save: err.response?.data?.error || 'Failed to save creative' });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAI = async () => {
    if (!formData.final_url) {
      setErrors({ final_url: 'Please enter a landing page URL first' });
      return;
    }

    setGenerating(true);
    try {
      const token = getAuthToken();
      const response = await axios.post('/api/creatives/generate', {
        platform: formData.platform,
        format: formData.format,
        industry: 'General',
        target_audience: 'General audience',
        final_url: formData.final_url
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const generated = response.data.data;
      setFormData(prev => ({
        ...prev,
        name: generated.name || prev.name,
        headline: generated.content?.headline || prev.headline,
        description: generated.content?.description || prev.description,
        body_text: generated.content?.body_text || prev.body_text,
        cta_text: generated.content?.cta_text || prev.cta_text,
        tags: [...prev.tags, 'ai-generated']
      }));
    } catch (err: any) {
      console.error('Failed to generate AI creative:', err);
      setErrors({ generate: err.response?.data?.error || 'AI generation failed. Pro subscription required.' });
    } finally {
      setGenerating(false);
    }
  };

  const platforms = [
    { value: 'facebook_ads', label: 'Facebook', icon: '📘' },
    { value: 'instagram_ads', label: 'Instagram', icon: '📷' },
    { value: 'google_ads', label: 'Google Ads', icon: '🔍' },
    { value: 'linkedin_ads', label: 'LinkedIn', icon: '💼' },
    { value: 'twitter_ads', label: 'Twitter', icon: '🐦' },
    { value: 'pinterest_ads', label: 'Pinterest', icon: '📌' },
    { value: 'snapchat_ads', label: 'Snapchat', icon: '👻' }
  ];

  const formats = [
    { value: 'single_image', label: 'Single Image', icon: <Image className="w-4 h-4" /> },
    { value: 'single_video', label: 'Single Video', icon: <Video className="w-4 h-4" /> },
    { value: 'carousel', label: 'Carousel', icon: <Image className="w-4 h-4" /> },
    { value: 'text_only', label: 'Text Only', icon: <Type className="w-4 h-4" /> }
  ];

  const ctaOptions = [
    'Learn More', 'Shop Now', 'Sign Up', 'Get Started', 'Download',
    'Contact Us', 'Book Now', 'Apply Now', 'Get Quote', 'Subscribe'
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-3xl max-h-[90vh] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div className="flex items-center space-x-3">
              <Image className="w-6 h-6 text-purple-400" />
              <div>
                <h2 className="text-xl font-bold text-white">
                  {isEditMode ? 'Edit Creative' : 'Create New Creative'}
                </h2>
                <p className="text-gray-400 text-sm">
                  {isEditMode ? 'Update your ad creative' : 'Design an ad creative for your campaign'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-96">
              <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            </div>
          ) : (
            <>
              {/* Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)] space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Creative Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:ring-2 focus:ring-purple-500 ${
                        errors.name ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="e.g., Summer Sale - Image Ad"
                    />
                    {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Platform</label>
                    <select
                      value={formData.platform}
                      onChange={(e) => handleChange('platform', e.target.value)}
                      disabled={!!initialPlatform}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                    >
                      {platforms.map(p => (
                        <option key={p.value} value={p.value}>{p.icon} {p.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Format</label>
                    <select
                      value={formData.format}
                      onChange={(e) => handleChange('format', e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                    >
                      {formats.map(f => (
                        <option key={f.value} value={f.value}>{f.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* AI Generation */}
                <div className="p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Sparkles className="w-5 h-5 text-purple-400" />
                      <div>
                        <h4 className="font-medium text-white">AI Creative Generator</h4>
                        <p className="text-sm text-gray-400">Generate ad copy using AI (Pro feature)</p>
                      </div>
                    </div>
                    <button
                      onClick={handleGenerateAI}
                      disabled={generating}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg transition-colors flex items-center space-x-2"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Generate</span>
                        </>
                      )}
                    </button>
                  </div>
                  {errors.generate && (
                    <p className="text-red-400 text-sm mt-2">{errors.generate}</p>
                  )}
                </div>

                {/* Ad Copy */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Ad Copy</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Headline * <span className="text-gray-500">(max 40 chars)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={40}
                      value={formData.headline}
                      onChange={(e) => handleChange('headline', e.target.value)}
                      className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white ${
                        errors.headline ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="Catchy headline for your ad"
                    />
                    <div className="flex justify-between mt-1">
                      {errors.headline && <p className="text-red-400 text-sm">{errors.headline}</p>}
                      <p className="text-gray-500 text-sm ml-auto">{formData.headline.length}/40</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Description <span className="text-gray-500">(max 125 chars)</span>
                    </label>
                    <textarea
                      maxLength={125}
                      value={formData.description}
                      onChange={(e) => handleChange('description', e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white resize-none"
                      rows={2}
                      placeholder="Short description for your ad"
                    />
                    <p className="text-gray-500 text-sm text-right">{formData.description.length}/125</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Body Text <span className="text-gray-500">(optional)</span>
                    </label>
                    <textarea
                      value={formData.body_text}
                      onChange={(e) => handleChange('body_text', e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white resize-none"
                      rows={3}
                      placeholder="Longer description or details about your offer"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Call to Action *</label>
                    <select
                      value={formData.cta_text}
                      onChange={(e) => handleChange('cta_text', e.target.value)}
                      className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white ${
                        errors.cta_text ? 'border-red-500' : 'border-gray-600'
                      }`}
                    >
                      {ctaOptions.map(cta => (
                        <option key={cta} value={cta}>{cta}</option>
                      ))}
                    </select>
                    {errors.cta_text && <p className="text-red-400 text-sm mt-1">{errors.cta_text}</p>}
                  </div>
                </div>

                {/* URLs */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Links</h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Link className="w-4 h-4 inline mr-1" />
                      Landing Page URL *
                    </label>
                    <input
                      type="url"
                      value={formData.final_url}
                      onChange={(e) => handleChange('final_url', e.target.value)}
                      className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white ${
                        errors.final_url ? 'border-red-500' : 'border-gray-600'
                      }`}
                      placeholder="https://yourwebsite.com/landing-page"
                    />
                    {errors.final_url && <p className="text-red-400 text-sm mt-1">{errors.final_url}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Display URL <span className="text-gray-500">(shown in ad)</span>
                    </label>
                    <input
                      type="text"
                      value={formData.display_url}
                      onChange={(e) => handleChange('display_url', e.target.value)}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                      placeholder="yourwebsite.com/offer"
                    />
                  </div>
                </div>

                {/* Media Upload */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Media</h3>

                  {/* File Upload Area */}
                  <div
                    className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                      uploading ? 'border-purple-500 bg-purple-500/10' : 'border-gray-600 hover:border-gray-500'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={uploading}
                    />

                    {uploading ? (
                      <div className="space-y-3">
                        <Loader2 className="w-8 h-8 mx-auto text-purple-400 animate-spin" />
                        <p className="text-gray-400">Uploading... {uploadProgress}%</p>
                        <div className="w-full bg-gray-700 rounded-full h-2 max-w-xs mx-auto">
                          <div
                            className="bg-purple-500 h-2 rounded-full transition-all"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="space-y-2"
                      >
                        <Upload className="w-10 h-10 mx-auto text-gray-400" />
                        <p className="text-gray-300 font-medium">Click to upload image</p>
                        <p className="text-gray-500 text-sm">JPG, PNG, GIF, or WebP (max 30MB)</p>
                      </button>
                    )}
                  </div>

                  {errors.upload && (
                    <p className="text-red-400 text-sm flex items-center">
                      <AlertTriangle className="w-4 h-4 mr-1" />
                      {errors.upload}
                    </p>
                  )}

                  {/* Uploaded Images Grid */}
                  {formData.uploaded_images.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {formData.uploaded_images.map((img, idx) => (
                        <div
                          key={idx}
                          className={`relative group rounded-lg overflow-hidden border-2 ${
                            img.primary ? 'border-purple-500' : 'border-gray-700'
                          }`}
                        >
                          <img
                            src={img.url}
                            alt={img.name}
                            className="w-full aspect-video object-cover"
                          />

                          {/* Overlay */}
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(idx)}
                              className={`p-2 rounded-full ${
                                img.primary ? 'bg-purple-600' : 'bg-gray-700 hover:bg-gray-600'
                              }`}
                              title={img.primary ? 'Primary image' : 'Set as primary'}
                            >
                              <CheckCircle className="w-4 h-4 text-white" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeUploadedImage(idx)}
                              className="p-2 rounded-full bg-red-600 hover:bg-red-700"
                              title="Remove"
                            >
                              <Trash2 className="w-4 h-4 text-white" />
                            </button>
                          </div>

                          {/* Primary Badge */}
                          {img.primary && (
                            <div className="absolute top-2 left-2 px-2 py-1 bg-purple-600 text-white text-xs rounded">
                              Primary
                            </div>
                          )}

                          {/* Image Info */}
                          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                            <p className="text-white text-xs truncate">{img.name}</p>
                            <p className="text-gray-400 text-xs">{img.width}x{img.height}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Fallback URL Input */}
                  {formData.uploaded_images.length === 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Or enter image URL
                      </label>
                      <input
                        type="url"
                        value={formData.image_url}
                        onChange={(e) => handleChange('image_url', e.target.value)}
                        className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                        placeholder="https://example.com/image.jpg"
                      />
                      {formData.image_url && (
                        <div className="mt-3 aspect-video bg-gray-800 rounded-lg overflow-hidden max-w-sm">
                          <img
                            src={formData.image_url}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Tags */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-white">Tags</h3>

                  <div className="flex flex-wrap gap-2 mb-2">
                    {formData.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-purple-600/20 text-purple-300 rounded-full text-sm flex items-center"
                      >
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="ml-2 text-purple-400 hover:text-purple-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white"
                      placeholder="Add a tag"
                    />
                    <button
                      onClick={addTag}
                      className="px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                    >
                      Add
                    </button>
                  </div>
                </div>

                {/* Errors */}
                {errors.save && (
                  <div className="p-4 bg-red-900/20 border border-red-500/30 rounded-lg flex items-center text-red-400">
                    <AlertTriangle className="w-5 h-5 mr-2" />
                    {errors.save}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end p-6 border-t border-gray-700 space-x-3">
                <button
                  onClick={onClose}
                  className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 text-white rounded-lg transition-colors"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>{isEditMode ? 'Update Creative' : 'Create Creative'}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default CreativeFormModal;
