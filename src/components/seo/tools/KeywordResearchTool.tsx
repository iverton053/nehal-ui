import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Key,
  Globe,
  Loader2,
  Search,
  TrendingUp,
  TrendingDown,
  Minus,
  BarChart3,
  Target,
  DollarSign,
  Copy,
  Download,
  ArrowUpDown,
  RefreshCw,
  Users,
  Pencil,
  Plus,
  X,
  AlertTriangle,
  CheckCircle2,
  Info,
  ExternalLink,
  MapPin,
  Lightbulb,
  FileText,
  Calendar,
  Zap,
  Building,
  ChevronDown,
  ChevronUp,
  Award,
  Image as ImageIcon,
  Link as LinkIcon
} from 'lucide-react';
import { useClientData, useAutoAnalysis } from '../../../hooks/useClientData';
import { useAppNotifications } from '../../../hooks/useAppNotifications';
import { usePersistedState, useTabState } from '../../../hooks/useSectionState';
import { getAuthToken } from '../../../utils/authStorage';

// Comprehensive result interface matching the new workflow output
interface ComprehensiveKeywordResult {
  isComprehensive: true;
  meta: {
    status: string;
    generatedAt: string;
    apiVersion: string;
    workflow: string;
  };
  request: {
    websiteUrl: string;
    domain: string;
    keywordsAnalyzed: string[];
    primaryKeyword: string;
    location: string;
    countryCode: string;
    industry: string;
    language: string;
    analysisDepth: string;
  };
  executiveSummary: {
    overview: string;
    marketCompetition: string;
    totalKeywordsFound: number;
    websiteSeoScore: number;
    keyOpportunities: string[];
  };
  websiteAnalysis: {
    seoScore: number;
    title: string;
    metaDescription: string;
    canonicalUrl: string;
    openGraph: {
      title: string;
      description: string;
      image: string;
      hasOg: boolean;
    };
    headings: {
      h1: string[];
      h2: string[];
      h3: string[];
      structureValid: boolean;
    };
    content: {
      wordCount: number;
      readingTimeMinutes: number;
      hasSufficientContent: boolean;
    };
    images: {
      totalImages: number;
      imagesWithAlt: number;
      imagesWithoutAlt: number;
      altCoverage: string;
    };
    links: {
      internalLinks: number;
      externalLinks: number;
      totalLinks: number;
    };
    technical: {
      hasSchemaMarkup: boolean;
      hasOpenGraph: boolean;
      hasCanonical: boolean;
      hasViewport: boolean;
    };
    issues: string[];
    recommendations: string[];
  };
  serpAnalysis: {
    keywordsAnalyzed: string[];
    serpFeaturesFound: {
      featuredSnippets: number;
      peopleAlsoAsk: number;
      localPack: number;
      knowledgePanels: number;
      imageResults: number;
      videoResults: number;
    };
    marketSaturation: string;
    topCompetitors: Array<{
      domain: string;
      title: string;
      position: number;
      keyword: string;
      strength: string;
    }>;
    competitorDomains: string[];
    competitiveGaps: string[];
  };
  keywordStrategy: {
    summary: {
      totalKeywords: number;
      primaryCount: number;
      localCount: number;
      longTailCount: number;
    };
    intentDistribution: Record<string, string>;
    primaryTargets: Array<{
      keyword: string;
      priority: string;
      difficulty: string;
      rationale: string;
    }>;
    quickWinKeywords: string[];
    longTermTargets: string[];
    allKeywords: {
      primary: Array<{ keyword: string; intent: string; relevanceScore: number; source: string; category: string }>;
      local: Array<{ keyword: string; intent: string; relevanceScore: number; source: string; category: string }>;
      longTail: Array<{ keyword: string; intent: string; source: string; foundForKeyword: string; category: string }>;
      related: Array<{ keyword: string; intent: string; source: string; foundForKeyword: string; category: string }>;
    };
  };
  trendsInsights: {
    dataSource: string;
    trendingKeywords: Array<{
      keyword: string;
      trendDirection: string;
      interestGrowth: string;
      source: string;
      note: string;
    }>;
    seasonalPatterns: Array<{
      month: string;
      averageInterest: number;
      searchMultiplier: number;
      reason: string;
    }>;
    geographicOpportunities: string[];
    bestMonths: string[];
  };
  localSeo: {
    targetLocation: string;
    localKeywords: string[];
    contentIdeas: string[];
    localPackPresent: boolean;
  };
  contentRoadmap: Array<{
    title: string;
    targetKeywords: string[];
    contentType: string;
    priority: string;
    serpFeatureTarget: string;
    estimatedWordCount: number;
  }>;
  actionPlan: {
    quickWins: Array<{
      action: string;
      expectedResult: string;
      effort: string;
    }>;
    ninetyDayPriorities: string[];
    websiteFixes: string[];
    immediateActions: Array<{
      action: string;
      expectedResult?: string;
      effort: string;
    }>;
  };
  rawSerpData?: any[];
  interestOverTime?: Array<{ date: string; value: number }>;
  // Legacy compatibility
  website_url: string;
  industry: string;
  location: string;
  timestamp: string;
  keywords: Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    cpc: number;
    trend: string;
    competition: string;
    intent: string;
  }>;
  relatedTopics: string[];
  questions: string[];
}

// Legacy result interface for backwards compatibility
interface LegacyKeywordResult {
  isComprehensive?: false;
  website_url: string;
  industry: string;
  location: string;
  timestamp: string;
  keywords: Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    cpc: number;
    trend: 'up' | 'down' | 'stable';
    competition: 'low' | 'medium' | 'high';
    intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
  }>;
  relatedTopics: string[];
  questions: string[];
}

type KeywordResearchResult = ComprehensiveKeywordResult | LegacyKeywordResult;

// Interface for persisted keyword research state
interface KeywordResearchPersistedState {
  websiteUrl: string;
  keywords: string[];
  industry: string;
  location: string;
  depth: 'light' | 'medium' | 'deep';
  result: KeywordResearchResult | null;
  lastAnalyzedClientId: string | null;
  expandedSections: Record<string, boolean>;
}

const KeywordResearchTool: React.FC = () => {
  // Client data for auto-loading
  const { clientId, clientName, website, industry: clientIndustry, location: clientLocation, hasClientData, hasWebsite } = useClientData();
  const { isCustomMode, hasAutoLoaded, setCustomMode, markAsLoaded } = useAutoAnalysis(clientId);
  const { seoAnalysisComplete, error: notifyError } = useAppNotifications();

  // Use persisted state for data that should survive section switching
  const { state: persistedState, setState: setPersistedState } = usePersistedState<KeywordResearchPersistedState>(
    'keyword-research-tool',
    {
      websiteUrl: '',
      keywords: [],
      industry: '',
      location: '',
      depth: 'medium',
      result: null,
      lastAnalyzedClientId: null,
      expandedSections: {
        executive: true,
        website: false,
        serp: false,
        strategy: true,
        trends: false,
        local: false,
      },
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract values from persisted state
  const { websiteUrl, keywords, industry, location, depth, result, lastAnalyzedClientId, expandedSections } = persistedState;

  // Helper functions to update persisted state
  const setWebsiteUrl = useCallback((val: string) => setPersistedState({ websiteUrl: val }), [setPersistedState]);
  const setKeywords = useCallback((val: string[]) => setPersistedState({ keywords: val }), [setPersistedState]);
  const setIndustry = useCallback((val: string) => setPersistedState({ industry: val }), [setPersistedState]);
  const setLocation = useCallback((val: string) => setPersistedState({ location: val }), [setPersistedState]);
  const setDepth = useCallback((val: 'light' | 'medium' | 'deep') => setPersistedState({ depth: val }), [setPersistedState]);
  const setResult = useCallback((val: KeywordResearchResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setExpandedSections = useCallback((val: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
    if (typeof val === 'function') {
      setPersistedState(prev => ({ expandedSections: val(prev.expandedSections) }));
    } else {
      setPersistedState({ expandedSections: val });
    }
  }, [setPersistedState]);

  // Use persisted tab state
  const [activeTab, setActiveTab] = useTabState<'overview' | 'keywords' | 'competitors' | 'content' | 'actions'>('keyword-research-tab', 'overview');

  // Local transient state (doesn't need persistence)
  const [keywordInput, setKeywordInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Toggle section expansion
  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Add keyword to list
  const addKeyword = () => {
    const trimmed = keywordInput.trim();
    if (trimmed && keywords.length < 3 && !keywords.includes(trimmed)) {
      setKeywords([...keywords, trimmed]);
      setKeywordInput('');
    }
  };

  // Remove keyword from list
  const removeKeyword = (index: number) => {
    setKeywords(keywords.filter((_, i) => i !== index));
  };

  // Handle keyboard input for keywords
  const handleKeywordKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addKeyword();
    }
  };

  // Auto-load with client data
  useEffect(() => {
    if (hasWebsite && !hasAutoLoaded && !isCustomMode) {
      setWebsiteUrl(website);
      if (clientIndustry) setIndustry(clientIndustry);
      if (clientLocation) setLocation(clientLocation);
      // Don't auto-run - wait for user to add keywords
      markAsLoaded();
    }
  }, [hasWebsite, hasAutoLoaded, isCustomMode, website, clientIndustry, clientLocation]);

  // Reset when switching clients
  useEffect(() => {
    if (clientId) {
      setResult(null);
      setError(null);
      setKeywords([]);
      if (website) setWebsiteUrl(website);
      if (clientIndustry) setIndustry(clientIndustry);
      if (clientLocation) setLocation(clientLocation);
    }
  }, [clientId]);

  // Transform snake_case response to camelCase format
  const transformResponse = (data: any): ComprehensiveKeywordResult => {
    return {
      isComprehensive: true,
      meta: {
        status: data.meta?.status || 'success',
        generatedAt: data.meta?.generated_at || new Date().toISOString(),
        apiVersion: data.meta?.api_version || '2.0',
        workflow: data.meta?.workflow || 'keyword-research',
      },
      request: {
        websiteUrl: data.request?.website_url || '',
        domain: data.request?.domain || '',
        keywordsAnalyzed: data.request?.keywords_analyzed || [],
        primaryKeyword: data.request?.primary_keyword || '',
        location: data.request?.location || '',
        countryCode: data.request?.country_code || '',
        industry: data.request?.industry || '',
        language: data.request?.language || 'en',
        analysisDepth: data.request?.analysis_depth || 'medium',
      },
      executiveSummary: {
        overview: data.executive_summary?.overview || '',
        marketCompetition: data.executive_summary?.market_competition || 'medium',
        totalKeywordsFound: data.executive_summary?.total_keywords_found || 0,
        websiteSeoScore: data.executive_summary?.website_seo_score || 0,
        keyOpportunities: data.executive_summary?.key_opportunities || [],
      },
      websiteAnalysis: {
        seoScore: data.website_analysis?.seo_score || 0,
        title: data.website_analysis?.title || '',
        metaDescription: data.website_analysis?.meta_description || '',
        canonicalUrl: data.website_analysis?.canonical_url || '',
        openGraph: {
          title: data.website_analysis?.open_graph?.title || '',
          description: data.website_analysis?.open_graph?.description || '',
          image: data.website_analysis?.open_graph?.image || '',
          hasOg: data.website_analysis?.open_graph?.has_og || false,
        },
        headings: {
          h1: data.website_analysis?.headings?.h1 || [],
          h2: data.website_analysis?.headings?.h2 || [],
          h3: data.website_analysis?.headings?.h3 || [],
          structureValid: data.website_analysis?.headings?.structure_valid || false,
        },
        content: {
          wordCount: data.website_analysis?.content?.word_count || 0,
          readingTimeMinutes: data.website_analysis?.content?.reading_time_minutes || 0,
          hasSufficientContent: data.website_analysis?.content?.has_sufficient_content || false,
        },
        images: {
          totalImages: data.website_analysis?.images?.total_images || 0,
          imagesWithAlt: data.website_analysis?.images?.images_with_alt || 0,
          imagesWithoutAlt: data.website_analysis?.images?.images_without_alt || 0,
          altCoverage: data.website_analysis?.images?.alt_coverage || 'N/A',
        },
        links: {
          internalLinks: data.website_analysis?.links?.internal_links || 0,
          externalLinks: data.website_analysis?.links?.external_links || 0,
          totalLinks: data.website_analysis?.links?.total_links || 0,
        },
        technical: {
          hasSchemaMarkup: data.website_analysis?.technical?.has_schema_markup || false,
          hasOpenGraph: data.website_analysis?.technical?.has_open_graph || false,
          hasCanonical: data.website_analysis?.technical?.has_canonical || false,
          hasViewport: data.website_analysis?.technical?.has_viewport || false,
        },
        issues: data.website_analysis?.issues || [],
        recommendations: data.website_analysis?.recommendations || [],
      },
      serpAnalysis: {
        keywordsAnalyzed: data.serp_analysis?.keywords_analyzed || [],
        serpFeaturesFound: {
          featuredSnippets: data.serp_analysis?.serp_features_found?.featured_snippets || 0,
          peopleAlsoAsk: data.serp_analysis?.serp_features_found?.people_also_ask || 0,
          localPack: data.serp_analysis?.serp_features_found?.local_pack || 0,
          knowledgePanels: data.serp_analysis?.serp_features_found?.knowledge_panels || 0,
          imageResults: data.serp_analysis?.serp_features_found?.image_results || 0,
          videoResults: data.serp_analysis?.serp_features_found?.video_results || 0,
        },
        marketSaturation: data.serp_analysis?.market_saturation || '',
        topCompetitors: (data.serp_analysis?.top_competitors || []).map((c: any) => ({
          domain: c.domain || '',
          title: c.title || '',
          position: c.position || 0,
          keyword: c.keyword || '',
          strength: c.strength || 'moderate',
        })),
        competitorDomains: data.serp_analysis?.competitor_domains || [],
        competitiveGaps: data.serp_analysis?.competitive_gaps || [],
      },
      keywordStrategy: {
        summary: {
          totalKeywords: data.keyword_strategy?.summary?.total_keywords || 0,
          primaryCount: data.keyword_strategy?.summary?.primary_count || 0,
          localCount: data.keyword_strategy?.summary?.local_count || 0,
          longTailCount: data.keyword_strategy?.summary?.long_tail_count || 0,
        },
        intentDistribution: data.keyword_strategy?.intent_distribution || {},
        primaryTargets: (data.keyword_strategy?.primary_targets || []).map((t: any) => ({
          keyword: t.keyword || '',
          priority: t.priority || 'medium',
          difficulty: t.difficulty || 'medium',
          rationale: t.rationale || '',
        })),
        quickWinKeywords: data.keyword_strategy?.quick_win_keywords || [],
        longTermTargets: data.keyword_strategy?.long_term_targets || [],
        allKeywords: {
          primary: (data.keyword_strategy?.all_keywords?.primary || []).map((k: any) => ({
            keyword: k.keyword || '',
            intent: k.intent || '',
            relevanceScore: k.relevance_score || 0,
            source: k.source || '',
            category: k.category || '',
          })),
          local: (data.keyword_strategy?.all_keywords?.local || []).map((k: any) => ({
            keyword: k.keyword || '',
            intent: k.intent || '',
            relevanceScore: k.relevance_score || 0,
            source: k.source || '',
            category: k.category || '',
          })),
          longTail: (data.keyword_strategy?.all_keywords?.long_tail || []).map((k: any) => ({
            keyword: k.keyword || '',
            intent: k.intent || '',
            source: k.source || '',
            foundForKeyword: k.found_for_keyword || '',
            category: k.category || '',
          })),
          related: (data.keyword_strategy?.all_keywords?.related || []).map((k: any) => ({
            keyword: k.keyword || '',
            intent: k.intent || '',
            source: k.source || '',
            foundForKeyword: k.found_for_keyword || '',
            category: k.category || '',
          })),
        },
      },
      trendsInsights: {
        dataSource: data.trends_insights?.data_source || '',
        trendingKeywords: (data.trends_insights?.trending_keywords || []).map((t: any) => ({
          keyword: t.keyword || '',
          trendDirection: t.trend_direction || '',
          interestGrowth: t.interest_growth || '',
          source: t.source || '',
          note: t.note || '',
        })),
        seasonalPatterns: (data.trends_insights?.seasonal_patterns || []).map((p: any) => ({
          month: p.month || '',
          averageInterest: p.average_interest || 0,
          searchMultiplier: p.search_multiplier || 1,
          reason: p.reason || '',
        })),
        geographicOpportunities: data.trends_insights?.geographic_opportunities || [],
        bestMonths: data.trends_insights?.best_months || [],
      },
      localSeo: {
        targetLocation: data.local_seo?.target_location || '',
        localKeywords: data.local_seo?.local_keywords || [],
        contentIdeas: data.local_seo?.content_ideas || [],
        localPackPresent: data.local_seo?.local_pack_present || false,
      },
      contentRoadmap: (data.content_roadmap || []).map((c: any) => ({
        title: c.content_piece || c.title || '',
        targetKeywords: c.target_keywords || [],
        contentType: c.content_type || '',
        priority: c.priority || 'medium',
        serpFeatureTarget: c.serp_feature_target || 'none',
        estimatedWordCount: c.estimated_word_count || 1000,
      })),
      actionPlan: {
        quickWins: (data.action_plan?.quick_wins || []).map((w: any) => ({
          action: w.action || '',
          expectedResult: w.expected_result || '',
          effort: w.effort || 'medium',
        })),
        ninetyDayPriorities: data.action_plan?.ninety_day_priorities || [],
        websiteFixes: data.action_plan?.website_fixes || [],
        immediateActions: (data.action_plan?.immediate_actions || []).map((a: any) => ({
          action: typeof a === 'string' ? a : (a.action || ''),
          expectedResult: typeof a === 'string' ? '' : (a.expected_result || ''),
          effort: typeof a === 'string' ? 'medium' : (a.effort || 'medium'),
        })),
      },
      rawSerpData: data._raw?.serp_per_keyword || [],
      interestOverTime: data._raw?.interest_over_time || [],
      // Legacy compatibility fields
      website_url: data.request?.website_url || websiteUrl,
      industry: data.request?.industry || industry,
      location: data.request?.location || location,
      timestamp: data.meta?.generated_at || new Date().toISOString(),
      keywords: [],
      relatedTopics: [],
      questions: [],
    };
  };

  // Run keyword research
  const runResearch = async () => {
    if (!websiteUrl) {
      setError('Please enter a website URL');
      return;
    }
    if (keywords.length === 0) {
      setError('Please add at least one keyword to analyze');
      return;
    }

    setIsLoading(true);
    setError(null);
    setStatusMessage('Initializing keyword research...');

    // Status update messages
    const statusMessages = [
      'Connecting to analysis servers...',
      'Analyzing SERP results for your keywords...',
      'Gathering competitor data...',
      'Processing autocomplete suggestions...',
      'Fetching Google Trends data...',
      'Analyzing your website structure...',
      'Running AI-powered strategic analysis...',
      'Compiling comprehensive results...',
    ];

    let statusIndex = 0;
    const statusInterval = setInterval(() => {
      if (statusIndex < statusMessages.length) {
        setStatusMessage(statusMessages[statusIndex]);
        statusIndex++;
      }
    }, 8000);

    try {
      // Call backend API for proper RBAC, feature gates, and error handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/seo-workflows/keyword-research`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          website_url: websiteUrl,
          keywords: keywords,
          location: location || 'United States',
          industry: industry || '',
          language: 'en',
          depth: depth,
        }),
      });

      clearInterval(statusInterval);

      // Safe JSON parsing - handle non-JSON responses (e.g., 502 Bad Gateway HTML)
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('Keyword Research service temporarily unavailable. Please try again later.');
      }

      // Handle feature gate / quota errors
      if (!response.ok) {
        if (data.error === 'FEATURE_NOT_AVAILABLE' || data.code === 'UPGRADE_REQUIRED') {
          throw new Error(data.message || `Keyword Research requires the ${data.requiredPlan || 'Growth'} plan or above.`);
        } else if (data.error === 'QUOTA_EXCEEDED') {
          throw new Error(data.message || 'You have reached your keyword research limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use Keyword Research.');
        }
        throw new Error(data.message || 'Failed to run keyword research');
      }

      // Check if it's an array and get first item
      const responseData = Array.isArray(data.data || data) ? (data.data || data)[0] : (data.data || data);

      if (responseData.meta?.status === 'success' || responseData.executive_summary) {
        const transformedResult = transformResponse(responseData);
        setResult(transformedResult);
        seoAnalysisComplete('keywords');
        setActiveTab('overview');
        setStatusMessage('');
      } else {
        throw new Error(responseData.error || 'No data returned from analysis');
      }
    } catch (err: any) {
      clearInterval(statusInterval);
      console.error('Keyword research failed:', err);
      setError(err.message || 'Failed to run keyword research. Please try again.');
      notifyError('Keyword Research Failed', err.message || 'Failed to run keyword research');
      setStatusMessage('');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper functions for styling
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-600/20 border-green-500/30';
    if (score >= 60) return 'bg-yellow-600/20 border-yellow-500/30';
    if (score >= 40) return 'bg-orange-600/20 border-orange-500/30';
    return 'bg-red-600/20 border-red-500/30';
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-600/20';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20';
      case 'low': return 'text-green-400 bg-green-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const getEffortColor = (effort: string) => {
    switch (effort.toLowerCase()) {
      case 'low': return 'text-green-400 bg-green-600/20';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20';
      case 'high': return 'text-red-400 bg-red-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const getIntentColor = (intent: string) => {
    switch (intent.toLowerCase()) {
      case 'transactional': return 'text-green-400 bg-green-600/20';
      case 'commercial': return 'text-blue-400 bg-blue-600/20';
      case 'local': return 'text-purple-400 bg-purple-600/20';
      case 'navigational': return 'text-cyan-400 bg-cyan-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const copyKeywords = () => {
    if (result && 'keywordStrategy' in result && result.isComprehensive) {
      const allKws = [
        ...result.keywordStrategy.allKeywords.primary.map(k => k.keyword),
        ...result.keywordStrategy.allKeywords.local.map(k => k.keyword),
      ];
      navigator.clipboard.writeText(allKws.join('\n'));
    } else if (result) {
      const text = result.keywords.map(k => k.keyword).join('\n');
      navigator.clipboard.writeText(text);
    }
  };

  // Check if result is comprehensive
  const isComprehensive = result && 'isComprehensive' in result && result.isComprehensive === true;
  const compResult = isComprehensive ? result as ComprehensiveKeywordResult : null;

  return (
    <div className="space-y-6">
      {/* Client Data Indicator */}
      {hasClientData && !isCustomMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between p-3 bg-blue-600/20 border border-blue-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-400" />
            <span className="text-blue-300">
              Using <span className="font-semibold text-white">{clientName}</span>'s data
            </span>
          </div>
          <div className="flex items-center gap-2">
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
          className="flex items-center justify-between p-3 bg-purple-600/20 border border-purple-500/30 rounded-xl"
        >
          <div className="flex items-center gap-3">
            <Pencil className="w-5 h-5 text-purple-400" />
            <span className="text-purple-300">Custom Analysis Mode</span>
          </div>
          {hasClientData && (
            <button
              onClick={() => setCustomMode(false)}
              className="px-3 py-1.5 bg-purple-600/30 hover:bg-purple-600/40 rounded-lg text-purple-300 text-sm flex items-center gap-1.5 transition-colors"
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
          <div className="p-2 bg-blue-600/20 rounded-lg">
            <Key className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Keyword Research & SERP Analysis</h3>
            <p className="text-sm text-gray-400">Comprehensive keyword analysis with competitor insights</p>
          </div>
        </div>

        {/* Website URL */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Website URL</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-blue-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, State, Country (e.g., Udaipur, Rajasthan, India)"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-blue-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Keywords Input */}
        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-1.5">
            Target Keywords (1-3 keywords)
          </label>
          <div className="flex flex-wrap gap-2 p-3 bg-gray-800/50 border border-gray-700 rounded-lg min-h-[52px]">
            {keywords.map((kw, index) => (
              <span
                key={index}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full text-sm text-blue-300"
              >
                {kw}
                <button
                  onClick={() => removeKeyword(index)}
                  className="hover:text-red-400 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
            {keywords.length < 3 && (
              <input
                type="text"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                onKeyPress={handleKeywordKeyPress}
                onBlur={addKeyword}
                placeholder={keywords.length === 0 ? "Type keyword and press Enter..." : "Add another..."}
                className="flex-1 min-w-[150px] bg-transparent text-white placeholder-gray-500 focus:outline-none"
              />
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">Press Enter or comma to add. Maximum 3 keywords.</p>
        </div>

        {/* Industry and Depth */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Industry (Optional)</label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g., Digital Marketing, Healthcare..."
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-blue-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Analysis Depth</label>
            <div className="flex gap-2">
              {(['light', 'medium', 'deep'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDepth(d)}
                  className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors capitalize ${
                    depth === d
                      ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                      : 'bg-gray-800/50 text-gray-400 border border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          onClick={runResearch}
          disabled={isLoading || !websiteUrl || keywords.length === 0}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <>
              <Search className="w-5 h-5" />
              <span>Run Keyword Research</span>
            </>
          )}
        </button>

        {/* Status Message During Analysis */}
        {isLoading && statusMessage && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 p-4 bg-blue-600/20 border border-blue-500/30 rounded-lg"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full border-2 border-blue-500/30 border-t-blue-400 animate-spin" />
                <Zap className="w-5 h-5 text-blue-400 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
              </div>
              <div>
                <p className="text-blue-300 font-medium">{statusMessage}</p>
                <p className="text-xs text-blue-400/70 mt-1">This comprehensive analysis may take 1-2 minutes</p>
              </div>
            </div>

            {/* Progress Indicators */}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {['SERP Analysis', 'Competitor Data', 'Trends Data', 'AI Strategy'].map((step, i) => (
                <div key={step} className="text-center">
                  <div className={`w-full h-1 rounded-full mb-1 ${
                    statusMessage.toLowerCase().includes(step.toLowerCase().split(' ')[0]) ||
                    (i === 0 && statusMessage.includes('SERP')) ||
                    (i === 1 && statusMessage.includes('competitor')) ||
                    (i === 2 && statusMessage.includes('Trends')) ||
                    (i === 3 && statusMessage.includes('AI'))
                      ? 'bg-blue-400 animate-pulse'
                      : 'bg-gray-700'
                  }`} />
                  <span className="text-[10px] text-gray-500">{step}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-600/20 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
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
            {/* Tabs for comprehensive results */}
            {isComprehensive && compResult && (
              <>
                {/* Tab Navigation */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {[
                    { id: 'overview', label: 'Overview', icon: BarChart3 },
                    { id: 'keywords', label: 'Keywords', icon: Key },
                    { id: 'competitors', label: 'Competitors', icon: Users },
                    { id: 'content', label: 'Content Plan', icon: FileText },
                    { id: 'actions', label: 'Action Plan', icon: Zap },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'bg-blue-600/30 text-blue-400 border border-blue-500/30'
                          : 'bg-gray-800/50 text-gray-400 hover:text-gray-300'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Executive Summary */}
                    <div className="glass-effect rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Award className="w-5 h-5 text-yellow-400" />
                          Executive Summary
                        </h4>
                        <div className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreBg(compResult.executiveSummary.websiteSeoScore)}`}>
                          <span className={getScoreColor(compResult.executiveSummary.websiteSeoScore)}>
                            SEO Score: {compResult.executiveSummary.websiteSeoScore}
                          </span>
                        </div>
                      </div>

                      <p className="text-gray-300 mb-4">{compResult.executiveSummary.overview}</p>

                      {/* Quick Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-2xl font-bold text-blue-400">{compResult.executiveSummary.totalKeywordsFound}</p>
                          <p className="text-xs text-gray-400">Keywords Found</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-2xl font-bold text-purple-400 capitalize">{compResult.executiveSummary.marketCompetition}</p>
                          <p className="text-xs text-gray-400">Competition</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-2xl font-bold text-green-400">{compResult.keywordStrategy.quickWinKeywords.length}</p>
                          <p className="text-xs text-gray-400">Quick Wins</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-2xl font-bold text-cyan-400">{compResult.serpAnalysis.topCompetitors.length}</p>
                          <p className="text-xs text-gray-400">Competitors</p>
                        </div>
                      </div>

                      {/* Key Opportunities */}
                      {compResult.executiveSummary.keyOpportunities.length > 0 && (
                        <div>
                          <h5 className="text-sm font-medium text-gray-400 mb-2">Key Opportunities</h5>
                          <ul className="space-y-2">
                            {compResult.executiveSummary.keyOpportunities.map((opp, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                                <Lightbulb className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                                {opp}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Website Analysis Summary */}
                    <div className="glass-effect rounded-xl p-6">
                      <button
                        onClick={() => toggleSection('website')}
                        className="w-full flex items-center justify-between mb-4"
                      >
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Globe className="w-5 h-5 text-green-400" />
                          Website Analysis
                        </h4>
                        {expandedSections.website ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                      </button>

                      {expandedSections.website && (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-3 bg-gray-800/30 rounded-lg">
                              <p className="text-lg font-bold text-blue-400">{compResult.websiteAnalysis.content.wordCount}</p>
                              <p className="text-xs text-gray-400">Word Count</p>
                            </div>
                            <div className="p-3 bg-gray-800/30 rounded-lg">
                              <p className="text-lg font-bold text-purple-400">{compResult.websiteAnalysis.images.totalImages}</p>
                              <p className="text-xs text-gray-400">Images ({compResult.websiteAnalysis.images.altCoverage} with alt)</p>
                            </div>
                            <div className="p-3 bg-gray-800/30 rounded-lg">
                              <p className="text-lg font-bold text-green-400">{compResult.websiteAnalysis.links.internalLinks}</p>
                              <p className="text-xs text-gray-400">Internal Links</p>
                            </div>
                            <div className="p-3 bg-gray-800/30 rounded-lg">
                              <p className="text-lg font-bold text-cyan-400">{compResult.websiteAnalysis.links.externalLinks}</p>
                              <p className="text-xs text-gray-400">External Links</p>
                            </div>
                          </div>

                          {/* Issues */}
                          {compResult.websiteAnalysis.issues.length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium text-red-400 mb-2 flex items-center gap-1">
                                <AlertTriangle className="w-4 h-4" />
                                Issues Found
                              </h5>
                              <ul className="space-y-1">
                                {compResult.websiteAnalysis.issues.map((issue, i) => (
                                  <li key={i} className="text-sm text-gray-300 pl-5">• {issue}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Technical checklist */}
                          <div className="grid grid-cols-2 gap-2">
                            {Object.entries(compResult.websiteAnalysis.technical).map(([key, value]) => (
                              <div key={key} className="flex items-center gap-2 text-sm">
                                {value ? (
                                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                                ) : (
                                  <X className="w-4 h-4 text-red-400" />
                                )}
                                <span className={value ? 'text-green-300' : 'text-red-300'}>
                                  {key.replace(/([A-Z])/g, ' $1').replace('has', '').trim()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* SERP Features */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Search className="w-5 h-5 text-cyan-400" />
                        SERP Features Found
                      </h4>
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                        {Object.entries(compResult.serpAnalysis.serpFeaturesFound).map(([feature, count]) => (
                          <div key={feature} className="p-3 bg-gray-800/30 rounded-lg text-center">
                            <p className={`text-xl font-bold ${count > 0 ? 'text-green-400' : 'text-gray-600'}`}>{count}</p>
                            <p className="text-xs text-gray-400 capitalize">{feature.replace(/([A-Z])/g, ' $1').trim()}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Trends & Seasonal */}
                    {compResult.trendsInsights.seasonalPatterns.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <Calendar className="w-5 h-5 text-orange-400" />
                          Seasonal Trends
                        </h4>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {compResult.trendsInsights.bestMonths.map((month, i) => (
                            <span key={i} className="px-3 py-1 bg-green-600/20 border border-green-500/30 rounded-full text-sm text-green-300">
                              Best: {month}
                            </span>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {compResult.trendsInsights.seasonalPatterns.map((pattern, i) => (
                            <div key={i} className="p-2 bg-gray-800/30 rounded-lg text-center">
                              <p className="text-sm font-medium text-white">{pattern.month}</p>
                              <p className="text-xs text-gray-400">Interest: {pattern.averageInterest}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Keywords Tab */}
                {activeTab === 'keywords' && (
                  <div className="space-y-6">
                    {/* Primary Targets */}
                    <div className="glass-effect rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                          <Target className="w-5 h-5 text-purple-400" />
                          Primary Keyword Targets
                        </h4>
                        <button
                          onClick={copyKeywords}
                          className="p-2 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg transition-colors"
                          title="Copy All Keywords"
                        >
                          <Copy className="w-4 h-4 text-gray-400" />
                        </button>
                      </div>
                      <div className="space-y-3">
                        {compResult.keywordStrategy.primaryTargets.map((target, i) => (
                          <div key={i} className="p-4 bg-gray-800/30 rounded-lg">
                            <div className="flex items-start justify-between mb-2">
                              <span className="font-medium text-white">{target.keyword}</span>
                              <div className="flex gap-2">
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(target.priority)}`}>
                                  {target.priority}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getEffortColor(target.difficulty)}`}>
                                  {target.difficulty} difficulty
                                </span>
                              </div>
                            </div>
                            <p className="text-sm text-gray-400">{target.rationale}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quick Win Keywords */}
                    {compResult.keywordStrategy.quickWinKeywords.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <Zap className="w-5 h-5 text-yellow-400" />
                          Quick Win Keywords
                        </h4>
                        <div className="flex flex-wrap gap-2">
                          {compResult.keywordStrategy.quickWinKeywords.map((kw, i) => (
                            <span key={i} className="px-3 py-1.5 bg-yellow-600/20 border border-yellow-500/30 rounded-full text-sm text-yellow-300">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* All Keywords by Category */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Key className="w-5 h-5 text-blue-400" />
                        All Keywords ({compResult.keywordStrategy.summary.totalKeywords})
                      </h4>

                      {/* Intent Distribution */}
                      <div className="flex flex-wrap gap-3 mb-4">
                        {Object.entries(compResult.keywordStrategy.intentDistribution).map(([intent, percentage]) => (
                          <div key={intent} className={`px-3 py-1.5 rounded-lg ${getIntentColor(intent)}`}>
                            <span className="text-sm capitalize">{intent}: {percentage}</span>
                          </div>
                        ))}
                      </div>

                      {/* Keyword Categories */}
                      <div className="space-y-4">
                        {/* Primary Keywords */}
                        <div>
                          <h5 className="text-sm font-medium text-gray-400 mb-2">Primary Keywords ({compResult.keywordStrategy.summary.primaryCount})</h5>
                          <div className="flex flex-wrap gap-2">
                            {compResult.keywordStrategy.allKeywords.primary.slice(0, 15).map((kw, i) => (
                              <span key={i} className="px-2 py-1 bg-blue-600/20 border border-blue-500/30 rounded text-sm text-blue-300">
                                {kw.keyword}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Local Keywords */}
                        {compResult.keywordStrategy.allKeywords.local.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium text-gray-400 mb-2">Local Keywords ({compResult.keywordStrategy.summary.localCount})</h5>
                            <div className="flex flex-wrap gap-2">
                              {compResult.keywordStrategy.allKeywords.local.map((kw, i) => (
                                <span key={i} className="px-2 py-1 bg-purple-600/20 border border-purple-500/30 rounded text-sm text-purple-300">
                                  {kw.keyword}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Long-tail / Questions */}
                        {compResult.keywordStrategy.allKeywords.longTail.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium text-gray-400 mb-2">People Also Ask ({compResult.keywordStrategy.summary.longTailCount})</h5>
                            <div className="space-y-2">
                              {compResult.keywordStrategy.allKeywords.longTail.map((kw, i) => (
                                <div key={i} className="p-2 bg-gray-800/30 rounded-lg text-sm text-gray-300">
                                  {kw.keyword}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Related Keywords */}
                        {compResult.keywordStrategy.allKeywords.related.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium text-gray-400 mb-2">Related Searches</h5>
                            <div className="flex flex-wrap gap-2">
                              {compResult.keywordStrategy.allKeywords.related.slice(0, 15).map((kw, i) => (
                                <span key={i} className="px-2 py-1 bg-cyan-600/20 border border-cyan-500/30 rounded text-sm text-cyan-300">
                                  {kw.keyword}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Competitors Tab */}
                {activeTab === 'competitors' && (
                  <div className="space-y-6">
                    {/* Top Competitors */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Users className="w-5 h-5 text-red-400" />
                        Top Competitors
                      </h4>
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="text-left border-b border-gray-700/50">
                              <th className="pb-3 text-sm font-medium text-gray-400">Domain</th>
                              <th className="pb-3 text-sm font-medium text-gray-400">Position</th>
                              <th className="pb-3 text-sm font-medium text-gray-400">Keyword</th>
                              <th className="pb-3 text-sm font-medium text-gray-400">Strength</th>
                            </tr>
                          </thead>
                          <tbody>
                            {compResult.serpAnalysis.topCompetitors.map((comp, i) => (
                              <tr key={i} className="border-b border-gray-800/50">
                                <td className="py-3">
                                  <a
                                    href={`https://${comp.domain}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-400 hover:text-blue-300 flex items-center gap-1"
                                  >
                                    {comp.domain}
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                </td>
                                <td className="py-3">
                                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                                    comp.position <= 3 ? 'bg-green-600/20 text-green-400' :
                                    comp.position <= 10 ? 'bg-yellow-600/20 text-yellow-400' :
                                    'bg-gray-600/20 text-gray-400'
                                  }`}>
                                    #{comp.position}
                                  </span>
                                </td>
                                <td className="py-3 text-gray-300 text-sm">{comp.keyword}</td>
                                <td className="py-3">
                                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
                                    comp.strength === 'strong' ? 'bg-red-600/20 text-red-400' :
                                    comp.strength === 'moderate' ? 'bg-yellow-600/20 text-yellow-400' :
                                    'bg-green-600/20 text-green-400'
                                  }`}>
                                    {comp.strength}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Competitive Gaps */}
                    {compResult.serpAnalysis.competitiveGaps.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <Target className="w-5 h-5 text-yellow-400" />
                          Competitive Gaps
                        </h4>
                        <ul className="space-y-2">
                          {compResult.serpAnalysis.competitiveGaps.map((gap, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                              <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                              {gap}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Market Saturation */}
                    {compResult.serpAnalysis.marketSaturation && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <BarChart3 className="w-5 h-5 text-purple-400" />
                          Market Analysis
                        </h4>
                        <p className="text-gray-300">{compResult.serpAnalysis.marketSaturation}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Content Plan Tab */}
                {activeTab === 'content' && (
                  <div className="space-y-6">
                    {/* Content Roadmap */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <FileText className="w-5 h-5 text-green-400" />
                        Content Roadmap
                      </h4>
                      <div className="space-y-4">
                        {compResult.contentRoadmap.map((piece, i) => (
                          <div key={i} className="p-4 bg-gray-800/30 rounded-lg">
                            <div className="flex items-start justify-between mb-2">
                              <h5 className="font-medium text-white">{piece.title}</h5>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(piece.priority)}`}>
                                {piece.priority}
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-2 mb-2">
                              <span className="px-2 py-0.5 bg-gray-700/50 rounded text-xs text-gray-300 capitalize">
                                {piece.contentType}
                              </span>
                              <span className="px-2 py-0.5 bg-gray-700/50 rounded text-xs text-gray-300">
                                ~{piece.estimatedWordCount} words
                              </span>
                              {piece.serpFeatureTarget !== 'none' && (
                                <span className="px-2 py-0.5 bg-purple-600/20 rounded text-xs text-purple-300">
                                  Target: {piece.serpFeatureTarget}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {piece.targetKeywords.map((kw, j) => (
                                <span key={j} className="px-2 py-0.5 bg-blue-600/20 rounded text-xs text-blue-300">
                                  {kw}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Local SEO Content Ideas */}
                    {compResult.localSeo.contentIdeas.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <MapPin className="w-5 h-5 text-purple-400" />
                          Local Content Ideas
                        </h4>
                        <ul className="space-y-2">
                          {compResult.localSeo.contentIdeas.map((idea, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                              <Lightbulb className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
                              {idea}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Action Plan Tab */}
                {activeTab === 'actions' && (
                  <div className="space-y-6">
                    {/* Quick Wins */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                        <Zap className="w-5 h-5 text-yellow-400" />
                        Quick Wins
                      </h4>
                      <div className="space-y-3">
                        {compResult.actionPlan.quickWins.map((win, i) => (
                          <div key={i} className="p-4 bg-gray-800/30 rounded-lg">
                            <div className="flex items-start justify-between mb-2">
                              <span className="font-medium text-white">{win.action}</span>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getEffortColor(win.effort)}`}>
                                {win.effort} effort
                              </span>
                            </div>
                            <p className="text-sm text-green-400">{win.expectedResult}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Website Fixes */}
                    {compResult.actionPlan.websiteFixes.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <AlertTriangle className="w-5 h-5 text-red-400" />
                          Website Fixes Needed
                        </h4>
                        <ul className="space-y-2">
                          {compResult.actionPlan.websiteFixes.map((fix, i) => (
                            <li key={i} className="flex items-center gap-2 text-sm text-gray-300">
                              <X className="w-4 h-4 text-red-400 flex-shrink-0" />
                              {fix}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* 90-Day Priorities */}
                    {compResult.actionPlan.ninetyDayPriorities.length > 0 && (
                      <div className="glass-effect rounded-xl p-6">
                        <h4 className="text-lg font-semibold text-white flex items-center gap-2 mb-4">
                          <Calendar className="w-5 h-5 text-blue-400" />
                          90-Day Priorities
                        </h4>
                        <ol className="space-y-2">
                          {compResult.actionPlan.ninetyDayPriorities.map((priority, i) => (
                            <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
                              <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-blue-600/20 rounded-full text-xs text-blue-400 font-medium">
                                {i + 1}
                              </span>
                              {priority}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Legacy Results Display (for non-comprehensive results) */}
            {!isComprehensive && result && (
              <div className="space-y-6">
                {/* Keywords Table */}
                <div className="glass-effect rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-semibold text-white flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-blue-400" />
                      Keyword Opportunities ({result.keywords.length})
                    </h4>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={copyKeywords}
                        className="p-2 bg-gray-800/50 hover:bg-gray-700/50 rounded-lg transition-colors"
                        title="Copy Keywords"
                      >
                        <Copy className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left border-b border-gray-700/50">
                          <th className="pb-3 text-sm font-medium text-gray-400">Keyword</th>
                          <th className="pb-3 text-sm font-medium text-gray-400 text-right">Volume</th>
                          <th className="pb-3 text-sm font-medium text-gray-400 text-center">Difficulty</th>
                          <th className="pb-3 text-sm font-medium text-gray-400 text-center">Intent</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.keywords.map((keyword, index) => (
                          <tr key={index} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                            <td className="py-3">
                              <p className="text-white font-medium">{keyword.keyword}</p>
                            </td>
                            <td className="py-3 text-right">
                              <span className="text-blue-400 font-medium">{keyword.searchVolume.toLocaleString()}</span>
                            </td>
                            <td className="py-3 text-center">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                keyword.difficulty >= 70 ? 'text-red-400 bg-red-600/20' :
                                keyword.difficulty >= 50 ? 'text-yellow-400 bg-yellow-600/20' :
                                'text-green-400 bg-green-600/20'
                              }`}>
                                {keyword.difficulty}
                              </span>
                            </td>
                            <td className="py-3 text-center">
                              <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getIntentColor(keyword.intent)}`}>
                                {keyword.intent}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Related Topics & Questions */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-effect rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Target className="w-5 h-5 text-purple-400" />
                      Related Topics
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {result.relatedTopics.map((topic, index) => (
                        <span
                          key={index}
                          className="px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                        >
                          {topic}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="glass-effect rounded-xl p-6">
                    <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                      <Search className="w-5 h-5 text-cyan-400" />
                      People Also Ask
                    </h4>
                    <div className="space-y-2">
                      {result.questions.map((question, index) => (
                        <div
                          key={index}
                          className="p-3 bg-gray-800/30 rounded-lg text-gray-300 text-sm hover:bg-gray-800/50 transition-colors cursor-pointer"
                        >
                          {question}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default KeywordResearchTool;
