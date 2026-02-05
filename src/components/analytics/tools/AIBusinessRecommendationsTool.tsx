import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../../utils/authStorage';
import {
  Sparkles,
  Loader2,
  Target,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  Building,
  Users,
  Calendar,
  DollarSign,
  BarChart3,
  FileText,
  Zap,
  Shield,
  Lightbulb,
  Clock,
  ArrowRight,
  ExternalLink,
  Info,
  AlertCircle,
  Award,
  Compass,
  Globe,
  Search,
  PieChart,
  Layers,
  RefreshCw,
  Plus,
  X
} from 'lucide-react';
import { useClientData } from '../../../hooks/useClientData';
import { useAppNotifications } from '../../../hooks/useAppNotifications';
import { usePersistedState, useTabState } from '../../../hooks/useSectionState';

// Type definitions for comprehensive result
interface ComprehensiveRecommendation {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  implementationSteps: string[];
  expectedOutcome: string;
  timelineWeeks: number;
  roiEstimate: string;
  difficulty: 'low' | 'medium' | 'high';
  resourcesRequired: string;
  successMetrics: string[];
  riskLevel: 'low' | 'medium' | 'high';
  riskMitigation: string | null;
  locationSpecific: string | null;
}

interface MarketInsight {
  id: number;
  type: 'opportunity' | 'threat' | 'trend' | 'disruption';
  title: string;
  description: string;
  impactLevel: 'low' | 'medium' | 'high';
  timeHorizon: 'immediate' | 'short_term' | 'long_term';
  actionRequired: string;
  confidenceLevel: 'low' | 'medium' | 'high';
  marketSize: string;
  growthPotential: string;
  regionalRelevance: string;
}

interface ContentItem {
  id: number;
  contentType: string;
  title: string;
  description: string;
  targetKeywords: string[];
  localKeywords: string[];
  targetAudience: string;
  contentObjectives: string[];
  estimatedTrafficBoost: string;
  difficulty: string;
  priority: string;
  timelineWeeks: number;
  distributionChannels: string[];
  localRelevance: string;
}

interface ComprehensiveResult {
  isComprehensive: true;
  requestDetails: {
    businessDomain: string;
    location: string;
    businessStage: string;
    analysisType: string;
    focusAreas: string[];
    currentMetrics: Record<string, any>;
    businessName: string | null;
    companySize: string | null;
    targetAudience: string | null;
    competitors: string[];
    budgetRange: string | null;
    currentChallenges: string[];
    businessGoals: string[];
    yearsInBusiness: number | null;
    timestamp: string;
  };
  recommendations: ComprehensiveRecommendation[];
  strategicInsights: {
    currentPosition: string;
    keyStrengths: string[];
    criticalGaps: string[];
    competitiveAdvantages: string[];
    strategicPriorities: string[];
    marketPositionInRegion: string;
  };
  implementationRoadmap: {
    immediateActions: string;
    shortTermGoals: string;
    longTermVision: string;
    resourceRequirements: string;
    successCheckpoints: string[];
  };
  regionalAnalysis: {
    marketMaturity: string;
    localOpportunities: string[];
    regionalChallenges: string[];
    regulatoryConsiderations: string;
  };
  marketInsights: MarketInsight[];
  competitiveLandscape: {
    marketDynamics: string;
    competitivePositioning: string;
    keyCompetitiveFactors: string[];
    marketGaps: string[];
    differentiationOpportunities: string[];
    competitiveThreats: string[];
    localVsNationalCompetitors: string;
  };
  regionalMarketAnalysis: {
    marketSize: string;
    growthRate: string;
    marketMaturity: string;
    keyMarketDrivers: string[];
    regionalBarriers: string[];
    consumerPreferences: string;
    seasonalFactors: string;
  };
  emergingTrends: Array<{
    trendName: string;
    trendDescription: string;
    adoptionTimeline: string;
    businessImplications: string;
    responseStrategy: string;
    investmentRequired: string;
    localAdoptionRate: string;
  }>;
  marketForecast: {
    next6Months: string;
    next12Months: string;
    keyLeadingIndicators: string[];
    marketRisks: string[];
    opportunityWindows: string[];
  };
  regulatoryEnvironment: {
    currentRegulations: string;
    upcomingChanges: string;
    complianceRequirements: string[];
    regulatoryRiskLevel: string;
  };
  intelligenceSummary: {
    marketAttractiveness: string;
    competitiveIntensity: string;
    innovationPace: string;
    regulatoryEnvironment: string;
    recommendedMarketStance: string;
    regionalOpportunityScore: string;
  };
  contentStrategy: ContentItem[];
  localSeoStrategy: {
    googleBusinessProfile: Record<string, any>;
    localCitations: string[];
    localLinkOpportunities: string[];
    locationPages: string;
    localSchemaMarkup: string[];
  };
  keywordOpportunities: {
    highOpportunityKeywords: string[];
    localKeywords: string[];
    longTailPotential: string[];
    competitorContentGaps: string[];
    trendingTopics: string[];
    localIntentKeywords: string[];
  };
  performanceForecast: {
    trafficGrowthPotential: string;
    localVisibilityImprovement: string;
    conversionImprovementPotential: string;
    revenueImpactEstimate: string;
    timelineExpectations: string;
    resourceRequirements: string;
  };
  aiInsights: {
    totalRecommendations: number;
    highPriorityItems: number;
    avgImplementationTime: string;
    focusCategories: string[];
    locationFocus: string;
    industryFocus: string;
    estimatedImpact: string;
    confidenceScore: number;
    analysisStatus: Record<string, boolean>;
    errorsEncountered: string[];
  };
  alerts: Array<{
    type: string;
    message: string;
    severity: string;
    timestamp: string;
  }>;
  analysisMetadata: {
    aiModelsUsed: string[];
    confidenceLevel: string;
    analysisScope: string;
    locationAnalyzed: string;
    industryAnalyzed: string;
    processingStatus: string;
    fallbackSectionsUsed: string[];
  };
  generated_at: string;
}

// Legacy result type for backwards compatibility
interface LegacyResult {
  isComprehensive?: false;
  recommendations: Array<{
    category: string;
    title: string;
    description: string;
    priority: string;
    impact: string;
    effort: string;
  }>;
  action_plan?: any[];
  summary?: string;
  generated_at: string;
}

type AIRecommendationsResult = ComprehensiveResult | LegacyResult;

// Interface for persisted AI recommendations state
interface AIRecommendationsPersistedState {
  businessDomain: string;
  location: string;
  businessName: string;
  result: AIRecommendationsResult | null;
  lastAnalyzedClientId: string | null;
  expandedRec: number | null;
}

const AIBusinessRecommendationsTool: React.FC = () => {
  // Client data
  const { clientId, clientName, website, industry: clientIndustry, location: clientLocation, hasClientData } = useClientData();
  const { error: notifyError } = useAppNotifications();

  // Use persisted state for result and key form data
  const { state: persistedState, setState: setPersistedState } = usePersistedState<AIRecommendationsPersistedState>(
    'ai-business-recommendations-tool',
    {
      businessDomain: '',
      location: '',
      businessName: '',
      result: null,
      lastAnalyzedClientId: null,
      expandedRec: null,
    },
    { ttl: 60 * 60 * 1000 } // 1 hour TTL
  );

  // Extract persisted values
  const { result, lastAnalyzedClientId, expandedRec } = persistedState;

  // Helper functions for persisted state
  const setResult = useCallback((val: AIRecommendationsResult | null) => setPersistedState({ result: val, lastAnalyzedClientId: clientId || null }), [setPersistedState, clientId]);
  const setExpandedRec = useCallback((val: number | null) => setPersistedState({ expandedRec: val }), [setPersistedState]);

  // Use persisted tab state
  const [activeTab, setActiveTab] = useTabState<'overview' | 'recommendations' | 'market' | 'strategy' | 'content' | 'roadmap'>('ai-business-recommendations-tab', 'overview');

  // Input states (local - form data resets but results persist)
  const [businessDomain, setBusinessDomain] = useState('');
  const [location, setLocation] = useState('');
  const [businessStage, setBusinessStage] = useState<string>('established');
  const [analysisType, setAnalysisType] = useState<string>('comprehensive');
  const [businessName, setBusinessName] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [competitors, setCompetitors] = useState<string[]>([]);
  const [competitorInput, setCompetitorInput] = useState('');
  const [challenges, setChallenges] = useState<string[]>([]);
  const [challengeInput, setChallengeInput] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [goalInput, setGoalInput] = useState('');
  const [monthlyRevenue, setMonthlyRevenue] = useState('');
  const [websiteVisits, setWebsiteVisits] = useState('');
  const [conversionRate, setConversionRate] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Local transient UI states
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Use backend API for proper RBAC, feature gates, and quota enforcement
  const API_BASE_URL = '/api';

  // Auto-load client data
  useEffect(() => {
    if (hasClientData) {
      if (clientIndustry) setBusinessDomain(clientIndustry);
      if (clientLocation) setLocation(clientLocation);
      if (clientName) setBusinessName(clientName);
    }
  }, [hasClientData, clientIndustry, clientLocation, clientName]);

  // Add item to array
  const addToArray = (arr: string[], setArr: (v: string[]) => void, value: string, setValue: (v: string) => void, max: number = 5) => {
    const trimmed = value.trim();
    if (trimmed && arr.length < max && !arr.includes(trimmed)) {
      setArr([...arr, trimmed]);
      setValue('');
    }
  };

  // Remove item from array
  const removeFromArray = (arr: string[], setArr: (v: string[]) => void, index: number) => {
    setArr(arr.filter((_, i) => i !== index));
  };

  // Run analysis
  const runAnalysis = async () => {
    if (!businessDomain) {
      setError('Please enter your business domain/industry');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Call backend API for proper RBAC, feature gates, and timeout handling
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/analytics-workflows/ai-recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          business_domain: businessDomain,
          location: location || 'Global',
          business_stage: businessStage,
          analysis_type: analysisType,
          focus_areas: 'comprehensive business analysis',
          current_data: {
            monthly_revenue: monthlyRevenue || undefined,
            website_visits: websiteVisits || undefined,
            conversion_rate: conversionRate || undefined,
          },
          business_name: businessName || undefined,
          target_audience: targetAudience || undefined,
          competitors: competitors.length > 0 ? competitors : undefined,
          current_challenges: challenges.length > 0 ? challenges : undefined,
          business_goals: goals.length > 0 ? goals : undefined,
        }),
      });

      // Handle HTTP errors with proper error messages
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('AI Recommendations API error:', response.status, errorData);

        // Handle feature gate / quota errors
        if (errorData.error === 'FEATURE_NOT_AVAILABLE' || errorData.code === 'UPGRADE_REQUIRED') {
          throw new Error(errorData.message || `AI Recommendations requires the ${errorData.requiredPlan || 'Growth'} plan or above.`);
        } else if (errorData.error === 'QUOTA_EXCEEDED') {
          throw new Error(errorData.message || 'You have reached your AI recommendations limit. Please upgrade your plan.');
        } else if (response.status === 401) {
          throw new Error('Please log in to use AI Recommendations.');
        }
        throw new Error(errorData.message || `Failed to generate recommendations (${response.status})`);
      }

      // Safe JSON parsing - handle non-JSON responses
      const text = await response.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('Invalid JSON response:', text.substring(0, 200));
        throw new Error('AI Recommendations service temporarily unavailable. Please try again later.');
      }

      // Check for async/production mode response from n8n (workflow not properly configured)
      if (data.message === 'Workflow was started' || data.message === 'Workflow execution finished') {
        throw new Error('The AI Recommendations workflow is still processing. Please ensure the n8n webhook is set to "Respond When Last Node Finishes" mode, not "Respond Immediately".');
      }

      // Handle backend response format (backend wraps in {success, data} or {success, error})
      if (!data.success) {
        throw new Error(data.message || data.error || 'Failed to generate recommendations');
      }

      const resultData = data.data || data;
      if (resultData && (resultData.recommendations || resultData.insights || resultData.analysis || resultData.executive_summary || resultData.isComprehensive)) {
        setResult(resultData);
        setActiveTab('overview');
      } else {
        throw new Error(data.message || 'No recommendations data returned. The workflow may not be configured correctly.');
      }
    } catch (err: any) {
      console.error('AI Recommendations error:', err);
      setError(err.message || 'Failed to generate recommendations. Please try again.');
      notifyError('Analysis Failed', err.message || 'Failed to generate recommendations');
    } finally {
      setIsLoading(false);
    }
  };

  // Helper functions
  const getPriorityColor = (priority: string) => {
    switch (priority?.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'low': return 'text-green-400 bg-green-600/20 border-green-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty?.toLowerCase()) {
      case 'low': return 'text-green-400 bg-green-600/20';
      case 'medium': return 'text-yellow-400 bg-yellow-600/20';
      case 'high': return 'text-red-400 bg-red-600/20';
      default: return 'text-gray-400 bg-gray-600/20';
    }
  };

  const getInsightTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'opportunity': return 'text-green-400 bg-green-600/20 border-green-500/30';
      case 'threat': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'trend': return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
      case 'disruption': return 'text-purple-400 bg-purple-600/20 border-purple-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'opportunity': return TrendingUp;
      case 'threat': return AlertTriangle;
      case 'trend': return Compass;
      case 'disruption': return Zap;
      default: return Info;
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'strategy': return Target;
      case 'marketing': return BarChart3;
      case 'operations': return Layers;
      case 'technology': return Globe;
      case 'revenue': return DollarSign;
      case 'talent': return Users;
      default: return Lightbulb;
    }
  };

  const isComprehensive = result && 'isComprehensive' in result && result.isComprehensive === true;
  const compResult = isComprehensive ? result as ComprehensiveResult : null;

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <div className="glass-effect rounded-xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-purple-600/20 rounded-lg">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">AI Business Recommendations</h3>
            <p className="text-sm text-gray-400">Get comprehensive strategic insights powered by AI</p>
          </div>
        </div>

        {/* Basic Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Business Domain/Industry *</label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={businessDomain}
                onChange={(e) => setBusinessDomain(e.target.value)}
                placeholder="e.g., Digital Marketing, Healthcare, E-commerce"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Location/Market</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Los Angeles, California or India"
                className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Business Stage & Analysis Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Business Stage</label>
            <select
              value={businessStage}
              onChange={(e) => setBusinessStage(e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500/50 focus:outline-none transition-colors"
            >
              <option value="pre_launch">Pre-Launch</option>
              <option value="just_launched">Just Launched</option>
              <option value="growing">Growing</option>
              <option value="established">Established</option>
              <option value="scaling">Scaling</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1.5">Analysis Depth</label>
            <div className="flex gap-2">
              {(['quick', 'comprehensive', 'focused'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setAnalysisType(type)}
                  className={`flex-1 py-3 rounded-lg text-sm font-medium transition-colors capitalize ${
                    analysisType === type
                      ? 'bg-purple-600/30 text-purple-400 border border-purple-500/30'
                      : 'bg-gray-800/50 text-gray-400 border border-gray-700 hover:border-gray-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Advanced Toggle */}
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-300 mb-4 transition-colors"
        >
          {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          {showAdvanced ? 'Hide' : 'Show'} Advanced Options
        </button>

        {/* Advanced Options */}
        <AnimatePresence>
          {showAdvanced && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              {/* Business Name & Target Audience */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Business Name</label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Your company name"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Target Audience</label>
                  <input
                    type="text"
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="e.g., Small business owners aged 30-50"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none"
                  />
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Monthly Revenue</label>
                  <input
                    type="text"
                    value={monthlyRevenue}
                    onChange={(e) => setMonthlyRevenue(e.target.value)}
                    placeholder="e.g., ₹40,00,000"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Monthly Website Visits</label>
                  <input
                    type="text"
                    value={websiteVisits}
                    onChange={(e) => setWebsiteVisits(e.target.value)}
                    placeholder="e.g., 10,000"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Conversion Rate</label>
                  <input
                    type="text"
                    value={conversionRate}
                    onChange={(e) => setConversionRate(e.target.value)}
                    placeholder="e.g., 3%"
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none"
                  />
                </div>
              </div>

              {/* Competitors */}
              <div>
                <label className="block text-sm text-gray-400 mb-1.5">Competitors (max 5)</label>
                <div className="flex flex-wrap gap-2 p-3 bg-gray-800/50 border border-gray-700 rounded-lg min-h-[52px]">
                  {competitors.map((comp, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600/20 border border-red-500/30 rounded-full text-sm text-red-300">
                      {comp}
                      <button onClick={() => removeFromArray(competitors, setCompetitors, i)} className="hover:text-white"><X className="w-3.5 h-3.5" /></button>
                    </span>
                  ))}
                  {competitors.length < 5 && (
                    <input
                      type="text"
                      value={competitorInput}
                      onChange={(e) => setCompetitorInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray(competitors, setCompetitors, competitorInput, setCompetitorInput))}
                      placeholder="Add competitor..."
                      className="flex-1 min-w-[150px] bg-transparent text-white placeholder-gray-500 focus:outline-none"
                    />
                  )}
                </div>
              </div>

              {/* Challenges & Goals */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Current Challenges</label>
                  <div className="flex flex-wrap gap-2 p-3 bg-gray-800/50 border border-gray-700 rounded-lg min-h-[52px]">
                    {challenges.map((ch, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-orange-600/20 border border-orange-500/30 rounded-full text-sm text-orange-300">
                        {ch}
                        <button onClick={() => removeFromArray(challenges, setChallenges, i)} className="hover:text-white"><X className="w-3.5 h-3.5" /></button>
                      </span>
                    ))}
                    {challenges.length < 5 && (
                      <input
                        type="text"
                        value={challengeInput}
                        onChange={(e) => setChallengeInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray(challenges, setChallenges, challengeInput, setChallengeInput))}
                        placeholder="Add challenge..."
                        className="flex-1 min-w-[120px] bg-transparent text-white placeholder-gray-500 focus:outline-none"
                      />
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1.5">Business Goals</label>
                  <div className="flex flex-wrap gap-2 p-3 bg-gray-800/50 border border-gray-700 rounded-lg min-h-[52px]">
                    {goals.map((g, i) => (
                      <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600/20 border border-green-500/30 rounded-full text-sm text-green-300">
                        {g}
                        <button onClick={() => removeFromArray(goals, setGoals, i)} className="hover:text-white"><X className="w-3.5 h-3.5" /></button>
                      </span>
                    ))}
                    {goals.length < 5 && (
                      <input
                        type="text"
                        value={goalInput}
                        onChange={(e) => setGoalInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addToArray(goals, setGoals, goalInput, setGoalInput))}
                        placeholder="Add goal..."
                        className="flex-1 min-w-[120px] bg-transparent text-white placeholder-gray-500 focus:outline-none"
                      />
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Submit Button */}
        <button
          onClick={runAnalysis}
          disabled={isLoading || !businessDomain}
          className="w-full md:w-auto px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing... (this may take 2-3 minutes)</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Generate AI Recommendations</span>
            </>
          )}
        </button>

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
            {/* Comprehensive Results */}
            {isComprehensive && compResult && (
              <>
                {/* Tab Navigation */}
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {[
                    { id: 'overview', label: 'Overview', icon: PieChart },
                    { id: 'recommendations', label: 'Recommendations', icon: Lightbulb },
                    { id: 'market', label: 'Market Analysis', icon: BarChart3 },
                    { id: 'strategy', label: 'Strategy', icon: Target },
                    { id: 'content', label: 'Content & SEO', icon: FileText },
                    { id: 'roadmap', label: 'Roadmap', icon: Calendar },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                        activeTab === tab.id
                          ? 'bg-purple-600/30 text-purple-400 border border-purple-500/30'
                          : 'bg-gray-800/50 text-gray-400 hover:text-gray-300'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Alerts */}
                {compResult.alerts.length > 0 && (
                  <div className="space-y-2">
                    {compResult.alerts.map((alert, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-lg flex items-start gap-2 text-sm ${
                          alert.severity === 'high' ? 'bg-red-600/20 border border-red-500/30 text-red-300' :
                          alert.severity === 'medium' ? 'bg-yellow-600/20 border border-yellow-500/30 text-yellow-300' :
                          'bg-blue-600/20 border border-blue-500/30 text-blue-300'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        {alert.message}
                      </div>
                    ))}
                  </div>
                )}

                {/* Overview Tab */}
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Quick Stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="glass-effect rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-purple-400">{compResult.aiInsights.totalRecommendations}</p>
                        <p className="text-sm text-gray-400">Recommendations</p>
                      </div>
                      <div className="glass-effect rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-red-400">{compResult.aiInsights.highPriorityItems}</p>
                        <p className="text-sm text-gray-400">High Priority</p>
                      </div>
                      <div className="glass-effect rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-green-400">{compResult.aiInsights.confidenceScore}%</p>
                        <p className="text-sm text-gray-400">Confidence</p>
                      </div>
                      <div className="glass-effect rounded-xl p-4 text-center">
                        <p className="text-3xl font-bold text-cyan-400">{compResult.marketInsights.length}</p>
                        <p className="text-sm text-gray-400">Market Insights</p>
                      </div>
                    </div>

                    {/* Strategic Insights */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Target className="w-5 h-5 text-purple-400" />
                        Strategic Position
                      </h4>
                      <p className="text-gray-300 mb-4">{compResult.strategicInsights.currentPosition}</p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="text-sm font-medium text-green-400 mb-2 flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" /> Key Strengths
                          </h5>
                          <ul className="space-y-1">
                            {compResult.strategicInsights.keyStrengths.map((s, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h5 className="text-sm font-medium text-red-400 mb-2 flex items-center gap-1">
                            <AlertTriangle className="w-4 h-4" /> Critical Gaps
                          </h5>
                          <ul className="space-y-1">
                            {compResult.strategicInsights.criticalGaps.map((g, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {g}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Intelligence Summary */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <Award className="w-5 h-5 text-yellow-400" />
                        Market Intelligence Summary
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-sm text-gray-400">Market Attractiveness</p>
                          <p className="text-lg font-semibold text-white capitalize">{compResult.intelligenceSummary.marketAttractiveness}</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-sm text-gray-400">Competition</p>
                          <p className="text-lg font-semibold text-white capitalize">{compResult.intelligenceSummary.competitiveIntensity}</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg text-center">
                          <p className="text-sm text-gray-400">Opportunity Score</p>
                          <p className="text-lg font-semibold text-purple-400">{compResult.intelligenceSummary.regionalOpportunityScore}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Recommendations Tab */}
                {activeTab === 'recommendations' && (
                  <div className="space-y-4">
                    {compResult.recommendations.map((rec, i) => {
                      const CategoryIcon = getCategoryIcon(rec.category);
                      const isExpanded = expandedRec === rec.id;

                      return (
                        <div key={rec.id} className="glass-effect rounded-xl overflow-hidden">
                          <button
                            onClick={() => setExpandedRec(isExpanded ? null : rec.id)}
                            className="w-full p-4 flex items-start gap-4 text-left hover:bg-gray-800/30 transition-colors"
                          >
                            <div className="p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
                              <CategoryIcon className="w-5 h-5 text-purple-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="text-xs text-gray-400 capitalize">{rec.category}</span>
                                <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getPriorityColor(rec.priority)}`}>
                                  {rec.priority}
                                </span>
                                <span className={`px-2 py-0.5 rounded text-xs font-medium ${getDifficultyColor(rec.difficulty)}`}>
                                  {rec.difficulty} difficulty
                                </span>
                              </div>
                              <h5 className="font-medium text-white mb-1">{rec.title}</h5>
                              <p className="text-sm text-gray-400 line-clamp-2">{rec.description}</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-sm text-gray-400">{rec.timelineWeeks} weeks</span>
                              {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                            </div>
                          </button>

                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="border-t border-gray-700/50"
                              >
                                <div className="p-4 space-y-4">
                                  {/* Implementation Steps */}
                                  {rec.implementationSteps.length > 0 && (
                                    <div>
                                      <h6 className="text-sm font-medium text-gray-300 mb-2">Implementation Steps</h6>
                                      <ol className="space-y-1">
                                        {rec.implementationSteps.map((step, j) => (
                                          <li key={j} className="flex items-start gap-2 text-sm text-gray-400">
                                            <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center bg-purple-600/20 rounded-full text-xs text-purple-400">{j + 1}</span>
                                            {step}
                                          </li>
                                        ))}
                                      </ol>
                                    </div>
                                  )}

                                  {/* Expected Outcome & ROI */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-3 bg-gray-800/30 rounded-lg">
                                      <p className="text-xs text-gray-400 mb-1">Expected Outcome</p>
                                      <p className="text-sm text-green-300">{rec.expectedOutcome}</p>
                                    </div>
                                    <div className="p-3 bg-gray-800/30 rounded-lg">
                                      <p className="text-xs text-gray-400 mb-1">ROI Estimate</p>
                                      <p className="text-sm text-cyan-300">{rec.roiEstimate}</p>
                                    </div>
                                  </div>

                                  {/* Resources & Metrics */}
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <p className="text-xs text-gray-400 mb-1">Resources Required</p>
                                      <p className="text-sm text-gray-300">{rec.resourcesRequired}</p>
                                    </div>
                                    {rec.successMetrics.length > 0 && (
                                      <div>
                                        <p className="text-xs text-gray-400 mb-1">Success Metrics</p>
                                        <div className="flex flex-wrap gap-1">
                                          {rec.successMetrics.map((m, j) => (
                                            <span key={j} className="px-2 py-0.5 bg-blue-600/20 rounded text-xs text-blue-300">{m}</span>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>

                                  {/* Location Specific */}
                                  {rec.locationSpecific && (
                                    <div className="p-3 bg-purple-600/10 border border-purple-500/20 rounded-lg">
                                      <p className="text-xs text-purple-400 mb-1 flex items-center gap-1">
                                        <MapPin className="w-3 h-3" /> Location-Specific Insight
                                      </p>
                                      <p className="text-sm text-gray-300">{rec.locationSpecific}</p>
                                    </div>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Market Tab */}
                {activeTab === 'market' && (
                  <div className="space-y-6">
                    {/* Market Insights */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Market Insights</h4>
                      <div className="space-y-4">
                        {compResult.marketInsights.map((insight, i) => {
                          const InsightIcon = getInsightIcon(insight.type);
                          return (
                            <div key={insight.id} className={`p-4 rounded-lg border ${getInsightTypeColor(insight.type)}`}>
                              <div className="flex items-start gap-3">
                                <InsightIcon className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="text-xs uppercase font-medium">{insight.type}</span>
                                    <span className="text-xs text-gray-400">• {insight.timeHorizon.replace('_', ' ')}</span>
                                  </div>
                                  <h5 className="font-medium text-white mb-1">{insight.title}</h5>
                                  <p className="text-sm text-gray-300 mb-2">{insight.description}</p>
                                  <p className="text-sm text-cyan-300"><strong>Action:</strong> {insight.actionRequired}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Competitive Landscape */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Competitive Landscape</h4>
                      <p className="text-gray-300 mb-4">{compResult.competitiveLandscape.marketDynamics}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="text-sm font-medium text-green-400 mb-2">Market Gaps</h5>
                          <ul className="space-y-1">
                            {compResult.competitiveLandscape.marketGaps.map((g, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {g}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h5 className="text-sm font-medium text-red-400 mb-2">Threats</h5>
                          <ul className="space-y-1">
                            {compResult.competitiveLandscape.competitiveThreats.map((t, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {t}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Market Forecast */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Market Forecast</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-gray-800/30 rounded-lg">
                          <p className="text-xs text-gray-400 mb-1">Next 6 Months</p>
                          <p className="text-sm text-gray-300">{compResult.marketForecast.next6Months}</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg">
                          <p className="text-xs text-gray-400 mb-1">Next 12 Months</p>
                          <p className="text-sm text-gray-300">{compResult.marketForecast.next12Months}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Strategy Tab */}
                {activeTab === 'strategy' && (
                  <div className="space-y-6">
                    {/* Strategic Priorities */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Strategic Priorities</h4>
                      <div className="space-y-2">
                        {compResult.strategicInsights.strategicPriorities.map((p, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg">
                            <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center bg-purple-600/30 rounded-full text-sm text-purple-400 font-medium">{i + 1}</span>
                            <span className="text-gray-300">{p}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Competitive Advantages */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Competitive Advantages</h4>
                      <div className="space-y-2">
                        {compResult.strategicInsights.competitiveAdvantages.map((a, i) => (
                          <div key={i} className="flex items-start gap-2 text-sm text-gray-300">
                            <Award className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                            {a}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Regional Analysis */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-purple-400" />
                        Regional Analysis: {compResult.requestDetails.location}
                      </h4>
                      <p className="text-gray-300 mb-4"><strong>Market Maturity:</strong> {compResult.regionalAnalysis.marketMaturity}</p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="text-sm font-medium text-green-400 mb-2">Local Opportunities</h5>
                          <ul className="space-y-1">
                            {compResult.regionalAnalysis.localOpportunities.map((o, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {o}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h5 className="text-sm font-medium text-orange-400 mb-2">Regional Challenges</h5>
                          <ul className="space-y-1">
                            {compResult.regionalAnalysis.regionalChallenges.map((c, i) => (
                              <li key={i} className="text-sm text-gray-300 pl-4">• {c}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Content & SEO Tab */}
                {activeTab === 'content' && (
                  <div className="space-y-6">
                    {/* Content Strategy */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Content Strategy</h4>
                      <div className="space-y-4">
                        {compResult.contentStrategy.slice(0, 5).map((content, i) => (
                          <div key={content.id} className="p-4 bg-gray-800/30 rounded-lg">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <span className="text-xs text-gray-400 capitalize">{content.contentType.replace('_', ' ')}</span>
                                <h5 className="font-medium text-white">{content.title}</h5>
                              </div>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(content.priority)}`}>
                                {content.priority}
                              </span>
                            </div>
                            <p className="text-sm text-gray-400 mb-2">{content.description}</p>
                            <div className="flex flex-wrap gap-1">
                              {content.targetKeywords.slice(0, 3).map((kw, j) => (
                                <span key={j} className="px-2 py-0.5 bg-blue-600/20 rounded text-xs text-blue-300">{kw}</span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Keyword Opportunities */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Keyword Opportunities</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="text-sm font-medium text-green-400 mb-2">High Opportunity</h5>
                          <div className="flex flex-wrap gap-1">
                            {compResult.keywordOpportunities.highOpportunityKeywords.slice(0, 8).map((kw, i) => (
                              <span key={i} className="px-2 py-1 bg-green-600/20 border border-green-500/30 rounded text-sm text-green-300">{kw}</span>
                            ))}
                          </div>
                        </div>
                        <div>
                          <h5 className="text-sm font-medium text-purple-400 mb-2">Local Keywords</h5>
                          <div className="flex flex-wrap gap-1">
                            {compResult.keywordOpportunities.localKeywords.slice(0, 8).map((kw, i) => (
                              <span key={i} className="px-2 py-1 bg-purple-600/20 border border-purple-500/30 rounded text-sm text-purple-300">{kw}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Performance Forecast */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Expected Performance Impact</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-gray-800/30 rounded-lg">
                          <p className="text-xs text-gray-400 mb-1">Traffic Growth Potential</p>
                          <p className="text-lg font-semibold text-green-400">{compResult.performanceForecast.trafficGrowthPotential}</p>
                        </div>
                        <div className="p-3 bg-gray-800/30 rounded-lg">
                          <p className="text-xs text-gray-400 mb-1">Conversion Improvement</p>
                          <p className="text-lg font-semibold text-cyan-400">{compResult.performanceForecast.conversionImprovementPotential}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Roadmap Tab */}
                {activeTab === 'roadmap' && (
                  <div className="space-y-6">
                    {/* Implementation Roadmap */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Implementation Roadmap</h4>
                      <div className="space-y-4">
                        <div className="p-4 bg-red-600/10 border-l-4 border-red-500 rounded-r-lg">
                          <h5 className="text-sm font-medium text-red-400 mb-1">Immediate Actions (0-4 weeks)</h5>
                          <p className="text-gray-300">{compResult.implementationRoadmap.immediateActions}</p>
                        </div>
                        <div className="p-4 bg-yellow-600/10 border-l-4 border-yellow-500 rounded-r-lg">
                          <h5 className="text-sm font-medium text-yellow-400 mb-1">Short-Term Goals (1-3 months)</h5>
                          <p className="text-gray-300">{compResult.implementationRoadmap.shortTermGoals}</p>
                        </div>
                        <div className="p-4 bg-green-600/10 border-l-4 border-green-500 rounded-r-lg">
                          <h5 className="text-sm font-medium text-green-400 mb-1">Long-Term Vision (6-12 months)</h5>
                          <p className="text-gray-300">{compResult.implementationRoadmap.longTermVision}</p>
                        </div>
                      </div>
                    </div>

                    {/* Success Checkpoints */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Success Checkpoints</h4>
                      <div className="space-y-3">
                        {compResult.implementationRoadmap.successCheckpoints.map((cp, i) => (
                          <div key={i} className="flex items-start gap-3 p-3 bg-gray-800/30 rounded-lg">
                            <CheckCircle2 className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                            <span className="text-gray-300">{cp}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Resource Requirements */}
                    <div className="glass-effect rounded-xl p-6">
                      <h4 className="text-lg font-semibold text-white mb-4">Resource Requirements</h4>
                      <p className="text-gray-300">{compResult.implementationRoadmap.resourceRequirements}</p>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Legacy Simple Results */}
            {!isComprehensive && result && (
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-lg font-semibold text-white mb-4">Recommendations</h4>
                <div className="space-y-4">
                  {(result as LegacyResult).recommendations.map((rec, i) => (
                    <div key={i} className="p-4 bg-gray-800/30 rounded-lg">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-purple-600/20 rounded-lg">
                          <Lightbulb className="w-4 h-4 text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs text-gray-400">{rec.category}</span>
                            <span className={`px-2 py-0.5 rounded text-xs font-medium border ${getPriorityColor(rec.priority)}`}>
                              {rec.priority}
                            </span>
                          </div>
                          <h5 className="font-medium text-white mb-1">{rec.title}</h5>
                          <p className="text-sm text-gray-400">{rec.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AIBusinessRecommendationsTool;
