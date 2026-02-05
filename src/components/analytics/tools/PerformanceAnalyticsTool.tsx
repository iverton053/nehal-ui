import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Globe,
  Loader2,
  Smartphone,
  Monitor,
  Gauge,
  Zap,
  Clock,
  AlertCircle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Target,
  Search,
  MapPin,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Trophy,
  Lightbulb,
  Users,
  ExternalLink,
  Info,
  ArrowRight,
  Hash
} from 'lucide-react';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState } from '../../../hooks/useSectionState';

// Location options with country codes
const LOCATION_OPTIONS = [
  { label: 'United States', value: 'United States', code: 'us' },
  { label: 'India', value: 'India', code: 'in' },
  { label: 'United Kingdom', value: 'United Kingdom', code: 'gb' },
  { label: 'Canada', value: 'Canada', code: 'ca' },
  { label: 'Australia', value: 'Australia', code: 'au' },
  { label: 'Germany', value: 'Germany', code: 'de' },
  { label: 'France', value: 'France', code: 'fr' },
  { label: 'Singapore', value: 'Singapore', code: 'sg' },
  { label: 'UAE', value: 'United Arab Emirates', code: 'ae' },
  { label: 'Japan', value: 'Japan', code: 'jp' },
];

// Types for the new workflow output
interface CoreWebVital {
  value: number;
  status: string;
  target: number;
  unit: string;
  description: string;
}

interface PriorityFix {
  priority: string;
  metric: string;
  current: number | string;
  target: number | string;
  status: string;
  gap?: number;
  why_fix: string;
  how_to_fix: string[];
  estimated_impact: string;
  effort: string;
  timeline: string;
  confidence: string;
}

interface Competitor {
  position: number;
  domain: string;
  title: string;
  url: string;
}

interface AlternativeKeyword {
  keyword: string;
  source: string;
}

interface PerformanceResult {
  report_type: string;
  scan_id: string;
  scan_date: string;
  target_url: string;
  target_keyword: string;
  location: string;
  country_code: string;
  client_id: string | null;
  performance_scores: {
    mobile: number;
    desktop: number | null;
    mobile_desktop_gap: number | null;
    desktop_note: string | null;
    mobile_priority_note: string;
    assessment: string;
  };
  core_web_vitals: {
    lcp: CoreWebVital;
    fid: CoreWebVital;
    cls: CoreWebVital;
    fcp: CoreWebVital;
    tti: CoreWebVital;
    tbt: CoreWebVital;
    speed_index: { value: number; unit: string; description: string };
  };
  cwv_summary: {
    good_count: number;
    needs_improvement_count: number;
    poor_count: number;
    page_experience_eligible: boolean;
    verdict: string;
  };
  ranking_analysis: {
    keyword: string;
    status: string;
    your_position: {
      position: number | null;
      page: number | null;
      url?: string;
      title?: string;
      snippet?: string;
      is_ranking: boolean;
      message?: string;
    };
    competitive_landscape: {
      total_results: number;
      difficulty: string;
      difficulty_explanation: string;
      top_10_competitors: Competitor[];
    };
  };
  competitive_readiness: {
    your_mobile_score: number;
    estimated_competitive_threshold: number;
    performance_gap: number;
    readiness_percentage: number;
    status: string;
    assessment: string;
    confidence_note: string;
  };
  priority_fixes: PriorityFix[];
  alternative_keywords: {
    message: string;
    keywords: AlternativeKeyword[];
    source: string;
    note: string;
  };
  key_insights: string[];
  strategic_recommendations: {
    immediate_actions: Array<{
      action: string;
      current: number | string;
      target: number | string;
      priority: string;
    }>;
    keyword_strategy: {
      current_keyword: string;
      recommended_approach: string;
      goal?: string;
      alternatives?: string[];
      when_to_revisit?: string;
    };
    phased_roadmap: {
      phase_1: { focus: string; goal: string; tasks: string[]; timeline: string };
      phase_2: { focus: string; goal: string; target_keywords: string[]; timeline: string };
      phase_3: { focus: string; goal: string; timeline: string };
    };
  };
  api_errors: Array<{ api: string; error: string; impact: string; recommendation: string }> | null;
}

// Interface for persisted performance analytics state
interface PerformancePersistedState {
  targetUrl: string;
  location: string;
  glCode: string;
  targetKeyword: string;
  result: PerformanceResult | null;
  lastAnalyzedClientId: string | null;
  expandedFix: number | null;
  showRoadmap: boolean;
  showCompetitors: boolean;
}

const PerformanceAnalyticsTool: React.FC = () => {
  // Client data hooks
  const { clientId, clientName, website, hasClientData, hasWebsite } = useClientData();
  const { isCustomMode, setCustomMode } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<PerformancePersistedState>(
    'performance-analytics-tool',
    {
      targetUrl: '',
      location: 'India',
      glCode: 'in',
      targetKeyword: '',
      result: null,
      lastAnalyzedClientId: null,
      expandedFix: null,
      showRoadmap: false,
      showCompetitors: false,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { targetUrl, location, glCode, targetKeyword, result, lastAnalyzedClientId, expandedFix, showRoadmap, showCompetitors } = persistedState;

  // Helper functions to update persisted state
  const setTargetUrl = useCallback((val: string) => setPersistedState({ targetUrl: val }), [setPersistedState]);
  const setLocation = useCallback((val: string) => setPersistedState({ location: val }), [setPersistedState]);
  const setGlCode = useCallback((val: string) => setPersistedState({ glCode: val }), [setPersistedState]);
  const setTargetKeyword = useCallback((val: string) => setPersistedState({ targetKeyword: val }), [setPersistedState]);
  const setResult = useCallback((val: PerformanceResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setExpandedFix = useCallback((val: number | null) => setPersistedState({ expandedFix: val }), [setPersistedState]);
  const setShowRoadmap = useCallback((val: boolean) => setPersistedState({ showRoadmap: val }), [setPersistedState]);
  const setShowCompetitors = useCallback((val: boolean) => setPersistedState({ showCompetitors: val }), [setPersistedState]);

  // Local transient state (doesn't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://mustan-kalu.app.n8n.cloud/webhook/performance-intelligence';

  // Handle location change
  const handleLocationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedLocation = e.target.value;
    setLocation(selectedLocation);
    const locationOption = LOCATION_OPTIONS.find(opt => opt.value === selectedLocation);
    if (locationOption) {
      setGlCode(locationOption.code);
    }
  };

  // Pre-fill URL from client data
  useEffect(() => {
    if (hasWebsite && !isCustomMode) {
      setTargetUrl(website);
    }
  }, [hasWebsite, isCustomMode, website]);

  // Reset when client changes
  useEffect(() => {
    if (clientId) {
      setResult(null);
      if (hasWebsite) {
        setTargetUrl(website);
      }
    }
  }, [clientId]);

  const runAnalysis = async () => {
    // Validation
    if (!targetUrl.trim()) {
      setError('Please enter a website URL');
      return;
    }
    if (!targetKeyword.trim()) {
      setError('Please enter a target keyword');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    // Status updates simulation
    const statusMessages = [
      'Connecting to analysis engine...',
      'Analyzing mobile performance...',
      'Checking desktop metrics...',
      'Scanning SERP rankings...',
      'Processing Core Web Vitals...',
      'Generating insights...',
      'Finalizing report...'
    ];

    let messageIndex = 0;
    setStatusMessage(statusMessages[0]);

    const statusInterval = setInterval(() => {
      messageIndex++;
      if (messageIndex < statusMessages.length) {
        setStatusMessage(statusMessages[messageIndex]);
      }
    }, 3000);

    try {
      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          target_url: targetUrl.trim(),
          location: location,
          gl_code: glCode,
          target_keyword: targetKeyword.trim(),
        }),
      });

      clearInterval(statusInterval);

      if (!response.ok) {
        throw new Error(`Analysis failed with status ${response.status}`);
      }

      // Safe JSON parsing - handle non-JSON responses
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Performance Analytics service temporarily unavailable. Please try again later.');
      }

      // Check for async/production mode response from n8n
      if (data.message === 'Workflow was started' || data.message === 'Workflow execution finished') {
        throw new Error('The workflow is still processing. Please ensure the n8n webhook is configured to respond when the workflow finishes.');
      }

      // Handle array response from n8n
      const resultData = Array.isArray(data) ? data[0] : data;

      if (resultData.status === 'error') {
        throw new Error(resultData.message || 'Analysis failed');
      }

      setResult(resultData);
      setStatusMessage('');
    } catch (err: any) {
      console.error('Performance analysis failed:', err);
      setError(err.message || 'Failed to analyze. Please try again.');
      setStatusMessage('');
    } finally {
      clearInterval(statusInterval);
      setIsLoading(false);
    }
  };

  // Helper functions
  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-400';
    if (score >= 50) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 90) return 'bg-green-600/20 border-green-500/30';
    if (score >= 50) return 'bg-yellow-600/20 border-yellow-500/30';
    return 'bg-red-600/20 border-red-500/30';
  };

  const getStatusColor = (status: string) => {
    if (status === 'GOOD') return 'text-green-400 bg-green-600/20';
    if (status === 'NEEDS IMPROVEMENT') return 'text-yellow-400 bg-yellow-600/20';
    return 'text-red-400 bg-red-600/20';
  };

  const getPriorityColor = (priority: string) => {
    if (priority === 'CRITICAL') return 'text-red-400 bg-red-600/20 border-red-500/30';
    if (priority === 'HIGH') return 'text-orange-400 bg-orange-600/20 border-orange-500/30';
    if (priority === 'MEDIUM') return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
    return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000000) return `${(num / 1000000000).toFixed(1)}B`;
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-600/20 rounded-lg">
              <Activity className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Performance Intelligence</h3>
              <p className="text-sm text-gray-400">Analyze performance, rankings, and competitive positioning</p>
            </div>
          </div>

          {/* Client indicator */}
          {hasClientData && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-cyan-600/20 rounded-lg">
              <Users className="w-4 h-4 text-cyan-400" />
              <span className="text-sm text-cyan-300">{clientName}</span>
            </div>
          )}
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          {/* Website URL */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-300 mb-2">Website URL</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="url"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Target Keyword */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Target Keyword</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                placeholder="e.g., marketing agency"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-cyan-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Target Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <select
                value={location}
                onChange={handleLocationChange}
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-cyan-500/50 focus:outline-none transition-colors appearance-none cursor-pointer"
              >
                {LOCATION_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Analyze Button */}
        <button
          onClick={runAnalysis}
          disabled={isLoading}
          className="w-full px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Gauge className="w-5 h-5" />
              <span>Analyze Performance</span>
            </>
          )}
        </button>

        {/* Status Message */}
        {isLoading && statusMessage && (
          <div className="mt-4 p-3 bg-cyan-600/10 border border-cyan-500/20 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
              <span className="text-cyan-300 text-sm">{statusMessage}</span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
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
            {/* Key Insights - Top Summary */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-yellow-600/20 rounded-lg">
                  <Lightbulb className="w-5 h-5 text-yellow-400" />
                </div>
                <h3 className="text-lg font-semibold text-white">Key Insights</h3>
              </div>
              <div className="space-y-2">
                {result.key_insights.map((insight, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg">
                    <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-gray-300 text-sm">{insight}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Scores */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Mobile Score */}
              <div className={`glass-effect rounded-xl p-6 border ${getScoreBg(result.performance_scores.mobile)}`}>
                <div className="flex items-center gap-3 mb-4">
                  <Smartphone className="w-6 h-6 text-cyan-400" />
                  <span className="text-lg font-semibold text-white">Mobile</span>
                </div>
                <div className="text-center">
                  <div className={`text-5xl font-bold ${getScoreColor(result.performance_scores.mobile)}`}>
                    {result.performance_scores.mobile}
                  </div>
                  <div className="text-gray-400 text-sm mt-1">Performance Score</div>
                  <div className={`mt-3 inline-block px-3 py-1 rounded-full text-xs font-medium ${getScoreBg(result.performance_scores.mobile)}`}>
                    {result.performance_scores.assessment}
                  </div>
                </div>
              </div>

              {/* Desktop Score */}
              <div className={`glass-effect rounded-xl p-6 border ${getScoreBg(result.performance_scores.desktop || 0)}`}>
                <div className="flex items-center gap-3 mb-4">
                  <Monitor className="w-6 h-6 text-purple-400" />
                  <span className="text-lg font-semibold text-white">Desktop</span>
                </div>
                <div className="text-center">
                  {result.performance_scores.desktop !== null ? (
                    <>
                      <div className={`text-5xl font-bold ${getScoreColor(result.performance_scores.desktop)}`}>
                        {result.performance_scores.desktop}
                      </div>
                      <div className="text-gray-400 text-sm mt-1">Performance Score</div>
                      {result.performance_scores.mobile_desktop_gap !== null && (
                        <div className={`mt-3 flex items-center justify-center gap-1 text-sm ${
                          result.performance_scores.mobile_desktop_gap > 0 ? 'text-red-400' : 'text-green-400'
                        }`}>
                          {result.performance_scores.mobile_desktop_gap > 0 ? (
                            <TrendingDown className="w-4 h-4" />
                          ) : (
                            <TrendingUp className="w-4 h-4" />
                          )}
                          <span>{Math.abs(result.performance_scores.mobile_desktop_gap)} point gap</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-gray-500">Not available</div>
                  )}
                </div>
              </div>

              {/* Ranking Status */}
              <div className={`glass-effect rounded-xl p-6 border ${
                result.ranking_analysis.your_position.is_ranking
                  ? 'bg-green-600/10 border-green-500/30'
                  : 'bg-orange-600/10 border-orange-500/30'
              }`}>
                <div className="flex items-center gap-3 mb-4">
                  <Target className="w-6 h-6 text-green-400" />
                  <span className="text-lg font-semibold text-white">Ranking</span>
                </div>
                <div className="text-center">
                  {result.ranking_analysis.your_position.is_ranking ? (
                    <>
                      <div className="text-5xl font-bold text-green-400">
                        #{result.ranking_analysis.your_position.position}
                      </div>
                      <div className="text-gray-400 text-sm mt-1">
                        Page {result.ranking_analysis.your_position.page}
                      </div>
                      <div className="mt-3 inline-block px-3 py-1 rounded-full text-xs font-medium bg-green-600/20 text-green-400">
                        Ranking for "{result.ranking_analysis.keyword}"
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-2xl font-bold text-orange-400">Not Ranking</div>
                      <div className="text-gray-400 text-sm mt-2">
                        Not in top 100 for<br />"{result.ranking_analysis.keyword}"
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Core Web Vitals */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-600/20 rounded-lg">
                    <Zap className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Core Web Vitals</h3>
                    <p className="text-sm text-gray-400">{result.cwv_summary.verdict}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="px-2 py-1 rounded text-xs bg-green-600/20 text-green-400">
                    {result.cwv_summary.good_count} Good
                  </span>
                  <span className="px-2 py-1 rounded text-xs bg-yellow-600/20 text-yellow-400">
                    {result.cwv_summary.needs_improvement_count} Needs Work
                  </span>
                  <span className="px-2 py-1 rounded text-xs bg-red-600/20 text-red-400">
                    {result.cwv_summary.poor_count} Poor
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {Object.entries(result.core_web_vitals).map(([key, vital]) => {
                  if (key === 'speed_index') return null;
                  const cwv = vital as CoreWebVital;
                  return (
                    <div key={key} className="p-4 bg-gray-800/50 rounded-lg">
                      <div className="text-xs text-gray-500 uppercase mb-1">{key.toUpperCase()}</div>
                      <div className={`text-2xl font-bold ${getStatusColor(cwv.status).split(' ')[0]}`}>
                        {cwv.value}{cwv.unit}
                      </div>
                      <div className={`text-xs mt-1 px-2 py-0.5 rounded inline-block ${getStatusColor(cwv.status)}`}>
                        {cwv.status}
                      </div>
                      <div className="text-xs text-gray-500 mt-2">Target: {cwv.target}{cwv.unit}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Competitive Readiness */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-600/20 rounded-lg">
                  <Trophy className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Competitive Readiness</h3>
                  <p className="text-sm text-gray-400">
                    Keyword difficulty: <span className="text-white font-medium">{result.ranking_analysis.competitive_landscape.difficulty}</span>
                    <span className="text-gray-500"> ({formatNumber(result.ranking_analysis.competitive_landscape.total_results)} results)</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-gray-800/30 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Your Score</div>
                  <div className={`text-3xl font-bold ${getScoreColor(result.competitive_readiness.your_mobile_score)}`}>
                    {result.competitive_readiness.your_mobile_score}
                  </div>
                </div>
                <div className="p-4 bg-gray-800/30 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Competitive Threshold</div>
                  <div className="text-3xl font-bold text-blue-400">
                    {result.competitive_readiness.estimated_competitive_threshold}
                  </div>
                </div>
                <div className="p-4 bg-gray-800/30 rounded-lg text-center">
                  <div className="text-sm text-gray-400 mb-1">Status</div>
                  <div className={`text-xl font-bold ${
                    result.competitive_readiness.status === 'READY' ? 'text-green-400' :
                    result.competitive_readiness.status === 'ALMOST READY' ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {result.competitive_readiness.status}
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {result.competitive_readiness.readiness_percentage}% ready
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-gray-800/30 rounded-lg">
                <p className="text-sm text-gray-300">{result.competitive_readiness.assessment}</p>
              </div>
            </div>

            {/* Priority Fixes */}
            {result.priority_fixes.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-red-600/20 rounded-lg">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">Priority Fixes</h3>
                </div>

                <div className="space-y-3">
                  {result.priority_fixes.map((fix, index) => (
                    <div key={index} className={`border rounded-lg overflow-hidden ${getPriorityColor(fix.priority)}`}>
                      <button
                        onClick={() => setExpandedFix(expandedFix === index ? null : index)}
                        className="w-full p-4 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(fix.priority)}`}>
                            {fix.priority}
                          </span>
                          <span className="text-white font-medium">{fix.metric}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-gray-400 text-sm hidden md:block">
                            {typeof fix.current === 'number' ? fix.current : fix.current} → {typeof fix.target === 'number' ? fix.target : fix.target}
                          </span>
                          {expandedFix === index ? (
                            <ChevronUp className="w-5 h-5 text-gray-400" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence>
                        {expandedFix === index && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="border-t border-gray-700/50"
                          >
                            <div className="p-4 space-y-4">
                              <div>
                                <h5 className="text-sm font-medium text-white mb-2">Why Fix This?</h5>
                                <p className="text-sm text-gray-400">{fix.why_fix}</p>
                              </div>

                              <div>
                                <h5 className="text-sm font-medium text-white mb-2">How to Fix</h5>
                                <ul className="space-y-1">
                                  {fix.how_to_fix.map((step, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                                      <ArrowRight className="w-3 h-3 mt-1 text-cyan-400 flex-shrink-0" />
                                      {step}
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="flex flex-wrap gap-4 pt-2">
                                <div className="text-xs">
                                  <span className="text-gray-500">Impact:</span>{' '}
                                  <span className="text-green-400">{fix.estimated_impact}</span>
                                </div>
                                <div className="text-xs">
                                  <span className="text-gray-500">Effort:</span>{' '}
                                  <span className="text-yellow-400">{fix.effort}</span>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Alternative Keywords */}
            {result.alternative_keywords.keywords.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-indigo-600/20 rounded-lg">
                    <Hash className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Alternative Keywords</h3>
                    <p className="text-sm text-gray-400">{result.alternative_keywords.message}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {result.alternative_keywords.keywords.map((kw, index) => (
                    <span
                      key={index}
                      className="px-3 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-sm text-gray-300 hover:bg-gray-700/50 transition-colors cursor-default"
                    >
                      {kw.keyword}
                    </span>
                  ))}
                </div>

                <p className="text-xs text-gray-500 mt-3 flex items-center gap-1">
                  <Info className="w-3 h-3" />
                  {result.alternative_keywords.note}
                </p>
              </div>
            )}

            {/* Top Competitors - Collapsible */}
            {result.ranking_analysis.competitive_landscape.top_10_competitors.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <button
                  onClick={() => setShowCompetitors(!showCompetitors)}
                  className="w-full flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-600/20 rounded-lg">
                      <Users className="w-5 h-5 text-orange-400" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">Top Competitors</h3>
                      <p className="text-sm text-gray-400">Top ranking domains for "{result.ranking_analysis.keyword}"</p>
                    </div>
                  </div>
                  {showCompetitors ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>

                <AnimatePresence>
                  {showCompetitors && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-4 space-y-2 overflow-hidden"
                    >
                      {result.ranking_analysis.competitive_landscape.top_10_competitors.slice(0, 8).map((competitor) => (
                        <div
                          key={competitor.position}
                          className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <span className="w-8 h-8 flex items-center justify-center bg-gray-700 rounded-full text-sm font-medium text-gray-300">
                              {competitor.position}
                            </span>
                            <div>
                              <div className="text-white font-medium text-sm">{competitor.domain}</div>
                              <div className="text-gray-500 text-xs truncate max-w-[300px]">{competitor.title}</div>
                            </div>
                          </div>
                          <a
                            href={competitor.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-gray-400 hover:text-cyan-400 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Strategic Roadmap - Collapsible */}
            <div className="glass-effect rounded-xl p-6">
              <button
                onClick={() => setShowRoadmap(!showRoadmap)}
                className="w-full flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-600/20 rounded-lg">
                    <BarChart3 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-left">
                    <h3 className="text-lg font-semibold text-white">Strategic Roadmap</h3>
                    <p className="text-sm text-gray-400">{result.strategic_recommendations.keyword_strategy.recommended_approach}</p>
                  </div>
                </div>
                {showRoadmap ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>

              <AnimatePresence>
                {showRoadmap && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 space-y-4 overflow-hidden"
                  >
                    {/* Phase 1 */}
                    <div className="p-4 bg-gray-800/30 rounded-lg border-l-4 border-cyan-500">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-cyan-600/20 text-cyan-400 text-xs rounded">Phase 1</span>
                        <span className="text-white font-medium">{result.strategic_recommendations.phased_roadmap.phase_1.focus}</span>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">{result.strategic_recommendations.phased_roadmap.phase_1.goal}</p>
                      <div className="flex flex-wrap gap-2">
                        {result.strategic_recommendations.phased_roadmap.phase_1.tasks.map((task, i) => (
                          <span key={i} className="text-xs px-2 py-1 bg-gray-700/50 text-gray-300 rounded">
                            {task}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Phase 2 */}
                    <div className="p-4 bg-gray-800/30 rounded-lg border-l-4 border-purple-500">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-purple-600/20 text-purple-400 text-xs rounded">Phase 2</span>
                        <span className="text-white font-medium">{result.strategic_recommendations.phased_roadmap.phase_2.focus}</span>
                      </div>
                      <p className="text-sm text-gray-400 mb-2">{result.strategic_recommendations.phased_roadmap.phase_2.goal}</p>
                      <div className="flex flex-wrap gap-2">
                        {result.strategic_recommendations.phased_roadmap.phase_2.target_keywords.slice(0, 5).map((kw, i) => (
                          <span key={i} className="text-xs px-2 py-1 bg-gray-700/50 text-gray-300 rounded">
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Phase 3 */}
                    <div className="p-4 bg-gray-800/30 rounded-lg border-l-4 border-emerald-500">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-emerald-600/20 text-emerald-400 text-xs rounded">Phase 3</span>
                        <span className="text-white font-medium">{result.strategic_recommendations.phased_roadmap.phase_3.focus}</span>
                      </div>
                      <p className="text-sm text-gray-400">{result.strategic_recommendations.phased_roadmap.phase_3.goal}</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Scan Info */}
            <div className="text-center text-xs text-gray-500">
              <p>Scan ID: {result.scan_id} | Analyzed: {new Date(result.scan_date).toLocaleString()}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PerformanceAnalyticsTool;
