import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  Globe,
  Loader2,
  Target,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Shield,
  Link,
  Code,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  BarChart3,
  Users,
  Pencil,
  Zap,
  Award,
  Search,
  Hash,
  Crosshair,
  Info
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { usePersistedState } from '../../../hooks/useSectionState';

// New interface matching n8n workflow v3 response
interface CompetitorResult {
  competitive_intelligence_report: {
    metadata: {
      analysis_date: string;
      your_domain: string;
      competitor_domain: string;
      keywords_analyzed: number;
      keywords_provided: string[];
      location: string;
      report_version: string;
      data_quality: string;
    };
    executive_summary: {
      competitive_position: string;
      threat_level: 'high' | 'medium' | 'low';
      competitive_score: {
        your_score: number;
        competitor_score: number;
        gap: number;
      };
      critical_alerts: number;
      total_alerts: number;
    };
    market_landscape: {
      top_competitors: Array<{
        domain: string;
        keyword_intersections: number;
        avg_position: string;
        threat_level: 'high' | 'medium' | 'low';
      }>;
      total_found: number;
      market_difficulty: string;
    };
    serp_analysis: {
      your_serp_presence: string;
      competitor_serp_presence: string;
      serp_advantage: string;
      keyword_opportunities: Array<{
        keyword: string;
        your_position: number;
        competitor_position: number;
        priority: 'high' | 'medium' | 'low';
      }>;
    };
    authority_metrics: {
      your_domain: {
        page_rank: number;
        estimated_backlinks: number;
        quality_score: number;
        confidence: string;
        avg_serp_position: string;
      };
      competitor_domain: {
        page_rank: number;
        estimated_backlinks: number;
        quality_score: number;
        confidence: string;
        avg_serp_position: string;
      };
      gap_analysis: {
        backlink_gap: number;
        authority_gap: number;
        quality_gap: number;
      };
    };
    technology_intelligence: {
      your_tech_count: number;
      competitor_tech_count: number;
      tech_gaps: string[];
      common_technologies: string[];
    };
    competitive_alerts: Array<{
      severity: 'high' | 'medium' | 'low' | 'critical';
      type: string;
      message: string;
      recommendation: string;
    }>;
    action_plan: {
      immediate: string[];
      short_term: string[];
    };
    data_sources: {
      serp_results: string;
      pagerank: string;
      builtwith_you: string;
      builtwith_competitor: string;
    };
  };
}

// Location options
const LOCATION_OPTIONS = [
  { label: 'India', value: 'india' },
  { label: 'United States', value: 'united states' },
  { label: 'United Kingdom', value: 'united kingdom' },
  { label: 'Canada', value: 'canada' },
  { label: 'Australia', value: 'australia' },
  { label: 'Germany', value: 'germany' },
  { label: 'France', value: 'france' },
  { label: 'Singapore', value: 'singapore' },
  { label: 'UAE', value: 'uae' },
  { label: 'Japan', value: 'japan' },
];

// Interface for persisted competitor analysis state
interface CompetitorPersistedState {
  yourDomain: string;
  competitorDomain: string;
  keywords: string;
  location: string;
  result: CompetitorResult | null;
  lastAnalyzedClientId: string | null;
  expandedCompetitor: string | null;
  showKeywordOpportunities: boolean;
}

const CompetitorMonitoringTool: React.FC = () => {
  // Client data for auto-loading
  const { clientId, clientName, website, competitors, targetKeywords, location: clientLocation, hasClientData, hasWebsite, hasCompetitors, hasKeywords } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<CompetitorPersistedState>(
    'competitor-monitoring-tool',
    {
      yourDomain: '',
      competitorDomain: '',
      keywords: '',
      location: 'india',
      result: null,
      lastAnalyzedClientId: null,
      expandedCompetitor: null,
      showKeywordOpportunities: false,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { yourDomain, competitorDomain, keywords, location, result, lastAnalyzedClientId, expandedCompetitor, showKeywordOpportunities } = persistedState;

  // Helper functions to update persisted state
  const setYourDomain = useCallback((val: string) => setPersistedState({ yourDomain: val }), [setPersistedState]);
  const setCompetitorDomain = useCallback((val: string) => setPersistedState({ competitorDomain: val }), [setPersistedState]);
  const setKeywords = useCallback((val: string) => setPersistedState({ keywords: val }), [setPersistedState]);
  const setLocation = useCallback((val: string) => setPersistedState({ location: val }), [setPersistedState]);
  const setResult = useCallback((val: CompetitorResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setExpandedCompetitor = useCallback((val: string | null) => setPersistedState({ expandedCompetitor: val }), [setPersistedState]);
  const setShowKeywordOpportunities = useCallback((val: boolean) => setPersistedState({ showKeywordOpportunities: val }), [setPersistedState]);

  // Local transient state (doesn't need persistence)
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState<string | null>(null);

  const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || 'https://mustan-kalu.app.n8n.cloud/webhook/competitor-monitoring-v3';

  // Extract domain from URL helper
  const extractDomain = (url: string): string => {
    try {
      let domain = url.trim().toLowerCase();
      domain = domain.replace(/^(https?:\/\/)?(www\.)?/, '');
      domain = domain.split('/')[0];
      return domain;
    } catch {
      return url;
    }
  };

  // Auto-load analysis with client data
  useEffect(() => {
    if (hasWebsite && hasCompetitors && hasKeywords && !hasAutoLoaded && !isCustomMode) {
      setYourDomain(extractDomain(website));
      setCompetitorDomain(extractDomain(competitors[0] || ''));
      setKeywords(targetKeywords.join(', '));
      if (clientLocation) setLocation(clientLocation.toLowerCase());
      runAnalysisWithData(
        extractDomain(website),
        extractDomain(competitors[0] || ''),
        targetKeywords,
        clientLocation?.toLowerCase() || 'india'
      );
      markAsLoaded();
    }
  }, [hasWebsite, hasCompetitors, hasKeywords, hasAutoLoaded, isCustomMode, website, competitors, targetKeywords, clientLocation]);

  // Handle client switching - only reset if switching to a different client
  useEffect(() => {
    if (clientId) {
      // Only reset if switching to a different client AND not in custom mode
      if (lastAnalyzedClientId && lastAnalyzedClientId !== clientId && !isCustomMode) {
        setResult(null);
        setError(null);
        setExpandedCompetitor(null);
        setShowKeywordOpportunities(false);
      }
      // Always update form fields with current client data
      if (website) setYourDomain(extractDomain(website));
      if (competitors.length > 0) setCompetitorDomain(extractDomain(competitors[0]));
      if (targetKeywords.length > 0) setKeywords(targetKeywords.join(', '));
      if (clientLocation) setLocation(clientLocation.toLowerCase());
    }
  }, [clientId]);

  // Helper function for auto-load with specific data
  const runAnalysisWithData = async (yourDom: string, compDom: string, keywordsArr: string[], loc: string) => {
    if (!yourDom || !compDom || keywordsArr.length === 0) return;

    setIsLoading(true);
    setError(null);
    setResult(null);

    // Status updates simulation
    const statusMessages = [
      'Connecting to competitive intelligence engine...',
      'Analyzing SERP rankings for keywords...',
      'Fetching authority metrics...',
      'Scanning technology stacks...',
      'Identifying market competitors...',
      'Processing competitive alerts...',
      'Generating strategic insights...',
      'Finalizing intelligence report...'
    ];

    let messageIndex = 0;
    setStatusMessage(statusMessages[0]);

    const statusInterval = setInterval(() => {
      messageIndex++;
      if (messageIndex < statusMessages.length) {
        setStatusMessage(statusMessages[messageIndex]);
      }
    }, 2500);

    try {
      // Helper to ensure URL has protocol
      const ensureUrl = (domain: string) => {
        if (domain.startsWith('http://') || domain.startsWith('https://')) return domain;
        return `https://${domain}`;
      };

      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          main_url: ensureUrl(yourDom),
          competitor_url: ensureUrl(compDom),
          target_keywords: keywordsArr,
          location: loc,
        }),
      });

      clearInterval(statusInterval);

      if (!response.ok) throw new Error(`Analysis failed with status ${response.status}`);

      // Safe JSON parsing - handle non-JSON responses
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Competitor Monitoring service temporarily unavailable. Please try again later.');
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
      console.error('Competitor monitoring failed:', err);
      setError(err.message || 'Failed to analyze competitors. Please try again.');
      setStatusMessage('');
    } finally {
      clearInterval(statusInterval);
      setIsLoading(false);
    }
  };

  const runAnalysis = async () => {
    // Parse keywords from comma-separated string
    const keywordsArray = keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    if (!yourDomain || !competitorDomain) {
      setError('Please fill in your domain and competitor domain');
      return;
    }

    if (keywordsArray.length < 3 || keywordsArray.length > 5) {
      setError('Please provide exactly 3-5 target keywords for accurate competitive analysis');
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    // Status updates simulation
    const statusMessages = [
      'Connecting to competitive intelligence engine...',
      'Analyzing SERP rankings for keywords...',
      'Fetching authority metrics...',
      'Scanning technology stacks...',
      'Identifying market competitors...',
      'Processing competitive alerts...',
      'Generating strategic insights...',
      'Finalizing intelligence report...'
    ];

    let messageIndex = 0;
    setStatusMessage(statusMessages[0]);

    const statusInterval = setInterval(() => {
      messageIndex++;
      if (messageIndex < statusMessages.length) {
        setStatusMessage(statusMessages[messageIndex]);
      }
    }, 2500);

    try {
      // Helper to ensure URL has protocol
      const ensureUrl = (domain: string) => {
        if (domain.startsWith('http://') || domain.startsWith('https://')) return domain;
        return `https://${domain}`;
      };

      const response = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          main_url: ensureUrl(yourDomain),
          competitor_url: ensureUrl(competitorDomain),
          target_keywords: keywordsArray,
          location: location,
        }),
      });

      clearInterval(statusInterval);

      if (!response.ok) throw new Error(`Analysis failed with status ${response.status}`);

      // Safe JSON parsing - handle non-JSON responses
      const text2 = await response.text();
      let data;
      try {
        data = JSON.parse(text2);
      } catch (parseError) {
        console.error('Invalid JSON response:', text2.substring(0, 200));
        throw new Error('Competitor Monitoring service temporarily unavailable. Please try again later.');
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
      console.error('Competitor monitoring failed:', err);
      setError(err.message || 'Failed to analyze competitors. Please try again.');
      setStatusMessage('');
    } finally {
      clearInterval(statusInterval);
      setIsLoading(false);
    }
  };

  const getThreatColor = (level: string) => {
    switch (level) {
      case 'high': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'critical': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'low': return 'text-green-400 bg-green-600/20 border-green-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
      case 'high':
        return <AlertTriangle className="w-4 h-4" />;
      case 'medium':
        return <Info className="w-4 h-4" />;
      default:
        return <Info className="w-4 h-4" />;
    }
  };

  const getPositionColor = (position: string) => {
    switch (position) {
      case 'Leading': return 'text-green-400 bg-green-600/20';
      case 'Competitive': return 'text-blue-400 bg-blue-600/20';
      case 'Behind': return 'text-yellow-400 bg-yellow-600/20';
      case 'Significantly Behind': return 'text-red-400 bg-red-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'high': return 'text-red-400';
      case 'medium': return 'text-yellow-400';
      case 'low': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  // Get report data
  const report = result?.competitive_intelligence_report;

  // Threat distribution for pie chart
  const threatDistribution = report ? (() => {
    const counts = { high: 0, medium: 0, low: 0 };
    report.market_landscape.top_competitors.forEach(comp => {
      if (comp.threat_level === 'high') counts.high++;
      else if (comp.threat_level === 'medium') counts.medium++;
      else counts.low++;
    });
    return [
      { name: 'High Threat', value: counts.high, color: '#EF4444' },
      { name: 'Medium Threat', value: counts.medium, color: '#F59E0B' },
      { name: 'Low Threat', value: counts.low, color: '#10B981' }
    ];
  })() : [];

  // Score comparison data for bar chart
  const scoreComparison = report ? [
    { name: 'Your Score', score: report.executive_summary.competitive_score.your_score, fill: '#3B82F6' },
    { name: 'Competitor', score: report.executive_summary.competitive_score.competitor_score, fill: '#EF4444' }
  ] : [];

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-red-600/20 border border-red-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-red-400" />
            <span className="text-red-300">
              Monitoring <span className="font-semibold text-white">{clientName}</span>'s competitors
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => runAnalysisWithData(
                extractDomain(website),
                extractDomain(competitors[0] || ''),
                targetKeywords,
                clientLocation?.toLowerCase() || 'india'
              )}
              disabled={isLoading || !hasWebsite || !hasCompetitors || !hasKeywords}
              className="p-2 bg-red-600/30 hover:bg-red-600/40 rounded-lg text-red-400 transition-colors disabled:opacity-50"
              title="Refresh Analysis"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setCustomMode(true)}
              className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700/70 rounded-lg text-gray-300 text-sm flex items-center gap-1.5 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Custom Analysis
            </button>
          </div>
        </motion.div>
      )}

      {/* Custom Mode Banner */}
      {isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-orange-600/20 border border-orange-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-orange-400" />
            <span className="text-orange-300">Custom Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-orange-600/30 hover:bg-orange-600/40 rounded-lg text-orange-300 text-sm flex items-center gap-1.5 transition-colors"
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
          <div className="p-2 bg-red-600/20 rounded-lg">
            <Eye className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Competitive Intelligence</h3>
            <p className="text-sm text-gray-400">Analyze your competition with comprehensive SERP, authority, and technology insights</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div className="relative">
            <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              value={yourDomain}
              onChange={(e) => setYourDomain(e.target.value)}
              placeholder="Your domain (e.g., example.com)"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500/50 focus:outline-none transition-colors"
            />
          </div>

          <div className="relative">
            <Target className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              value={competitorDomain}
              onChange={(e) => setCompetitorDomain(e.target.value)}
              placeholder="Competitor domain (e.g., competitor.com)"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500/50 focus:outline-none transition-colors"
            />
          </div>

          <div className="relative md:col-span-2">
            <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="Target keywords (comma-separated, e.g., seo services, digital marketing)"
              className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-red-500/50 focus:outline-none transition-colors"
            />
            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">
              {keywords.split(',').filter(k => k.trim()).length} keywords
            </span>
          </div>

          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-red-500/50 focus:outline-none transition-colors"
          >
            {LOCATION_OPTIONS.map(loc => (
              <option key={loc.value} value={loc.value}>{loc.label}</option>
            ))}
          </select>
        </div>

        <button
          onClick={runAnalysis}
          disabled={isLoading}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-red-600 to-orange-600 hover:from-red-700 hover:to-orange-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>{statusMessage || 'Analyzing...'}</span>
            </>
          ) : (
            <>
              <Eye className="w-5 h-5" />
              <span>Run Competitive Analysis</span>
            </>
          )}
        </button>

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <AnimatePresence>
        {report && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Report Header */}
            <div className="glass-effect rounded-xl p-4 border border-gray-700/50">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-600/20 rounded-lg">
                    <Award className="w-5 h-5 text-purple-400" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-400">Competitive Intelligence Report v{report.metadata.report_version}</div>
                    <div className="text-white font-medium">
                      {report.metadata.your_domain} vs {report.metadata.competitor_domain}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-400">
                    {report.metadata.keywords_analyzed} keywords analyzed
                  </span>
                  <span className={`px-2 py-1 rounded-lg ${report.metadata.data_quality === 'Complete' ? 'bg-green-600/20 text-green-400' : 'bg-yellow-600/20 text-yellow-400'}`}>
                    {report.metadata.data_quality}
                  </span>
                </div>
              </div>
            </div>

            {/* Executive Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="glass-effect rounded-xl p-4 text-center">
                <div className={`text-2xl font-bold mb-1 ${getPositionColor(report.executive_summary.competitive_position)}`}>
                  {report.executive_summary.competitive_position}
                </div>
                <div className="text-xs text-gray-400">Position</div>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-blue-400 mb-1">{report.executive_summary.competitive_score.your_score}</div>
                <div className="text-xs text-gray-400">Your Score</div>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-red-400 mb-1">{report.executive_summary.competitive_score.competitor_score}</div>
                <div className="text-xs text-gray-400">Competitor Score</div>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <div className={`text-2xl font-bold mb-1 ${report.executive_summary.competitive_score.gap >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {report.executive_summary.competitive_score.gap >= 0 ? '+' : ''}{report.executive_summary.competitive_score.gap}
                </div>
                <div className="text-xs text-gray-400">Score Gap</div>
              </div>
              <div className="glass-effect rounded-xl p-4 text-center">
                <div className={`text-2xl font-bold mb-1 ${getThreatColor(report.executive_summary.threat_level)}`}>
                  {report.executive_summary.threat_level.toUpperCase()}
                </div>
                <div className="text-xs text-gray-400">Threat Level</div>
              </div>
            </div>

            {/* Competitive Alerts */}
            {report.competitive_alerts.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-400" />
                  Competitive Alerts
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-yellow-600/20 text-yellow-400">
                    {report.executive_summary.total_alerts}
                  </span>
                </h4>
                <div className="space-y-3">
                  {report.competitive_alerts.map((alert, index) => (
                    <div
                      key={index}
                      className={`p-4 rounded-lg border ${getThreatColor(alert.severity)}`}
                    >
                      <div className="flex items-start gap-3">
                        {getSeverityIcon(alert.severity)}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-white">{alert.message}</span>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${getThreatColor(alert.severity)}`}>
                              {alert.severity}
                            </span>
                          </div>
                          <p className="text-sm text-gray-400">{alert.recommendation}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SERP Analysis & Authority Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* SERP Presence */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Search className="w-5 h-5 text-blue-400" />
                  SERP Analysis
                </h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-600/10 border border-blue-500/20 rounded-lg text-center">
                      <div className="text-2xl font-bold text-blue-400">{report.serp_analysis.your_serp_presence}</div>
                      <div className="text-xs text-gray-400">Your SERP Presence</div>
                    </div>
                    <div className="p-4 bg-red-600/10 border border-red-500/20 rounded-lg text-center">
                      <div className="text-2xl font-bold text-red-400">{report.serp_analysis.competitor_serp_presence}</div>
                      <div className="text-xs text-gray-400">Competitor Presence</div>
                    </div>
                  </div>
                  <div className="p-3 bg-gray-800/50 rounded-lg flex items-center justify-between">
                    <span className="text-gray-400">SERP Advantage</span>
                    <span className={`font-medium ${report.serp_analysis.serp_advantage === 'You' ? 'text-green-400' : report.serp_analysis.serp_advantage === 'Competitor' ? 'text-red-400' : 'text-yellow-400'}`}>
                      {report.serp_analysis.serp_advantage}
                    </span>
                  </div>
                </div>
              </div>

              {/* Authority Metrics Comparison */}
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Link className="w-5 h-5 text-purple-400" />
                  Authority Metrics
                </h4>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-gray-400">Your Domain</span>
                      <span className="text-sm text-gray-500">Avg Position: {report.authority_metrics.your_domain.avg_serp_position}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-xl font-bold text-purple-400">{report.authority_metrics.your_domain.page_rank}</div>
                        <div className="text-xs text-gray-500">Page Rank</div>
                      </div>
                      <div>
                        <div className="text-xl font-bold text-blue-400">{report.authority_metrics.your_domain.estimated_backlinks.toLocaleString()}</div>
                        <div className="text-xs text-gray-500">Backlinks</div>
                      </div>
                      <div>
                        <div className="text-xl font-bold text-green-400">{report.authority_metrics.your_domain.quality_score}</div>
                        <div className="text-xs text-gray-500">Quality Score</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-red-900/20 border border-red-500/20 rounded-lg">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-gray-400">Competitor</span>
                      <span className="text-sm text-gray-500">Avg Position: {report.authority_metrics.competitor_domain.avg_serp_position}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-xl font-bold text-purple-400">{report.authority_metrics.competitor_domain.page_rank}</div>
                        <div className="text-xs text-gray-500">Page Rank</div>
                      </div>
                      <div>
                        <div className="text-xl font-bold text-blue-400">{report.authority_metrics.competitor_domain.estimated_backlinks.toLocaleString()}</div>
                        <div className="text-xs text-gray-500">Backlinks</div>
                      </div>
                      <div>
                        <div className="text-xl font-bold text-green-400">{report.authority_metrics.competitor_domain.quality_score}</div>
                        <div className="text-xs text-gray-500">Quality Score</div>
                      </div>
                    </div>
                  </div>

                  {/* Gap Analysis */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className={`p-2 rounded-lg ${report.authority_metrics.gap_analysis.backlink_gap > 0 ? 'bg-red-600/10 text-red-400' : 'bg-green-600/10 text-green-400'}`}>
                      <div className="text-sm font-bold">{report.authority_metrics.gap_analysis.backlink_gap > 0 ? '-' : '+'}{Math.abs(report.authority_metrics.gap_analysis.backlink_gap)}</div>
                      <div className="text-xs opacity-70">Backlink Gap</div>
                    </div>
                    <div className={`p-2 rounded-lg ${report.authority_metrics.gap_analysis.authority_gap > 0 ? 'bg-red-600/10 text-red-400' : report.authority_metrics.gap_analysis.authority_gap < 0 ? 'bg-green-600/10 text-green-400' : 'bg-gray-600/10 text-gray-400'}`}>
                      <div className="text-sm font-bold">{report.authority_metrics.gap_analysis.authority_gap}</div>
                      <div className="text-xs opacity-70">Authority Gap</div>
                    </div>
                    <div className={`p-2 rounded-lg ${report.authority_metrics.gap_analysis.quality_gap > 0 ? 'bg-red-600/10 text-red-400' : report.authority_metrics.gap_analysis.quality_gap < 0 ? 'bg-green-600/10 text-green-400' : 'bg-gray-600/10 text-gray-400'}`}>
                      <div className="text-sm font-bold">{report.authority_metrics.gap_analysis.quality_gap}</div>
                      <div className="text-xs opacity-70">Quality Gap</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Keyword Opportunities */}
            {report.serp_analysis.keyword_opportunities.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setShowKeywordOpportunities(!showKeywordOpportunities)}
                >
                  <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Crosshair className="w-5 h-5 text-orange-400" />
                    Keyword Opportunities
                    <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-orange-600/20 text-orange-400">
                      {report.serp_analysis.keyword_opportunities.length}
                    </span>
                  </h4>
                  {showKeywordOpportunities ?
                    <ChevronUp className="w-5 h-5 text-gray-400" /> :
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  }
                </div>
                <AnimatePresence>
                  {showKeywordOpportunities && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="mt-4 space-y-3 overflow-hidden"
                    >
                      {report.serp_analysis.keyword_opportunities.map((opp, index) => (
                        <div key={index} className="p-4 bg-gray-800/50 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-white font-medium">{opp.keyword}</span>
                            <span className={`px-2 py-0.5 text-xs rounded-full border ${getThreatColor(opp.priority)}`}>
                              {opp.priority} priority
                            </span>
                          </div>
                          <div className="flex items-center gap-6 text-sm">
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">You:</span>
                              <span className={`font-medium ${opp.your_position <= 3 ? 'text-green-400' : opp.your_position <= 10 ? 'text-yellow-400' : 'text-red-400'}`}>
                                #{opp.your_position}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-gray-400">Competitor:</span>
                              <span className="text-red-400 font-medium">#{opp.competitor_position}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {opp.your_position > opp.competitor_position ? (
                                <>
                                  <TrendingDown className="w-4 h-4 text-red-400" />
                                  <span className="text-red-400">{opp.your_position - opp.competitor_position} positions behind</span>
                                </>
                              ) : (
                                <>
                                  <TrendingUp className="w-4 h-4 text-green-400" />
                                  <span className="text-green-400">{opp.competitor_position - opp.your_position} positions ahead</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Market Landscape - Top Competitors */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                Market Landscape
                <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${getDifficultyColor(report.market_landscape.market_difficulty)} bg-opacity-20`}>
                  {report.market_landscape.market_difficulty} difficulty
                </span>
              </h4>
              <p className="text-sm text-gray-400 mb-4">{report.market_landscape.total_found} competitors found in your market</p>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Threat Distribution Pie Chart */}
                <div className="p-4 bg-gray-800/30 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-300 mb-3">Threat Distribution</h5>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={threatDistribution}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={60}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {threatDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-4 mt-2">
                    {threatDistribution.map((item) => (
                      <div key={item.name} className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                        <span className="text-xs text-gray-400">{item.name} ({item.value})</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Score Comparison */}
                <div className="p-4 bg-gray-800/30 rounded-lg">
                  <h5 className="text-sm font-medium text-gray-300 mb-3">Score Comparison</h5>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={scoreComparison} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                        <XAxis type="number" domain={[0, 100]} stroke="#9CA3AF" />
                        <YAxis dataKey="name" type="category" stroke="#9CA3AF" width={80} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#1F2937',
                            border: '1px solid #374151',
                            borderRadius: '8px'
                          }}
                        />
                        <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                          {scoreComparison.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Top Competitors List */}
              <div className="mt-4 space-y-2">
                {report.market_landscape.top_competitors.slice(0, 5).map((comp, index) => (
                  <div
                    key={comp.domain}
                    className="p-3 bg-gray-800/50 rounded-lg flex items-center justify-between hover:bg-gray-800/70 transition-colors cursor-pointer"
                    onClick={() => setExpandedCompetitor(expandedCompetitor === comp.domain ? null : comp.domain)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-bold text-gray-400">
                        {index + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-white font-medium">{comp.domain}</span>
                          <span className={`px-2 py-0.5 text-xs rounded-full border ${getThreatColor(comp.threat_level)}`}>
                            {comp.threat_level}
                          </span>
                        </div>
                        <div className="text-xs text-gray-400">
                          {comp.keyword_intersections} keyword overlaps • Avg position: {comp.avg_position}
                        </div>
                      </div>
                    </div>
                    <a
                      href={`https://${comp.domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 text-gray-400 hover:text-cyan-400 transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* Technology Intelligence */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Code className="w-5 h-5 text-cyan-400" />
                Technology Intelligence
              </h4>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-4 bg-blue-600/10 border border-blue-500/20 rounded-lg text-center">
                  <div className="text-2xl font-bold text-blue-400">{report.technology_intelligence.your_tech_count}</div>
                  <div className="text-xs text-gray-400">Your Technologies</div>
                </div>
                <div className="p-4 bg-red-600/10 border border-red-500/20 rounded-lg text-center">
                  <div className="text-2xl font-bold text-red-400">{report.technology_intelligence.competitor_tech_count}</div>
                  <div className="text-xs text-gray-400">Competitor Technologies</div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-green-600/10 border border-green-500/20 rounded-lg">
                  <div className="text-sm text-green-400 mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Common Technologies ({report.technology_intelligence.common_technologies.length})
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {report.technology_intelligence.common_technologies.slice(0, 10).map((tech, i) => (
                      <span key={i} className="px-2 py-1 bg-green-600/20 rounded text-xs text-green-300">
                        {tech}
                      </span>
                    ))}
                    {report.technology_intelligence.common_technologies.length > 10 && (
                      <span className="px-2 py-1 bg-green-600/10 rounded text-xs text-green-400">
                        +{report.technology_intelligence.common_technologies.length - 10} more
                      </span>
                    )}
                  </div>
                </div>
                <div className="p-4 bg-orange-600/10 border border-orange-500/20 rounded-lg">
                  <div className="text-sm text-orange-400 mb-2 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Tech Gaps to Address ({report.technology_intelligence.tech_gaps.length})
                  </div>
                  <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
                    {report.technology_intelligence.tech_gaps.slice(0, 10).map((tech, i) => (
                      <span key={i} className="px-2 py-1 bg-orange-600/20 rounded text-xs text-orange-300">
                        {tech}
                      </span>
                    ))}
                    {report.technology_intelligence.tech_gaps.length > 10 && (
                      <span className="px-2 py-1 bg-orange-600/10 rounded text-xs text-orange-400">
                        +{report.technology_intelligence.tech_gaps.length - 10} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Plan */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Shield className="w-5 h-5 text-green-400" />
                Action Plan
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="text-sm font-medium text-yellow-400 mb-3 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Immediate Actions
                  </h5>
                  <ul className="space-y-2">
                    {report.action_plan.immediate.map((action, i) => (
                      <li key={i} className="flex items-start gap-2 text-gray-300 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 mt-2 flex-shrink-0" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5 className="text-sm font-medium text-blue-400 mb-3 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" />
                    Short-Term Goals
                  </h5>
                  <ul className="space-y-2">
                    {report.action_plan.short_term.map((action, i) => (
                      <li key={i} className="flex items-start gap-2 text-gray-300 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                        {action}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Data Sources Footer */}
            <div className="glass-effect rounded-xl p-4 text-center">
              <div className="flex flex-wrap justify-center gap-4 text-xs text-gray-500">
                <span>SERP Results: {report.data_sources.serp_results}</span>
                <span>•</span>
                <span>PageRank: {report.data_sources.pagerank}</span>
                <span>•</span>
                <span>BuiltWith (You): {report.data_sources.builtwith_you}</span>
                <span>•</span>
                <span>BuiltWith (Competitor): {report.data_sources.builtwith_competitor}</span>
              </div>
              <div className="text-xs text-gray-600 mt-2">
                Report generated on {new Date(report.metadata.analysis_date).toLocaleString()} | Location: {report.metadata.location}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CompetitorMonitoringTool;
