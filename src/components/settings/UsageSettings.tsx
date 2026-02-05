import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Icon from '../Icon';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';

// Types
interface ResourceUsage {
  used: number;
  limit: number;
  percentage: number;
  status: 'healthy' | 'warning' | 'critical' | 'blocked';
  unlimited: boolean;
}

interface UsageSummary {
  planId: string;
  planName: string;
  periodStart: string;
  periodEnd: string;
  daysRemaining: number;
  resources: Record<string, ResourceUsage>;
}

interface AICreditsBalance {
  planId: string;
  planName: string;
  creditsUsed: number;
  creditsLimit: number;
  creditsRemaining: number;
  percentage: number;
  unlimited: boolean;
  breakdown: Record<string, { count: number; creditsUsed: number }>;
  recentTransactions: Array<{
    actionType: string;
    creditsUsed: number;
    timestamp: string;
  }>;
}

interface Alert {
  resource: string;
  percentage: number;
  type: 'warning' | 'critical' | 'blocked';
}

interface AddOn {
  id: string;
  name: string;
  description: string;
  credits: number;
  price: number;
  availableFor: string[];
}

// Declare Razorpay type for TypeScript
declare global {
  interface Window {
    Razorpay: any;
  }
}

// Resource display names and icons
const RESOURCE_CONFIG: Record<string, { name: string; icon: string; unit: string; category?: string }> = {
  // Core Resources
  clients: { name: 'Client Accounts', icon: 'Users', unit: '', category: 'core' },
  teamMembers: { name: 'Team Members', icon: 'UserPlus', unit: '', category: 'core' },
  storageGB: { name: 'Storage', icon: 'HardDrive', unit: 'GB', category: 'core' },
  connectedSocialAccounts: { name: 'Social Accounts', icon: 'Share2', unit: '', category: 'core' },

  // Email & Social
  scheduledPosts: { name: 'Scheduled Posts', icon: 'Calendar', unit: '/mo', category: 'marketing' },
  emailsSent: { name: 'Emails Sent', icon: 'Mail', unit: '/mo', category: 'marketing' },
  emailCampaigns: { name: 'Email Campaigns', icon: 'Send', unit: '/mo', category: 'marketing' },
  emailSubscribers: { name: 'Email Subscribers', icon: 'Users', unit: '', category: 'marketing' },
  emailAutomations: { name: 'Email Automations', icon: 'Zap', unit: '', category: 'marketing' },

  // AI & Credits
  aiCredits: { name: 'AI Credits', icon: 'Sparkles', unit: '/mo', category: 'ai' },
  aiImages: { name: 'AI Images', icon: 'Image', unit: '/mo', category: 'ai' },

  // CRM
  contacts: { name: 'CRM Contacts', icon: 'UserCheck', unit: '', category: 'crm' },
  pipelines: { name: 'Deal Pipelines', icon: 'GitBranch', unit: '', category: 'crm' },
  leadEnrichments: { name: 'Lead Enrichments', icon: 'Search', unit: '/mo', category: 'crm' },

  // SEO & Analytics
  keywordsTracked: { name: 'Keywords Tracked', icon: 'Target', unit: '', category: 'seo' },
  seoAudits: { name: 'SEO Audits', icon: 'FileSearch', unit: '/mo', category: 'seo' },
  competitorsTracked: { name: 'Competitors Tracked', icon: 'Users', unit: '', category: 'seo' },
  reportDownloads: { name: 'Report Downloads', icon: 'FileDown', unit: '/mo', category: 'analytics' },

  // Workflows
  activeWorkflows: { name: 'Active Workflows', icon: 'Workflow', unit: '', category: 'automation' },
  workflowExecutions: { name: 'Workflow Runs', icon: 'Play', unit: '/mo', category: 'automation' },
  webhooks: { name: 'Webhooks', icon: 'Webhook', unit: '', category: 'automation' },

  // Landing Pages
  landingPages: { name: 'Landing Pages', icon: 'Layout', unit: '', category: 'marketing' },
  pageViews: { name: 'Page Views', icon: 'Eye', unit: '/mo', category: 'marketing' },

  // Section-Specific Workflow Quotas
  contentGenerationRuns: { name: 'Content Generation', icon: 'FileText', unit: '/mo', category: 'workflows' },
  seoMetaTagRuns: { name: 'SEO Meta Tags', icon: 'Tag', unit: '/mo', category: 'workflows' },
  seoContentOptimizerRuns: { name: 'Content Optimizer', icon: 'Wand2', unit: '/mo', category: 'workflows' },
  seoKeywordResearchRuns: { name: 'Keyword Research', icon: 'Search', unit: '/mo', category: 'workflows' },
  seoContentGapRuns: { name: 'Content Gap Analysis', icon: 'BarChart2', unit: '/mo', category: 'workflows' },
  seoBacklinkRuns: { name: 'Backlink Analysis', icon: 'Link', unit: '/mo', category: 'workflows' },
  analyticsAIRecommendations: { name: 'AI Recommendations', icon: 'Lightbulb', unit: '/mo', category: 'workflows' },
  analyticsMarketTrends: { name: 'Market Trends', icon: 'TrendingUp', unit: '/mo', category: 'workflows' },
  analyticsCompetitorTechstack: { name: 'Competitor Techstack', icon: 'Layers', unit: '/mo', category: 'workflows' },
  analyticsCompetitorMonitoring: { name: 'Competitor Monitoring', icon: 'Eye', unit: '/mo', category: 'workflows' },
  socialHashtagAnalyzer: { name: 'Hashtag Analysis', icon: 'Hash', unit: '/mo', category: 'workflows' },
};

// AI action display names
const AI_ACTION_NAMES: Record<string, string> = {
  // Content Generation
  content_generation: 'Content Generation',
  social_caption: 'Social Captions',
  blog_outline: 'Blog Outlines',
  blog_full: 'Full Blog Posts',
  email_subject: 'Email Subjects',
  email_body: 'Email Bodies',
  seo_meta: 'SEO Meta',
  seo_keywords: 'SEO Keywords',
  ad_copy: 'Ad Copy',
  landing_page: 'Landing Page Copy',
  video_script: 'Video Scripts',
  // Images
  image_generation: 'AI Images',
  image_edit: 'Image Edits',
  // CRM & Analytics
  lead_enrichment: 'Lead Enrichments',
  sentiment_analysis: 'Sentiment Analysis',
  competitor_analysis: 'Competitor Analysis',
  report_insights: 'Report Insights',
  // Predictive
  churn_prediction: 'Churn Predictions',
  revenue_forecast: 'Revenue Forecasts',
  campaign_prediction: 'Campaign Predictions',
  // Chat & Workflows
  chat_response: 'AI Assist Chat',
  workflow_ai_step: 'Workflow AI Steps',
};

// API functions for add-ons
const addonApi = {
  async getAvailable(): Promise<{ success: boolean; data?: AddOn[]; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/usage/addons/available', {
        headers: { ...(token && { 'Authorization': `Bearer ${token}` }) },
        credentials: 'include',
      });
      if (!response.ok) return { success: false, error: 'Add-ons not available' };
      return await response.json();
    } catch (error) {
      console.error('Failed to fetch add-ons:', error);
      return { success: false, error: 'Failed to fetch add-ons' };
    }
  },

  async createOrder(addonId: string): Promise<{ success: boolean; data?: { orderId: string; amount: number; keyId: string; addonName: string }; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/usage/addons/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({ addonId }),
      });
      if (!response.ok) {
        const data = await response.json();
        return { success: false, error: data.error || 'Failed to create order' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to create addon order:', error);
      return { success: false, error: 'Failed to create order' };
    }
  },

  async verifyPayment(orderId: string, paymentId: string, signature: string): Promise<{ success: boolean; data?: { newBalance: number }; error?: string }> {
    try {
      const token = getAuthToken();
      const response = await fetch('/api/usage/addons/verify-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        return { success: false, error: data.error || 'Payment verification failed' };
      }
      return await response.json();
    } catch (error) {
      console.error('Failed to verify addon payment:', error);
      return { success: false, error: 'Payment verification failed' };
    }
  },
};

const UsageSettings: React.FC = () => {
  const [usageSummary, setUsageSummary] = useState<UsageSummary | null>(null);
  const [aiCredits, setAICredits] = useState<AICreditsBalance | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'overview' | 'credits' | 'history'>('usage-settings', 'overview');

  // Add-on state
  const [availableAddons, setAvailableAddons] = useState<AddOn[]>([]);
  const [selectedAddon, setSelectedAddon] = useState<AddOn | null>(null);
  const [showAddonModal, setShowAddonModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [purchaseSuccess, setPurchaseSuccess] = useState<{ credits: number; newBalance: number } | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  // Fetch usage data with proper auth and graceful fallbacks
  useEffect(() => {
    const fetchUsageData = async () => {
      setIsLoading(true);
      setError(null);

      const token = getAuthToken();
      const headers: HeadersInit = {
        ...(token && { 'Authorization': `Bearer ${token}` }),
      };

      try {
        // Fetch each resource individually with error handling
        const fetchWithFallback = async (url: string) => {
          try {
            const res = await fetch(url, { headers, credentials: 'include' });
            if (res.ok) {
              return await res.json();
            }
            return null;
          } catch {
            return null;
          }
        };

        const [summaryData, creditsData, alertsData, addonsData] = await Promise.all([
          fetchWithFallback('/api/usage/summary'),
          fetchWithFallback('/api/usage/credits'),
          fetchWithFallback('/api/usage/alerts/pending'),
          addonApi.getAvailable(),
        ]);

        if (summaryData?.data) {
          setUsageSummary(summaryData.data);
        }

        if (creditsData?.data) {
          setAICredits(creditsData.data);
        }

        if (alertsData?.data) {
          setAlerts(alertsData.data || []);
        }

        if (addonsData?.success && addonsData.data) {
          setAvailableAddons(addonsData.data);
        }

        // If no data was fetched, show a friendly message instead of error
        if (!summaryData?.data && !creditsData?.data) {
          console.warn('Usage data endpoints not available');
        }
      } catch (err) {
        console.error('Failed to fetch usage data:', err);
        setError('Usage data is currently unavailable.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsageData();
  }, []);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'healthy': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'critical': return 'text-orange-400';
      case 'blocked': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getProgressColor = (percentage: number): string => {
    if (percentage >= 100) return 'bg-red-500';
    if (percentage >= 90) return 'bg-orange-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-purple-500';
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Handler for purchasing add-on
  const handlePurchaseAddon = (addon: AddOn) => {
    setSelectedAddon(addon);
    setShowAddonModal(true);
    setPurchaseError(null);
  };

  // Refetch data after purchase
  const refetchData = async () => {
    const token = getAuthToken();
    try {
      const res = await fetch('/api/usage/credits', {
        headers: { ...(token && { 'Authorization': `Bearer ${token}` }) },
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.data) setAICredits(data.data);
      }
    } catch {
      // Ignore refetch errors
    }
  };

  // Confirm add-on purchase with Razorpay
  const confirmAddonPurchase = async () => {
    if (!selectedAddon) return;

    setIsProcessing(true);
    setPurchaseError(null);

    try {
      // Create order on backend
      const orderResult = await addonApi.createOrder(selectedAddon.id);

      if (!orderResult.success || !orderResult.data) {
        setPurchaseError(orderResult.error || 'Failed to create order');
        setIsProcessing(false);
        return;
      }

      const { orderId, amount, keyId, addonName } = orderResult.data;

      // Load Razorpay script if not already loaded
      if (!window.Razorpay) {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        document.body.appendChild(script);
        await new Promise((resolve) => {
          script.onload = resolve;
        });
      }

      // Configure Razorpay options
      const options = {
        key: keyId,
        amount: amount,
        currency: 'INR',
        name: 'Iverton AI',
        description: addonName,
        order_id: orderId,
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          // Verify payment on backend
          const verifyResult = await addonApi.verifyPayment(
            response.razorpay_order_id,
            response.razorpay_payment_id,
            response.razorpay_signature
          );

          if (verifyResult.success && verifyResult.data) {
            setPurchaseSuccess({
              credits: selectedAddon.credits,
              newBalance: verifyResult.data.newBalance,
            });
            // Refresh credit data
            await refetchData();
          } else {
            setPurchaseError(verifyResult.error || 'Payment verification failed');
          }
          setShowAddonModal(false);
          setIsProcessing(false);
        },
        theme: {
          color: '#9333ea',
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
      };

      // Open Razorpay checkout
      const razorpay = new window.Razorpay(options);
      razorpay.open();
    } catch (err) {
      console.error('Add-on purchase error:', err);
      setPurchaseError('Failed to process purchase. Please try again.');
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500"></div>
        <span className="ml-3 text-gray-400">Loading usage data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-900/20 border border-red-800 rounded-xl text-red-400">
        <div className="flex items-center space-x-2">
          <Icon name="AlertCircle" className="w-5 h-5" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Plan Overview Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 bg-gradient-to-r from-purple-900/30 to-pink-900/30 rounded-2xl border border-purple-500/30"
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center space-x-3 mb-2">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Crown" className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white">
                  {usageSummary?.planName || 'Loading...'}
                </h3>
                <p className="text-sm text-gray-400">Current Plan</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">Billing Period</p>
            <p className="text-white font-medium">
              {usageSummary?.daysRemaining || 0} days remaining
            </p>
          </div>
        </div>

        {/* Upgrade CTA */}
        {usageSummary?.planId !== 'enterprise' && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-400">
                Need more features or higher limits?
              </p>
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href="/settings/billing?upgrade=true"
                className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
              >
                Upgrade Plan
              </motion.a>
            </div>
          </div>
        )}
      </motion.div>

      {/* Alerts Section */}
      <AnimatePresence>
        {alerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
            {alerts.map((alert, index) => (
              <div
                key={index}
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  alert.type === 'blocked'
                    ? 'bg-red-900/20 border-red-800'
                    : alert.type === 'critical'
                    ? 'bg-orange-900/20 border-orange-800'
                    : 'bg-yellow-900/20 border-yellow-800'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    name="AlertTriangle"
                    className={`w-5 h-5 ${
                      alert.type === 'blocked'
                        ? 'text-red-400'
                        : alert.type === 'critical'
                        ? 'text-orange-400'
                        : 'text-yellow-400'
                    }`}
                  />
                  <div>
                    <p className="font-medium text-white">
                      {RESOURCE_CONFIG[alert.resource]?.name || alert.resource} at {alert.percentage}%
                    </p>
                    <p className="text-sm text-gray-400">
                      {alert.type === 'blocked'
                        ? 'Limit reached - upgrade to continue'
                        : alert.type === 'critical'
                        ? 'Running very low - consider upgrading'
                        : 'Approaching limit - keep an eye on usage'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  {alert.resource === 'aiCredits' && availableAddons.length > 0 && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handlePurchaseAddon(availableAddons[0])}
                      className="px-3 py-1 bg-yellow-600/20 text-yellow-400 text-sm font-medium rounded-lg hover:bg-yellow-600/30 transition-colors"
                    >
                      Buy Credits
                    </motion.button>
                  )}
                  <a
                    href="/settings?tab=billing"
                    className="text-purple-400 hover:text-purple-300 text-sm font-medium"
                  >
                    Upgrade
                  </a>
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="flex space-x-4 border-b border-gray-700">
        {[
          { id: 'overview', label: 'Overview', icon: 'BarChart3' },
          { id: 'credits', label: 'AI Credits', icon: 'Sparkles' },
          { id: 'history', label: 'History', icon: 'History' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 px-4 py-3 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <Icon name={tab.icon} className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* Resource Usage Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {usageSummary?.resources &&
                Object.entries(usageSummary.resources).map(([key, resource]) => {
                  const config = RESOURCE_CONFIG[key] || { name: key, icon: 'Activity', unit: '' };
                  return (
                    <motion.div
                      key={key}
                      whileHover={{ scale: 1.02 }}
                      className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 hover:border-purple-500/30 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          <Icon name={config.icon} className="w-4 h-4 text-gray-400" />
                          <span className="text-sm font-medium text-white">{config.name}</span>
                        </div>
                        <span className={`text-xs font-medium ${getStatusColor(resource.status)}`}>
                          {resource.unlimited ? 'Unlimited' : `${resource.percentage}%`}
                        </span>
                      </div>

                      {!resource.unlimited && (
                        <>
                          <div className="h-2 bg-gray-700 rounded-full overflow-hidden mb-2">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(resource.percentage, 100)}%` }}
                              transition={{ duration: 0.5, ease: 'easeOut' }}
                              className={`h-full rounded-full ${getProgressColor(resource.percentage)}`}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-gray-400">
                            <span>
                              {formatNumber(resource.used)}{config.unit} used
                            </span>
                            <span>
                              {formatNumber(resource.limit)}{config.unit} limit
                            </span>
                          </div>
                        </>
                      )}

                      {resource.unlimited && (
                        <div className="flex items-center space-x-2 text-green-400">
                          <Icon name="Infinity" className="w-4 h-4" />
                          <span className="text-sm">No limit on this resource</span>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
            </div>
          </motion.div>
        )}

        {activeTab === 'credits' && (
          <motion.div
            key="credits"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            {/* AI Credits Overview */}
            <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700/50">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-500/20 rounded-lg">
                    <Icon name="Sparkles" className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">AI Credits</h3>
                    <p className="text-sm text-gray-400">Monthly AI usage allowance</p>
                  </div>
                </div>
                {!aiCredits?.unlimited && (
                  <div className="text-right">
                    <p className="text-2xl font-bold text-white">
                      {formatNumber(aiCredits?.creditsRemaining || 0)}
                    </p>
                    <p className="text-sm text-gray-400">credits remaining</p>
                  </div>
                )}
              </div>

              {!aiCredits?.unlimited ? (
                <>
                  <div className="h-3 bg-gray-700 rounded-full overflow-hidden mb-3">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(aiCredits?.percentage || 0, 100)}%` }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className={`h-full rounded-full ${getProgressColor(aiCredits?.percentage || 0)}`}
                    />
                  </div>
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>{formatNumber(aiCredits?.creditsUsed || 0)} used this month</span>
                    <span>{formatNumber(aiCredits?.creditsLimit || 0)} total limit</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center space-x-2 text-green-400 py-4">
                  <Icon name="Infinity" className="w-5 h-5" />
                  <span>Unlimited AI credits (fair use policy)</span>
                </div>
              )}

            </div>

            {/* Purchase Success Banner */}
            <AnimatePresence>
              {purchaseSuccess && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="p-4 bg-green-900/20 border border-green-500/30 rounded-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-green-500/20 rounded-full flex items-center justify-center">
                        <Icon name="CheckCircle" className="w-5 h-5 text-green-400" />
                      </div>
                      <div>
                        <h4 className="text-green-400 font-medium">Credits Added Successfully!</h4>
                        <p className="text-gray-400 text-sm">
                          {purchaseSuccess.credits} AI credits added. New balance: <span className="text-white font-medium">{purchaseSuccess.newBalance} credits</span>
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setPurchaseSuccess(null)} className="text-gray-400 hover:text-white">
                      <Icon name="X" className="w-5 h-5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Low Credits Warning + Add-on Purchase */}
            {!aiCredits?.unlimited && (aiCredits?.percentage || 0) >= 75 && availableAddons.length > 0 && (
              <div className="p-6 bg-gradient-to-br from-yellow-900/20 to-orange-900/20 rounded-xl border border-yellow-500/30">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="p-2 bg-yellow-500/20 rounded-lg">
                    <Icon name="AlertTriangle" className="w-6 h-6 text-yellow-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      {(aiCredits?.percentage || 0) >= 100 ? 'Out of AI Credits!' : 'Running Low on Credits'}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {(aiCredits?.percentage || 0) >= 100
                        ? 'Purchase additional credits to continue using AI features'
                        : 'Get more credits to keep using AI features without interruption'}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  {availableAddons.map((addon) => (
                    <motion.div
                      key={addon.id}
                      whileHover={{ scale: 1.02 }}
                      className="bg-gray-800/50 rounded-xl p-4 border border-gray-700/50 hover:border-yellow-500/50 transition-all cursor-pointer"
                      onClick={() => handlePurchaseAddon(addon)}
                    >
                      <div className="flex items-center space-x-3 mb-3">
                        <div className="w-10 h-10 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                          <Icon name="Sparkles" className="w-5 h-5 text-yellow-400" />
                        </div>
                        <div>
                          <h4 className="font-semibold text-white text-sm">{addon.name}</h4>
                          <p className="text-xs text-gray-400">{addon.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xl font-bold text-white">{addon.credits}</span>
                          <span className="text-gray-400 text-sm ml-1">credits</span>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-bold text-yellow-400">{formatCurrency(addon.price)}</div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-yellow-500/20">
                  <p className="text-sm text-gray-400">Or upgrade your plan for more monthly credits</p>
                  <a
                    href="/settings?tab=billing"
                    className="text-purple-400 hover:text-purple-300 text-sm font-medium"
                  >
                    View Plans
                  </a>
                </div>
              </div>
            )}

            {/* Credits Healthy - Show Add-ons as Option */}
            {!aiCredits?.unlimited && (aiCredits?.percentage || 0) < 75 && availableAddons.length > 0 && (
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Icon name="Zap" className="w-5 h-5 text-yellow-400" />
                    <div>
                      <p className="font-medium text-white">Need more AI credits?</p>
                      <p className="text-sm text-gray-400">Purchase additional credits anytime</p>
                    </div>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handlePurchaseAddon(availableAddons[0])}
                    className="px-4 py-2 bg-yellow-600/20 text-yellow-400 text-sm font-medium rounded-lg hover:bg-yellow-600/30 transition-colors"
                  >
                    Buy Credits
                  </motion.button>
                </div>
              </div>
            )}

            {/* Usage Breakdown */}
            {aiCredits?.breakdown && Object.keys(aiCredits.breakdown).length > 0 && (
              <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700/50">
                <h4 className="text-lg font-semibold text-white mb-4">Usage Breakdown</h4>
                <div className="space-y-3">
                  {Object.entries(aiCredits.breakdown).map(([action, data]) => (
                    <div key={action} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Icon name="Zap" className="w-4 h-4 text-purple-400" />
                        <span className="text-gray-300">
                          {AI_ACTION_NAMES[action] || action}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-white font-medium">{data.creditsUsed} credits</span>
                        <span className="text-gray-400 text-sm ml-2">({data.count} uses)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Transactions */}
            {aiCredits?.recentTransactions && aiCredits.recentTransactions.length > 0 && (
              <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700/50">
                <h4 className="text-lg font-semibold text-white mb-4">Recent AI Activity</h4>
                <div className="space-y-2">
                  {aiCredits.recentTransactions.slice(0, 5).map((tx, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between py-2 border-b border-gray-700/50 last:border-0"
                    >
                      <div className="flex items-center space-x-3">
                        <Icon name="Sparkles" className="w-4 h-4 text-purple-400" />
                        <span className="text-gray-300">
                          {AI_ACTION_NAMES[tx.actionType] || tx.actionType}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className="text-red-400 text-sm">-{tx.creditsUsed} credits</span>
                        <span className="text-gray-500 text-xs">
                          {new Date(tx.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="space-y-6"
          >
            <div className="p-6 bg-gray-800/50 rounded-xl border border-gray-700/50">
              <h4 className="text-lg font-semibold text-white mb-4">Usage History</h4>
              <p className="text-gray-400 text-sm">
                Detailed usage history is available in your billing portal.
                View past billing periods, download invoices, and track usage trends.
              </p>
              <div className="mt-4">
                <a
                  href="/settings/billing?tab=history"
                  className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300"
                >
                  <span>View Billing History</span>
                  <Icon name="ExternalLink" className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 text-center">
                <Icon name="Calendar" className="w-8 h-8 text-purple-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{usageSummary?.daysRemaining || 0}</p>
                <p className="text-sm text-gray-400">Days until reset</p>
              </div>
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 text-center">
                <Icon name="Activity" className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">
                  {usageSummary?.resources
                    ? Object.values(usageSummary.resources).filter(r => r.status === 'healthy').length
                    : 0}
                </p>
                <p className="text-sm text-gray-400">Healthy resources</p>
              </div>
              <div className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 text-center">
                <Icon name="AlertTriangle" className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                <p className="text-2xl font-bold text-white">{alerts.length}</p>
                <p className="text-sm text-gray-400">Active alerts</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add-on Purchase Modal */}
      <AnimatePresence>
        {showAddonModal && selectedAddon && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => !isProcessing && setShowAddonModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-2xl p-6 max-w-md w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-white">Purchase AI Credits</h3>
                <button
                  onClick={() => !isProcessing && setShowAddonModal(false)}
                  className="text-gray-400 hover:text-white disabled:opacity-50"
                  disabled={isProcessing}
                >
                  <Icon name="X" className="w-5 h-5" />
                </button>
              </div>

              {purchaseError && (
                <div className="mb-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
                  {purchaseError}
                </div>
              )}

              <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 rounded-xl p-5 border border-yellow-500/30 mb-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                    <Icon name="Sparkles" className="w-6 h-6 text-yellow-400" />
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-white">{selectedAddon.name}</h4>
                    <p className="text-sm text-gray-400">{selectedAddon.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-yellow-500/20">
                  <div>
                    <span className="text-3xl font-bold text-white">{selectedAddon.credits}</span>
                    <span className="text-gray-400 ml-2">AI credits</span>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-yellow-400">{formatCurrency(selectedAddon.price)}</div>
                    <div className="text-xs text-gray-500">One-time purchase</div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-xl p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <Icon name="Info" className="w-5 h-5 text-blue-400 mt-0.5" />
                  <div className="text-sm text-gray-400">
                    <p>Credits will be added immediately after payment.</p>
                    <p className="mt-1">Purchased credits never expire and roll over month to month.</p>
                  </div>
                </div>
              </div>

              <div className="flex space-x-3">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowAddonModal(false)}
                  disabled={isProcessing}
                  className="flex-1 py-3 bg-gray-700 text-white rounded-xl hover:bg-gray-600 transition-colors disabled:opacity-50"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={confirmAddonPurchase}
                  disabled={isProcessing}
                  className="flex-1 py-3 bg-yellow-600 text-white rounded-xl hover:bg-yellow-700 transition-colors font-medium disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  {isProcessing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <Icon name="CreditCard" className="w-4 h-4" />
                      <span>Pay {formatCurrency(selectedAddon.price)}</span>
                    </>
                  )}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UsageSettings;
