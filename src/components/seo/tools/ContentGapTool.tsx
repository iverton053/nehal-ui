import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Target,
  Globe,
  Loader2,
  FileText,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  BarChart3,
  ExternalLink,
  RefreshCw,
  Users,
  Pencil,
  ChevronDown,
  ChevronUp,
  Clock,
  Zap,
  Award,
  Search,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  Copy,
  Check,
  Building2,
  Layers,
  PieChart
} from 'lucide-react';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState, useTabState } from '../../../hooks/useSectionState';

// ============================================
// TYPE DEFINITIONS (Content Gap Format)
// ============================================

interface ContentGapOpportunity {
  topic: string;
  keywords: string[];
  keyword: string;
  gapScore: number;
  marketStrength: number;
  marketDemand: boolean;
  competitorsCovering: string;
  competitorAdvantage: boolean;
  clientHasContent: boolean;
  clientInSerp: boolean;
  yourCoverage: boolean;
  priority: string;
  recommendation: string;
  suggestedContentTypes: string[];
  estimatedImpact: string;
  contentType: string;
}

interface RoadmapAction {
  action: string;
  priority: string;
  effort?: string;
  impact?: string;
  why?: string;
  gap_score?: number;
}

interface ContentGapResult {
  success?: boolean;
  website_url: string;
  competitor_urls: string[];
  timestamp: string;

  reportMetadata: {
    generatedDate: string;
    analysisDate: string;
    reportVersion: string;
    analysisConfidence: string;
    dataSources: string[];
  };

  clientProfile: {
    name: string;
    domain: string;
    businessType: string;
    contentCoverage: string;
    topicsCovered: string[];
    wordCount: number;
    technicalSeo: string;
  };

  executiveSummary: {
    overview: string;
    keyFindings: string[];
    competitivePosition: {
      yourStrengths: string[];
      areasToImprove: string[];
      vsCompetitors: string;
    };
  };

  gaps: ContentGapOpportunity[];
  contentGapsSummary: {
    totalGaps: number;
    highPriority: number;
    mediumPriority: number;
    lowPriority: number;
  };

  competitorAnalysis: {
    totalAnalyzed: number;
    competitors: Array<{
      name: string;
      domain: string;
      topicsCovered: number;
      contentVolume: string;
      relativeToYou: string;
    }>;
    averageCompetitorCoverage: string;
    yourPosition: string;
  };

  topicCoverage: {
    currentCoverage: number;
    totalTopicsEvaluated: number;
    coveragePercentage: number;
    gapsIdentified: number;
    afterImplementation: {
      projectedTopicsCovered: number;
      projectedCoveragePercentage: number;
    };
    vsCompetitors: {
      averageCompetitorCoverage: number;
      yourAdvantage: number;
      afterImplementationAdvantage: number;
    };
  };

  implementationRoadmap: {
    phase1: {
      title: string;
      actions: RoadmapAction[];
      expectedOutcome: string;
    };
    phase2: {
      title: string;
      actions: RoadmapAction[];
      expectedOutcome: string;
    };
    quickWins: {
      title: string;
      opportunities: Array<{
        topic: string;
        whyQuickWin: string;
        suggestion?: string;
      }>;
    };
    estimatedTimeline: string;
    resourceEstimate: {
      contentPiecesNeeded: number;
      researchHours: number;
      writingHours: number;
      totalEstimatedHours: number;
    };
  };

  performanceProjections: {
    trafficPotential: string;
    conversionOpportunities: number;
    competitiveAdvantage: string;
    roiPotential: string;
    confidenceLevel: string;
  };

  summary?: {
    totalGaps: number;
    highPriority: number;
    potentialTraffic: string;
    competitorsAnalyzed: number;
  };

  status?: string;
  message?: string;
  isComprehensiveReport?: boolean;
}

// ============================================
// PROGRESS MESSAGES
// ============================================

const PROGRESS_MESSAGES = [
  { time: 0, message: 'Starting content gap analysis...' },
  { time: 10, message: 'Analyzing your website content...' },
  { time: 30, message: 'Scraping competitor websites...' },
  { time: 60, message: 'Analyzing SERP results...' },
  { time: 90, message: 'Identifying content gaps...' },
  { time: 120, message: 'Evaluating market demand...' },
  { time: 180, message: 'Generating recommendations...' },
  { time: 240, message: 'Building implementation roadmap...' },
  { time: 300, message: 'Calculating projections...' },
  { time: 360, message: 'Compiling comprehensive report...' },
  { time: 420, message: 'Almost done, finalizing analysis...' },
  { time: 480, message: 'Processing large dataset, please wait...' },
];

// ============================================
// COMPONENT
// ============================================

interface ContentGapPersistedState {
  userUrl: string;
  competitorUrl: string;
  targetKeyword: string;
  result: ContentGapResult | null;
  lastAnalyzedClientId: string | null;
  expandedSections: Record<string, boolean>;
}

const ContentGapTool: React.FC = () => {
  const { clientId, clientName, website, competitors, hasClientData, hasWebsite, hasCompetitors } = useClientData();
  const { isCustomMode, setCustomMode } = useAutoAnalysis(clientId);

  const { state: persistedState, setState: setPersistedState } = usePersistedState<ContentGapPersistedState>(
    'content-gap-tool',
    {
      userUrl: '',
      competitorUrl: '',
      targetKeyword: '',
      result: null,
      lastAnalyzedClientId: null,
      expandedSections: {
        findings: true,
        gaps: true,
        roadmap: false,
        competitors: false,
      },
    },
    { ttl: 60 * 60 * 1000 }
  );

  const { userUrl, competitorUrl, targetKeyword, result, lastAnalyzedClientId, expandedSections } = persistedState;

  const setUserUrl = useCallback((val: string) => setPersistedState({ userUrl: val }), [setPersistedState]);
  const setCompetitorUrl = useCallback((val: string) => setPersistedState({ competitorUrl: val }), [setPersistedState]);
  const setTargetKeyword = useCallback((val: string) => setPersistedState({ targetKeyword: val }), [setPersistedState]);
  const setResult = useCallback((val: ContentGapResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setExpandedSections = useCallback((val: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
    if (typeof val === 'function') {
      setPersistedState(prev => ({ expandedSections: val(prev.expandedSections) }));
    } else {
      setPersistedState({ expandedSections: val });
    }
  }, [setPersistedState]);

  const [activeTab, setActiveTab] = useTabState<'overview' | 'gaps' | 'competitors' | 'roadmap' | 'projections'>('content-gap-tab', 'overview');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const progressInterval = useRef<NodeJS.Timeout | null>(null);
  const startTime = useRef<number>(0);

  // Use direct N8N webhook like KeywordResearchTool
  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  const startProgressTracking = () => {
    startTime.current = Date.now();
    setLoadingProgress(0);
    setProgressMessage(PROGRESS_MESSAGES[0].message);

    progressInterval.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime.current) / 1000);
      const currentMessage = [...PROGRESS_MESSAGES].reverse().find(pm => elapsed >= pm.time);
      if (currentMessage) {
        setProgressMessage(currentMessage.message);
      }
      const progress = Math.min(95, Math.floor((elapsed / 600) * 100));
      setLoadingProgress(progress);
    }, 1000);
  };

  const stopProgressTracking = () => {
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
    setLoadingProgress(100);
  };

  useEffect(() => {
    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current);
      }
    };
  }, []);

  // Set URLs from client data (don't auto-run)
  useEffect(() => {
    if (hasWebsite && !isCustomMode && !userUrl) {
      setUserUrl(website);
    }
    if (hasCompetitors && competitors.length > 0 && !isCustomMode && !competitorUrl) {
      setCompetitorUrl(competitors[0]);
    }
  }, [hasWebsite, hasCompetitors, isCustomMode, website, competitors, userUrl, competitorUrl, setUserUrl, setCompetitorUrl]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const runAnalysis = async () => {
    if (!userUrl) {
      setError('Please enter your website URL');
      return;
    }
    if (!competitorUrl) {
      setError('Please enter a competitor URL');
      return;
    }
    if (!targetKeyword) {
      setError('Please enter a target keyword or business type');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);
    startProgressTracking();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 600000); // 10 minute timeout

      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/content-gap`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          user_url: userUrl,
          competitor_url: competitorUrl,
          target_keyword: targetKeyword,
        }),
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
        throw new Error('Content Gap service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Content Gap Analysis requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your content gap analysis limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Content Gap Analysis.');
        }
        throw new Error(data.message || `Analysis failed (${response.status})`);
      }

      const resultData = data.data || data;

      if (resultData && (resultData.gaps || resultData.opportunities || resultData.analysis)) {
        setResult(resultData);
        setActiveTab('overview');
      } else {
        throw new Error(data.message || 'No data returned from analysis');
      }
    } catch (err: any) {
      console.error('Content Gap analysis failed:', err);
      if (err.name === 'AbortError') {
        setError('Analysis timed out. This can happen with complex sites. Please try again.');
      } else {
        setError(err.message || 'Failed to analyze. Please try again.');
      }
    } finally {
      stopProgressTracking();
      setIsLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'low': return 'text-green-400 bg-green-600/20 border-green-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 20) return 'text-red-400';
    if (score >= 15) return 'text-orange-400';
    if (score >= 10) return 'text-yellow-400';
    return 'text-green-400';
  };

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-orange-600/20 border border-orange-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-orange-400" />
            <span className="text-orange-300">
              Analyzing <span className="font-semibold text-white">{clientName}</span>
            </span>
          </div>
          <button
            onClick={() => setCustomMode(true)}
            className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700/70 rounded-lg text-gray-300 text-sm flex items-center gap-1.5 transition-colors"
          >
            <Pencil className="w-3.5 h-3.5" />
            Custom Analysis
          </button>
        </motion.div>
      )}

      {/* Custom Mode Banner */}
      {isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-amber-600/20 border border-amber-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-amber-400" />
            <span className="text-amber-300">Custom Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-amber-600/30 hover:bg-amber-600/40 rounded-lg text-amber-300 text-sm flex items-center gap-1.5 transition-colors"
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
          <div className="p-2 bg-orange-600/20 rounded-lg">
            <Target className="w-5 h-5 text-orange-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Content Gap Analysis</h3>
            <p className="text-sm text-gray-400">Find content opportunities your competitors are covering</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Your Website URL</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="url"
                value={userUrl}
                onChange={(e) => setUserUrl(e.target.value)}
                placeholder="https://yoursite.com"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-orange-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Competitor URL</label>
            <div className="relative">
              <ExternalLink className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="url"
                value={competitorUrl}
                onChange={(e) => setCompetitorUrl(e.target.value)}
                placeholder="https://competitor.com"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-orange-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Business Type / Industry</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="e.g., CRM, Digital Marketing, SaaS"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-orange-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        <button
          onClick={runAnalysis}
          disabled={isLoading}
          className="w-full mt-4 px-6 py-3 bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Target className="w-5 h-5" />
              <span>Find Content Gaps</span>
            </>
          )}
        </button>

        {isLoading && (
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">{progressMessage}</span>
              <span className="text-orange-400">{loadingProgress}%</span>
            </div>
            <div className="w-full bg-gray-700/50 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-orange-500 to-red-500 h-2 rounded-full transition-all duration-500"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 text-center">
              This analysis typically takes 3-8 minutes. Please don't close this page.
            </p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-start gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Report Header */}
            <div className="glass-effect rounded-xl p-4 bg-gradient-to-r from-orange-600/10 to-red-600/10 border border-orange-500/20">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-600/20 rounded-lg">
                    <FileText className="w-5 h-5 text-orange-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">Content Gap Report</h3>
                    <p className="text-gray-400 text-sm">
                      {result.clientProfile?.name || result.clientProfile?.domain} - {result.clientProfile?.businessType}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="px-3 py-1 bg-green-600/20 text-green-400 rounded-full">
                    {result.reportMetadata?.analysisConfidence} confidence
                  </span>
                  <span className="px-3 py-1 bg-gray-600/20 text-gray-400 rounded-full">
                    v{result.reportMetadata?.reportVersion}
                  </span>
                </div>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-effect rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-orange-400">{result.contentGapsSummary?.totalGaps || 0}</p>
                <p className="text-gray-400 text-sm">Total Gaps Found</p>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-red-400">{result.contentGapsSummary?.highPriority || 0}</p>
                <p className="text-gray-400 text-sm">High Priority</p>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-blue-400">{result.topicCoverage?.coveragePercentage || 0}%</p>
                <p className="text-gray-400 text-sm">Your Coverage</p>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-green-400">{result.performanceProjections?.trafficPotential || 'N/A'}</p>
                <p className="text-gray-400 text-sm">Traffic Potential</p>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 flex-wrap overflow-x-auto pb-2">
              {[
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'gaps', label: 'Content Gaps', icon: Layers },
                { id: 'competitors', label: 'Competitors', icon: Users },
                { id: 'roadmap', label: 'Roadmap', icon: ArrowRight },
                { id: 'projections', label: 'Projections', icon: TrendingUp },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-orange-600/20 text-orange-400 border border-orange-500/30'
                      : 'bg-gray-800/50 text-gray-400 hover:text-gray-300 border border-transparent'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-4">
                {/* Executive Summary */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Award className="w-5 h-5 text-yellow-400" />
                    Executive Summary
                  </h4>
                  <p className="text-gray-300 mb-4">{result.executiveSummary?.overview}</p>

                  {result.executiveSummary?.keyFindings && result.executiveSummary.keyFindings.length > 0 && (
                    <div className="space-y-2">
                      <h5 className="text-white font-medium">Key Findings:</h5>
                      {result.executiveSummary.keyFindings.map((finding, i) => (
                        <div key={i} className="flex items-start gap-2 p-2 bg-gray-800/30 rounded-lg">
                          <CheckCircle className="w-4 h-4 text-green-400 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-300 text-sm">{finding}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Your Strengths vs Areas to Improve */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="glass-effect rounded-xl p-6">
                    <h4 className="text-md font-semibold text-white mb-3 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-400" />
                      Your Strengths
                    </h4>
                    <div className="space-y-2">
                      {result.executiveSummary?.competitivePosition?.yourStrengths?.map((strength, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-green-400" />
                          <span className="text-gray-300 text-sm">{strength}</span>
                        </div>
                      )) || <p className="text-gray-500 text-sm">No strengths data</p>}
                    </div>
                  </div>
                  <div className="glass-effect rounded-xl p-6">
                    <h4 className="text-md font-semibold text-white mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-orange-400" />
                      Areas to Improve
                    </h4>
                    <div className="space-y-2">
                      {result.executiveSummary?.competitivePosition?.areasToImprove?.map((area, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-orange-400" />
                          <span className="text-gray-300 text-sm">{area}</span>
                        </div>
                      )) || <p className="text-gray-500 text-sm">No areas data</p>}
                    </div>
                  </div>
                </div>

                {/* Topic Coverage */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-purple-400" />
                    Topic Coverage Analysis
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-blue-400">{result.topicCoverage?.currentCoverage || 0}</p>
                      <p className="text-gray-500 text-xs">Topics You Cover</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-purple-400">{result.topicCoverage?.totalTopicsEvaluated || 0}</p>
                      <p className="text-gray-500 text-xs">Total Topics</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-orange-400">{result.topicCoverage?.gapsIdentified || 0}</p>
                      <p className="text-gray-500 text-xs">Gaps Identified</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-green-400">{result.topicCoverage?.afterImplementation?.projectedCoveragePercentage || 0}%</p>
                      <p className="text-gray-500 text-xs">After Implementation</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Content Gaps Tab */}
            {activeTab === 'gaps' && (
              <div className="space-y-4">
                {result.gaps && result.gaps.length > 0 ? (
                  result.gaps.map((gap, i) => (
                    <div key={i} className={`glass-effect rounded-xl p-4 border-l-4 ${
                      gap.priority === 'high' ? 'border-l-red-500' :
                      gap.priority === 'medium' ? 'border-l-yellow-500' :
                      'border-l-green-500'
                    }`}>
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <h5 className="text-white font-semibold text-lg">{gap.topic}</h5>
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium mt-1 border ${getPriorityColor(gap.priority)}`}>
                            {gap.priority.toUpperCase()} PRIORITY
                          </span>
                        </div>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${getScoreColor(gap.gapScore)}`}>{gap.gapScore}</p>
                          <p className="text-gray-500 text-xs">Gap Score</p>
                        </div>
                      </div>

                      <p className="text-gray-400 text-sm mb-3">{gap.recommendation}</p>

                      <div className="flex flex-wrap gap-2 mb-3">
                        {gap.keywords.slice(0, 5).map((kw, j) => (
                          <span key={j} className="px-2 py-1 bg-blue-600/20 text-blue-400 rounded-full text-xs">
                            {kw}
                          </span>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                        <div className="p-2 bg-gray-800/30 rounded">
                          <span className="text-gray-500">Market Demand:</span>
                          <span className={`ml-1 ${gap.marketDemand ? 'text-green-400' : 'text-gray-400'}`}>
                            {gap.marketDemand ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div className="p-2 bg-gray-800/30 rounded">
                          <span className="text-gray-500">Competitors:</span>
                          <span className="ml-1 text-white">{gap.competitorsCovering}</span>
                        </div>
                        <div className="p-2 bg-gray-800/30 rounded">
                          <span className="text-gray-500">You Have Content:</span>
                          <span className={`ml-1 ${gap.clientHasContent ? 'text-green-400' : 'text-red-400'}`}>
                            {gap.clientHasContent ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div className="p-2 bg-gray-800/30 rounded">
                          <span className="text-gray-500">Impact:</span>
                          <span className="ml-1 text-orange-400">{gap.estimatedImpact}</span>
                        </div>
                      </div>

                      {gap.suggestedContentTypes && gap.suggestedContentTypes.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-700">
                          <p className="text-gray-500 text-xs mb-2">Suggested Content Types:</p>
                          <div className="flex flex-wrap gap-2">
                            {gap.suggestedContentTypes.map((type, j) => (
                              <span key={j} className="px-2 py-1 bg-purple-600/20 text-purple-400 rounded text-xs">
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="glass-effect rounded-xl p-8 text-center">
                    <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
                    <p className="text-gray-400">No content gaps found. You're covering all major topics!</p>
                  </div>
                )}
              </div>
            )}

            {/* Competitors Tab */}
            {activeTab === 'competitors' && (
              <div className="space-y-4">
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Users className="w-5 h-5 text-blue-400" />
                    Competitor Analysis
                  </h4>
                  <p className="text-gray-400 mb-4">
                    Analyzed {result.competitorAnalysis?.totalAnalyzed || 0} competitor(s).
                    Your position: <span className="text-orange-400">{result.competitorAnalysis?.yourPosition}</span>
                  </p>

                  <div className="space-y-3">
                    {result.competitorAnalysis?.competitors?.map((comp, i) => (
                      <div key={i} className="p-4 bg-gray-800/30 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="text-white font-medium">{comp.name}</h5>
                          <span className="text-gray-500 text-sm">{comp.domain}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500">Topics Covered</p>
                            <p className="text-white font-semibold">{comp.topicsCovered}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Content Volume</p>
                            <p className="text-white font-semibold">{comp.contentVolume}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">vs You</p>
                            <p className="text-orange-400 font-semibold">{comp.relativeToYou}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Roadmap Tab */}
            {activeTab === 'roadmap' && (
              <div className="space-y-4">
                {/* Phase 1 */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-red-400" />
                    {result.implementationRoadmap?.phase1?.title || 'Phase 1: Immediate Priorities'}
                  </h4>
                  <div className="space-y-3">
                    {result.implementationRoadmap?.phase1?.actions?.map((action, i) => (
                      <div key={i} className="p-3 bg-red-600/10 border border-red-500/20 rounded-lg">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <p className="text-white font-medium">{action.action}</p>
                            {action.why && <p className="text-gray-400 text-sm mt-1">{action.why}</p>}
                          </div>
                          <div className="text-right text-sm">
                            <span className={`px-2 py-0.5 rounded border ${getPriorityColor(action.priority)}`}>
                              {action.priority}
                            </span>
                            {action.effort && <p className="text-gray-500 mt-1">{action.effort}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {result.implementationRoadmap?.phase1?.expectedOutcome && (
                    <p className="text-green-400 text-sm mt-3">
                      Expected: {result.implementationRoadmap.phase1.expectedOutcome}
                    </p>
                  )}
                </div>

                {/* Phase 2 */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-yellow-400" />
                    {result.implementationRoadmap?.phase2?.title || 'Phase 2: Secondary Priorities'}
                  </h4>
                  <div className="space-y-3">
                    {result.implementationRoadmap?.phase2?.actions?.map((action, i) => (
                      <div key={i} className="p-3 bg-yellow-600/10 border border-yellow-500/20 rounded-lg">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-white font-medium">{action.action}</p>
                          <span className={`px-2 py-0.5 rounded border ${getPriorityColor(action.priority)}`}>
                            {action.priority}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Wins */}
                {result.implementationRoadmap?.quickWins?.opportunities && result.implementationRoadmap.quickWins.opportunities.length > 0 && (
                  <div className="glass-effect rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-green-400" />
                      Quick Wins
                    </h4>
                    <div className="space-y-3">
                      {result.implementationRoadmap.quickWins.opportunities.map((opp, i) => (
                        <div key={i} className="p-3 bg-green-600/10 border border-green-500/20 rounded-lg">
                          <p className="text-white font-medium">{opp.topic}</p>
                          <p className="text-gray-400 text-sm mt-1">{opp.whyQuickWin}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Resource Estimate */}
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4">Resource Estimate</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-blue-400">{result.implementationRoadmap?.resourceEstimate?.contentPiecesNeeded || 0}</p>
                      <p className="text-gray-500 text-xs">Content Pieces</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-purple-400">{result.implementationRoadmap?.resourceEstimate?.researchHours || 0}h</p>
                      <p className="text-gray-500 text-xs">Research</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-orange-400">{result.implementationRoadmap?.resourceEstimate?.writingHours || 0}h</p>
                      <p className="text-gray-500 text-xs">Writing</p>
                    </div>
                    <div className="text-center p-3 bg-gray-800/30 rounded-lg">
                      <p className="text-2xl font-bold text-green-400">{result.implementationRoadmap?.resourceEstimate?.totalEstimatedHours || 0}h</p>
                      <p className="text-gray-500 text-xs">Total Hours</p>
                    </div>
                  </div>
                  {result.implementationRoadmap?.estimatedTimeline && (
                    <p className="text-gray-400 text-center mt-4">
                      Estimated Timeline: <span className="text-white">{result.implementationRoadmap.estimatedTimeline}</span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Projections Tab */}
            {activeTab === 'projections' && (
              <div className="space-y-4">
                <div className="glass-effect rounded-xl p-6">
                  <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    Performance Projections
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="p-4 bg-gray-800/30 rounded-lg">
                      <p className="text-gray-500 text-sm">Traffic Potential</p>
                      <p className="text-2xl font-bold text-green-400">{result.performanceProjections?.trafficPotential || 'N/A'}</p>
                    </div>
                    <div className="p-4 bg-gray-800/30 rounded-lg">
                      <p className="text-gray-500 text-sm">Conversion Opportunities</p>
                      <p className="text-2xl font-bold text-blue-400">{result.performanceProjections?.conversionOpportunities || 0}</p>
                    </div>
                    <div className="p-4 bg-gray-800/30 rounded-lg">
                      <p className="text-gray-500 text-sm">ROI Potential</p>
                      <p className="text-2xl font-bold text-purple-400">{result.performanceProjections?.roiPotential || 'N/A'}</p>
                    </div>
                    <div className="p-4 bg-gray-800/30 rounded-lg">
                      <p className="text-gray-500 text-sm">Confidence Level</p>
                      <p className="text-2xl font-bold text-orange-400">{result.performanceProjections?.confidenceLevel || 'N/A'}</p>
                    </div>
                  </div>
                  {result.performanceProjections?.competitiveAdvantage && (
                    <div className="mt-4 p-4 bg-green-600/10 border border-green-500/20 rounded-lg">
                      <p className="text-green-400 font-medium">Competitive Advantage:</p>
                      <p className="text-gray-300">{result.performanceProjections.competitiveAdvantage}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="glass-effect rounded-xl p-4 bg-gray-800/30">
              <div className="flex items-center justify-between flex-wrap gap-4 text-sm text-gray-400">
                <span>Generated: {new Date(result.reportMetadata?.analysisDate || result.timestamp).toLocaleString()}</span>
                <span>Data Sources: {result.reportMetadata?.dataSources?.join(', ')}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ContentGapTool;
