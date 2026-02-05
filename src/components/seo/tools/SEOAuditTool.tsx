import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  FileText,
  Globe,
  Loader2,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  Info,
  Zap,
  Smartphone,
  Monitor,
  Activity,
  RefreshCw,
  Download,
  ExternalLink,
  User,
  Settings,
  Building,
  Clock,
  TrendingUp,
  TrendingDown,
  Link2,
  LinkIcon,
  Image,
  Code,
  FileCode,
  Shield,
  ChevronDown,
  ChevronUp,
  Target,
  Gauge,
  BarChart3,
  PieChart,
  HardDrive,
  Wifi,
  Timer,
  Eye,
  Search,
  Lock,
  XCircle,
  ArrowRight,
  Layers
} from 'lucide-react';
import { useComprehensiveClientStore } from '../../../stores/comprehensiveClientStore';
import { seoAuditExportService, SEOExportFormat } from '../../../services/seoAuditExportService';
import { useAppNotifications } from '../../../hooks/useAppNotifications';
import { usePersistedState } from '../../../hooks/useSectionState';

// ============================================
// TYPE DEFINITIONS
// ============================================

interface CoreWebVitals {
  fcp: number;
  lcp: number;
  tti: number;
  cls: number;
  tbt: number;
  speedIndex: number;
  fcpAssessment: string;
  lcpAssessment: string;
  clsAssessment: string;
  ttiAssessment: string;
}

interface PerformanceMetrics {
  performance: number;
  seo: number;
  accessibility: number;
  bestPractices: number;
}

interface PerformanceInsights {
  serverResponseTime: number;
  firstMeaningfulPaint: number;
  maxPotentialFID: number;
  domSize: number;
  networkRequests: number;
  totalByteWeight: number;
  totalByteWeightMB: number;
  mainThreadWork: number;
  bootupTime: number;
}

interface PotentialSavings {
  timeMs: number;
  timeSec: number;
  bytes: number;
  kb: number;
  mb: number;
}

interface IssuesBreakdown {
  critical: number;
  warning: number;
  passed: number;
  info: number;
}

interface DetailedIssue {
  hasIssue: boolean;
  score?: number;
  details?: any;
  savings?: PotentialSavings;
  topScripts?: any[];
  topStylesheets?: any[];
  topImages?: any[];
  topResources?: any[];
  affectedImages?: any[];
  speedIndex?: number;
  threshold?: number;
  severity?: string;
  count?: number;
  totalChecked?: number;
  percentage?: number;
  examples?: any[];
}

interface DetailedIssues {
  missingMetaDescription: DetailedIssue;
  missingViewport: DetailedIssue;
  unreadableFontSizes: DetailedIssue;
  tapTargetsTooSmall: DetailedIssue;
  missingAltTags: DetailedIssue;
  h1TagOptimization: DetailedIssue;
  slowLoadingPages: DetailedIssue;
  imageCompression: DetailedIssue;
  renderBlockingResources: DetailedIssue;
  unusedJavaScript: DetailedIssue;
  unusedCSS: DetailedIssue;
  largeImages: DetailedIssue;
  fontDisplay: DetailedIssue;
  httpsSecurity: DetailedIssue;
  brokenLinks: DetailedIssue;
}

interface LinkInfo {
  url: string;
  statusCode: number | string;
  statusMessage: string;
  originalUrl: string;
  isExternal: boolean;
  status: string;
  note?: string;
  reason?: string;
}

interface LinkAnalysis {
  totalChecked: number;
  totalAttempted: number;
  working: number;
  broken: number;
  redirects: number;
  skipped: number;
  healthScore: number;
  brokenPercentage: number;
  workingLinks: LinkInfo[];
  brokenLinks: LinkInfo[];
  skippedLinks: LinkInfo[];
}

interface Recommendation {
  priority: string;
  category: string;
  issue: string;
  details?: string;
  recommendation: string;
  impact: string;
  estimatedImprovement?: string;
  topOffender?: string;
  wastedSize?: string;
  target?: string;
  current?: string;
  topImages?: any[];
  topResources?: any[];
  examples?: any[];
  affectedImages?: any[];
}

interface RecommendationsSummary {
  critical: number;
  high: number;
  medium: number;
  low: number;
  categories: Record<string, number>;
}

interface Summary {
  overallHealth: string;
  overallScore: number;
  criticalIssues: number;
  warningIssues: number;
  totalIssues: number;
  passedChecks: number;
  needsImmediateAttention: number;
  loadTimeIssue: boolean;
  loadTimeSeverity: string;
  mobilePerformanceGap: number;
  totalPotentialTimeSavings: number;
  totalPotentialSizeSavings: string;
  hasWorkingLinks: boolean;
  hasBrokenLinks: boolean;
  linkHealthGood: boolean;
}

interface Metadata {
  lighthouseVersion: string;
  fetchTime: string;
  finalUrl: string;
  requestedUrl: string;
  mobileFormFactor?: string;
  desktopFormFactor?: string;
  categoriesAvailable?: string[];
  totalAudits?: number;
}

interface SEOAuditResult {
  website_url: string;
  timestamp: string;
  scan_date: string;
  overallScore: number;
  overallHealth: string;
  seoScore: number;
  avgLoadTime: number;
  mobileScore: number;
  desktopScore: number;
  coreWebVitals: CoreWebVitals;
  performanceMetrics: PerformanceMetrics;
  performanceInsights: PerformanceInsights;
  potentialSavings: PotentialSavings;
  issuesBreakdown: IssuesBreakdown;
  detailedIssues: DetailedIssues;
  linkAnalysis: LinkAnalysis;
  recommendations: Recommendation[];
  recommendationsSummary: RecommendationsSummary;
  summary: Summary;
  _metadata: Metadata;
}

// ============================================
// HELPER COMPONENTS
// ============================================

// Circular Score Gauge Component
const ScoreGauge: React.FC<{
  score: number;
  label: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}> = ({ score, label, size = 'md', showLabel = true }) => {
  const getScoreColor = (s: number) => {
    if (s >= 90) return { stroke: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)' };
    if (s >= 70) return { stroke: '#eab308', bg: 'rgba(234, 179, 8, 0.1)' };
    if (s >= 50) return { stroke: '#f97316', bg: 'rgba(249, 115, 22, 0.1)' };
    return { stroke: '#ef4444', bg: 'rgba(239, 68, 68, 0.1)' };
  };

  const colors = getScoreColor(score);
  const sizes = {
    sm: { width: 60, strokeWidth: 4, fontSize: 'text-lg' },
    md: { width: 80, strokeWidth: 5, fontSize: 'text-2xl' },
    lg: { width: 120, strokeWidth: 6, fontSize: 'text-4xl' },
  };
  const { width, strokeWidth, fontSize } = sizes[size];
  const radius = (width - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width, height: width }}>
        <svg width={width} height={width} className="transform -rotate-90">
          <circle
            cx={width / 2}
            cy={width / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={width / 2}
            cy={width / 2}
            r={radius}
            fill="none"
            stroke={colors.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`font-bold ${fontSize}`} style={{ color: colors.stroke }}>
            {score}
          </span>
        </div>
      </div>
      {showLabel && (
        <span className="mt-2 text-sm text-gray-400 text-center">{label}</span>
      )}
    </div>
  );
};

// Assessment Badge Component
const AssessmentBadge: React.FC<{ assessment: string }> = ({ assessment }) => {
  const getColors = () => {
    switch (assessment.toLowerCase()) {
      case 'good':
        return 'bg-green-600/20 text-green-400 border-green-500/30';
      case 'needs improvement':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30';
      case 'poor':
        return 'bg-red-600/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-600/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <span className={`px-2 py-0.5 text-xs font-medium rounded border ${getColors()}`}>
      {assessment}
    </span>
  );
};

// Priority Badge Component
const PriorityBadge: React.FC<{ priority: string }> = ({ priority }) => {
  const getColors = () => {
    switch (priority.toLowerCase()) {
      case 'critical':
        return 'bg-red-600/20 text-red-400 border-red-500/30';
      case 'high':
        return 'bg-orange-600/20 text-orange-400 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30';
      case 'low':
        return 'bg-blue-600/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-gray-600/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <span className={`px-2 py-0.5 text-xs font-semibold uppercase rounded border ${getColors()}`}>
      {priority}
    </span>
  );
};

// Category Icon Component
const CategoryIcon: React.FC<{ category: string; className?: string }> = ({ category, className = 'w-4 h-4' }) => {
  switch (category.toLowerCase()) {
    case 'performance':
      return <Zap className={className} />;
    case 'seo':
      return <Search className={className} />;
    case 'accessibility':
      return <Eye className={className} />;
    case 'security':
      return <Shield className={className} />;
    case 'mobile':
      return <Smartphone className={className} />;
    case 'technical':
      return <Code className={className} />;
    case 'core web vitals':
      return <Activity className={className} />;
    default:
      return <Target className={className} />;
  }
};

// ============================================
// MAIN COMPONENT
// ============================================

// Interface for persisted SEO audit state
interface SEOAuditPersistedState {
  websiteUrl: string;
  result: SEOAuditResult | null;
  isCustomMode: boolean;
  expandedSections: Record<string, boolean>;
  lastAnalyzedClientId: string | null;
}

const SEOAuditTool: React.FC = () => {
  const { selectedClient } = useComprehensiveClientStore();
  const { seoAnalysisComplete, error: notifyError } = useAppNotifications();

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<SEOAuditPersistedState>(
    'seo-audit-tool',
    {
      websiteUrl: '',
      result: null,
      isCustomMode: false,
      expandedSections: {
        coreWebVitals: true,
        recommendations: true,
        linkAnalysis: false,
        performanceInsights: false,
        detailedIssues: false,
      },
      lastAnalyzedClientId: null,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL for audit results
  );

  // Extract values from persisted state for easier access
  const { websiteUrl, result, isCustomMode, expandedSections, lastAnalyzedClientId } = persistedState;

  // Local state for transient UI states (don't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper functions to update persisted state
  const setWebsiteUrl = useCallback((url: string) => {
    setPersistedState({ websiteUrl: url });
  }, [setPersistedState]);

  const setResult = useCallback((newResult: SEOAuditResult | null) => {
    setPersistedState({ result: newResult, lastAnalyzedClientId: selectedClient?.id || null });
  }, [setPersistedState, selectedClient?.id]);

  const setIsCustomMode = useCallback((mode: boolean) => {
    setPersistedState({ isCustomMode: mode });
  }, [setPersistedState]);

  const setExpandedSections = useCallback((sections: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
    if (typeof sections === 'function') {
      setPersistedState(prev => ({ expandedSections: sections(prev.expandedSections) }));
    } else {
      setPersistedState({ expandedSections: sections });
    }
  }, [setPersistedState]);

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Get client's website URL
  const clientWebsite = selectedClient?.website || '';
  const clientName = selectedClient?.name || selectedClient?.company || '';

  // Set website URL from client when selected (but don't auto-run)
  useEffect(() => {
    if (clientWebsite && !isCustomMode && !websiteUrl) {
      setWebsiteUrl(clientWebsite);
    }
  }, [clientWebsite, isCustomMode, websiteUrl, setWebsiteUrl]);

  // Handle client switching - only reset if client changed AND we have a different client's result
  useEffect(() => {
    if (selectedClient) {
      // Only reset if we're switching to a different client than the one whose results we have
      if (lastAnalyzedClientId && lastAnalyzedClientId !== selectedClient.id && !isCustomMode) {
        setResult(null);
        setIsCustomMode(false);
        if (selectedClient.website) {
          setWebsiteUrl(selectedClient.website);
        }
      } else if (!lastAnalyzedClientId && selectedClient.website && !isCustomMode && !websiteUrl) {
        // No previous result, set up for the current client
        setWebsiteUrl(selectedClient.website);
      }
    }
  }, [selectedClient?.id, lastAnalyzedClientId, isCustomMode, websiteUrl, setResult, setWebsiteUrl, setIsCustomMode]);

  const runAudit = async (url?: string) => {
    const targetUrl = url || websiteUrl;
    if (!targetUrl) {
      setError('Please enter a website URL');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/audit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          url: targetUrl,
        }),
      });

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('SEO Audit service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `SEO Audit requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your SEO audit limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use SEO audit.');
        }
        throw new Error(data.message || 'Failed to run SEO audit');
      }

      // Handle backend response format
      const resultData = data.data || data;
      if (resultData && (resultData.overall_score !== undefined || resultData.categories || resultData.audit)) {
        setResult(resultData);
        seoAnalysisComplete('audit');
      } else if (data.success === false) {
        throw new Error(data.message || 'SEO audit service is currently unavailable.');
      } else {
        throw new Error(data.message || 'No data returned from SEO audit.');
      }
    } catch (err: any) {
      console.error('SEO Audit failed:', err);
      const errorMessage = err.message || 'Failed to run SEO audit. Please check n8n workflow configuration.';
      setError(errorMessage);
      notifyError('SEO Audit Failed', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = () => {
    runAudit();
  };

  const toggleCustomMode = () => {
    setIsCustomMode(!isCustomMode);
    if (!isCustomMode) {
      // Entering custom mode - clear for custom URL
      setWebsiteUrl('');
      setResult(null);
    } else {
      // Exiting custom mode - restore client website (don't auto-run)
      if (clientWebsite) {
        setWebsiteUrl(clientWebsite);
      }
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const downloadReport = async (format: SEOExportFormat = 'pdf') => {
    if (!result) return;
    try {
      await seoAuditExportService.exportAudit(result, format, clientName);
    } catch (error) {
      console.error(`Failed to export ${format.toUpperCase()}:`, error);
      // Fallback to JSON export if other format fails
      const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iverton-seo-audit-${result.website_url.replace(/[^a-z0-9]/gi, '-')}-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-400';
    if (score >= 70) return 'text-yellow-400';
    if (score >= 50) return 'text-orange-400';
    return 'text-red-400';
  };

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'Excellent': return 'text-green-400 bg-green-600/20 border-green-500/30';
      case 'Good': return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
      case 'Needs Improvement': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'Poor': return 'text-orange-400 bg-orange-600/20 border-orange-500/30';
      default: return 'text-red-400 bg-red-600/20 border-red-500/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {selectedClient && !isCustomMode && clientWebsite && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-4 bg-gradient-to-r from-green-600/10 to-emerald-600/10 border border-green-500/20 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-600/20 rounded-lg">
              <Building className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-green-400 font-medium">Using {clientName}'s Website</p>
              <p className="text-sm text-gray-400">{clientWebsite}</p>
            </div>
          </div>
          <button
            onClick={toggleCustomMode}
            className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600 rounded-lg text-gray-300 text-sm font-medium transition-colors flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Custom Analysis
          </button>
        </motion.div>
      )}

      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-600/20 rounded-lg">
              <FileText className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">SEO Site Audit</h3>
              <p className="text-sm text-gray-400">Comprehensive SEO health check powered by Google PageSpeed Insights</p>
            </div>
          </div>
          {isCustomMode && clientWebsite && (
            <button
              onClick={toggleCustomMode}
              className="px-3 py-1.5 bg-green-600/20 hover:bg-green-600/30 border border-green-500/30 rounded-lg text-green-400 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <User className="w-4 h-4" />
              Use Client Data
            </button>
          )}
        </div>

        {/* Show input only in custom mode or if no client website */}
        {(isCustomMode || !clientWebsite) && (
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-green-500/50 focus:outline-none transition-colors"
              />
            </div>
            <button
              onClick={() => runAudit()}
              disabled={isLoading}
              className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  <span>Run Audit</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Quick actions when using client data */}
        {!isCustomMode && clientWebsite && (
          <div className="flex gap-3">
            <button
              onClick={handleRefresh}
              disabled={isLoading}
              className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Refresh Analysis</span>
                </>
              )}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}

      </div>

      {/* Loading State */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-effect rounded-xl p-12 flex flex-col items-center justify-center"
        >
          <div className="relative">
            <div className="w-20 h-20 border-4 border-green-500/20 rounded-full" />
            <div className="absolute inset-0 w-20 h-20 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="mt-6 text-lg text-white font-medium">Analyzing Website...</p>
          <p className="mt-2 text-sm text-gray-400">This may take 1-2 minutes for comprehensive analysis</p>
        </motion.div>
      )}

      {/* Results */}
      <AnimatePresence>
        {result && !isLoading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Header with Overall Score */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="flex items-center gap-6">
                  <ScoreGauge score={result.overallScore} label="Overall Score" size="lg" showLabel={false} />
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className={`px-3 py-1 rounded-lg text-sm font-semibold border ${getHealthColor(result.overallHealth)}`}>
                        {result.overallHealth}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold text-white mb-1">{result.website_url}</h2>
                    <p className="text-sm text-gray-400">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Scanned: {result.scan_date}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="relative group">
                    <button className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                      <Download className="w-4 h-4" />
                      Export
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    <div className="absolute right-0 mt-1 w-36 bg-gray-800 border border-gray-700 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                      <button onClick={() => downloadReport('pdf')} className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-t-lg text-sm">PDF Report</button>
                      <button onClick={() => downloadReport('excel')} className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm">Excel</button>
                      <button onClick={() => downloadReport('csv')} className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 text-sm">CSV</button>
                      <button onClick={() => downloadReport('json')} className="w-full px-4 py-2 text-left text-gray-300 hover:bg-gray-700 rounded-b-lg text-sm">JSON</button>
                    </div>
                  </div>
                  <a
                    href={result.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-600 rounded-lg text-gray-300 text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Visit Site
                  </a>
                </div>
              </div>
            </div>

            {/* Score Cards Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="glass-effect rounded-xl p-5 flex flex-col items-center">
                <ScoreGauge score={result.seoScore} label="SEO" size="md" />
              </div>
              <div className="glass-effect rounded-xl p-5 flex flex-col items-center">
                <ScoreGauge score={result.performanceMetrics.performance} label="Performance" size="md" />
              </div>
              <div className="glass-effect rounded-xl p-5 flex flex-col items-center">
                <ScoreGauge score={result.performanceMetrics.accessibility} label="Accessibility" size="md" />
              </div>
              <div className="glass-effect rounded-xl p-5 flex flex-col items-center">
                <ScoreGauge score={result.mobileScore} label="Mobile" size="md" />
              </div>
              <div className="glass-effect rounded-xl p-5 flex flex-col items-center">
                <ScoreGauge score={result.desktopScore} label="Desktop" size="md" />
              </div>
            </div>

            {/* Issues Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-red-600/10 to-red-800/5 border border-red-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Critical</span>
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                </div>
                <p className="text-3xl font-bold text-red-400">{result.issuesBreakdown.critical}</p>
                <p className="text-xs text-gray-500 mt-1">Immediate action needed</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-yellow-600/10 to-yellow-800/5 border border-yellow-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Warning</span>
                  <AlertCircle className="w-5 h-5 text-yellow-400" />
                </div>
                <p className="text-3xl font-bold text-yellow-400">{result.issuesBreakdown.warning}</p>
                <p className="text-xs text-gray-500 mt-1">Should be addressed</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-green-600/10 to-green-800/5 border border-green-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Passed</span>
                  <CheckCircle className="w-5 h-5 text-green-400" />
                </div>
                <p className="text-3xl font-bold text-green-400">{result.issuesBreakdown.passed}</p>
                <p className="text-xs text-gray-500 mt-1">Looking good</p>
              </div>
              <div className="glass-effect rounded-xl p-4 bg-gradient-to-br from-blue-600/10 to-blue-800/5 border border-blue-500/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-400">Info</span>
                  <Info className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-3xl font-bold text-blue-400">{result.issuesBreakdown.info}</p>
                <p className="text-xs text-gray-500 mt-1">For reference</p>
              </div>
            </div>

            {/* Core Web Vitals Section */}
            <div className="glass-effect rounded-xl overflow-hidden">
              <button
                onClick={() => toggleSection('coreWebVitals')}
                className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-600/20 rounded-lg">
                    <Activity className="w-5 h-5 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Core Web Vitals</h3>
                    <p className="text-sm text-gray-400">Google's key metrics for user experience</p>
                  </div>
                </div>
                {expandedSections.coreWebVitals ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>

              <AnimatePresence>
                {expandedSections.coreWebVitals && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 pt-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {/* FCP */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">First Contentful Paint (FCP)</span>
                          <AssessmentBadge assessment={result.coreWebVitals.fcpAssessment} />
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.fcp}s</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 1.8s</p>
                      </div>

                      {/* LCP */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Largest Contentful Paint (LCP)</span>
                          <AssessmentBadge assessment={result.coreWebVitals.lcpAssessment} />
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.lcp}s</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 2.5s</p>
                      </div>

                      {/* TTI */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Time to Interactive (TTI)</span>
                          <AssessmentBadge assessment={result.coreWebVitals.ttiAssessment} />
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.tti}s</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 3.8s</p>
                      </div>

                      {/* CLS */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Cumulative Layout Shift (CLS)</span>
                          <AssessmentBadge assessment={result.coreWebVitals.clsAssessment} />
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.cls}</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 0.1</p>
                      </div>

                      {/* TBT */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Total Blocking Time (TBT)</span>
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.tbt}ms</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 200ms</p>
                      </div>

                      {/* Speed Index */}
                      <div className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-400">Speed Index</span>
                        </div>
                        <p className="text-2xl font-bold text-white">{result.coreWebVitals.speedIndex}s</p>
                        <p className="text-xs text-gray-500 mt-1">Target: &lt; 3.4s</p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Recommendations Section */}
            {result.recommendations && result.recommendations.length > 0 && (
              <div className="glass-effect rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleSection('recommendations')}
                  className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-600/20 rounded-lg">
                      <Target className="w-5 h-5 text-orange-400" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">Recommendations</h3>
                      <p className="text-sm text-gray-400">
                        {result.recommendations.length} issues found •
                        {result.recommendationsSummary?.critical || 0} critical,
                        {result.recommendationsSummary?.high || 0} high priority
                      </p>
                    </div>
                  </div>
                  {expandedSections.recommendations ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>

                <AnimatePresence>
                  {expandedSections.recommendations && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0 space-y-3">
                        {result.recommendations.map((rec, index) => (
                          <div
                            key={index}
                            className={`p-4 rounded-lg border ${
                              rec.priority === 'critical' ? 'bg-red-600/10 border-red-500/30' :
                              rec.priority === 'high' ? 'bg-orange-600/10 border-orange-500/30' :
                              rec.priority === 'medium' ? 'bg-yellow-600/10 border-yellow-500/30' :
                              'bg-blue-600/10 border-blue-500/30'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-2 rounded-lg ${
                                rec.priority === 'critical' ? 'bg-red-600/20' :
                                rec.priority === 'high' ? 'bg-orange-600/20' :
                                rec.priority === 'medium' ? 'bg-yellow-600/20' :
                                'bg-blue-600/20'
                              }`}>
                                <CategoryIcon category={rec.category} className="w-5 h-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1 flex-wrap">
                                  <PriorityBadge priority={rec.priority} />
                                  <span className="text-xs text-gray-400">{rec.category}</span>
                                </div>
                                <h4 className="text-white font-medium mb-1">{rec.issue}</h4>
                                <p className="text-sm text-gray-400 mb-2">{rec.recommendation}</p>
                                <div className="flex flex-wrap items-center gap-3 text-xs">
                                  {rec.impact && (
                                    <span className="text-gray-500">
                                      <TrendingUp className="w-3 h-3 inline mr-1" />
                                      {rec.impact}
                                    </span>
                                  )}
                                  {rec.estimatedImprovement && (
                                    <span className="text-green-400">
                                      <Timer className="w-3 h-3 inline mr-1" />
                                      {rec.estimatedImprovement}
                                    </span>
                                  )}
                                  {rec.wastedSize && (
                                    <span className="text-yellow-400">
                                      <HardDrive className="w-3 h-3 inline mr-1" />
                                      {rec.wastedSize}
                                    </span>
                                  )}
                                </div>
                                {rec.topOffender && (
                                  <div className="mt-2 p-2 bg-gray-800/50 rounded text-xs text-gray-400 font-mono truncate">
                                    {rec.topOffender}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Link Analysis Section */}
            {result.linkAnalysis && (
              <div className="glass-effect rounded-xl overflow-hidden">
                <button
                  onClick={() => toggleSection('linkAnalysis')}
                  className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-600/20 rounded-lg">
                      <Link2 className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">Link Analysis</h3>
                      <p className="text-sm text-gray-400">
                        {result.linkAnalysis.totalChecked} links checked •
                        {result.linkAnalysis.working} working •
                        {result.linkAnalysis.broken} broken
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className={`text-lg font-bold ${result.linkAnalysis.healthScore >= 90 ? 'text-green-400' : result.linkAnalysis.healthScore >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {result.linkAnalysis.healthScore}%
                      </p>
                      <p className="text-xs text-gray-500">Health</p>
                    </div>
                    {expandedSections.linkAnalysis ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </button>

                <AnimatePresence>
                  {expandedSections.linkAnalysis && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 pt-0">
                        {/* Link Stats */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                          <div className="p-3 bg-green-600/10 border border-green-500/20 rounded-lg text-center">
                            <p className="text-2xl font-bold text-green-400">{result.linkAnalysis.working}</p>
                            <p className="text-xs text-gray-400">Working</p>
                          </div>
                          <div className="p-3 bg-red-600/10 border border-red-500/20 rounded-lg text-center">
                            <p className="text-2xl font-bold text-red-400">{result.linkAnalysis.broken}</p>
                            <p className="text-xs text-gray-400">Broken</p>
                          </div>
                          <div className="p-3 bg-yellow-600/10 border border-yellow-500/20 rounded-lg text-center">
                            <p className="text-2xl font-bold text-yellow-400">{result.linkAnalysis.redirects}</p>
                            <p className="text-xs text-gray-400">Redirects</p>
                          </div>
                          <div className="p-3 bg-gray-600/10 border border-gray-500/20 rounded-lg text-center">
                            <p className="text-2xl font-bold text-gray-400">{result.linkAnalysis.skipped}</p>
                            <p className="text-xs text-gray-400">Skipped</p>
                          </div>
                        </div>

                        {/* Broken Links List */}
                        {result.linkAnalysis.brokenLinks.length > 0 && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium text-red-400 mb-2 flex items-center gap-2">
                              <XCircle className="w-4 h-4" />
                              Broken Links ({result.linkAnalysis.brokenLinks.length})
                            </h4>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {result.linkAnalysis.brokenLinks.map((link, index) => (
                                <div key={index} className="p-2 bg-red-600/5 border border-red-500/10 rounded text-sm">
                                  <p className="text-red-300 font-mono truncate">{link.url}</p>
                                  <p className="text-xs text-red-400/70">Status: {link.statusCode} - {link.statusMessage}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Working Links Sample */}
                        {result.linkAnalysis.workingLinks.length > 0 && (
                          <div className="mt-4">
                            <h4 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-2">
                              <CheckCircle className="w-4 h-4" />
                              Working Links (showing {Math.min(5, result.linkAnalysis.workingLinks.length)} of {result.linkAnalysis.workingLinks.length})
                            </h4>
                            <div className="space-y-2 max-h-48 overflow-y-auto">
                              {result.linkAnalysis.workingLinks.slice(0, 5).map((link, index) => (
                                <div key={index} className="p-2 bg-green-600/5 border border-green-500/10 rounded text-sm">
                                  <p className="text-green-300 font-mono truncate">{link.url}</p>
                                  {link.note && <p className="text-xs text-green-400/70">{link.note}</p>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Performance Insights Section */}
            <div className="glass-effect rounded-xl overflow-hidden">
              <button
                onClick={() => toggleSection('performanceInsights')}
                className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-cyan-600/20 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-cyan-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Performance Insights</h3>
                    <p className="text-sm text-gray-400">
                      {result.performanceInsights.networkRequests} requests •
                      {result.performanceInsights.totalByteWeightMB} MB total
                    </p>
                  </div>
                </div>
                {expandedSections.performanceInsights ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>

              <AnimatePresence>
                {expandedSections.performanceInsights && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 pt-0 grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Timer className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">Server Response</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.serverResponseTime}ms</p>
                      </div>
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Wifi className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">Network Requests</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.networkRequests}</p>
                      </div>
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <HardDrive className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">Total Size</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.totalByteWeightMB} MB</p>
                      </div>
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Layers className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">DOM Size</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.domSize}</p>
                      </div>
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Code className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">Main Thread Work</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.mainThreadWork}ms</p>
                      </div>
                      <div className="p-3 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <Zap className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-400">JS Boot Time</span>
                        </div>
                        <p className="text-lg font-bold text-white">{result.performanceInsights.bootupTime}ms</p>
                      </div>
                    </div>

                    {/* Potential Savings */}
                    {(result.potentialSavings.timeSec > 0 || result.potentialSavings.mb > 0) && (
                      <div className="p-4 pt-0">
                        <div className="p-4 bg-green-600/10 border border-green-500/20 rounded-lg">
                          <h4 className="text-sm font-medium text-green-400 mb-3 flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" />
                            Potential Savings
                          </h4>
                          <div className="flex gap-6">
                            {result.potentialSavings.timeSec > 0 && (
                              <div>
                                <p className="text-2xl font-bold text-green-400">{result.potentialSavings.timeSec}s</p>
                                <p className="text-xs text-gray-400">Time saved</p>
                              </div>
                            )}
                            {result.potentialSavings.mb > 0 && (
                              <div>
                                <p className="text-2xl font-bold text-green-400">{result.potentialSavings.mb} MB</p>
                                <p className="text-xs text-gray-400">Size reduced</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Metadata Footer */}
            <div className="glass-effect rounded-xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-4">
                  <span>Lighthouse v{result._metadata?.lighthouseVersion || 'unknown'}</span>
                  <span>•</span>
                  <span>{result._metadata?.totalAudits || 0} audits performed</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>Final URL: {result._metadata?.finalUrl || result.website_url}</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SEOAuditTool;
