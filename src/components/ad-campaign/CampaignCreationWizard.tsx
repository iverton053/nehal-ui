import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import { useToast } from '../../contexts/ToastContext';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Target,
  Users,
  Sparkles,
  DollarSign,
  Calendar,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  MapPin,
  TrendingUp,
  Eye,
  Heart,
  ShoppingCart,
  Download,
  Play,
  MessageCircle,
  Share,
  Plus,
  Minus,
  Check,
  AlertCircle,
  Info,
  Zap,
  Brain,
  Link,
  Loader2,
  Settings,
  Upload,
  Image as ImageIcon,
  Video,
  Trash2,
  FolderOpen,
  ExternalLink,
  History,
  FileText,
  Star
} from 'lucide-react';
import DaypartingCalendar from './DaypartingCalendar';
import CampaignPreview from './CampaignPreview';
import CreativeLibrary from './CreativeLibrary';
import CreativeFormModal from './CreativeFormModal';

interface AdAccount {
  platform: string;
  account_id: string;
  account_name: string;
  currency: string;
  is_active: boolean;
}

interface CampaignCreationWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onCampaignCreate: (campaignData: any) => void;
  initialData?: Partial<CampaignData> | null; // For duplicating campaigns
}

interface CampaignData {
  // Campaign Basics
  name: string;
  objective: string;
  platform: string[];
  accountId: string;

  // Budget & Scheduling
  budgetType: 'daily' | 'lifetime';
  budget: number;
  bidStrategy: string;
  startDate: string;
  endDate: string;

  // Audience Targeting
  locations: string[];
  ageRange: { min: number; max: number };
  gender: string;
  languages: string[];
  interests: string[];
  behaviors: string[];
  customAudiences: string[];
  lookalikes: string[];

  // Ad Placement & Format
  placements: string[];
  devices: string[];
  adFormat: string;

  // Creative
  headlines: string[];
  descriptions: string[];
  callToAction: string;
  landingPageUrl: string;

  // Media Assets
  images: Array<{
    id: string;
    url: string;
    name: string;
    width?: number;
    height?: number;
    size?: number;
    primary?: boolean;
  }>;
  videos: Array<{
    id: string;
    url: string;
    name: string;
    duration?: number;
    thumbnail?: string;
    size?: number;
  }>;

  // Selected Creatives from Library
  selectedCreatives: string[];

  // Advanced Settings
  frequencyCap: { impressions: number; days: number };
  dayparting: { enabled: boolean; days: number[]; hours: number[]; schedule?: any[] };
  optimization: string;
  attribution: string;
}

const CampaignCreationWizard: React.FC<CampaignCreationWizardProps> = ({
  isOpen,
  onClose,
  onCampaignCreate,
  initialData
}) => {
  const toast = useToast();
  const [currentStep, setCurrentStep] = useState(0);
  const [connectedAccounts, setConnectedAccounts] = useState<AdAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Media & Modal states
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [showBrandAssetsModal, setShowBrandAssetsModal] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);
  const [showAdCopyHistoryModal, setShowAdCopyHistoryModal] = useState(false);
  const [showAdPreview, setShowAdPreview] = useState(false);
  const [showCreativeFormModal, setShowCreativeFormModal] = useState(false);
  const [adCopyHistory, setAdCopyHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [brandAssets, setBrandAssets] = useState<any[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const [campaignData, setCampaignData] = useState<CampaignData>({
    name: '',
    objective: '',
    platform: [],
    accountId: '',
    budgetType: 'daily',
    budget: 5000,
    bidStrategy: 'lowest_cost',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    locations: ['IN'],
    ageRange: { min: 18, max: 65 },
    gender: 'all',
    languages: ['en', 'hi'],
    interests: [],
    behaviors: [],
    customAudiences: [],
    lookalikes: [],
    placements: [],
    devices: ['mobile', 'desktop'],
    adFormat: 'single_image',
    headlines: [''],
    descriptions: [''],
    callToAction: 'learn_more',
    landingPageUrl: '',
    images: [],
    videos: [],
    selectedCreatives: [],
    frequencyCap: { impressions: 2, days: 7 },
    dayparting: { enabled: false, days: [], hours: [] },
    optimization: 'conversions',
    attribution: '7d_click'
  });

  // Apply initial data when duplicating a campaign
  useEffect(() => {
    if (isOpen && initialData) {
      setCampaignData(prev => ({
        ...prev,
        ...initialData,
        // Ensure arrays are properly handled
        platform: initialData.platform || prev.platform,
        locations: initialData.locations || prev.locations,
        interests: initialData.interests || prev.interests,
        behaviors: initialData.behaviors || prev.behaviors,
        devices: initialData.devices || prev.devices,
        headlines: initialData.headlines || prev.headlines,
        descriptions: initialData.descriptions || prev.descriptions,
        images: initialData.images || prev.images,
        videos: initialData.videos || prev.videos,
        selectedCreatives: initialData.selectedCreatives || prev.selectedCreatives,
        ageRange: initialData.ageRange || prev.ageRange,
        dayparting: initialData.dayparting || prev.dayparting
      }));
      setCurrentStep(0); // Start from beginning to review all settings
    }
  }, [isOpen, initialData]);

  // Fetch connected ad accounts
  useEffect(() => {
    if (isOpen) {
      const fetchAccounts = async () => {
        setLoadingAccounts(true);
        try {
          const token = getAuthToken();
          const response = await axios.get('/api/ad-accounts', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setConnectedAccounts(response.data.data || []);
        } catch (error) {
          console.error('Failed to load ad accounts:', error);
          toast.error('Failed to load ad accounts', 'Please check your connection and try again.');
        } finally {
          setLoadingAccounts(false);
        }
      };
      fetchAccounts();
    }
  }, [isOpen]);

  // Get accounts available for selected platforms
  const getAvailableAccounts = () => {
    const platformMap: Record<string, string> = {
      'facebook': 'facebook_ads',
      'instagram': 'instagram_ads',
      'google': 'google_ads',
      'linkedin': 'linkedin_ads',
      'twitter': 'twitter_ads',
      'youtube': 'google_ads' // YouTube uses Google Ads
    };

    const selectedPlatformIds = campaignData.platform.map(p => platformMap[p] || p);
    return connectedAccounts.filter(acc =>
      selectedPlatformIds.includes(acc.platform) && acc.is_active
    );
  };

  const steps = [
    {
      id: 'objective',
      title: 'Campaign Objective',
      subtitle: 'What do you want to achieve with this campaign?'
    },
    {
      id: 'platform',
      title: 'Platform Selection',
      subtitle: 'Choose where to run your ads'
    },
    {
      id: 'account',
      title: 'Ad Account',
      subtitle: 'Select which ad account to use'
    },
    {
      id: 'audience',
      title: 'Audience Targeting',
      subtitle: 'Define your target audience'
    },
    {
      id: 'creatives',
      title: 'Select Creatives',
      subtitle: 'Choose existing creatives or create new ones'
    },
    {
      id: 'budget',
      title: 'Budget & Schedule',
      subtitle: 'Set your budget and timeline'
    },
    {
      id: 'placement',
      title: 'Ad Placement',
      subtitle: 'Choose where your ads will appear'
    },
    {
      id: 'creative',
      title: 'Ad Creative',
      subtitle: 'Create your ad content'
    },
    {
      id: 'advanced',
      title: 'Advanced Settings',
      subtitle: 'Fine-tune your campaign'
    },
    {
      id: 'review',
      title: 'Review & Launch',
      subtitle: 'Review your campaign settings'
    }
  ];

  const objectives = [
    {
      id: 'awareness',
      name: 'Brand Awareness',
      description: 'Increase awareness of your brand',
      icon: Eye,
      platforms: ['facebook', 'instagram', 'google', 'linkedin']
    },
    {
      id: 'reach',
      name: 'Reach',
      description: 'Show your ad to as many people as possible',
      icon: Globe,
      platforms: ['facebook', 'instagram', 'twitter']
    },
    {
      id: 'traffic',
      name: 'Traffic',
      description: 'Drive people to your website',
      icon: TrendingUp,
      platforms: ['facebook', 'google', 'linkedin', 'twitter']
    },
    {
      id: 'engagement',
      name: 'Engagement',
      description: 'Get more likes, shares, and comments',
      icon: Heart,
      platforms: ['facebook', 'instagram', 'twitter']
    },
    {
      id: 'app_installs',
      name: 'App Installs',
      description: 'Drive downloads of your mobile app',
      icon: Download,
      platforms: ['facebook', 'google', 'instagram']
    },
    {
      id: 'video_views',
      name: 'Video Views',
      description: 'Get more people to watch your videos',
      icon: Play,
      platforms: ['facebook', 'instagram', 'youtube']
    },
    {
      id: 'lead_generation',
      name: 'Lead Generation',
      description: 'Collect leads for your business',
      icon: Users,
      platforms: ['facebook', 'linkedin', 'google']
    },
    {
      id: 'messages',
      name: 'Messages',
      description: 'Get people to message your business',
      icon: MessageCircle,
      platforms: ['facebook', 'instagram']
    },
    {
      id: 'conversions',
      name: 'Conversions',
      description: 'Drive actions on your website or app',
      icon: ShoppingCart,
      platforms: ['facebook', 'google', 'instagram', 'linkedin']
    }
  ];

  const platforms = [
    {
      id: 'facebook',
      name: 'Facebook',
      icon: '📘',
      color: 'border-blue-500 bg-blue-500/10',
      audience: '2.9B users',
      strengths: ['Detailed targeting', 'Large audience', 'Multiple formats']
    },
    {
      id: 'instagram',
      name: 'Instagram',
      icon: '📷',
      color: 'border-pink-500 bg-pink-500/10',
      audience: '2.0B users',
      strengths: ['Visual content', 'Younger audience', 'High engagement']
    },
    {
      id: 'google',
      name: 'Google Ads',
      icon: '🔍',
      color: 'border-blue-400 bg-blue-400/10',
      audience: '4.3B users',
      strengths: ['Search intent', 'Wide reach', 'Performance tracking']
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      icon: '💼',
      color: 'border-blue-600 bg-blue-600/10',
      audience: '900M users',
      strengths: ['B2B targeting', 'Professional audience', 'Lead generation']
    },
    {
      id: 'twitter',
      name: 'Twitter',
      icon: '🐦',
      color: 'border-blue-300 bg-blue-300/10',
      audience: '450M users',
      strengths: ['Real-time content', 'Trending topics', 'Conversation ads']
    },
    {
      id: 'youtube',
      name: 'YouTube',
      icon: '📺',
      color: 'border-red-500 bg-red-500/10',
      audience: '2.7B users',
      strengths: ['Video content', 'Long engagement', 'Brand storytelling']
    }
  ];

  const locations = [
    { code: 'IN', name: 'India', flag: '🇮🇳' },
    { code: 'US', name: 'United States', flag: '🇺🇸' },
    { code: 'UK', name: 'United Kingdom', flag: '🇬🇧' },
    { code: 'AE', name: 'UAE', flag: '🇦🇪' },
    { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
    { code: 'AU', name: 'Australia', flag: '🇦🇺' },
    { code: 'CA', name: 'Canada', flag: '🇨🇦' },
    { code: 'DE', name: 'Germany', flag: '🇩🇪' },
    { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦' },
    { code: 'MY', name: 'Malaysia', flag: '🇲🇾' }
  ];

  const interests = [
    'Technology', 'Marketing', 'Business', 'Finance', 'Health & Fitness',
    'Travel', 'Food & Cooking', 'Fashion', 'Sports', 'Music',
    'Movies & TV', 'Gaming', 'Art & Design', 'Education', 'Real Estate'
  ];

  const behaviors = [
    'Online Shoppers', 'Business Travelers', 'Technology Early Adopters',
    'Luxury Shoppers', 'Mobile Users', 'Frequent Travelers',
    'Small Business Owners', 'Digital Activities', 'Purchase Behavior'
  ];

  const adFormats = [
    {
      id: 'single_image',
      name: 'Single Image',
      description: 'A single image with text',
      platforms: ['facebook', 'instagram', 'linkedin', 'twitter']
    },
    {
      id: 'carousel',
      name: 'Carousel',
      description: 'Multiple images or videos',
      platforms: ['facebook', 'instagram', 'linkedin']
    },
    {
      id: 'video',
      name: 'Video',
      description: 'Short video content',
      platforms: ['facebook', 'instagram', 'youtube']
    },
    {
      id: 'collection',
      name: 'Collection',
      description: 'Showcase products',
      platforms: ['facebook', 'instagram']
    },
    {
      id: 'story',
      name: 'Story',
      description: 'Full-screen vertical format',
      platforms: ['facebook', 'instagram']
    }
  ];

  const callToActions = [
    { id: 'learn_more', name: 'Learn More' },
    { id: 'shop_now', name: 'Shop Now' },
    { id: 'sign_up', name: 'Sign Up' },
    { id: 'download', name: 'Download' },
    { id: 'book_now', name: 'Book Now' },
    { id: 'contact_us', name: 'Contact Us' },
    { id: 'get_quote', name: 'Get Quote' },
    { id: 'apply_now', name: 'Apply Now' },
    { id: 'watch_video', name: 'Watch Video' },
    { id: 'subscribe', name: 'Subscribe' }
  ];

  // Media upload handler
  const handleMediaUpload = async (files: FileList, type: 'image' | 'video') => {
    setUploadingMedia(true);
    const token = getAuthToken();

    try {
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', type === 'image' ? 'ad_images' : 'ad_videos');

        const response = await axios.post('/api/files/upload', formData, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'multipart/form-data'
          }
        });

        if (response.data.success) {
          const uploadedFile = response.data.data;
          if (type === 'image') {
            updateCampaignData({
              images: [...campaignData.images, {
                id: uploadedFile._id || uploadedFile.id,
                url: uploadedFile.url || uploadedFile.path,
                name: uploadedFile.originalName || file.name,
                width: uploadedFile.width,
                height: uploadedFile.height,
                size: uploadedFile.size,
                primary: campaignData.images.length === 0
              }]
            });
          } else {
            updateCampaignData({
              videos: [...campaignData.videos, {
                id: uploadedFile._id || uploadedFile.id,
                url: uploadedFile.url || uploadedFile.path,
                name: uploadedFile.originalName || file.name,
                duration: uploadedFile.duration,
                thumbnail: uploadedFile.thumbnail,
                size: uploadedFile.size
              }]
            });
          }
        }
      }
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error('Upload failed', 'Could not upload media file. Please try again.');
    } finally {
      setUploadingMedia(false);
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      // Determine file type from the first file
      const firstFile = files[0];
      const isVideo = firstFile.type.startsWith('video/');
      handleMediaUpload(files, isVideo ? 'video' : 'image');
    }
  };

  // Remove media
  const removeMedia = (id: string, type: 'image' | 'video') => {
    if (type === 'image') {
      updateCampaignData({
        images: campaignData.images.filter(img => img.id !== id)
      });
    } else {
      updateCampaignData({
        videos: campaignData.videos.filter(vid => vid.id !== id)
      });
    }
  };

  // Set primary image
  const setPrimaryImage = (id: string) => {
    updateCampaignData({
      images: campaignData.images.map(img => ({
        ...img,
        primary: img.id === id
      }))
    });
  };

  // Fetch brand assets
  const fetchBrandAssets = async () => {
    setLoadingAssets(true);
    const token = getAuthToken();
    try {
      const response = await axios.get('/api/file-manager/files', {
        headers: { Authorization: `Bearer ${token}` },
        params: { category: 'brand_assets,ad_images,ad_videos' }
      });
      setBrandAssets(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch brand assets:', error);
      toast.error('Failed to load brand assets', 'Could not fetch your brand assets.');
    } finally {
      setLoadingAssets(false);
    }
  };

  // Add asset from brand library
  const addAssetFromLibrary = (asset: any) => {
    const isVideo = asset.mimeType?.startsWith('video/') || asset.type === 'video';
    if (isVideo) {
      updateCampaignData({
        videos: [...campaignData.videos, {
          id: asset._id || asset.id,
          url: asset.url || asset.path,
          name: asset.name || asset.originalName,
          duration: asset.duration,
          thumbnail: asset.thumbnail,
          size: asset.size
        }]
      });
    } else {
      updateCampaignData({
        images: [...campaignData.images, {
          id: asset._id || asset.id,
          url: asset.url || asset.path,
          name: asset.name || asset.originalName,
          width: asset.width,
          height: asset.height,
          size: asset.size,
          primary: campaignData.images.length === 0
        }]
      });
    }
    setShowBrandAssetsModal(false);
  };

  // Fetch ad copy history
  const fetchAdCopyHistory = async () => {
    setLoadingHistory(true);
    const token = getAuthToken();
    try {
      const response = await axios.get('/api/content-generation/history', {
        headers: { Authorization: `Bearer ${token}` },
        params: { type: 'ad_copy', limit: 20 }
      });
      setAdCopyHistory(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch ad copy history:', error);
      toast.error('Failed to load ad copy history', 'Could not fetch your saved ad copies.');
      setAdCopyHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  // Import headlines/descriptions from generated copy
  const importFromGeneratedCopy = (copy: any) => {
    // Parse the generated content to extract headlines and descriptions
    const content = copy.content || copy.result || '';
    const headlines: string[] = [];
    const descriptions: string[] = [];

    // Try to extract headlines (H1, H2, etc. or Headline patterns)
    const headlineMatches = content.match(/(?:H\d|Headline)[:\s]*([^\n]+)/gi) || [];
    headlineMatches.forEach((match: string) => {
      const text = match.replace(/(?:H\d|Headline)[:\s]*/i, '').trim();
      if (text && text.length <= 30) headlines.push(text);
    });

    // Try to extract descriptions (D1, D2, etc. or Description patterns)
    const descMatches = content.match(/(?:D\d|Description|Primary Text)[:\s]*([^\n]+)/gi) || [];
    descMatches.forEach((match: string) => {
      const text = match.replace(/(?:D\d|Description|Primary Text)[:\s]*/i, '').trim();
      if (text) descriptions.push(text.substring(0, 90));
    });

    updateCampaignData({
      headlines: headlines.length > 0 ? headlines : campaignData.headlines,
      descriptions: descriptions.length > 0 ? descriptions : campaignData.descriptions
    });
    setShowAdCopyHistoryModal(false);
  };

  const updateCampaignData = (updates: Partial<CampaignData>) => {
    setCampaignData(prev => ({ ...prev, ...updates }));
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  // Platform-specific budget minimums (in INR)
  const PLATFORM_MIN_BUDGET: Record<string, number> = {
    facebook: 500,
    instagram: 500,
    google: 100,
    linkedin: 1000,
    twitter: 500
  };

  // Get validation errors for current step
  const getValidationErrors = (): string[] => {
    const errors: string[] = [];
    const availableAccounts = getAvailableAccounts();

    switch (currentStep) {
      case 0:
        if (!campaignData.objective) errors.push('Please select a campaign objective');
        break;
      case 1:
        if (campaignData.platform.length === 0) errors.push('Please select at least one platform');
        break;
      case 2:
        if (availableAccounts.length > 0 && !campaignData.accountId) {
          errors.push('Please select an ad account');
        }
        break;
      case 3:
        if (campaignData.locations.length === 0) errors.push('Please select at least one location');
        if (campaignData.ageRange.min >= campaignData.ageRange.max) {
          errors.push('Minimum age must be less than maximum age');
        }
        break;
      case 4:
        // Creatives step is optional - users can select from library or create in next step
        break;
      case 5:
        if (!campaignData.budget || campaignData.budget <= 0) {
          errors.push('Please enter a valid budget amount');
        } else {
          // Check platform minimum budgets
          const minBudget = Math.max(
            ...campaignData.platform.map(p => PLATFORM_MIN_BUDGET[p] || 100)
          );
          if (campaignData.budget < minBudget) {
            errors.push(`Minimum budget for selected platforms is ₹${minBudget}`);
          }
        }
        if (!campaignData.startDate) errors.push('Please select a start date');
        if (campaignData.startDate && campaignData.endDate) {
          const start = new Date(campaignData.startDate);
          const end = new Date(campaignData.endDate);
          if (end <= start) {
            errors.push('End date must be after start date');
          }
        }
        break;
      case 6:
        if (campaignData.devices.length === 0) errors.push('Please select at least one device type');
        if (!campaignData.adFormat) errors.push('Please select an ad format');
        break;
      case 7:
        const validHeadlines = campaignData.headlines.filter(h => h.trim().length >= 3);
        const validDescriptions = campaignData.descriptions.filter(d => d.trim().length >= 10);
        if (validHeadlines.length === 0) {
          errors.push('Please enter at least one headline (minimum 3 characters)');
        }
        if (validDescriptions.length === 0) {
          errors.push('Please enter at least one description (minimum 10 characters)');
        }
        // Check character limits
        campaignData.headlines.forEach((h, i) => {
          if (h.length > 30) errors.push(`Headline ${i + 1} exceeds 30 characters`);
        });
        campaignData.descriptions.forEach((d, i) => {
          if (d.length > 90) errors.push(`Description ${i + 1} exceeds 90 characters`);
        });
        break;
      case 8:
        // Advanced settings are optional, no errors
        break;
      case 9:
        if (!campaignData.name.trim()) errors.push('Please enter a campaign name');
        if (campaignData.name.length > 255) errors.push('Campaign name must be under 255 characters');
        break;
    }
    return errors;
  };

  const canProceed = () => {
    return getValidationErrors().length === 0;
  };

  const handleFinish = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      await onCampaignCreate(campaignData);
      toast.success('Campaign created', 'Your campaign has been created successfully.');
      onClose();
    } catch (error: any) {
      console.error('Failed to create campaign:', error);
      toast.error('Failed to create campaign', error.message || 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Get validation errors for display
  const validationErrors = getValidationErrors();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 md:pl-64">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="glass-effect rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-purple-500/20 bg-gradient-to-r from-purple-900/50 to-purple-700/50">
          <div className="flex items-center space-x-4">
            <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Create Campaign</h2>
              <p className="text-gray-300 mt-1">{steps[currentStep].subtitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="px-6 py-4 border-b border-purple-500/20 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-400">Step {currentStep + 1} of {steps.length}</span>
            <span className="text-sm text-gray-400">{Math.round((currentStep / (steps.length - 1)) * 100)}% Complete</span>
          </div>
          <div className="w-full bg-gray-700/50 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-purple-600 to-purple-400 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / (steps.length - 1)) * 100}%` }}
            />
          </div>
          <div className="flex justify-between mt-3">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`text-xs px-2 py-1 rounded ${
                  index <= currentStep
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-400'
                }`}
              >
                {step.title}
              </div>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto min-h-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="p-6"
            >
              {/* Step 0: Objective */}
              {currentStep === 0 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Choose Your Campaign Objective</h3>
                    <p className="text-gray-400">Select the main goal you want to achieve with your advertising campaign.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {objectives.map((objective) => {
                      const Icon = objective.icon;
                      return (
                        <button
                          key={objective.id}
                          onClick={() => updateCampaignData({ objective: objective.id })}
                          className={`p-6 rounded-xl border-2 transition-all text-left hover:scale-105 ${
                            campaignData.objective === objective.id
                              ? 'border-purple-500 bg-purple-900/30'
                              : 'border-gray-600 hover:border-gray-500 bg-gray-800/50'
                          }`}
                        >
                          <div className="flex items-center space-x-3 mb-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                              campaignData.objective === objective.id
                                ? 'bg-purple-600'
                                : 'bg-gray-700'
                            }`}>
                              <Icon className="w-5 h-5 text-white" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-white">{objective.name}</h4>
                            </div>
                          </div>
                          <p className="text-gray-400 text-sm mb-3">{objective.description}</p>
                          <div className="flex flex-wrap gap-1">
                            {objective.platforms.slice(0, 3).map((platform) => (
                              <span key={platform} className="px-2 py-1 bg-gray-700 text-gray-300 rounded text-xs">
                                {platforms.find(p => p.id === platform)?.name}
                              </span>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 1: Platform */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Select Advertising Platforms</h3>
                    <p className="text-gray-400">Choose where you want to run your {
                      objectives.find(obj => obj.id === campaignData.objective)?.name
                    } campaign.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {platforms.map((platform) => {
                      const isAvailable = !campaignData.objective ||
                        objectives.find(obj => obj.id === campaignData.objective)?.platforms.includes(platform.id);
                      const isSelected = campaignData.platform.includes(platform.id);

                      return (
                        <button
                          key={platform.id}
                          onClick={() => {
                            if (!isAvailable) return;
                            const newPlatforms = isSelected
                              ? campaignData.platform.filter(p => p !== platform.id)
                              : [...campaignData.platform, platform.id];
                            updateCampaignData({ platform: newPlatforms });
                          }}
                          disabled={!isAvailable}
                          className={`p-6 rounded-xl border-2 transition-all text-left relative ${
                            !isAvailable
                              ? 'opacity-50 cursor-not-allowed border-gray-700 bg-gray-800/30'
                              : isSelected
                              ? 'border-purple-500 bg-purple-900/30'
                              : 'border-gray-600 hover:border-gray-500 bg-gray-800/50 hover:scale-105'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute top-3 right-3 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center">
                              <Check className="w-4 h-4 text-white" />
                            </div>
                          )}

                          <div className="flex items-center space-x-3 mb-4">
                            <div className="text-3xl">{platform.icon}</div>
                            <div>
                              <h4 className="font-bold text-white text-lg">{platform.name}</h4>
                              <p className="text-gray-400 text-sm">{platform.audience}</p>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {platform.strengths.map((strength) => (
                              <div key={strength} className="flex items-center space-x-2">
                                <div className="w-1.5 h-1.5 bg-green-400 rounded-full" />
                                <span className="text-gray-300 text-sm">{strength}</span>
                              </div>
                            ))}
                          </div>

                          {!isAvailable && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gray-800/80 rounded-xl">
                              <span className="text-gray-400 text-sm">Not available for this objective</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {campaignData.platform.length > 0 && (
                    <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Info className="w-5 h-5 text-blue-400" />
                        <span className="font-medium text-blue-400">Cross-Platform Benefits</span>
                      </div>
                      <ul className="text-sm text-gray-300 space-y-1">
                        <li>• Unified campaign management across platforms</li>
                        <li>• Cross-platform audience insights and optimization</li>
                        <li>• Automated budget allocation based on performance</li>
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Ad Account Selection */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Select Ad Account</h3>
                    <p className="text-gray-400">Choose which ad account to use for this campaign.</p>
                  </div>

                  {loadingAccounts ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                      <span className="ml-3 text-gray-400">Loading ad accounts...</span>
                    </div>
                  ) : getAvailableAccounts().length > 0 ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {getAvailableAccounts().map((account) => (
                          <button
                            key={account.account_id}
                            onClick={() => updateCampaignData({ accountId: account.account_id })}
                            className={`p-6 rounded-xl border-2 transition-all text-left ${
                              campaignData.accountId === account.account_id
                                ? 'border-purple-500 bg-purple-900/30'
                                : 'border-gray-600 hover:border-gray-500 bg-gray-800/50'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center space-x-3">
                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                  campaignData.accountId === account.account_id
                                    ? 'bg-purple-600'
                                    : 'bg-gray-700'
                                }`}>
                                  <Link className="w-5 h-5 text-white" />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-white">{account.account_name}</h4>
                                  <p className="text-sm text-gray-400 capitalize">{account.platform.replace('_', ' ')}</p>
                                </div>
                              </div>
                              {campaignData.accountId === account.account_id && (
                                <Check className="w-6 h-6 text-purple-400" />
                              )}
                            </div>
                            <div className="flex items-center space-x-4 text-sm">
                              <span className="text-gray-400">Currency: <span className="text-white">{account.currency}</span></span>
                              <span className={`px-2 py-0.5 rounded text-xs ${
                                account.is_active ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                              }`}>
                                {account.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 bg-gray-800/50 rounded-xl border border-gray-700 text-center">
                      <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Settings className="w-8 h-8 text-gray-400" />
                      </div>
                      <h4 className="text-lg font-semibold text-white mb-2">No Ad Accounts Connected</h4>
                      <p className="text-gray-400 mb-4">
                        Connect your ad accounts to create campaigns on {campaignData.platform.join(', ')}.
                      </p>
                      <p className="text-sm text-gray-500 mb-4">
                        You can still proceed - the campaign will be saved as a draft.
                      </p>
                      <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg text-left">
                        <div className="flex items-center space-x-2 mb-2">
                          <Info className="w-5 h-5 text-blue-400" />
                          <span className="font-medium text-blue-400">How to connect accounts</span>
                        </div>
                        <p className="text-sm text-gray-300">
                          Go to Settings → Ad Accounts to connect your Facebook, Google, or other ad platform accounts.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Audience */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Define Your Target Audience</h3>
                    <p className="text-gray-400">Specify who you want to reach with your campaign.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Location Targeting */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <MapPin className="w-5 h-5 text-purple-400" />
                        <span>Locations</span>
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {locations.map((location) => (
                          <label key={location.code} className="flex items-center space-x-2 cursor-pointer p-3 rounded-lg hover:bg-gray-800/50">
                            <input
                              type="checkbox"
                              checked={campaignData.locations.includes(location.code)}
                              onChange={(e) => {
                                const newLocations = e.target.checked
                                  ? [...campaignData.locations, location.code]
                                  : campaignData.locations.filter(l => l !== location.code);
                                updateCampaignData({ locations: newLocations });
                              }}
                              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-lg">{location.flag}</span>
                            <span className="text-white text-sm">{location.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Demographics */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Users className="w-5 h-5 text-purple-400" />
                        <span>Demographics</span>
                      </h4>

                      <div className="space-y-4">
                        {/* Age Range */}
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">Age Range</label>
                          <div className="flex items-center space-x-4">
                            <div className="flex-1">
                              <input
                                type="range"
                                min="18"
                                max="65"
                                value={campaignData.ageRange.min}
                                onChange={(e) => updateCampaignData({
                                  ageRange: { ...campaignData.ageRange, min: parseInt(e.target.value) }
                                })}
                                className="w-full"
                              />
                              <div className="flex justify-between text-xs text-gray-400">
                                <span>18</span>
                                <span>65</span>
                              </div>
                            </div>
                            <div className="text-white font-medium">
                              {campaignData.ageRange.min} - {campaignData.ageRange.max}
                            </div>
                          </div>
                        </div>

                        {/* Gender */}
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">Gender</label>
                          <div className="flex space-x-3">
                            {['all', 'male', 'female'].map((gender) => (
                              <label key={gender} className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="radio"
                                  value={gender}
                                  checked={campaignData.gender === gender}
                                  onChange={(e) => updateCampaignData({ gender: e.target.value })}
                                  className="text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white capitalize">{gender}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Interests */}
                    <div className="lg:col-span-2 space-y-4">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Heart className="w-5 h-5 text-purple-400" />
                        <span>Interests & Behaviors</span>
                      </h4>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-3">Interests</label>
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {interests.map((interest) => (
                              <label key={interest} className="flex items-center space-x-2 cursor-pointer p-2 rounded hover:bg-gray-800/50">
                                <input
                                  type="checkbox"
                                  checked={campaignData.interests.includes(interest)}
                                  onChange={(e) => {
                                    const newInterests = e.target.checked
                                      ? [...campaignData.interests, interest]
                                      : campaignData.interests.filter(i => i !== interest);
                                    updateCampaignData({ interests: newInterests });
                                  }}
                                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white text-sm">{interest}</span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-3">Behaviors</label>
                          <div className="space-y-2 max-h-48 overflow-y-auto">
                            {behaviors.map((behavior) => (
                              <label key={behavior} className="flex items-center space-x-2 cursor-pointer p-2 rounded hover:bg-gray-800/50">
                                <input
                                  type="checkbox"
                                  checked={campaignData.behaviors.includes(behavior)}
                                  onChange={(e) => {
                                    const newBehaviors = e.target.checked
                                      ? [...campaignData.behaviors, behavior]
                                      : campaignData.behaviors.filter(b => b !== behavior);
                                    updateCampaignData({ behaviors: newBehaviors });
                                  }}
                                  className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white text-sm">{behavior}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Custom Audiences & Lookalikes */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Custom Audiences */}
                    <div className="space-y-3">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Users className="w-5 h-5 text-purple-400" />
                        <span>Custom Audiences</span>
                      </h4>
                      <p className="text-xs text-gray-400">Target your existing customers or website visitors</p>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            placeholder="Enter audience ID or name"
                            className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                updateCampaignData({
                                  customAudiences: [...campaignData.customAudiences, e.currentTarget.value.trim()]
                                });
                                e.currentTarget.value = '';
                              }
                            }}
                          />
                          <button
                            onClick={(e) => {
                              const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                              if (input.value.trim()) {
                                updateCampaignData({
                                  customAudiences: [...campaignData.customAudiences, input.value.trim()]
                                });
                                input.value = '';
                              }
                            }}
                            className="px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        {campaignData.customAudiences.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {campaignData.customAudiences.map((audience, idx) => (
                              <span key={idx} className="inline-flex items-center px-2 py-1 bg-gray-700 rounded-full text-sm text-white">
                                {audience}
                                <button
                                  onClick={() => updateCampaignData({
                                    customAudiences: campaignData.customAudiences.filter((_, i) => i !== idx)
                                  })}
                                  className="ml-2 text-gray-400 hover:text-red-400"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Lookalike Audiences */}
                    <div className="space-y-3">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Users className="w-5 h-5 text-blue-400" />
                        <span>Lookalike Audiences</span>
                      </h4>
                      <p className="text-xs text-gray-400">Reach new people similar to your best customers</p>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            placeholder="Enter lookalike audience ID"
                            className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && e.currentTarget.value.trim()) {
                                updateCampaignData({
                                  lookalikes: [...campaignData.lookalikes, e.currentTarget.value.trim()]
                                });
                                e.currentTarget.value = '';
                              }
                            }}
                          />
                          <button
                            onClick={(e) => {
                              const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                              if (input.value.trim()) {
                                updateCampaignData({
                                  lookalikes: [...campaignData.lookalikes, input.value.trim()]
                                });
                                input.value = '';
                              }
                            }}
                            className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                        {campaignData.lookalikes.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {campaignData.lookalikes.map((lookalike, idx) => (
                              <span key={idx} className="inline-flex items-center px-2 py-1 bg-gray-700 rounded-full text-sm text-white">
                                {lookalike}
                                <button
                                  onClick={() => updateCampaignData({
                                    lookalikes: campaignData.lookalikes.filter((_, i) => i !== idx)
                                  })}
                                  className="ml-2 text-gray-400 hover:text-red-400"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Audience Size Estimate */}
                  <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <Target className="w-5 h-5 text-green-400" />
                      <span className="font-medium text-green-400">Estimated Audience Size</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-white text-2xl font-bold">
                        {(2500000 * (campaignData.locations.length / 10) * (campaignData.platform.length / 6)).toLocaleString()}
                      </span>
                      <span className="text-green-400">Broad reach - Good for awareness</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Creatives */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Select Creatives</h3>
                    <p className="text-gray-400">Choose existing creatives from your library or create new ones.</p>
                  </div>

                  {/* Selected Creatives Count */}
                  {campaignData.selectedCreatives.length > 0 && (
                    <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-lg">
                      <div className="flex items-center space-x-2">
                        <Check className="w-5 h-5 text-green-400" />
                        <span className="text-green-400 font-medium">
                          {campaignData.selectedCreatives.length} creative(s) selected
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Create New Creative Button */}
                  <div className="flex justify-end">
                    <button
                      onClick={() => setShowCreativeFormModal(true)}
                      className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Create New Creative</span>
                    </button>
                  </div>

                  {/* Creative Library */}
                  <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4">
                    <CreativeLibrary
                      selectionMode={true}
                      selectedCreatives={campaignData.selectedCreatives}
                      filterPlatform={campaignData.platform[0]}
                      onSelectCreative={(creative) => {
                        const isSelected = campaignData.selectedCreatives.includes(creative._id);
                        if (isSelected) {
                          updateCampaignData({
                            selectedCreatives: campaignData.selectedCreatives.filter(id => id !== creative._id)
                          });
                        } else {
                          updateCampaignData({
                            selectedCreatives: [...campaignData.selectedCreatives, creative._id]
                          });
                        }
                      }}
                    />
                  </div>

                  {/* Skip Option */}
                  <div className="p-4 bg-gray-800/50 border border-gray-700 rounded-lg">
                    <div className="flex items-center space-x-2 text-gray-400">
                      <Info className="w-5 h-5" />
                      <span className="text-sm">
                        This step is optional. You can skip selecting creatives and create ad copy in the next steps.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Creative Form Modal */}
              {showCreativeFormModal && (
                <CreativeFormModal
                  isOpen={showCreativeFormModal}
                  onClose={() => setShowCreativeFormModal(false)}
                  onSave={() => {
                    // Refresh the creative library after saving
                    setShowCreativeFormModal(false);
                  }}
                  platform={campaignData.platform[0]}
                />
              )}

              {/* Step 5: Budget */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Budget & Schedule</h3>
                    <p className="text-gray-400">Set your campaign budget and timing.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Budget Settings */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-lg font-semibold text-white flex items-center space-x-2 mb-4">
                          <DollarSign className="w-5 h-5 text-purple-400" />
                          <span>Budget</span>
                        </h4>

                        <div className="space-y-4">
                          {/* Budget Type */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Budget Type</label>
                            <div className="flex space-x-4">
                              <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="radio"
                                  value="daily"
                                  checked={campaignData.budgetType === 'daily'}
                                  onChange={(e) => updateCampaignData({ budgetType: e.target.value as 'daily' | 'lifetime' })}
                                  className="text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white">Daily Budget</span>
                              </label>
                              <label className="flex items-center space-x-2 cursor-pointer">
                                <input
                                  type="radio"
                                  value="lifetime"
                                  checked={campaignData.budgetType === 'lifetime'}
                                  onChange={(e) => updateCampaignData({ budgetType: e.target.value as 'daily' | 'lifetime' })}
                                  className="text-purple-600 focus:ring-purple-500"
                                />
                                <span className="text-white">Lifetime Budget</span>
                              </label>
                            </div>
                          </div>

                          {/* Budget Amount */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              {campaignData.budgetType === 'daily' ? 'Daily' : 'Total'} Budget (INR)
                            </label>
                            <div className="relative">
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-400 text-lg">₹</span>
                              </div>
                              <input
                                type="number"
                                value={campaignData.budget}
                                onChange={(e) => updateCampaignData({ budget: parseFloat(e.target.value) })}
                                min="500"
                                step="500"
                                className="pl-8 pr-4 py-3 w-full bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                              />
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                              {campaignData.budgetType === 'daily' ? 'Amount to spend per day (minimum ₹500)' : 'Total amount for entire campaign'}
                            </p>
                          </div>

                          {/* Bid Strategy */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Bid Strategy</label>
                            <select
                              value={campaignData.bidStrategy}
                              onChange={(e) => updateCampaignData({ bidStrategy: e.target.value })}
                              className="w-full px-3 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="lowest_cost">Lowest Cost</option>
                              <option value="cost_cap">Cost Cap</option>
                              <option value="bid_cap">Bid Cap</option>
                              <option value="target_cost">Target Cost</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Schedule Settings */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-lg font-semibold text-white flex items-center space-x-2 mb-4">
                          <Calendar className="w-5 h-5 text-purple-400" />
                          <span>Schedule</span>
                        </h4>

                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Start Date</label>
                            <div className="relative">
                              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
                              <input
                                type="date"
                                value={campaignData.startDate}
                                onChange={(e) => updateCampaignData({ startDate: e.target.value })}
                                className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                                min={new Date().toISOString().split('T')[0]}
                              />
                            </div>
                            <p className="text-xs text-gray-400 mt-1">Campaign will start at 12:00 AM IST</p>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">End Date (Optional)</label>
                            <div className="relative">
                              <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                              <input
                                type="date"
                                value={campaignData.endDate}
                                onChange={(e) => updateCampaignData({ endDate: e.target.value })}
                                className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                                min={campaignData.startDate || new Date().toISOString().split('T')[0]}
                              />
                            </div>
                            <p className="text-xs text-gray-400 mt-1">Leave empty for ongoing campaign</p>
                          </div>

                          {/* Quick Date Presets */}
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Quick Duration</label>
                            <div className="flex flex-wrap gap-2">
                              {[
                                { label: '7 Days', days: 7 },
                                { label: '14 Days', days: 14 },
                                { label: '30 Days', days: 30 },
                                { label: '90 Days', days: 90 }
                              ].map(preset => (
                                <button
                                  key={preset.days}
                                  type="button"
                                  onClick={() => {
                                    const start = new Date();
                                    const end = new Date();
                                    end.setDate(end.getDate() + preset.days);
                                    updateCampaignData({
                                      startDate: start.toISOString().split('T')[0],
                                      endDate: end.toISOString().split('T')[0]
                                    });
                                  }}
                                  className="px-3 py-1.5 bg-gray-700 hover:bg-purple-600 text-gray-300 hover:text-white rounded-lg text-sm transition-colors"
                                >
                                  {preset.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Budget Estimate */}
                  <div className="p-6 bg-gradient-to-r from-purple-900/30 to-blue-900/30 border border-purple-500/30 rounded-lg">
                    <h4 className="text-lg font-semibold text-white mb-4">Budget Breakdown</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <div className="text-2xl font-bold text-purple-400">{campaignData.platform.length}</div>
                        <div className="text-sm text-gray-300">Platforms</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-blue-400">
                          ₹{Math.round(campaignData.budget / (campaignData.platform.length || 1)).toLocaleString('en-IN')}
                        </div>
                        <div className="text-sm text-gray-300">Per Platform (Daily)</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-orange-400">
                          ₹{(campaignData.budget * 30).toLocaleString('en-IN')}
                        </div>
                        <div className="text-sm text-gray-300">Monthly Budget</div>
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-green-400">
                          {Math.round((campaignData.budget * 30) / 0.5).toLocaleString('en-IN')} - {Math.round((campaignData.budget * 30) / 0.2).toLocaleString('en-IN')}
                        </div>
                        <div className="text-sm text-gray-300">Est. Monthly Reach</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 5: Placement */}
              {currentStep === 6 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Ad Placements & Formats</h3>
                    <p className="text-gray-400">Choose where your ads will appear and what format to use.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Device Targeting */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Smartphone className="w-5 h-5 text-purple-400" />
                        <span>Device Types</span>
                      </h4>
                      <div className="space-y-3">
                        {[
                          { id: 'mobile', name: 'Mobile', icon: Smartphone, desc: 'Smartphones and mobile devices' },
                          { id: 'desktop', name: 'Desktop', icon: Monitor, desc: 'Desktop computers and laptops' },
                          { id: 'tablet', name: 'Tablet', icon: Tablet, desc: 'iPad and Android tablets' }
                        ].map(device => {
                          const Icon = device.icon;
                          const isSelected = campaignData.devices.includes(device.id);
                          return (
                            <button
                              key={device.id}
                              onClick={() => {
                                const newDevices = isSelected
                                  ? campaignData.devices.filter(d => d !== device.id)
                                  : [...campaignData.devices, device.id];
                                updateCampaignData({ devices: newDevices });
                              }}
                              className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                                isSelected
                                  ? 'border-purple-500 bg-purple-900/30'
                                  : 'border-gray-600 hover:border-gray-500 bg-gray-800/50'
                              }`}
                            >
                              <div className="flex items-center space-x-3">
                                <Icon className={`w-6 h-6 ${isSelected ? 'text-purple-400' : 'text-gray-400'}`} />
                                <div>
                                  <h5 className="font-medium text-white">{device.name}</h5>
                                  <p className="text-gray-400 text-sm">{device.desc}</p>
                                </div>
                                {isSelected && (
                                  <div className="ml-auto">
                                    <Check className="w-5 h-5 text-purple-400" />
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Ad Format */}
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white flex items-center space-x-2">
                        <Sparkles className="w-5 h-5 text-purple-400" />
                        <span>Ad Format</span>
                      </h4>
                      <div className="space-y-3">
                        {adFormats.filter(format =>
                          format.platforms.some(p => campaignData.platform.includes(p))
                        ).map(format => (
                          <button
                            key={format.id}
                            onClick={() => updateCampaignData({ adFormat: format.id })}
                            className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                              campaignData.adFormat === format.id
                                ? 'border-purple-500 bg-purple-900/30'
                                : 'border-gray-600 hover:border-gray-500 bg-gray-800/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h5 className="font-medium text-white">{format.name}</h5>
                                <p className="text-gray-400 text-sm">{format.description}</p>
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {format.platforms.filter(p => campaignData.platform.includes(p)).map(platform => (
                                    <span key={platform} className="px-2 py-0.5 bg-gray-700 text-gray-300 rounded text-xs">
                                      {platforms.find(pl => pl.id === platform)?.name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              {campaignData.adFormat === format.id && (
                                <Check className="w-5 h-5 text-purple-400" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Placement Preview */}
                  <div className="p-6 bg-gray-800/50 rounded-lg">
                    <h4 className="text-lg font-semibold text-white mb-4">Placement Preview</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {campaignData.platform.map(platform => (
                        <div key={platform} className="p-4 bg-gray-700/50 rounded-lg">
                          <div className="flex items-center space-x-2 mb-3">
                            <span className="text-lg">{platforms.find(p => p.id === platform)?.icon}</span>
                            <span className="font-medium text-white">
                              {platforms.find(p => p.id === platform)?.name}
                            </span>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="text-gray-300">Format: {adFormats.find(f => f.id === campaignData.adFormat)?.name}</div>
                            <div className="text-gray-300">Devices: {campaignData.devices.join(', ')}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 6: Creative */}
              {currentStep === 7 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Ad Creative</h3>
                    <p className="text-gray-400">Create compelling ad content that converts.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left Column - Text Content */}
                    <div className="space-y-6">
                      {/* Headlines */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="block text-lg font-semibold text-white">Headlines</label>
                          <button
                            onClick={() => {
                              fetchAdCopyHistory();
                              setShowAdCopyHistoryModal(true);
                            }}
                            className="flex items-center space-x-1 text-sm text-purple-400 hover:text-purple-300"
                          >
                            <History className="w-4 h-4" />
                            <span>Import from History</span>
                          </button>
                        </div>
                        <div className="space-y-3">
                          {campaignData.headlines.map((headline, index) => (
                            <div key={index} className="flex items-center space-x-3">
                              <div className="flex-1">
                                <input
                                  type="text"
                                  value={headline}
                                  onChange={(e) => {
                                    const newHeadlines = [...campaignData.headlines];
                                    newHeadlines[index] = e.target.value;
                                    updateCampaignData({ headlines: newHeadlines });
                                  }}
                                  placeholder={`Headline ${index + 1} (required)`}
                                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                                  maxLength={30}
                                />
                                <div className="text-xs text-gray-400 mt-1">
                                  {headline.length}/30 characters
                                </div>
                              </div>
                              {campaignData.headlines.length > 1 && (
                                <button
                                  onClick={() => {
                                    const newHeadlines = campaignData.headlines.filter((_, i) => i !== index);
                                    updateCampaignData({ headlines: newHeadlines });
                                  }}
                                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          ))}
                          {campaignData.headlines.length < 5 && (
                            <button
                              onClick={() => updateCampaignData({
                                headlines: [...campaignData.headlines, '']
                              })}
                              className="flex items-center space-x-2 text-purple-400 hover:text-purple-300"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add Headline</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Descriptions */}
                      <div>
                        <label className="block text-lg font-semibold text-white mb-3">Descriptions</label>
                        <div className="space-y-3">
                          {campaignData.descriptions.map((description, index) => (
                            <div key={index} className="flex items-start space-x-3">
                              <div className="flex-1">
                                <textarea
                                  value={description}
                                  onChange={(e) => {
                                    const newDescriptions = [...campaignData.descriptions];
                                    newDescriptions[index] = e.target.value;
                                    updateCampaignData({ descriptions: newDescriptions });
                                  }}
                                  placeholder={`Description ${index + 1} (required)`}
                                  rows={3}
                                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                                  maxLength={90}
                                />
                                <div className="text-xs text-gray-400 mt-1">
                                  {description.length}/90 characters
                                </div>
                              </div>
                              {campaignData.descriptions.length > 1 && (
                                <button
                                  onClick={() => {
                                    const newDescriptions = campaignData.descriptions.filter((_, i) => i !== index);
                                    updateCampaignData({ descriptions: newDescriptions });
                                  }}
                                  className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded mt-1"
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          ))}
                          {campaignData.descriptions.length < 3 && (
                            <button
                              onClick={() => updateCampaignData({
                                descriptions: [...campaignData.descriptions, '']
                              })}
                              className="flex items-center space-x-2 text-purple-400 hover:text-purple-300"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add Description</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Call to Action */}
                      <div>
                        <label className="block text-lg font-semibold text-white mb-3">Call to Action</label>
                        <select
                          value={campaignData.callToAction}
                          onChange={(e) => updateCampaignData({ callToAction: e.target.value })}
                          className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        >
                          {callToActions.map(cta => (
                            <option key={cta.id} value={cta.id}>{cta.name}</option>
                          ))}
                        </select>
                      </div>

                      {/* Landing Page URL */}
                      <div>
                        <label className="block text-lg font-semibold text-white mb-3">Landing Page URL</label>
                        <input
                          type="url"
                          value={campaignData.landingPageUrl}
                          onChange={(e) => updateCampaignData({ landingPageUrl: e.target.value })}
                          placeholder="https://example.com/landing-page"
                          className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                        />
                        <p className="text-xs text-gray-400 mt-1">
                          The page users will be directed to when they click your ad
                        </p>
                      </div>

                      {/* AI Creative Assistant */}
                      <div className="p-4 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 rounded-lg">
                        <div className="flex items-center space-x-2 mb-3">
                          <Brain className="w-5 h-5 text-purple-400" />
                          <span className="font-medium text-purple-400">AI Creative Assistant</span>
                        </div>
                        <p className="text-gray-300 text-sm mb-3">
                          Use our AI-powered Ad Copy Generator to create high-converting copy.
                        </p>
                        <a
                          href="/dashboard/ad-copy-generator"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-lg text-sm transition-colors"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Open Ad Copy Generator</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>

                    {/* Right Column - Media Upload */}
                    <div className="space-y-6">
                      {/* Media Upload Section */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <label className="block text-lg font-semibold text-white">Media Assets</label>
                          <button
                            onClick={() => {
                              fetchBrandAssets();
                              setShowBrandAssetsModal(true);
                            }}
                            className="flex items-center space-x-1 text-sm text-purple-400 hover:text-purple-300"
                          >
                            <FolderOpen className="w-4 h-4" />
                            <span>Browse Brand Assets</span>
                          </button>
                        </div>

                        {/* Hidden file inputs */}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => e.target.files && handleMediaUpload(e.target.files, 'image')}
                        />
                        <input
                          ref={videoInputRef}
                          type="file"
                          accept="video/*"
                          multiple
                          className="hidden"
                          onChange={(e) => e.target.files && handleMediaUpload(e.target.files, 'video')}
                        />

                        {/* Upload Area */}
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                            isDragActive
                              ? 'border-purple-500 bg-purple-900/20'
                              : 'border-gray-600 hover:border-purple-500'
                          }`}
                        >
                          {uploadingMedia ? (
                            <div className="flex flex-col items-center">
                              <Loader2 className="w-10 h-10 text-purple-400 animate-spin mb-3" />
                              <p className="text-gray-300">Uploading...</p>
                            </div>
                          ) : (
                            <>
                              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
                              <p className="text-gray-300 mb-4">
                                Drag & drop files or click to upload
                              </p>
                              <div className="flex justify-center space-x-3">
                                <button
                                  onClick={() => fileInputRef.current?.click()}
                                  className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                                >
                                  <ImageIcon className="w-4 h-4" />
                                  <span>Images</span>
                                </button>
                                <button
                                  onClick={() => videoInputRef.current?.click()}
                                  className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition-colors"
                                >
                                  <Video className="w-4 h-4" />
                                  <span>Videos</span>
                                </button>
                              </div>
                              <p className="text-xs text-gray-500 mt-3">
                                JPG, PNG, GIF, MP4, MOV - Max 50MB
                              </p>
                            </>
                          )}
                        </div>

                        {/* Uploaded Images */}
                        {campaignData.images.length > 0 && (
                          <div className="mt-4">
                            <h5 className="text-sm font-medium text-gray-300 mb-2">Images ({campaignData.images.length})</h5>
                            <div className="grid grid-cols-3 gap-2">
                              {campaignData.images.map((image) => (
                                <div key={image.id} className="relative group">
                                  <img
                                    src={image.url}
                                    alt={image.name}
                                    className={`w-full h-20 object-cover rounded-lg ${image.primary ? 'ring-2 ring-purple-500' : ''}`}
                                  />
                                  <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center space-x-2">
                                    {!image.primary && (
                                      <button
                                        onClick={() => setPrimaryImage(image.id)}
                                        className="p-1.5 bg-purple-600 hover:bg-purple-700 rounded text-white"
                                        title="Set as primary"
                                      >
                                        <Star className="w-3 h-3" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => removeMedia(image.id, 'image')}
                                      className="p-1.5 bg-red-600 hover:bg-red-700 rounded text-white"
                                      title="Remove"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                  {image.primary && (
                                    <div className="absolute top-1 left-1 bg-purple-600 text-white text-xs px-1.5 py-0.5 rounded">
                                      Primary
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Uploaded Videos */}
                        {campaignData.videos.length > 0 && (
                          <div className="mt-4">
                            <h5 className="text-sm font-medium text-gray-300 mb-2">Videos ({campaignData.videos.length})</h5>
                            <div className="space-y-2">
                              {campaignData.videos.map((video) => (
                                <div key={video.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                                  <div className="flex items-center space-x-3">
                                    <div className="w-12 h-12 bg-gray-600 rounded flex items-center justify-center">
                                      {video.thumbnail ? (
                                        <img src={video.thumbnail} alt="" className="w-full h-full object-cover rounded" />
                                      ) : (
                                        <Video className="w-6 h-6 text-gray-400" />
                                      )}
                                    </div>
                                    <div>
                                      <p className="text-sm text-white truncate max-w-[150px]">{video.name}</p>
                                      {video.duration && (
                                        <p className="text-xs text-gray-400">{Math.round(video.duration)}s</p>
                                      )}
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => removeMedia(video.id, 'video')}
                                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Ad Preview Button */}
                      {(campaignData.images.length > 0 || campaignData.headlines[0]) && (
                        <button
                          onClick={() => setShowAdPreview(true)}
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
                        >
                          <Eye className="w-5 h-5" />
                          <span>Preview Ad</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Brand Assets Modal */}
              {showBrandAssetsModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
                  <div className="bg-gray-800 rounded-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b border-gray-700">
                      <h3 className="text-lg font-semibold text-white">Browse Brand Assets</h3>
                      <button
                        onClick={() => setShowBrandAssetsModal(false)}
                        className="p-2 text-gray-400 hover:text-white rounded"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-4 overflow-y-auto max-h-[60vh]">
                      {loadingAssets ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                        </div>
                      ) : brandAssets.length > 0 ? (
                        <div className="grid grid-cols-3 gap-4">
                          {brandAssets.map((asset) => (
                            <button
                              key={asset._id || asset.id}
                              onClick={() => addAssetFromLibrary(asset)}
                              className="relative group overflow-hidden rounded-lg border-2 border-transparent hover:border-purple-500 transition-colors"
                            >
                              {asset.mimeType?.startsWith('video/') ? (
                                <div className="w-full h-24 bg-gray-700 flex items-center justify-center">
                                  <Video className="w-8 h-8 text-gray-400" />
                                </div>
                              ) : (
                                <img
                                  src={asset.url || asset.path}
                                  alt={asset.name}
                                  className="w-full h-24 object-cover"
                                />
                              )}
                              <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Plus className="w-6 h-6 text-white" />
                              </div>
                              <p className="text-xs text-gray-400 truncate mt-1 px-1">{asset.name || asset.originalName}</p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <FolderOpen className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                          <p className="text-gray-400">No brand assets found</p>
                          <p className="text-sm text-gray-500">Upload assets in File Manager first</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Ad Copy History Modal */}
              {showAdCopyHistoryModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
                  <div className="bg-gray-800 rounded-xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b border-gray-700">
                      <h3 className="text-lg font-semibold text-white">Import from Generated Copy</h3>
                      <button
                        onClick={() => setShowAdCopyHistoryModal(false)}
                        className="p-2 text-gray-400 hover:text-white rounded"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-4 overflow-y-auto max-h-[60vh]">
                      {loadingHistory ? (
                        <div className="flex items-center justify-center py-12">
                          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                        </div>
                      ) : adCopyHistory.length > 0 ? (
                        <div className="space-y-3">
                          {adCopyHistory.map((copy, index) => (
                            <button
                              key={copy._id || index}
                              onClick={() => importFromGeneratedCopy(copy)}
                              className="w-full p-4 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition-colors"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-purple-400">{copy.type || 'Ad Copy'}</span>
                                <span className="text-xs text-gray-500">
                                  {copy.createdAt ? new Date(copy.createdAt).toLocaleDateString() : ''}
                                </span>
                              </div>
                              <p className="text-white text-sm line-clamp-2">
                                {copy.content || copy.result || 'No preview available'}
                              </p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-12">
                          <FileText className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                          <p className="text-gray-400">No generated copy found</p>
                          <p className="text-sm text-gray-500 mb-4">Generate ad copy first using the AI generator</p>
                          <a
                            href="/dashboard/ad-copy-generator"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition-colors"
                          >
                            <Sparkles className="w-4 h-4" />
                            <span>Generate Copy Now</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Ad Preview Modal */}
              {showAdPreview && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
                  <div className="bg-gray-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b border-gray-700">
                      <h3 className="text-lg font-semibold text-white">Ad Preview</h3>
                      <button
                        onClick={() => setShowAdPreview(false)}
                        className="p-2 text-gray-400 hover:text-white rounded"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="p-6 overflow-y-auto max-h-[70vh]">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {campaignData.platform.map(platform => (
                          <div key={platform} className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <span className="text-lg">{platforms.find(p => p.id === platform)?.icon}</span>
                              <span className="font-medium text-white">{platforms.find(p => p.id === platform)?.name}</span>
                            </div>
                            {/* Platform-specific preview */}
                            <div className="bg-white rounded-lg overflow-hidden shadow-lg">
                              {/* Ad Image */}
                              {campaignData.images.length > 0 ? (
                                <img
                                  src={campaignData.images.find(i => i.primary)?.url || campaignData.images[0].url}
                                  alt="Ad preview"
                                  className="w-full h-40 object-cover"
                                />
                              ) : (
                                <div className="w-full h-40 bg-gray-200 flex items-center justify-center">
                                  <ImageIcon className="w-12 h-12 text-gray-400" />
                                </div>
                              )}
                              <div className="p-4">
                                <h4 className="font-bold text-gray-900 text-sm mb-1">
                                  {campaignData.headlines[0] || 'Your Headline Here'}
                                </h4>
                                <p className="text-gray-600 text-xs mb-3 line-clamp-2">
                                  {campaignData.descriptions[0] || 'Your description will appear here...'}
                                </p>
                                <button className="w-full py-2 bg-blue-600 text-white text-sm font-medium rounded">
                                  {callToActions.find(cta => cta.id === campaignData.callToAction)?.name || 'Learn More'}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 7: Advanced */}
              {currentStep === 8 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Advanced Settings</h3>
                    <p className="text-gray-400">Fine-tune your campaign for optimal performance.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Frequency & Optimization */}
                    <div className="space-y-6">
                      <div>
                        <h4 className="text-lg font-semibold text-white mb-4">Delivery Settings</h4>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Frequency Cap
                            </label>
                            <div className="flex items-center space-x-3">
                              <input
                                type="number"
                                value={campaignData.frequencyCap.impressions}
                                onChange={(e) => updateCampaignData({
                                  frequencyCap: {
                                    ...campaignData.frequencyCap,
                                    impressions: parseInt(e.target.value)
                                  }
                                })}
                                min="1"
                                max="10"
                                className="w-20 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                              />
                              <span className="text-gray-300">impressions per</span>
                              <input
                                type="number"
                                value={campaignData.frequencyCap.days}
                                onChange={(e) => updateCampaignData({
                                  frequencyCap: {
                                    ...campaignData.frequencyCap,
                                    days: parseInt(e.target.value)
                                  }
                                })}
                                min="1"
                                max="30"
                                className="w-20 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                              />
                              <span className="text-gray-300">days</span>
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Optimization Goal
                            </label>
                            <select
                              value={campaignData.optimization}
                              onChange={(e) => updateCampaignData({ optimization: e.target.value })}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="conversions">Conversions</option>
                              <option value="clicks">Link Clicks</option>
                              <option value="impressions">Impressions</option>
                              <option value="reach">Reach</option>
                              <option value="engagement">Engagement</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                              Attribution Window
                            </label>
                            <select
                              value={campaignData.attribution}
                              onChange={(e) => updateCampaignData({ attribution: e.target.value })}
                              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                            >
                              <option value="1d_click">1 Day Click</option>
                              <option value="7d_click">7 Days Click</option>
                              <option value="28d_click">28 Days Click</option>
                              <option value="7d_view">7 Days View</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dayparting Calendar */}
                    <div className="space-y-6">
                      <DaypartingCalendar
                        value={{
                          enabled: campaignData.dayparting.enabled,
                          days_of_week: campaignData.dayparting.days || [],
                          hours_of_day: campaignData.dayparting.hours || []
                        }}
                        onChange={(value) => updateCampaignData({
                          dayparting: {
                            enabled: value.enabled,
                            days: value.days_of_week,
                            hours: value.hours_of_day
                          }
                        })}
                        timezone="Asia/Kolkata"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 8: Review */}
              {currentStep === 9 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-2xl font-bold text-white mb-2">Review Your Campaign</h3>
                    <p className="text-gray-400">Review all settings before launching your campaign.</p>
                  </div>

                  {/* Campaign Name */}
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-300 mb-2">Campaign Name</label>
                    <input
                      type="text"
                      value={campaignData.name}
                      onChange={(e) => updateCampaignData({ name: e.target.value })}
                      placeholder="Enter campaign name"
                      className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  {/* Campaign Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white">Campaign Overview</h4>

                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Objective:</span>
                          <span className="text-white capitalize">
                            {objectives.find(obj => obj.id === campaignData.objective)?.name}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Platforms:</span>
                          <div className="flex space-x-1">
                            {campaignData.platform.map(platform => (
                              <span key={platform} className="text-lg">
                                {platforms.find(p => p.id === platform)?.icon}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Budget:</span>
                          <span className="text-white">
                            ₹{campaignData.budget.toLocaleString('en-IN')} {campaignData.budgetType}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Start Date:</span>
                          <span className="text-white">
                            {new Date(campaignData.startDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-lg font-semibold text-white">Targeting Summary</h4>

                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Locations:</span>
                          <span className="text-white">
                            {campaignData.locations.length} countries
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Age Range:</span>
                          <span className="text-white">
                            {campaignData.ageRange.min} - {campaignData.ageRange.max}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Interests:</span>
                          <span className="text-white">
                            {campaignData.interests.length} selected
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Est. Audience:</span>
                          <span className="text-green-400 font-semibold">
                            {(2500000 * (campaignData.locations.length / 10) * (campaignData.platform.length / 6)).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Creative Preview Summary */}
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <h4 className="text-lg font-semibold text-white mb-3">Creative Summary</h4>
                    <div className="space-y-2">
                      <div>
                        <span className="text-gray-400">Headlines:</span>
                        <div className="mt-1">
                          {campaignData.headlines.filter(h => h.trim()).map((headline, index) => (
                            <div key={index} className="text-white bg-gray-700 rounded px-2 py-1 text-sm inline-block mr-2 mb-1">
                              {headline}
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-gray-400">CTA:</span>
                        <span className="text-white ml-2 bg-purple-600 px-3 py-1 rounded text-sm">
                          {callToActions.find(cta => cta.id === campaignData.callToAction)?.name}
                        </span>
                      </div>
                      {campaignData.selectedCreatives.length > 0 && (
                        <div>
                          <span className="text-gray-400">Library Creatives:</span>
                          <span className="text-white ml-2">{campaignData.selectedCreatives.length} selected</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Platform-Specific Ad Previews */}
                  <div className="border border-gray-700 rounded-xl overflow-hidden">
                    <div className="p-4 bg-gray-800/50 border-b border-gray-700">
                      <h4 className="text-lg font-semibold text-white flex items-center">
                        <Eye className="w-5 h-5 mr-2 text-purple-400" />
                        Ad Preview
                      </h4>
                      <p className="text-gray-400 text-sm mt-1">See how your ads will appear on each platform</p>
                    </div>
                    <div className="p-4">
                      <CampaignPreview
                        campaignData={{
                          name: campaignData.name,
                          platform: campaignData.platform,
                          objective: campaignData.objective,
                          budget: campaignData.budget,
                          budgetType: campaignData.budgetType,
                          startDate: campaignData.startDate,
                          endDate: campaignData.endDate,
                          locations: campaignData.locations,
                          ageRange: campaignData.ageRange,
                          gender: campaignData.gender,
                          interests: campaignData.interests,
                          devices: campaignData.devices,
                          headlines: campaignData.headlines.filter(h => h.trim()),
                          descriptions: campaignData.descriptions.filter(d => d.trim()),
                          callToAction: callToActions.find(cta => cta.id === campaignData.callToAction)?.name,
                          images: campaignData.images.map(img => img.url)
                        }}
                      />
                    </div>
                  </div>

                  {/* Launch Options */}
                  <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
                    <h4 className="text-lg font-semibold text-white mb-3">Launch Options</h4>
                    <div className="space-y-3">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="launch_option"
                          value="draft"
                          defaultChecked
                          className="text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-white">Save as Draft (Recommended)</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="radio"
                          name="launch_option"
                          value="publish"
                          className="text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-white">Publish Immediately</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Validation Errors */}
        {validationErrors.length > 0 && (
          <div className="px-6 py-3 bg-red-900/30 border-t border-red-500/30">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-red-400 text-sm font-medium">Please fix the following:</p>
                <ul className="mt-1 space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index} className="text-red-300 text-sm">• {error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-purple-500/20 bg-purple-900/20 flex-shrink-0">
          <button
            onClick={prevStep}
            disabled={currentStep === 0}
            className="flex items-center space-x-2 px-4 py-2 text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center space-x-3">
            {currentStep < steps.length - 1 ? (
              <button
                onClick={nextStep}
                disabled={!canProceed()}
                className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-400 hover:from-purple-700 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                disabled={!canProceed() || isSubmitting}
                className="flex items-center space-x-2 px-6 py-2 bg-gradient-to-r from-purple-600 to-purple-400 hover:from-purple-700 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>Create Campaign</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default CampaignCreationWizard;