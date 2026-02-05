import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Code,
  Globe,
  Loader2,
  Copy,
  Check,
  RefreshCw,
  Eye,
  FileText,
  Hash,
  Image as ImageIcon,
  Twitter,
  Facebook,
  Search,
  Sparkles,
  Users,
  Pencil,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowRight,
  TrendingUp,
  Zap,
  Target,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Award,
  BarChart3,
  Lightbulb
} from 'lucide-react';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState, useTabState } from '../../../hooks/useSectionState';

// Comprehensive Meta Tag Result interface for new workflow
interface ComprehensiveMetaTagResult {
  url: string;
  requestId: string;
  analyzedAt: string;
  timestamp: string;
  isComprehensive: boolean;

  // Summary scores
  summary: {
    overallSeoScore: number;
    overallSeoGrade: string;
    metaTagScore: number;
    metaTagGrade: string;
    verdict: string;
    quickWins: string[];
    issuesFound: number;
    criticalIssues: number;
  };

  // Current meta tags
  currentMetaTags: {
    title: { content: string; length: number; status: string };
    description: { content: string; length: number; status: string };
    keywords: { content: string; status: string };
    canonical: { content: string; status: string };
    robots: { content: string; status: string };
    ogTitle: { content: string; status: string };
    ogDescription: { content: string; status: string };
    ogImage: { content: string; status: string };
    twitterCard: { content: string; status: string };
    twitterTitle: { content: string; status: string };
    twitterDescription: { content: string; status: string };
    twitterImage: { content: string; status: string };
  };

  // Recommended meta tags
  recommendedMetaTags: {
    title: { suggested: string; length: number; reason: string };
    description: { suggested: string; length: number; reason: string };
    keywords: { suggested: string; reason: string };
    canonical: { suggested: string; reason: string };
    ogTitle: { suggested: string; reason: string };
    ogDescription: { suggested: string; reason: string };
    ogImage: { suggested: string; reason: string };
    twitterCard: { suggested: string; reason: string };
    twitterTitle: { suggested: string; reason: string };
    twitterDescription: { suggested: string; reason: string };
    twitterImage: { suggested: string; reason: string };
  };

  // Action items
  actionItems: Array<{
    priority: string;
    tag: string;
    issue: string;
    current: string;
    suggested: string;
    impact: string;
  }>;

  // Roadmap
  roadmap: {
    immediate: string[];
    shortTerm: string[];
    priorityOrder: string[];
  };

  // Visualization
  visualization: {
    scoreBreakdown: {
      title: number;
      description: number;
      keywords: number;
      open_graph: number;
      twitter_cards: number;
      technical: number;
    };
    tagStatusCount: {
      ok: number;
      missing: number;
      needs_optimization: number;
    };
  };

  // Legacy compatibility
  title: { tag: string; length: number; optimal: boolean };
  description: { tag: string; length: number; optimal: boolean };
  keywords: string[];
  openGraph: { title: string; description: string; image: string; type: string; url: string };
  twitter: { card: string; title: string; description: string; image: string };
  canonical: string;
  robots: string;
  fullHtml: string;
  recommendations: string[];
}

// Legacy interface for backwards compatibility
interface LegacyMetaTagResult {
  url: string;
  timestamp: string;
  title: { tag: string; length: number; optimal: boolean };
  description: { tag: string; length: number; optimal: boolean };
  keywords: string[];
  openGraph: { title: string; description: string; image: string; type: string; url: string };
  twitter: { card: string; title: string; description: string; image: string };
  canonical: string;
  robots: string;
  fullHtml: string;
  isComprehensive?: false;
}

type MetaTagResult = ComprehensiveMetaTagResult | LegacyMetaTagResult;

// Interface for persisted meta tag state
interface MetaTagPersistedState {
  url: string;
  result: MetaTagResult | null;
  lastAnalyzedClientId: string | null;
  activePreview: 'google' | 'facebook' | 'twitter';
  expandedSections: Record<string, boolean>;
}

const MetaTagGeneratorTool: React.FC = () => {
  // Client data for auto-loading
  const { clientId, clientName, website, hasClientData, hasWebsite } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<MetaTagPersistedState>(
    'meta-tag-generator-tool',
    {
      url: '',
      result: null,
      lastAnalyzedClientId: null,
      activePreview: 'google',
      expandedSections: {
        scores: true,
        comparison: true,
        actionItems: true,
        roadmap: false,
        html: false,
      },
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { url, result, lastAnalyzedClientId, activePreview, expandedSections } = persistedState;

  // Helper functions to update persisted state
  const setUrl = useCallback((val: string) => setPersistedState({ url: val }), [setPersistedState]);
  const setResult = useCallback((val: MetaTagResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setActivePreview = useCallback((val: 'google' | 'facebook' | 'twitter') => setPersistedState({ activePreview: val }), [setPersistedState]);
  const setExpandedSections = useCallback((val: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
    if (typeof val === 'function') {
      setPersistedState(prev => ({ expandedSections: val(prev.expandedSections) }));
    } else {
      setPersistedState({ expandedSections: val });
    }
  }, [setPersistedState]);

  // Local transient state (doesn't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Set URL from client data (but don't auto-run analysis)
  useEffect(() => {
    if (hasWebsite && !isCustomMode && !url) {
      setUrl(website);
    }
  }, [hasWebsite, isCustomMode, website, url, setUrl]);

  // Reset when switching clients
  useEffect(() => {
    if (clientId) {
      setResult(null);
      setError(null);
      if (website) setUrl(website);
    }
  }, [clientId]);

  // Helper function for auto-load with specific data
  const generateMetaTagsWithData = async (pageUrl: string) => {
    if (!pageUrl) return;

    setIsLoading(true);
    setError(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 600000); // 10 minute timeout

      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/meta-tags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ url: pageUrl }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Meta Tag service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Meta Tag Generator requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your meta tag generation limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Meta Tag Generator.');
        }
        throw new Error(data.message || 'Failed to generate meta tags');
      }

      const resultData = data.data || data;
      if (resultData && (resultData.meta_tags || resultData.title || resultData.description)) {
        setResult(resultData);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Meta tag generation failed:', err);
      if (err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else {
        setError(err.message || 'Failed to generate meta tags.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const generateMetaTags = async () => {
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 600000); // 10 minute timeout

      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/meta-tags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({ url }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text2 = await response.text();
      let data;
      try {
        data = JSON.parse(text2);
      } catch (parseError) {
        console.error('Invalid JSON response:', text2.substring(0, 200));
        throw new Error('Meta Tag service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Meta Tag Generator requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your meta tag generation limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Meta Tag Generator.');
        }
        throw new Error(data.message || 'Failed to generate meta tags');
      }

      const resultData = data.data || data;
      if (resultData && (resultData.meta_tags || resultData.title || resultData.description)) {
        setResult(resultData);
      } else {
        throw new Error(data.message || 'No data returned');
      }
    } catch (err: any) {
      console.error('Meta tag generation failed:', err);
      const errorMessage = err.message || 'Failed to generate meta tags.';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, field: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const getGradeColor = (grade: string) => {
    switch (grade.toUpperCase()) {
      case 'A': return 'text-green-400 bg-green-600/20 border-green-500/30';
      case 'B': return 'text-emerald-400 bg-emerald-600/20 border-emerald-500/30';
      case 'C': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'D': return 'text-orange-400 bg-orange-600/20 border-orange-500/30';
      case 'F': return 'text-red-400 bg-red-600/20 border-red-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-emerald-400';
    if (score >= 40) return 'text-yellow-400';
    if (score >= 20) return 'text-orange-400';
    return 'text-red-400';
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ok': return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'missing': return <XCircle className="w-4 h-4 text-red-400" />;
      case 'needs_optimization': return <AlertCircle className="w-4 h-4 text-yellow-400" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'bg-red-600/20 text-red-400 border-red-500/30';
      case 'medium': return 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30';
      case 'low': return 'bg-green-600/20 text-green-400 border-green-500/30';
      default: return 'bg-gray-600/20 text-gray-400 border-gray-500/30';
    }
  };

  const isComprehensiveResult = (r: MetaTagResult): r is ComprehensiveMetaTagResult => {
    return r.isComprehensive === true;
  };

  // Render comprehensive results
  const renderComprehensiveResults = (data: ComprehensiveMetaTagResult) => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="space-y-6"
      >
        {/* Score Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Overall SEO Score */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Overall SEO Score</span>
              <span className={`text-2xl font-bold px-2 py-0.5 rounded border ${getGradeColor(data.summary.overallSeoGrade)}`}>
                {data.summary.overallSeoGrade}
              </span>
            </div>
            <div className="flex items-end gap-2">
              <span className={`text-4xl font-bold ${getScoreColor(data.summary.overallSeoScore)}`}>
                {data.summary.overallSeoScore}
              </span>
              <span className="text-gray-500 mb-1">/100</span>
            </div>
            <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  data.summary.overallSeoScore >= 80 ? 'bg-green-500' :
                  data.summary.overallSeoScore >= 60 ? 'bg-emerald-500' :
                  data.summary.overallSeoScore >= 40 ? 'bg-yellow-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${data.summary.overallSeoScore}%` }}
              />
            </div>
          </div>

          {/* Meta Tag Score */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Meta Tag Score</span>
              <span className={`text-2xl font-bold px-2 py-0.5 rounded border ${getGradeColor(data.summary.metaTagGrade)}`}>
                {data.summary.metaTagGrade}
              </span>
            </div>
            <div className="flex items-end gap-2">
              <span className={`text-4xl font-bold ${getScoreColor(data.summary.metaTagScore)}`}>
                {data.summary.metaTagScore}
              </span>
              <span className="text-gray-500 mb-1">/100</span>
            </div>
            <div className="mt-2 h-2 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  data.summary.metaTagScore >= 80 ? 'bg-green-500' :
                  data.summary.metaTagScore >= 60 ? 'bg-emerald-500' :
                  data.summary.metaTagScore >= 40 ? 'bg-yellow-500' :
                  'bg-red-500'
                }`}
                style={{ width: `${data.summary.metaTagScore}%` }}
              />
            </div>
          </div>

          {/* Issues Found */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-yellow-400" />
              <span className="text-sm text-gray-400">Issues Found</span>
            </div>
            <div className="flex items-end gap-3">
              <span className="text-4xl font-bold text-yellow-400">{data.summary.issuesFound}</span>
              {data.summary.criticalIssues > 0 && (
                <span className="text-sm text-red-400 mb-1">
                  ({data.summary.criticalIssues} critical)
                </span>
              )}
            </div>
          </div>

          {/* Tag Status */}
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 className="w-4 h-4 text-purple-400" />
              <span className="text-sm text-gray-400">Tag Status</span>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <div className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-green-400" />
                <span className="text-lg font-semibold text-green-400">{data.visualization.tagStatusCount.ok}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <XCircle className="w-4 h-4 text-red-400" />
                <span className="text-lg font-semibold text-red-400">{data.visualization.tagStatusCount.missing}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-yellow-400" />
                <span className="text-lg font-semibold text-yellow-400">{data.visualization.tagStatusCount.needs_optimization}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Verdict */}
        {data.summary.verdict && (
          <div className="glass-effect rounded-xl p-4 border-l-4 border-emerald-500">
            <div className="flex items-start gap-3">
              <Award className="w-5 h-5 text-emerald-400 mt-0.5 flex-shrink-0" />
              <p className="text-gray-300">{data.summary.verdict}</p>
            </div>
          </div>
        )}

        {/* Quick Wins */}
        {data.summary.quickWins && data.summary.quickWins.length > 0 && (
          <div className="glass-effect rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-5 h-5 text-yellow-400" />
              <h4 className="text-lg font-semibold text-white">Quick Wins</h4>
            </div>
            <div className="space-y-2">
              {data.summary.quickWins.map((win, i) => (
                <div key={i} className="flex items-start gap-2 p-2 bg-yellow-600/10 rounded-lg">
                  <Lightbulb className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                  <span className="text-gray-300 text-sm">{win}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Score Breakdown */}
        <div className="glass-effect rounded-xl p-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <h4 className="text-lg font-semibold text-white">Score Breakdown</h4>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Object.entries(data.visualization.scoreBreakdown).map(([key, value]) => (
              <div key={key} className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(value)}`}>{value}</div>
                <div className="text-xs text-gray-400 capitalize mt-1">{key.replace('_', ' ')}</div>
                <div className="mt-2 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      value >= 80 ? 'bg-green-500' :
                      value >= 60 ? 'bg-emerald-500' :
                      value >= 40 ? 'bg-yellow-500' :
                      'bg-red-500'
                    }`}
                    style={{ width: `${value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Preview Section */}
        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Eye className="w-5 h-5 text-emerald-400" />
            Preview (Recommended Tags)
          </h4>

          <div className="flex gap-2 mb-4">
            {(['google', 'facebook', 'twitter'] as const).map(platform => (
              <button
                key={platform}
                onClick={() => setActivePreview(platform)}
                className={`px-4 py-2 rounded-lg font-medium capitalize flex items-center gap-2 transition-colors ${
                  activePreview === platform
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-gray-800/50 text-gray-400 hover:text-gray-300'
                }`}
              >
                {platform === 'google' && <Search className="w-4 h-4" />}
                {platform === 'facebook' && <Facebook className="w-4 h-4" />}
                {platform === 'twitter' && <Twitter className="w-4 h-4" />}
                {platform}
              </button>
            ))}
          </div>

          {/* Google Preview */}
          {activePreview === 'google' && (
            <div className="bg-white rounded-lg p-4">
              <div className="text-blue-700 text-lg hover:underline cursor-pointer truncate">
                {data.recommendedMetaTags.title.suggested}
              </div>
              <div className="text-green-700 text-sm truncate">{data.url}</div>
              <div className="text-gray-600 text-sm mt-1 line-clamp-2">
                {data.recommendedMetaTags.description.suggested}
              </div>
            </div>
          )}

          {/* Facebook Preview */}
          {activePreview === 'facebook' && (
            <div className="bg-gray-100 rounded-lg overflow-hidden">
              <div className="h-40 bg-gray-300 flex items-center justify-center">
                {data.recommendedMetaTags.ogImage.suggested ? (
                  <img src={data.recommendedMetaTags.ogImage.suggested} alt="OG" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-12 h-12 text-gray-400" />
                )}
              </div>
              <div className="p-3">
                <div className="text-gray-500 text-xs uppercase">{new URL(data.url).hostname}</div>
                <div className="text-gray-900 font-semibold truncate">{data.recommendedMetaTags.ogTitle.suggested}</div>
                <div className="text-gray-600 text-sm line-clamp-2">{data.recommendedMetaTags.ogDescription.suggested}</div>
              </div>
            </div>
          )}

          {/* Twitter Preview */}
          {activePreview === 'twitter' && (
            <div className="bg-gray-100 rounded-xl overflow-hidden border border-gray-300">
              <div className="h-40 bg-gray-300 flex items-center justify-center">
                {data.recommendedMetaTags.twitterImage.suggested ? (
                  <img src={data.recommendedMetaTags.twitterImage.suggested} alt="Twitter" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-12 h-12 text-gray-400" />
                )}
              </div>
              <div className="p-3">
                <div className="text-gray-900 font-semibold truncate">{data.recommendedMetaTags.twitterTitle.suggested}</div>
                <div className="text-gray-600 text-sm line-clamp-2">{data.recommendedMetaTags.twitterDescription.suggested}</div>
                <div className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {new URL(data.url).hostname}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Current vs Recommended Comparison */}
        <div className="glass-effect rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('comparison')}
            className="w-full p-4 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-blue-400" />
              <h4 className="text-lg font-semibold text-white">Current vs Recommended</h4>
            </div>
            {expandedSections.comparison ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
          </button>

          <AnimatePresence>
            {expandedSections.comparison && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 pt-0 space-y-4">
                  {/* Title Comparison */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-400">Current Title</span>
                        {getStatusIcon(data.currentMetaTags.title.status)}
                      </div>
                      <p className="text-gray-300 text-sm">{data.currentMetaTags.title.content || 'Not set'}</p>
                      <span className="text-xs text-gray-500 mt-1">{data.currentMetaTags.title.length} chars</span>
                    </div>
                    <div className="p-3 bg-emerald-600/10 border border-emerald-500/30 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-emerald-400">Recommended Title</span>
                        <button
                          onClick={() => copyToClipboard(data.recommendedMetaTags.title.suggested, 'rec-title')}
                          className="text-emerald-400 hover:text-emerald-300"
                        >
                          {copiedField === 'rec-title' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-white text-sm">{data.recommendedMetaTags.title.suggested}</p>
                      <span className="text-xs text-gray-500 mt-1">{data.recommendedMetaTags.title.length} chars</span>
                      {data.recommendedMetaTags.title.reason && (
                        <p className="text-xs text-emerald-400/70 mt-2">{data.recommendedMetaTags.title.reason}</p>
                      )}
                    </div>
                  </div>

                  {/* Description Comparison */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-800/50 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-gray-400">Current Description</span>
                        {getStatusIcon(data.currentMetaTags.description.status)}
                      </div>
                      <p className="text-gray-300 text-sm">{data.currentMetaTags.description.content || 'Not set'}</p>
                      <span className="text-xs text-gray-500 mt-1">{data.currentMetaTags.description.length} chars</span>
                    </div>
                    <div className="p-3 bg-emerald-600/10 border border-emerald-500/30 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-emerald-400">Recommended Description</span>
                        <button
                          onClick={() => copyToClipboard(data.recommendedMetaTags.description.suggested, 'rec-desc')}
                          className="text-emerald-400 hover:text-emerald-300"
                        >
                          {copiedField === 'rec-desc' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-white text-sm">{data.recommendedMetaTags.description.suggested}</p>
                      <span className="text-xs text-gray-500 mt-1">{data.recommendedMetaTags.description.length} chars</span>
                      {data.recommendedMetaTags.description.reason && (
                        <p className="text-xs text-emerald-400/70 mt-2">{data.recommendedMetaTags.description.reason}</p>
                      )}
                    </div>
                  </div>

                  {/* Keywords */}
                  <div className="p-3 bg-emerald-600/10 border border-emerald-500/30 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-emerald-400">Recommended Keywords</span>
                      <button
                        onClick={() => copyToClipboard(data.recommendedMetaTags.keywords.suggested, 'rec-keywords')}
                        className="text-emerald-400 hover:text-emerald-300"
                      >
                        {copiedField === 'rec-keywords' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.keywords.map((kw, i) => (
                        <span key={i} className="px-2 py-1 bg-purple-600/20 border border-purple-500/30 rounded-full text-xs text-purple-300">
                          {kw}
                        </span>
                      ))}
                    </div>
                    {data.recommendedMetaTags.keywords.reason && (
                      <p className="text-xs text-emerald-400/70 mt-2">{data.recommendedMetaTags.keywords.reason}</p>
                    )}
                  </div>

                  {/* Social Tags Status Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-gray-400 border-b border-gray-700">
                          <th className="pb-2 font-medium">Tag</th>
                          <th className="pb-2 font-medium">Status</th>
                          <th className="pb-2 font-medium">Recommendation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                        {[
                          { name: 'OG Title', current: data.currentMetaTags.ogTitle, rec: data.recommendedMetaTags.ogTitle },
                          { name: 'OG Description', current: data.currentMetaTags.ogDescription, rec: data.recommendedMetaTags.ogDescription },
                          { name: 'OG Image', current: data.currentMetaTags.ogImage, rec: data.recommendedMetaTags.ogImage },
                          { name: 'Twitter Card', current: data.currentMetaTags.twitterCard, rec: data.recommendedMetaTags.twitterCard },
                          { name: 'Twitter Title', current: data.currentMetaTags.twitterTitle, rec: data.recommendedMetaTags.twitterTitle },
                          { name: 'Twitter Description', current: data.currentMetaTags.twitterDescription, rec: data.recommendedMetaTags.twitterDescription },
                          { name: 'Twitter Image', current: data.currentMetaTags.twitterImage, rec: data.recommendedMetaTags.twitterImage },
                        ].map((tag, i) => (
                          <tr key={i} className="text-gray-300">
                            <td className="py-2">{tag.name}</td>
                            <td className="py-2">{getStatusIcon(tag.current.status)}</td>
                            <td className="py-2">
                              <div className="flex items-center gap-2">
                                <span className="truncate max-w-xs">{tag.rec.suggested || '-'}</span>
                                {tag.rec.suggested && (
                                  <button
                                    onClick={() => copyToClipboard(tag.rec.suggested, `tag-${i}`)}
                                    className="text-gray-500 hover:text-gray-300 flex-shrink-0"
                                  >
                                    {copiedField === `tag-${i}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action Items */}
        {data.actionItems && data.actionItems.length > 0 && (
          <div className="glass-effect rounded-xl overflow-hidden">
            <button
              onClick={() => toggleSection('actionItems')}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-400" />
                <h4 className="text-lg font-semibold text-white">Action Items ({data.actionItems.length})</h4>
              </div>
              {expandedSections.actionItems ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>

            <AnimatePresence>
              {expandedSections.actionItems && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 pt-0 space-y-3">
                    {data.actionItems.map((item, i) => (
                      <div key={i} className="p-3 bg-gray-800/50 rounded-lg border-l-4 border-l-orange-500/50">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getPriorityColor(item.priority)}`}>
                                {item.priority.toUpperCase()}
                              </span>
                              <span className="text-white font-medium">{item.tag}</span>
                            </div>
                            <p className="text-sm text-gray-400 mb-2">{item.issue}</p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                              <div>
                                <span className="text-gray-500">Current:</span>
                                <span className="text-gray-300 ml-1">{item.current}</span>
                              </div>
                              <div>
                                <span className="text-gray-500">Suggested:</span>
                                <span className="text-emerald-400 ml-1">{item.suggested}</span>
                              </div>
                            </div>
                            {item.impact && (
                              <p className="text-xs text-blue-400/70 mt-2">{item.impact}</p>
                            )}
                          </div>
                          <button
                            onClick={() => copyToClipboard(item.suggested, `action-${i}`)}
                            className="text-gray-500 hover:text-gray-300 flex-shrink-0"
                          >
                            {copiedField === `action-${i}` ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Roadmap */}
        {(data.roadmap.immediate.length > 0 || data.roadmap.shortTerm.length > 0) && (
          <div className="glass-effect rounded-xl overflow-hidden">
            <button
              onClick={() => toggleSection('roadmap')}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
            >
              <div className="flex items-center gap-2">
                <ArrowRight className="w-5 h-5 text-cyan-400" />
                <h4 className="text-lg font-semibold text-white">Implementation Roadmap</h4>
              </div>
              {expandedSections.roadmap ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>

            <AnimatePresence>
              {expandedSections.roadmap && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="p-4 pt-0 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {data.roadmap.immediate.length > 0 && (
                      <div className="p-3 bg-red-600/10 border border-red-500/30 rounded-lg">
                        <h5 className="text-sm font-semibold text-red-400 mb-2">Immediate Actions</h5>
                        <ul className="space-y-1.5">
                          {data.roadmap.immediate.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-1.5 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {data.roadmap.shortTerm.length > 0 && (
                      <div className="p-3 bg-yellow-600/10 border border-yellow-500/30 rounded-lg">
                        <h5 className="text-sm font-semibold text-yellow-400 mb-2">Short Term</h5>
                        <ul className="space-y-1.5">
                          {data.roadmap.shortTerm.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-1.5 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Full HTML Code */}
        <div className="glass-effect rounded-xl overflow-hidden">
          <button
            onClick={() => toggleSection('html')}
            className="w-full p-4 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Code className="w-5 h-5 text-emerald-400" />
              <h4 className="text-lg font-semibold text-white">Complete Recommended Meta Tags HTML</h4>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  copyToClipboard(data.fullHtml, 'fullHtml');
                }}
                className="px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm font-medium transition-colors flex items-center gap-2"
              >
                {copiedField === 'fullHtml' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedField === 'fullHtml' ? 'Copied!' : 'Copy All'}
              </button>
              {expandedSections.html ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </div>
          </button>

          <AnimatePresence>
            {expandedSections.html && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="p-4 pt-0">
                  <pre className="p-4 bg-gray-900/50 border border-gray-700/50 rounded-lg text-gray-300 text-sm overflow-x-auto">
                    <code>{data.fullHtml}</code>
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    );
  };

  // Render legacy results (backwards compatibility)
  const renderLegacyResults = (data: LegacyMetaTagResult) => {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="space-y-6"
      >
        {/* Preview Section */}
        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Eye className="w-5 h-5 text-emerald-400" />
            Preview
          </h4>

          <div className="flex gap-2 mb-4">
            {(['google', 'facebook', 'twitter'] as const).map(platform => (
              <button
                key={platform}
                onClick={() => setActivePreview(platform)}
                className={`px-4 py-2 rounded-lg font-medium capitalize flex items-center gap-2 transition-colors ${
                  activePreview === platform
                    ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-gray-800/50 text-gray-400 hover:text-gray-300'
                }`}
              >
                {platform === 'google' && <Search className="w-4 h-4" />}
                {platform === 'facebook' && <Facebook className="w-4 h-4" />}
                {platform === 'twitter' && <Twitter className="w-4 h-4" />}
                {platform}
              </button>
            ))}
          </div>

          {activePreview === 'google' && (
            <div className="bg-white rounded-lg p-4">
              <div className="text-blue-700 text-lg hover:underline cursor-pointer truncate">{data.title.tag}</div>
              <div className="text-green-700 text-sm truncate">{data.url}</div>
              <div className="text-gray-600 text-sm mt-1 line-clamp-2">{data.description.tag}</div>
            </div>
          )}

          {activePreview === 'facebook' && (
            <div className="bg-gray-100 rounded-lg overflow-hidden">
              <div className="h-40 bg-gray-300 flex items-center justify-center">
                <ImageIcon className="w-12 h-12 text-gray-400" />
              </div>
              <div className="p-3">
                <div className="text-gray-500 text-xs uppercase">{new URL(data.url).hostname}</div>
                <div className="text-gray-900 font-semibold truncate">{data.openGraph.title}</div>
                <div className="text-gray-600 text-sm line-clamp-2">{data.openGraph.description}</div>
              </div>
            </div>
          )}

          {activePreview === 'twitter' && (
            <div className="bg-gray-100 rounded-xl overflow-hidden border border-gray-300">
              <div className="h-40 bg-gray-300 flex items-center justify-center">
                <ImageIcon className="w-12 h-12 text-gray-400" />
              </div>
              <div className="p-3">
                <div className="text-gray-900 font-semibold truncate">{data.twitter.title}</div>
                <div className="text-gray-600 text-sm line-clamp-2">{data.twitter.description}</div>
                <div className="text-gray-500 text-sm mt-1 flex items-center gap-1">
                  <Globe className="w-3 h-3" />
                  {new URL(data.url).hostname}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Title & Description */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-effect rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-white">Title Tag</h4>
              <span className={`text-sm ${data.title.length >= 50 && data.title.length <= 60 ? 'text-green-400' : data.title.length < 50 ? 'text-yellow-400' : 'text-red-400'}`}>
                {data.title.length}/60 chars
              </span>
            </div>
            <div className="p-3 bg-gray-800/50 rounded-lg text-gray-300 text-sm mb-2">{data.title.tag}</div>
            <button
              onClick={() => copyToClipboard(`<title>${data.title.tag}</title>`, 'title')}
              className="text-emerald-400 hover:text-emerald-300 text-sm flex items-center gap-1"
            >
              {copiedField === 'title' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedField === 'title' ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>

          <div className="glass-effect rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-white">Meta Description</h4>
              <span className={`text-sm ${data.description.length >= 150 && data.description.length <= 160 ? 'text-green-400' : data.description.length < 150 ? 'text-yellow-400' : 'text-red-400'}`}>
                {data.description.length}/160 chars
              </span>
            </div>
            <div className="p-3 bg-gray-800/50 rounded-lg text-gray-300 text-sm mb-2">{data.description.tag}</div>
            <button
              onClick={() => copyToClipboard(`<meta name="description" content="${data.description.tag}">`, 'description')}
              className="text-emerald-400 hover:text-emerald-300 text-sm flex items-center gap-1"
            >
              {copiedField === 'description' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedField === 'description' ? 'Copied!' : 'Copy HTML'}
            </button>
          </div>
        </div>

        {/* Keywords */}
        <div className="glass-effect rounded-xl p-6">
          <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Hash className="w-5 h-5 text-purple-400" />
            Suggested Keywords
          </h4>
          <div className="flex flex-wrap gap-2">
            {data.keywords.map((keyword, i) => (
              <span
                key={i}
                className="px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300 cursor-pointer hover:bg-purple-600/30 transition-colors"
                onClick={() => copyToClipboard(keyword, `keyword-${i}`)}
              >
                {keyword}
              </span>
            ))}
          </div>
        </div>

        {/* Full HTML Code */}
        <div className="glass-effect rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-semibold text-white flex items-center gap-2">
              <Code className="w-5 h-5 text-emerald-400" />
              Complete Meta Tags HTML
            </h4>
            <button
              onClick={() => copyToClipboard(data.fullHtml, 'fullHtml')}
              className="px-4 py-2 bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm font-medium transition-colors flex items-center gap-2"
            >
              {copiedField === 'fullHtml' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedField === 'fullHtml' ? 'Copied!' : 'Copy All'}
            </button>
          </div>
          <pre className="p-4 bg-gray-900/50 border border-gray-700/50 rounded-lg text-gray-300 text-sm overflow-x-auto">
            <code>{data.fullHtml}</code>
          </pre>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-emerald-600/20 border border-emerald-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-emerald-400" />
            <span className="text-emerald-300">
              Analyzing meta tags for <span className="font-semibold text-white">{clientName}</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => generateMetaTagsWithData(website)}
              disabled={isLoading || !hasWebsite}
              className="p-2 bg-emerald-600/30 hover:bg-emerald-600/40 rounded-lg text-emerald-400 transition-colors disabled:opacity-50"
              title="Regenerate Analysis"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setCustomMode(true)}
              className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700/70 rounded-lg text-gray-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Custom URL
            </button>
          </div>
        </motion.div>
      )}

      {/* Custom Mode Banner */}
      {isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-green-600/20 border border-green-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-green-400" />
            <span className="text-green-300">Custom URL Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-green-600/30 hover:bg-green-600/40 rounded-lg text-green-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5" />
              Use Client Data
            </button>
          )}
        </motion.div>
      )}

      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-emerald-600/20 rounded-lg">
            <Code className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">SEO Meta Tag Analyzer</h3>
            <p className="text-sm text-gray-400">Analyze and get optimized meta tag recommendations</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-4">
          <div className="relative flex-1">
            <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-emerald-500/50 focus:outline-none transition-colors"
              onKeyDown={(e) => e.key === 'Enter' && generateMetaTags()}
            />
          </div>

          <button
            onClick={generateMetaTags}
            disabled={isLoading}
            className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2 whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Analyzing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Analyze Meta Tags</span>
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          isComprehensiveResult(result) ? renderComprehensiveResults(result) : renderLegacyResults(result)
        )}
      </AnimatePresence>
    </div>
  );
};

export default MetaTagGeneratorTool;
