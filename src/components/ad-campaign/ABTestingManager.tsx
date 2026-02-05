import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import { getAuthToken } from '../../utils/authStorage';
import { useToast } from '../../contexts/ToastContext';
import {
  TestTube, BarChart3, TrendingUp, TrendingDown, Zap, Clock,
  Target, Users, DollarSign, Eye, MousePointer, ShoppingCart,
  Heart, Share2, MessageSquare, Award, AlertTriangle, CheckCircle,
  XCircle, Play, Pause, Square, RotateCcw, Settings, Filter,
  Plus, Search, Calendar, Percent, ArrowRight, ArrowDown, ArrowUp,
  Info, ExternalLink, Download, Upload, Copy, Edit, Trash2,
  PieChart, LineChart, Activity, Lightbulb, Flag, Star, Sparkles, Loader, X
} from 'lucide-react';
import axios from 'axios';

interface ABTestingManagerProps {
  campaignId?: string;
  onTestComplete?: (testData: ABTestData) => void;
}

interface ABTestData {
  id: string;
  name: string;
  status: 'draft' | 'running' | 'paused' | 'completed' | 'stopped';
  type: 'ad_creative' | 'audience' | 'placement' | 'bid_strategy' | 'landing_page' | 'ad_copy';
  objective: string;
  startDate: string;
  endDate?: string;
  duration: number;
  budget: number;
  confidenceLevel: number;
  significance: number;
  variations: TestVariation[];
  metrics: TestMetrics;
  results?: TestResults;
  recommendations?: string[];
}

interface TestVariation {
  id: string;
  name: string;
  description: string;
  traffic: number;
  isControl: boolean;
  status: 'active' | 'inactive';
  configuration: any;
}

interface TestMetrics {
  primaryMetric: string;
  secondaryMetrics: string[];
  conversionGoals: ConversionGoal[];
}

interface ConversionGoal {
  id: string;
  name: string;
  type: 'click' | 'conversion' | 'purchase' | 'signup' | 'view' | 'engagement';
  value?: number;
  weight: number;
}

interface TestResults {
  duration: number;
  impressions: { [key: string]: number };
  clicks: { [key: string]: number };
  conversions: { [key: string]: number };
  cost: { [key: string]: number };
  ctr: { [key: string]: number };
  cpc: { [key: string]: number };
  cpa: { [key: string]: number };
  roas: { [key: string]: number };
  winner?: string;
  winnerLift: number;
  statisticalSignificance: boolean;
}

const ABTestingManager: React.FC<ABTestingManagerProps> = ({
  campaignId,
  onTestComplete
}) => {
  const toast = useToast();
  const [activeTab, setActiveTab] = useTabState('ad-ab-testing-tab', 'overview');
  const [tests, setTests] = useState<ABTestData[]>([]);
  const [selectedTest, setSelectedTest] = useState<ABTestData | null>(null);
  const [showCreateTest, setShowCreateTest] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('created_date');
  const [showAIAnalysis, setShowAIAnalysis] = useState(false);
  const [aiAnalysisLoading, setAiAnalysisLoading] = useState(false);
  const [aiAnalysisError, setAiAnalysisError] = useState('');
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch A/B tests from API
  useEffect(() => {
    const fetchTests = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = getAuthToken();
        const response = await axios.get('/api/ab-testing/tests', {
          headers: {
            Authorization: token ? `Bearer ${token}` : '',
            'Content-Type': 'application/json'
          },
          params: campaignId ? { campaign_id: campaignId } : {}
        });

        if (response.data.success) {
          // Transform API response to component format
          const apiTests = (response.data.tests || []).map((test: any) => ({
            id: test.id || test._id,
            name: test.name,
            status: test.status,
            type: test.type,
            objective: test.metrics?.success_metric || 'conversions',
            startDate: test.started_at || test.created_at,
            endDate: test.ended_at,
            duration: test.duration_hours ? Math.ceil(test.duration_hours / 24) : 14,
            budget: test.budget || 0,
            confidenceLevel: test.auto_stop_significance ? test.auto_stop_significance * 100 : 95,
            significance: test.results?.significance?.pValue ? (1 - test.results.significance.pValue) * 100 : 0,
            variations: (test.variants || []).map((v: any) => ({
              id: v.id || v._id,
              name: v.name,
              description: v.description || '',
              traffic: v.traffic_percentage || 50,
              isControl: v.is_control || false,
              status: 'active',
              configuration: v.content || {}
            })),
            metrics: {
              primaryMetric: test.metrics?.success_metric || 'conversions',
              secondaryMetrics: test.metrics?.secondary_metrics || ['ctr', 'cpc', 'roas'],
              conversionGoals: []
            },
            results: test.results ? {
              duration: test.results.duration || 0,
              impressions: test.results.impressions || {},
              clicks: test.results.clicks || {},
              conversions: test.results.conversions || {},
              cost: test.results.cost || {},
              ctr: test.results.ctr || {},
              cpc: test.results.cpc || {},
              cpa: test.results.cpa || {},
              roas: test.results.roas || {},
              winner: test.results.winner,
              winnerLift: test.results.winner_lift || 0,
              statisticalSignificance: test.results.significance?.isSignificant || false
            } : undefined,
            recommendations: test.recommendations || []
          }));

          setTests(apiTests);
        }
      } catch (err: any) {
        console.error('Failed to fetch A/B tests:', err);
        setError(err.response?.data?.error || 'Failed to load A/B tests');
        setTests([]); // Clear tests on error
      } finally {
        setLoading(false);
      }
    };

    fetchTests();
  }, [campaignId]);

  // Select first test when tests change
  useEffect(() => {
    if (tests.length > 0 && !selectedTest) {
      setSelectedTest(tests[0]);
    }
  }, [tests, selectedTest]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'text-purple-400 bg-purple-900/30 border border-purple-500/30';
      case 'completed': return 'text-green-400 bg-green-900/30 border border-green-500/30';
      case 'paused': return 'text-gray-400 bg-gray-900/30 border border-gray-500/30';
      case 'draft': return 'text-gray-400 bg-gray-800/50 border border-gray-600/30';
      case 'stopped': return 'text-red-400 bg-red-900/30 border border-red-500/30';
      default: return 'text-gray-400 bg-gray-800/50 border border-gray-600/30';
    }
  };

  const getTestTypeIcon = (type: string) => {
    switch (type) {
      case 'ad_creative': return TestTube;
      case 'audience': return Users;
      case 'placement': return Target;
      case 'bid_strategy': return DollarSign;
      case 'landing_page': return ExternalLink;
      case 'ad_copy': return Edit;
      default: return TestTube;
    }
  };

  const getMetricIcon = (metric: string) => {
    switch (metric) {
      case 'conversions': return ShoppingCart;
      case 'clicks': return MousePointer;
      case 'impressions': return Eye;
      case 'ctr': return Target;
      case 'cpc': return DollarSign;
      case 'cpa': return TrendingDown;
      case 'roas': return TrendingUp;
      case 'reach': return Users;
      case 'engagement': return Heart;
      default: return BarChart3;
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toFixed(0);
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(num);
  };

  const formatPercentage = (num: number) => {
    return `${num.toFixed(2)}%`;
  };

  const handleAnalyzeWithAI = async (test: ABTestData) => {
    setShowAIAnalysis(true);
    setAiAnalysisLoading(true);
    setAiAnalysisError('');
    setAiInsights(null);

    try {
      const token = getAuthToken();
      const API_URL = '';

      const response = await axios.post(
        `${API_URL}/api/ab-testing/analyze`,
        {
          testId: test.id,
          testName: test.name,
          testType: test.type,
          variations: test.variations,
          results: test.results,
          metrics: test.metrics,
          objective: test.objective,
          duration: test.duration,
          budget: test.budget
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );

      if (response.data && response.data.analysis) {
        setAiInsights(response.data.analysis);
      } else {
        setAiInsights(response.data);
      }
    } catch (error: any) {
      console.error('AI Analysis error:', error);
      setAiAnalysisError(
        error.response?.data?.message ||
        error.message ||
        'Failed to generate AI analysis. Please try again.'
      );
    } finally {
      setAiAnalysisLoading(false);
    }
  };

  const filteredTests = tests
    .filter(test => test.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(test => filterStatus === 'all' || test.status === filterStatus);

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3 },
    { id: 'active', name: 'Active Tests', icon: Play },
    { id: 'results', name: 'Results', icon: Award },
    { id: 'insights', name: 'Insights', icon: Lightbulb }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <TestTube className="w-8 h-8 text-blue-500" />
            A/B Testing Manager
          </h2>
          <p className="text-gray-400 mt-1">
            Design, run, and analyze split tests to optimize campaign performance
          </p>
        </div>
        <button
          onClick={() => setShowCreateTest(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Test
        </button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-effect rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Tests</p>
              <p className="text-2xl font-bold text-white">
                {tests.filter(t => t.status === 'running').length}
              </p>
            </div>
            <div className="p-3 bg-purple-900/30 rounded-lg border border-purple-500/30">
              <Play className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Completed Tests</p>
              <p className="text-2xl font-bold text-white">
                {tests.filter(t => t.status === 'completed').length}
              </p>
            </div>
            <div className="p-3 bg-blue-900/30 border border-blue-500/30 rounded-lg">
              <CheckCircle className="w-6 h-6 text-blue-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-effect rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Avg. Improvement</p>
              <p className="text-2xl font-bold text-green-400">
                +{((tests.filter(t => t.results?.winnerLift).reduce((acc, t) => acc + (t.results?.winnerLift || 0), 0)) / tests.filter(t => t.results?.winnerLift).length || 0).toFixed(1)}%
              </p>
            </div>
            <div className="p-3 bg-purple-900/30 rounded-lg border border-purple-500/30">
              <TrendingUp className="w-6 h-6 text-green-400" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-effect rounded-lg p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Total Budget</p>
              <p className="text-2xl font-bold text-white">
                {formatCurrency(tests.reduce((acc, t) => acc + t.budget, 0))}
              </p>
            </div>
            <div className="p-3 bg-purple-900/30 border border-purple-500/30 rounded-lg">
              <DollarSign className="w-6 h-6 text-purple-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-purple-500/20">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-purple-500 text-purple-400'
                  : 'border-transparent text-gray-400 hover:text-gray-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.name}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search tests..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-gray-400"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 bg-gray-800/50 border border-gray-600/30 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                >
                  <option value="all">All Status</option>
                  <option value="running">Running</option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              {/* Tests List */}
              <div className="space-y-4">
                {filteredTests.map((test) => (
                  <motion.div
                    key={test.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-effect rounded-lg p-6 hover:bg-gray-800/30 transition-all cursor-pointer"
                    onClick={() => setSelectedTest(test)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-purple-900/30 rounded-lg border border-purple-500/30">
                          {React.createElement(getTestTypeIcon(test.type), {
                            className: "w-5 h-5 text-purple-400"
                          })}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-white">
                              {test.name}
                            </h3>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(test.status)}`}>
                              {test.status}
                            </span>
                          </div>
                          <p className="text-sm text-gray-400 mb-3">
                            {test.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} •
                            {test.variations.length} variations •
                            {test.duration} days •
                            {formatCurrency(test.budget)} budget
                          </p>

                          {test.results && (
                            <div className="flex items-center gap-6 text-sm">
                              <div className="flex items-center gap-1">
                                <Eye className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-400">
                                  {formatNumber(Object.values(test.results.impressions).reduce((a, b) => a + b, 0))} impressions
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <MousePointer className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-400">
                                  {formatNumber(Object.values(test.results.clicks).reduce((a, b) => a + b, 0))} clicks
                                </span>
                              </div>
                              {test.results.winner && (
                                <div className="flex items-center gap-1">
                                  <TrendingUp className="w-4 h-4 text-green-500" />
                                  <span className="text-green-400 font-medium">
                                    +{test.results.winnerLift.toFixed(1)}% lift
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {test.status === 'running' && (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                          <span className="text-sm text-green-400">
                            {test.significance}% significance
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Active Tests Tab */}
          {activeTab === 'active' && (
            <div className="space-y-6">
              {tests.filter(t => t.status === 'running').map((test) => (
                <motion.div
                  key={test.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-lg p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="font-semibold text-white text-lg">
                        {test.name}
                      </h3>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-sm text-gray-400">
                          Day {test.results?.duration || 0} of {test.duration}
                        </span>
                        <span className="text-sm text-gray-400">
                          {test.significance}% significance
                        </span>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                          test.results?.statisticalSignificance
                            ? 'bg-green-900/30 text-green-400 border border-green-500/30'
                            : 'bg-yellow-900/30 text-yellow-400 border border-yellow-500/30'
                        }`}>
                          {test.results?.statisticalSignificance ? 'Significant' : 'Not Significant'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-gray-400 hover:text-gray-300">
                        <Pause className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-gray-300">
                        <Square className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-gray-300">
                        <Settings className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-gray-400 mb-2">
                      <span>Test Progress</span>
                      <span>{((test.results?.duration || 0) / test.duration * 100).toFixed(0)}%</span>
                    </div>
                    <div className="w-full bg-gray-700/50 rounded-full h-2">
                      <div
                        className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(test.results?.duration || 0) / test.duration * 100}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Variations Performance */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {test.variations.map((variation) => (
                      <div
                        key={variation.id}
                        className={`p-4 rounded-lg border ${
                          variation.isControl
                            ? 'border-purple-500/30 bg-purple-900/20'
                            : 'border-gray-600/30 bg-gray-800/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-medium text-white">
                            {variation.name}
                            {variation.isControl && (
                              <span className="ml-2 px-2 py-1 bg-purple-900/30 text-purple-400 text-xs rounded-full border border-purple-500/30">
                                Control
                              </span>
                            )}
                          </h4>
                          <span className="text-sm text-gray-400">
                            {variation.traffic}% traffic
                          </span>
                        </div>

                        {test.results && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Impressions</span>
                              <span className="font-medium text-white">
                                {formatNumber(test.results.impressions[variation.id] || 0)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Clicks</span>
                              <span className="font-medium text-white">
                                {formatNumber(test.results.clicks[variation.id] || 0)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">CTR</span>
                              <span className="font-medium text-white">
                                {formatPercentage(test.results.ctr[variation.id] || 0)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-400">Conversions</span>
                              <span className={`font-medium ${
                                test.results.winner === variation.id
                                  ? 'text-green-400'
                                  : 'text-white'
                              }`}>
                                {test.results.conversions[variation.id] || 0}
                                {test.results.winner === variation.id && (
                                  <span className="ml-2 text-xs">👑 Winner</span>
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Recommendations */}
                  {test.recommendations && test.recommendations.length > 0 && (
                    <div className="mt-6 p-4 bg-yellow-900/30 border border-yellow-500/30 rounded-lg">
                      <div className="flex items-start gap-3">
                        <Lightbulb className="w-5 h-5 text-yellow-400 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-yellow-400 mb-2">
                            Recommendations
                          </h4>
                          <ul className="space-y-1 text-sm text-yellow-400">
                            {test.recommendations.map((rec, index) => (
                              <li key={index} className="flex items-start gap-2">
                                <span className="text-yellow-500 mt-1">•</span>
                                <span>{rec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          {/* Results Tab */}
          {activeTab === 'results' && selectedTest?.results && (
            <div className="space-y-6">
              <div className="glass-effect rounded-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-white text-lg">
                    {selectedTest.name} - Test Results
                  </h3>
                  <button
                    onClick={() => handleAnalyzeWithAI(selectedTest)}
                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all shadow-lg hover:shadow-purple-500/50"
                  >
                    <Sparkles className="w-4 h-4" />
                    Analyze with AI
                  </button>
                </div>

                {/* Winner Announcement */}
                {selectedTest.results.winner && (
                  <div className="mb-6 p-4 bg-green-900/30 border border-green-500/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Award className="w-6 h-6 text-green-400" />
                      <div>
                        <h4 className="font-medium text-green-400">
                          Test Winner Identified!
                        </h4>
                        <p className="text-sm text-green-400 mt-1">
                          {selectedTest.variations.find(v => v.id === selectedTest.results?.winner)?.name}
                          {' '}shows {selectedTest.results.winnerLift.toFixed(1)}% improvement with{' '}
                          {selectedTest.results.statisticalSignificance ? 'statistical significance' : 'insufficient significance'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Metrics Comparison */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-medium text-white mb-4">Performance Metrics</h4>
                    <div className="space-y-4">
                      {['impressions', 'clicks', 'conversions', 'cost'].map((metric) => (
                        <div key={metric} className="p-3 bg-gray-800/50 border border-gray-600/30 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-white capitalize">
                              {metric}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {selectedTest.variations.map((variation) => (
                              <div key={variation.id} className="flex items-center justify-between">
                                <span className="text-sm text-gray-400">
                                  {variation.name}
                                </span>
                                <span className={`text-sm font-medium ${
                                  selectedTest.results?.winner === variation.id
                                    ? 'text-green-400'
                                    : 'text-white'
                                }`}>
                                  {metric === 'cost'
                                    ? formatCurrency((selectedTest.results as any)[metric][variation.id] || 0)
                                    : formatNumber((selectedTest.results as any)[metric][variation.id] || 0)
                                  }
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-medium text-white mb-4">Efficiency Metrics</h4>
                    <div className="space-y-4">
                      {['ctr', 'cpc', 'cpa', 'roas'].map((metric) => (
                        <div key={metric} className="p-3 bg-gray-800/50 border border-gray-600/30 rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-white uppercase">
                              {metric}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {selectedTest.variations.map((variation) => (
                              <div key={variation.id} className="flex items-center justify-between">
                                <span className="text-sm text-gray-400">
                                  {variation.name}
                                </span>
                                <span className={`text-sm font-medium ${
                                  selectedTest.results?.winner === variation.id
                                    ? 'text-green-400'
                                    : 'text-white'
                                }`}>
                                  {metric === 'ctr'
                                    ? formatPercentage((selectedTest.results as any)[metric][variation.id] || 0)
                                    : metric === 'cpc' || metric === 'cpa'
                                    ? formatCurrency((selectedTest.results as any)[metric][variation.id] || 0)
                                    : `${((selectedTest.results as any)[metric][variation.id] || 0).toFixed(2)}x`
                                  }
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Insights Tab */}
          {activeTab === 'insights' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Test Performance Summary */}
                <div className="glass-effect rounded-lg p-6">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <PieChart className="w-5 h-5 text-blue-500" />
                    Test Performance Summary
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-green-900/30 border border-green-500/30 rounded-lg">
                      <span className="text-sm text-green-400">Successful Tests</span>
                      <span className="font-medium text-green-400">
                        {tests.filter(t => t.results?.statisticalSignificance).length} / {tests.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                      <span className="text-sm text-blue-400">Average Test Duration</span>
                      <span className="font-medium text-blue-400">
                        {(tests.reduce((acc, t) => acc + t.duration, 0) / tests.length).toFixed(0)} days
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-purple-900/30 border border-purple-500/30 rounded-lg">
                      <span className="text-sm text-purple-400">Total Budget Tested</span>
                      <span className="font-medium text-purple-400">
                        {formatCurrency(tests.reduce((acc, t) => acc + t.budget, 0))}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Key Learnings */}
                <div className="glass-effect rounded-lg p-6">
                  <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-yellow-500" />
                    Key Learnings
                  </h3>
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 bg-yellow-900/30 border border-yellow-500/30 rounded-lg">
                      <Star className="w-4 h-4 text-yellow-500 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-yellow-400">
                          Festive themes increase conversions
                        </p>
                        <p className="text-xs text-yellow-400 mt-1">
                          Holiday-themed creatives showed 29% lift
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-green-900/30 border border-green-500/30 rounded-lg">
                      <Star className="w-4 h-4 text-green-500 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-green-400">
                          Lookalike audiences outperform broad targeting
                        </p>
                        <p className="text-xs text-green-400 mt-1">
                          134% improvement in ROAS
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 p-3 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                      <Star className="w-4 h-4 text-blue-500 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-blue-400">
                          Mobile placement drives higher CTR
                        </p>
                        <p className="text-xs text-blue-400 mt-1">
                          Average 18% higher click-through rate
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="glass-effect rounded-lg p-6">
                <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-orange-500" />
                  Optimization Recommendations
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-orange-900/30 border border-orange-500/30 rounded-lg">
                    <h4 className="font-medium text-orange-400 mb-2">
                      Creative Testing
                    </h4>
                    <ul className="text-sm text-orange-400 space-y-1">
                      <li>• Test seasonal variations quarterly</li>
                      <li>• A/B test color schemes and imagery</li>
                      <li>• Try video vs static creative formats</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg">
                    <h4 className="font-medium text-green-400 mb-2">
                      Audience Optimization
                    </h4>
                    <ul className="text-sm text-green-400 space-y-1">
                      <li>• Expand lookalike audience testing</li>
                      <li>• Test interest vs behavior targeting</li>
                      <li>• Experiment with audience exclusions</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                    <h4 className="font-medium text-blue-400 mb-2">
                      Bid Strategy
                    </h4>
                    <ul className="text-sm text-blue-400 space-y-1">
                      <li>• Test target CPA vs maximize conversions</li>
                      <li>• Compare manual vs automated bidding</li>
                      <li>• Test different optimization windows</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-purple-900/30 border border-purple-500/30 rounded-lg">
                    <h4 className="font-medium text-purple-400 mb-2">
                      Landing Page
                    </h4>
                    <ul className="text-sm text-purple-400 space-y-1">
                      <li>• Test different page layouts</li>
                      <li>• A/B test call-to-action buttons</li>
                      <li>• Optimize for mobile experience</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* AI Analysis Modal */}
      <AnimatePresence>
        {showAIAnalysis && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => !aiAnalysisLoading && setShowAIAnalysis(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 border border-purple-500/30 rounded-xl p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-purple-400" />
                  AI Analysis
                </h3>
                <button
                  onClick={() => setShowAIAnalysis(false)}
                  disabled={aiAnalysisLoading}
                  className="p-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Loading State */}
              {aiAnalysisLoading && (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loader className="w-12 h-12 text-purple-400 animate-spin mb-4" />
                  <p className="text-gray-400 text-lg">Analyzing test data with AI...</p>
                  <p className="text-gray-500 text-sm mt-2">This may take a moment</p>
                </div>
              )}

              {/* Error State */}
              {aiAnalysisError && !aiAnalysisLoading && (
                <div className="p-4 bg-red-900/30 border border-red-500/30 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-400 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-red-400 mb-1">Analysis Failed</h4>
                      <p className="text-sm text-red-400">{aiAnalysisError}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Insights Display */}
              {aiInsights && !aiAnalysisLoading && (
                <div className="space-y-6">
                  {/* Summary */}
                  {aiInsights.summary && (
                    <div className="p-4 bg-purple-900/30 border border-purple-500/30 rounded-lg">
                      <h4 className="font-semibold text-purple-400 mb-2 flex items-center gap-2">
                        <Award className="w-5 h-5" />
                        Summary
                      </h4>
                      <p className="text-white text-sm leading-relaxed">{aiInsights.summary}</p>
                    </div>
                  )}

                  {/* Winner Analysis */}
                  {aiInsights.winner && (
                    <div className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg">
                      <h4 className="font-semibold text-green-400 mb-3 flex items-center gap-2">
                        <Star className="w-5 h-5" />
                        Winner Analysis
                      </h4>
                      <div className="space-y-2 text-sm">
                        <p className="text-green-400">
                          <strong>Variant:</strong> {aiInsights.winner.name}
                        </p>
                        <p className="text-green-400">
                          <strong>Performance Lift:</strong> {aiInsights.winner.lift}
                        </p>
                        {aiInsights.winner.reason && (
                          <p className="text-green-400 mt-2">{aiInsights.winner.reason}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Key Insights */}
                  {aiInsights.insights && aiInsights.insights.length > 0 && (
                    <div className="p-4 bg-blue-900/30 border border-blue-500/30 rounded-lg">
                      <h4 className="font-semibold text-blue-400 mb-3 flex items-center gap-2">
                        <Lightbulb className="w-5 h-5" />
                        Key Insights
                      </h4>
                      <ul className="space-y-2 text-sm text-blue-400">
                        {aiInsights.insights.map((insight: string, index: number) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="text-blue-500 mt-1">•</span>
                            <span>{insight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Recommendations */}
                  {aiInsights.recommendations && aiInsights.recommendations.length > 0 && (
                    <div className="p-4 bg-yellow-900/30 border border-yellow-500/30 rounded-lg">
                      <h4 className="font-semibold text-yellow-400 mb-3 flex items-center gap-2">
                        <Zap className="w-5 h-5" />
                        Recommendations
                      </h4>
                      <ul className="space-y-2 text-sm text-yellow-400">
                        {aiInsights.recommendations.map((rec: string, index: number) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="text-yellow-500 mt-1">•</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Statistical Analysis */}
                  {aiInsights.statistical && (
                    <div className="p-4 bg-gray-800/50 border border-gray-600/30 rounded-lg">
                      <h4 className="font-semibold text-gray-300 mb-3 flex items-center gap-2">
                        <BarChart3 className="w-5 h-5" />
                        Statistical Analysis
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        {aiInsights.statistical.confidence && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Confidence Level:</span>
                            <span className="text-white font-medium">{aiInsights.statistical.confidence}</span>
                          </div>
                        )}
                        {aiInsights.statistical.significance && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Statistical Significance:</span>
                            <span className={`font-medium ${
                              aiInsights.statistical.significance === 'Yes' ? 'text-green-400' : 'text-yellow-400'
                            }`}>
                              {aiInsights.statistical.significance}
                            </span>
                          </div>
                        )}
                        {aiInsights.statistical.sampleSize && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Total Sample Size:</span>
                            <span className="text-white font-medium">{aiInsights.statistical.sampleSize}</span>
                          </div>
                        )}
                        {aiInsights.statistical.duration && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">Test Duration:</span>
                            <span className="text-white font-medium">{aiInsights.statistical.duration}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Next Steps */}
                  {aiInsights.nextSteps && aiInsights.nextSteps.length > 0 && (
                    <div className="p-4 bg-orange-900/30 border border-orange-500/30 rounded-lg">
                      <h4 className="font-semibold text-orange-400 mb-3 flex items-center gap-2">
                        <Flag className="w-5 h-5" />
                        Next Steps
                      </h4>
                      <ol className="space-y-2 text-sm text-orange-400">
                        {aiInsights.nextSteps.map((step: string, index: number) => (
                          <li key={index} className="flex items-start gap-2">
                            <span className="text-orange-500 font-medium">{index + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              )}

              {/* Close Button */}
              {!aiAnalysisLoading && (
                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => setShowAIAnalysis(false)}
                    className="px-6 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                  >
                    Close
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ABTestingManager;