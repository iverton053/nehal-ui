import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Globe,
  Target,
  Loader2,
  CheckCircle,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Zap,
  Smartphone,
  Monitor,
  FileText,
  Link,
  Image,
  Code,
  Search,
  BarChart3,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  RefreshCw,
  Sparkles,
  Brain,
  Clock,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Copy,
  Check,
  Layers,
  Award,
  Shield,
  Rocket,
  Flag,
  Users
} from 'lucide-react';
import { useComprehensiveClientStore } from '../../../stores/comprehensiveClientStore';
import { usePersistedState, useTabState } from '../../../hooks/useSectionState';

// Types for Content Gap Analysis (new workflow format)
interface ContentGapOpportunity {
  topic: string;
  keywords: string[];
  gap_score: number;
  market_strength: number;
  market_demand: string;
  competitors_covering_this: string;
  competitor_advantage: string;
  client_has_content: string;
  client_in_serp: string;
  recommendation: string;
  suggested_content_types: string[];
  estimated_impact: string;
}

interface ContentGapPriority {
  priority: string;
  count: number;
  opportunities: ContentGapOpportunity[];
}

interface CompetitorInfo {
  name: string;
  domain: string;
  topics_covered: number;
  content_volume: string;
  relative_to_you: string;
}

interface ImplementationAction {
  action: string;
  priority: string;
  effort?: string;
  impact?: string;
  why?: string;
  gap_score?: number;
}

interface SEOOptimizerResult {
  report_metadata: {
    generated_date: string;
    analysis_date: string;
    report_version: string;
    analysis_confidence: string;
    data_sources: string[];
  };
  client_profile: {
    name: string;
    domain: string;
    business_type: string;
    content_coverage: string;
    topics_covered: string[];
    word_count: number;
    technical_seo: string;
  };
  executive_summary: {
    overview: string;
    key_findings: string[];
    competitive_position: {
      your_strengths: string[];
      areas_to_improve: string[];
      vs_competitors: string;
    };
  };
  content_gaps: {
    summary: {
      total_gaps: number;
      high_priority: number;
      medium_priority: number;
      low_priority: number;
    };
    gaps_by_priority: ContentGapPriority[];
  };
  competitor_analysis: {
    total_analyzed: number;
    competitors: CompetitorInfo[];
    average_competitor_coverage: string;
    your_position: string;
  };
  topic_coverage_analysis: {
    current_coverage: number;
    total_topics_evaluated: number;
    coverage_percentage: number;
    gaps_identified: number;
    after_implementation: {
      projected_topics_covered: number;
      projected_coverage_percentage: number;
    };
    vs_competitors: {
      average_competitor_coverage: number;
      your_advantage: number;
      after_implementation_advantage: number;
    };
  };
  implementation_roadmap: {
    phase_1_immediate: {
      title: string;
      actions: ImplementationAction[];
      expected_outcome: string;
    };
    phase_2_secondary: {
      title: string;
      actions: ImplementationAction[];
      expected_outcome: string;
    };
    quick_wins: {
      title: string;
      opportunities: { topic: string; why_quick_win: string; gap_score: number }[];
    };
    estimated_timeline: string;
    resource_estimate: {
      content_pieces_needed: number;
      research_hours: number;
      writing_hours: number;
      total_estimated_hours: number;
    };
  };
  performance_projections: {
    traffic_potential: string;
    conversion_opportunities: number;
    competitive_advantage: string;
    roi_potential: string;
    confidence_level: string;
  };
  data_quality: {
    topics_analyzed: number;
    serp_results_analyzed: number;
    sites_scraped: number;
    successful_scrapes: number;
    data_completeness: string;
  };
  // Legacy fields for backwards compatibility
  comparison_analysis?: any;
  advanced_analysis?: any;
}

// Country options
const COUNTRIES = [
  { code: 'us', name: 'United States', flag: '🇺🇸' },
  { code: 'gb', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'ca', name: 'Canada', flag: '🇨🇦' },
  { code: 'au', name: 'Australia', flag: '🇦🇺' },
  { code: 'in', name: 'India', flag: '🇮🇳' },
  { code: 'de', name: 'Germany', flag: '🇩🇪' },
  { code: 'fr', name: 'France', flag: '🇫🇷' },
  { code: 'es', name: 'Spain', flag: '🇪🇸' },
  { code: 'it', name: 'Italy', flag: '🇮🇹' },
  { code: 'br', name: 'Brazil', flag: '🇧🇷' },
  { code: 'jp', name: 'Japan', flag: '🇯🇵' },
  { code: 'sg', name: 'Singapore', flag: '🇸🇬' },
];

// Analysis steps for progress indicator
const ANALYSIS_STEPS = [
  { id: 1, label: 'Fetching Pages', icon: Globe },
  { id: 2, label: 'Analyzing Content', icon: FileText },
  { id: 3, label: 'Performance Check', icon: Zap },
  { id: 4, label: 'SERP Analysis', icon: Search },
  { id: 5, label: 'AI Recommendations', icon: Brain },
];

// Interface for persisted SEO content optimizer state
interface SEOContentOptimizerPersistedState {
  userUrl: string;
  competitorUrl: string;
  targetKeyword: string;
  country: string;
  result: SEOOptimizerResult | null;
  lastAnalyzedClientId: string | null;
  expandedSections: Record<string, boolean>;
}

const SEOContentOptimizerTool: React.FC = () => {
  const { selectedClient } = useComprehensiveClientStore();

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<SEOContentOptimizerPersistedState>(
    'seo-content-optimizer-tool',
    {
      userUrl: '',
      competitorUrl: '',
      targetKeyword: '',
      country: 'us',
      result: null,
      lastAnalyzedClientId: null,
      expandedSections: {
        executive: true,
        performance: true,
        content: false,
        technical: false,
        keywords: false,
        actions: true
      },
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { userUrl, competitorUrl, targetKeyword, country, result, lastAnalyzedClientId, expandedSections } = persistedState;

  // Helper functions to update persisted state
  const setUserUrl = useCallback((val: string) => setPersistedState({ userUrl: val }), [setPersistedState]);
  const setCompetitorUrl = useCallback((val: string) => setPersistedState({ competitorUrl: val }), [setPersistedState]);
  const setTargetKeyword = useCallback((val: string) => setPersistedState({ targetKeyword: val }), [setPersistedState]);
  const setCountry = useCallback((val: string) => setPersistedState({ country: val }), [setPersistedState]);
  const setResult = useCallback((val: SEOOptimizerResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: selectedClient?.id || null }), [setPersistedState, selectedClient?.id]);
  const setExpandedSections = useCallback((val: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
    if (typeof val === 'function') {
      setPersistedState(prev => ({ expandedSections: val(prev.expandedSections) }));
    } else {
      setPersistedState({ expandedSections: val });
    }
  }, [setPersistedState]);

  // Local transient state (doesn't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copiedItem, setCopiedItem] = useState<string | null>(null);

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Auto-fill from selected client
  useEffect(() => {
    if (selectedClient?.website) {
      setUserUrl(selectedClient.website);
    }
  }, [selectedClient]);

  // Simulate progress steps during loading
  useEffect(() => {
    if (isLoading) {
      const interval = setInterval(() => {
        setCurrentStep(prev => {
          if (prev < ANALYSIS_STEPS.length) return prev + 1;
          return prev;
        });
      }, 3000);
      return () => clearInterval(interval);
    } else {
      setCurrentStep(0);
    }
  }, [isLoading]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedItem(id);
    setTimeout(() => setCopiedItem(null), 2000);
  };

  const runAnalysis = async () => {
    if (!userUrl || !competitorUrl || !targetKeyword) {
      setError('Please fill in all required fields');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/content-optimizer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          user_url: userUrl,
          competitor_url: competitorUrl,
          target_keyword: targetKeyword,
          gl: country,
          analysis_depth: 'comprehensive',
        }),
      });

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Content Optimizer service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Content Optimizer requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your content optimizer limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Content Optimizer.');
        }
        throw new Error(data.message || 'Analysis failed. Please try again.');
      }

      // Handle backend response format
      const responseData = data.data || data;
      const resultData = Array.isArray(responseData) ? responseData[0] : responseData;

      if (resultData) {
        // Validate that we have the expected data structure
        if (resultData.content_gaps || resultData.executive_summary ||
            resultData.comparison_analysis || resultData.advanced_analysis ||
            resultData.recommendations || resultData.optimizations || resultData.analysis) {
          setResult(resultData);
        } else {
          console.error('Unexpected data format. Keys received:', Object.keys(resultData || {}));
          throw new Error('Received incomplete analysis data. Please try again.');
        }
      } else {
        throw new Error('No analysis data returned');
      }
    } catch (err: any) {
      console.error('SEO Content Optimizer failed:', err);
      setError(err.message || 'Failed to analyze content. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getScoreGradient = (score: number) => {
    if (score >= 80) return 'from-emerald-500 to-green-600';
    if (score >= 60) return 'from-yellow-500 to-amber-600';
    if (score >= 40) return 'from-orange-500 to-red-500';
    return 'from-red-500 to-red-700';
  };

  const getComparisonIcon = (user: number, competitor: number) => {
    if (user > competitor) return <TrendingUp className="w-4 h-4 text-emerald-400" />;
    if (user < competitor) return <TrendingDown className="w-4 h-4 text-red-400" />;
    return <ArrowRight className="w-4 h-4 text-gray-400" />;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'medium': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const exportResults = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo-analysis-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Score Ring Component
  const ScoreRing = ({ score, size = 120, label }: { score: number; size?: number; label: string }) => {
    const strokeWidth = 8;
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (score / 100) * circumference;

    return (
      <div className="relative flex flex-col items-center">
        <svg width={size} height={size} className="transform -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="url(#scoreGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
          />
          <defs>
            <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={score >= 70 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'} />
              <stop offset="100%" stopColor={score >= 70 ? '#34d399' : score >= 50 ? '#fbbf24' : '#f87171'} />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}</span>
          <span className="text-xs text-gray-400">/100</span>
        </div>
        <span className="mt-2 text-sm text-gray-300 font-medium">{label}</span>
      </div>
    );
  };

  // Comparison Bar Component
  const ComparisonBar = ({
    label,
    userValue,
    competitorValue,
    unit = '',
    inverse = false
  }: {
    label: string;
    userValue: number;
    competitorValue: number;
    unit?: string;
    inverse?: boolean;
  }) => {
    const maxValue = Math.max(userValue, competitorValue) || 1;
    const userPercent = (userValue / maxValue) * 100;
    const compPercent = (competitorValue / maxValue) * 100;
    const userWins = inverse ? userValue < competitorValue : userValue > competitorValue;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-400">{label}</span>
          <div className="flex items-center gap-2">
            {getComparisonIcon(inverse ? competitorValue : userValue, inverse ? userValue : competitorValue)}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-16">You</span>
            <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${userPercent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className={`h-full rounded-full ${userWins ? 'bg-gradient-to-r from-emerald-500 to-green-400' : 'bg-gradient-to-r from-gray-500 to-gray-400'}`}
              />
            </div>
            <span className={`text-sm font-medium w-20 text-right ${userWins ? 'text-emerald-400' : 'text-gray-300'}`}>
              {userValue.toLocaleString()}{unit}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 w-16">Competitor</span>
            <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${compPercent}%` }}
                transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
                className={`h-full rounded-full ${!userWins ? 'bg-gradient-to-r from-purple-500 to-violet-400' : 'bg-gradient-to-r from-gray-500 to-gray-400'}`}
              />
            </div>
            <span className={`text-sm font-medium w-20 text-right ${!userWins ? 'text-purple-400' : 'text-gray-300'}`}>
              {competitorValue.toLocaleString()}{unit}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <div className="p-2.5 bg-gradient-to-br from-violet-600/30 to-purple-600/30 rounded-xl border border-violet-500/30">
              <Sparkles className="w-6 h-6 text-violet-400" />
            </div>
            SEO Content Optimizer
          </h2>
          <p className="text-gray-400 mt-1">Compare your website against competitors with AI-powered analysis</p>
        </div>
        {result && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setResult(null)}
              className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              New Analysis
            </button>
            <button
              onClick={exportResults}
              className="px-4 py-2 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-lg hover:from-violet-700 hover:to-purple-700 transition-all flex items-center gap-2 shadow-lg shadow-violet-500/25"
            >
              <Download className="w-4 h-4" />
              Export Report
            </button>
          </div>
        )}
      </motion.div>

      {/* Input Form */}
      {!result && !isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-6 lg:p-8 border border-white/10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Your Website */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Globe className="w-4 h-4 text-emerald-400" />
                Your Website URL
              </label>
              <input
                type="url"
                value={userUrl}
                onChange={(e) => setUserUrl(e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
              />
            </div>

            {/* Competitor Website */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Users className="w-4 h-4 text-purple-400" />
                Competitor Website URL
              </label>
              <input
                type="url"
                value={competitorUrl}
                onChange={(e) => setCompetitorUrl(e.target.value)}
                placeholder="https://competitor.com"
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
              />
            </div>

            {/* Target Keyword */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Target className="w-4 h-4 text-amber-400" />
                Target Keyword
              </label>
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="e.g., digital marketing services"
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all"
              />
            </div>

            {/* Country */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Flag className="w-4 h-4 text-blue-400" />
                Target Country
              </label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition-all appearance-none cursor-pointer"
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-center gap-3"
            >
              <AlertCircle className="w-5 h-5 text-red-400" />
              <span className="text-red-400">{error}</span>
            </motion.div>
          )}

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={runAnalysis}
            disabled={!userUrl || !competitorUrl || !targetKeyword}
            className="mt-6 w-full py-4 bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white rounded-xl font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-violet-500/30 transition-all flex items-center justify-center gap-3"
          >
            <Sparkles className="w-5 h-5" />
            Run Comprehensive Analysis
            <ArrowRight className="w-5 h-5" />
          </motion.button>

          {/* Features Preview */}
          <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { icon: Zap, label: 'Performance', desc: 'Core Web Vitals' },
              { icon: FileText, label: 'Content', desc: 'Depth Analysis' },
              { icon: Search, label: 'SERP', desc: 'Keyword Intel' },
              { icon: Brain, label: 'AI Insights', desc: 'Smart Recommendations' },
            ].map((feature, idx) => (
              <div key={idx} className="p-4 bg-gray-800/30 rounded-xl border border-gray-700/50 text-center">
                <feature.icon className="w-6 h-6 text-violet-400 mx-auto mb-2" />
                <p className="text-white font-medium text-sm">{feature.label}</p>
                <p className="text-gray-500 text-xs">{feature.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Loading State */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-2xl p-8 lg:p-12 border border-white/10"
        >
          <div className="text-center mb-8">
            <div className="relative inline-block">
              <div className="w-20 h-20 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 animate-pulse flex items-center justify-center">
                <Brain className="w-10 h-10 text-white animate-bounce" />
              </div>
              <div className="absolute inset-0 w-20 h-20 rounded-full bg-gradient-to-r from-violet-600 to-purple-600 animate-ping opacity-20" />
            </div>
            <h3 className="text-xl font-semibold text-white mt-6">Analyzing Your Websites</h3>
            <p className="text-gray-400 mt-2">This may take 1-2 minutes for comprehensive analysis...</p>
          </div>

          {/* Progress Steps */}
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between">
              {ANALYSIS_STEPS.map((step, idx) => (
                <div key={step.id} className="flex flex-col items-center">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0.5 }}
                    animate={{
                      scale: currentStep >= step.id ? 1 : 0.8,
                      opacity: currentStep >= step.id ? 1 : 0.5
                    }}
                    className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                      currentStep > step.id
                        ? 'bg-emerald-500'
                        : currentStep === step.id
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 animate-pulse'
                        : 'bg-gray-700'
                    }`}
                  >
                    {currentStep > step.id ? (
                      <CheckCircle className="w-6 h-6 text-white" />
                    ) : (
                      <step.icon className={`w-5 h-5 ${currentStep === step.id ? 'text-white' : 'text-gray-400'}`} />
                    )}
                  </motion.div>
                  <span className={`mt-2 text-xs font-medium ${currentStep >= step.id ? 'text-white' : 'text-gray-500'}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 h-1 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: `${(currentStep / ANALYSIS_STEPS.length) * 100}%` }}
                className="h-full bg-gradient-to-r from-violet-600 to-purple-600"
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* Results - Content Gap Analysis Format */}
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Score Overview - Content Gaps Summary */}
          <div className="glass-effect rounded-2xl p-6 border border-white/10">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Main Score - Total Gaps */}
              <div className="lg:col-span-1 flex justify-center">
                <ScoreRing
                  score={Math.min(100, Math.round((result.content_gaps?.summary?.total_gaps || 0) * 5))}
                  size={140}
                  label="Gap Analysis"
                />
              </div>

              {/* Gap Priority Breakdown */}
              <div className="lg:col-span-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Total Gaps',
                    value: result.content_gaps?.summary?.total_gaps || 0,
                    icon: Target,
                    color: 'from-violet-500 to-purple-600'
                  },
                  {
                    label: 'High Priority',
                    value: result.content_gaps?.summary?.high_priority || 0,
                    icon: AlertTriangle,
                    color: 'from-red-500 to-rose-600'
                  },
                  {
                    label: 'Medium Priority',
                    value: result.content_gaps?.summary?.medium_priority || 0,
                    icon: Clock,
                    color: 'from-amber-500 to-yellow-600'
                  },
                  {
                    label: 'Low Priority',
                    value: result.content_gaps?.summary?.low_priority || 0,
                    icon: CheckCircle,
                    color: 'from-emerald-500 to-green-600'
                  },
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-4 bg-gray-800/50 rounded-xl border border-gray-700/50"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <item.icon className="w-4 h-4 text-gray-400" />
                      <span className="text-xs text-gray-400">{item.label}</span>
                    </div>
                    <div className="text-2xl font-bold text-white">
                      {item.value}
                    </div>
                    <div className="mt-2 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, item.value * 10)}%` }}
                        transition={{ duration: 1, delay: 0.5 + idx * 0.1 }}
                        className={`h-full rounded-full bg-gradient-to-r ${item.color}`}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* Client Profile */}
          {result.client_profile && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-effect rounded-2xl p-6 border border-white/10"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-600/20 rounded-lg">
                  <Globe className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Client Profile</h3>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <span className="text-xs text-gray-400">Domain</span>
                  <p className="text-white font-medium truncate">{result.client_profile.domain}</p>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <span className="text-xs text-gray-400">Business Type</span>
                  <p className="text-white font-medium">{result.client_profile.business_type}</p>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <span className="text-xs text-gray-400">Content Coverage</span>
                  <p className="text-white font-medium">{result.client_profile.content_coverage}</p>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <span className="text-xs text-gray-400">Word Count</span>
                  <p className="text-white font-medium">{result.client_profile.word_count?.toLocaleString()}</p>
                </div>
              </div>
              {result.client_profile.topics_covered && result.client_profile.topics_covered.length > 0 && (
                <div className="mt-4">
                  <span className="text-xs text-gray-400">Topics Covered</span>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {result.client_profile.topics_covered.slice(0, 10).map((topic, idx) => (
                      <span key={idx} className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">
                        {topic}
                      </span>
                    ))}
                    {result.client_profile.topics_covered.length > 10 && (
                      <span className="px-2 py-1 bg-gray-700/50 text-gray-400 rounded-full text-xs">
                        +{result.client_profile.topics_covered.length - 10} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Executive Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-effect rounded-2xl border border-white/10 overflow-hidden"
          >
            <button
              onClick={() => toggleSection('executive')}
              className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-violet-600/20 rounded-lg">
                  <Award className="w-5 h-5 text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Executive Summary</h3>
              </div>
              {expandedSections.executive ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>
            <AnimatePresence>
              {expandedSections.executive && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-6 pb-6"
                >
                  <div className="p-4 bg-gradient-to-br from-violet-600/10 to-purple-600/10 rounded-xl border border-violet-500/20">
                    <p className="text-gray-300 leading-relaxed">{result.executive_summary?.overview}</p>
                  </div>

                  {/* Key Findings */}
                  {result.executive_summary?.key_findings && result.executive_summary.key_findings.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-medium text-gray-400 mb-3">Key Findings</h4>
                      <div className="space-y-2">
                        {result.executive_summary.key_findings.map((finding, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50"
                          >
                            <CheckCircle className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                            <span className="text-sm text-gray-300">{finding}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Competitive Position */}
                  {result.executive_summary?.competitive_position && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <Shield className="w-4 h-4 text-emerald-400" />
                          <span className="text-sm font-medium text-emerald-400">Your Strengths</span>
                        </div>
                        <ul className="space-y-1">
                          {result.executive_summary.competitive_position.your_strengths?.map((strength, idx) => (
                            <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 flex-shrink-0" />
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-4 h-4 text-amber-400" />
                          <span className="text-sm font-medium text-amber-400">Areas to Improve</span>
                        </div>
                        <ul className="space-y-1">
                          {result.executive_summary.competitive_position.areas_to_improve?.map((area, idx) => (
                            <li key={idx} className="text-sm text-gray-300 flex items-start gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 flex-shrink-0" />
                              {area}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {result.executive_summary?.competitive_position?.vs_competitors && (
                    <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                      <div className="flex items-center gap-2 mb-2">
                        <Users className="w-4 h-4 text-blue-400" />
                        <span className="text-sm font-medium text-blue-400">vs Competitors</span>
                      </div>
                      <p className="text-sm text-gray-300">{result.executive_summary.competitive_position.vs_competitors}</p>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Content Gaps by Priority */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-effect rounded-2xl border border-white/10 overflow-hidden"
          >
            <button
              onClick={() => toggleSection('content')}
              className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-amber-600/20 rounded-lg">
                  <FileText className="w-5 h-5 text-amber-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Content Gap Opportunities</h3>
              </div>
              {expandedSections.content ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
            </button>
            <AnimatePresence>
              {expandedSections.content && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-6 pb-6 space-y-6"
                >
                  {result.content_gaps?.gaps_by_priority?.map((priorityGroup, groupIdx) => (
                    <div key={groupIdx}>
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          priorityGroup.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                          priorityGroup.priority === 'medium' ? 'bg-amber-500/20 text-amber-400' :
                          'bg-emerald-500/20 text-emerald-400'
                        }`}>
                          {priorityGroup.priority?.charAt(0).toUpperCase() + priorityGroup.priority?.slice(1)} Priority
                        </span>
                        <span className="text-sm text-gray-500">({priorityGroup.count} opportunities)</span>
                      </div>
                      <div className="space-y-3">
                        {priorityGroup.opportunities?.slice(0, 5).map((gap, idx) => (
                          <div
                            key={idx}
                            className="p-4 bg-gray-800/30 rounded-xl border border-gray-700/50 hover:border-violet-500/30 transition-colors"
                          >
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <p className="text-white font-medium">{gap.topic}</p>
                                <p className="text-sm text-gray-400 mt-1">{gap.recommendation}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs px-2 py-1 bg-violet-500/20 text-violet-400 rounded-full">
                                  Gap Score: {gap.gap_score}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-3">
                              {gap.keywords?.slice(0, 5).map((kw, kwIdx) => (
                                <span key={kwIdx} className="px-2 py-0.5 bg-gray-700/50 text-gray-300 rounded text-xs">
                                  {kw}
                                </span>
                              ))}
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3 text-xs">
                              <div className="p-2 bg-gray-800/50 rounded">
                                <span className="text-gray-500">Market Demand</span>
                                <p className="text-gray-300">{gap.market_demand}</p>
                              </div>
                              <div className="p-2 bg-gray-800/50 rounded">
                                <span className="text-gray-500">Competitor Coverage</span>
                                <p className="text-gray-300">{gap.competitors_covering_this}</p>
                              </div>
                              <div className="p-2 bg-gray-800/50 rounded">
                                <span className="text-gray-500">Est. Impact</span>
                                <p className="text-gray-300">{gap.estimated_impact}</p>
                              </div>
                              <div className="p-2 bg-gray-800/50 rounded">
                                <span className="text-gray-500">Content Types</span>
                                <p className="text-gray-300">{gap.suggested_content_types?.join(', ')}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                        {priorityGroup.opportunities?.length > 5 && (
                          <p className="text-sm text-gray-500 text-center">
                            +{priorityGroup.opportunities.length - 5} more opportunities
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Competitor Analysis */}
          {result.competitor_analysis && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-effect rounded-2xl border border-white/10 overflow-hidden"
            >
              <button
                onClick={() => toggleSection('technical')}
                className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-cyan-600/20 rounded-lg">
                    <Users className="w-5 h-5 text-cyan-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Competitor Analysis</h3>
                </div>
                {expandedSections.technical ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>
              <AnimatePresence>
                {expandedSections.technical && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-6 space-y-4"
                  >
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Competitors Analyzed</span>
                        <p className="text-2xl font-bold text-white">{result.competitor_analysis.total_analyzed}</p>
                      </div>
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Avg. Competitor Coverage</span>
                        <p className="text-2xl font-bold text-white">{result.competitor_analysis.average_competitor_coverage}</p>
                      </div>
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Your Position</span>
                        <p className="text-2xl font-bold text-cyan-400">{result.competitor_analysis.your_position}</p>
                      </div>
                    </div>

                    {result.competitor_analysis.competitors && result.competitor_analysis.competitors.length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-sm font-medium text-gray-400">Competitor Breakdown</h4>
                        {result.competitor_analysis.competitors.map((comp, idx) => (
                          <div key={idx} className="p-4 bg-gray-800/30 rounded-xl border border-gray-700/50">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-white font-medium">{comp.name || comp.domain}</p>
                                <p className="text-xs text-gray-500">{comp.domain}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm text-gray-300">{comp.topics_covered} topics covered</p>
                                <p className="text-xs text-gray-500">{comp.content_volume} content volume</p>
                              </div>
                            </div>
                            <div className="mt-2">
                              <span className={`text-xs px-2 py-1 rounded-full ${
                                comp.relative_to_you?.includes('ahead') ? 'bg-red-500/20 text-red-400' :
                                comp.relative_to_you?.includes('behind') ? 'bg-emerald-500/20 text-emerald-400' :
                                'bg-gray-500/20 text-gray-400'
                              }`}>
                                {comp.relative_to_you}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Topic Coverage Analysis */}
          {result.topic_coverage_analysis && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="glass-effect rounded-2xl border border-white/10 overflow-hidden"
            >
              <button
                onClick={() => toggleSection('keywords')}
                className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-600/20 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-green-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Topic Coverage Analysis</h3>
                </div>
                {expandedSections.keywords ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>
              <AnimatePresence>
                {expandedSections.keywords && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-6"
                  >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Current Coverage</span>
                        <p className="text-2xl font-bold text-white">{result.topic_coverage_analysis.current_coverage}</p>
                        <p className="text-xs text-gray-500">of {result.topic_coverage_analysis.total_topics_evaluated} topics</p>
                      </div>
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Coverage %</span>
                        <p className="text-2xl font-bold text-green-400">{result.topic_coverage_analysis.coverage_percentage}%</p>
                      </div>
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <span className="text-xs text-gray-400">Gaps Identified</span>
                        <p className="text-2xl font-bold text-amber-400">{result.topic_coverage_analysis.gaps_identified}</p>
                      </div>
                      <div className="p-4 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
                        <span className="text-xs text-emerald-400">After Implementation</span>
                        <p className="text-2xl font-bold text-emerald-400">{result.topic_coverage_analysis.after_implementation?.projected_coverage_percentage}%</p>
                        <p className="text-xs text-gray-500">{result.topic_coverage_analysis.after_implementation?.projected_topics_covered} topics</p>
                      </div>
                    </div>

                    {result.topic_coverage_analysis.vs_competitors && (
                      <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                        <h4 className="text-sm font-medium text-blue-400 mb-2">vs Competitors</h4>
                        <div className="grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <span className="text-gray-400">Avg. Competitor Coverage</span>
                            <p className="text-white font-medium">{result.topic_coverage_analysis.vs_competitors.average_competitor_coverage}</p>
                          </div>
                          <div>
                            <span className="text-gray-400">Your Current Advantage</span>
                            <p className={`font-medium ${result.topic_coverage_analysis.vs_competitors.your_advantage >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {result.topic_coverage_analysis.vs_competitors.your_advantage >= 0 ? '+' : ''}{result.topic_coverage_analysis.vs_competitors.your_advantage}
                            </p>
                          </div>
                          <div>
                            <span className="text-gray-400">After Implementation</span>
                            <p className="text-emerald-400 font-medium">+{result.topic_coverage_analysis.vs_competitors.after_implementation_advantage}</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Implementation Roadmap */}
          {result.implementation_roadmap && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-effect rounded-2xl border border-white/10 overflow-hidden"
            >
              <button
                onClick={() => toggleSection('actions')}
                className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-rose-600/20 rounded-lg">
                    <Rocket className="w-5 h-5 text-rose-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Implementation Roadmap</h3>
                </div>
                {expandedSections.actions ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
              </button>
              <AnimatePresence>
                {expandedSections.actions && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-6 pb-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {/* Phase 1 */}
                      {result.implementation_roadmap.phase_1_immediate && (
                        <div className="p-4 bg-red-500/5 rounded-xl border border-red-500/20">
                          <div className="flex items-center gap-2 mb-4">
                            <div className="p-1.5 bg-red-500/20 rounded-lg">
                              <Zap className="w-4 h-4 text-red-400" />
                            </div>
                            <span className="font-semibold text-red-400">{result.implementation_roadmap.phase_1_immediate.title}</span>
                          </div>
                          <ul className="space-y-2 mb-3">
                            {result.implementation_roadmap.phase_1_immediate.actions?.map((action, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                                <CheckCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                                <span>{action.action}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-gray-500 italic">{result.implementation_roadmap.phase_1_immediate.expected_outcome}</p>
                        </div>
                      )}

                      {/* Phase 2 */}
                      {result.implementation_roadmap.phase_2_secondary && (
                        <div className="p-4 bg-amber-500/5 rounded-xl border border-amber-500/20">
                          <div className="flex items-center gap-2 mb-4">
                            <div className="p-1.5 bg-amber-500/20 rounded-lg">
                              <Clock className="w-4 h-4 text-amber-400" />
                            </div>
                            <span className="font-semibold text-amber-400">{result.implementation_roadmap.phase_2_secondary.title}</span>
                          </div>
                          <ul className="space-y-2 mb-3">
                            {result.implementation_roadmap.phase_2_secondary.actions?.map((action, idx) => (
                              <li key={idx} className="flex items-start gap-2 text-sm text-gray-300">
                                <CheckCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                                <span>{action.action}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="text-xs text-gray-500 italic">{result.implementation_roadmap.phase_2_secondary.expected_outcome}</p>
                        </div>
                      )}
                    </div>

                    {/* Quick Wins */}
                    {result.implementation_roadmap.quick_wins && result.implementation_roadmap.quick_wins.opportunities?.length > 0 && (
                      <div className="p-4 bg-emerald-500/5 rounded-xl border border-emerald-500/20 mb-4">
                        <div className="flex items-center gap-2 mb-4">
                          <div className="p-1.5 bg-emerald-500/20 rounded-lg">
                            <Sparkles className="w-4 h-4 text-emerald-400" />
                          </div>
                          <span className="font-semibold text-emerald-400">{result.implementation_roadmap.quick_wins.title}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {result.implementation_roadmap.quick_wins.opportunities?.map((win, idx) => (
                            <div key={idx} className="p-3 bg-gray-800/50 rounded-lg">
                              <p className="text-white font-medium text-sm">{win.topic}</p>
                              <p className="text-xs text-gray-400 mt-1">{win.why_quick_win}</p>
                              <span className="text-xs text-emerald-400">Gap Score: {win.gap_score}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Resource Estimate */}
                    {result.implementation_roadmap.resource_estimate && (
                      <div className="p-4 bg-gray-800/50 rounded-xl">
                        <h4 className="text-sm font-medium text-gray-400 mb-3">Resource Estimate</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div>
                            <span className="text-xs text-gray-500">Content Pieces</span>
                            <p className="text-lg font-bold text-white">{result.implementation_roadmap.resource_estimate.content_pieces_needed}</p>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">Research Hours</span>
                            <p className="text-lg font-bold text-white">{result.implementation_roadmap.resource_estimate.research_hours}</p>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">Writing Hours</span>
                            <p className="text-lg font-bold text-white">{result.implementation_roadmap.resource_estimate.writing_hours}</p>
                          </div>
                          <div>
                            <span className="text-xs text-gray-500">Total Hours</span>
                            <p className="text-lg font-bold text-violet-400">{result.implementation_roadmap.resource_estimate.total_estimated_hours}</p>
                          </div>
                        </div>
                        {result.implementation_roadmap.estimated_timeline && (
                          <p className="text-sm text-gray-400 mt-3">
                            <Clock className="w-4 h-4 inline mr-1" />
                            Estimated Timeline: {result.implementation_roadmap.estimated_timeline}
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* Performance Projections */}
          {result.performance_projections && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="glass-effect rounded-2xl p-6 border border-emerald-500/20"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-emerald-600/20 rounded-lg">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Performance Projections</h3>
                </div>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Traffic Potential</span>
                    <span className="text-emerald-400 font-medium">{result.performance_projections.traffic_potential}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Conversion Opportunities</span>
                    <span className="text-white font-medium">{result.performance_projections.conversion_opportunities}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Competitive Advantage</span>
                    <span className="text-blue-400 font-medium">{result.performance_projections.competitive_advantage}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">ROI Potential</span>
                    <span className="text-violet-400 font-medium">{result.performance_projections.roi_potential}</span>
                  </div>
                </div>
              </motion.div>

              {/* Data Quality */}
              {result.data_quality && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  className="glass-effect rounded-2xl p-6 border border-blue-500/20"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-blue-600/20 rounded-lg">
                      <Brain className="w-5 h-5 text-blue-400" />
                    </div>
                    <h3 className="text-lg font-semibold text-white">Data Quality</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Topics Analyzed</span>
                      <span className="text-white font-medium">{result.data_quality.topics_analyzed}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">SERP Results Analyzed</span>
                      <span className="text-white font-medium">{result.data_quality.serp_results_analyzed}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Sites Scraped</span>
                      <span className="text-white font-medium">{result.data_quality.sites_scraped}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-400">Data Completeness</span>
                      <span className="text-emerald-400 font-medium">{result.data_quality.data_completeness}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default SEOContentOptimizerTool;
