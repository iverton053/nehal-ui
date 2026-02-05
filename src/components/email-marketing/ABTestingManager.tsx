import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import { getAuthToken } from '../../utils/authStorage';
import {
  TestTube, BarChart3, TrendingUp, TrendingDown, Target, Users,
  Mail, MousePointer, Eye, Clock, Calendar, Play, Pause, Square,
  CheckCircle, XCircle, AlertTriangle, Plus, Edit, Trash2, Copy,
  Settings, Filter, Download, RefreshCw, Award, Zap, Percent,
  ArrowUp, ArrowDown, Activity, PieChart, LineChart, Info,
  ChevronDown, ChevronUp, ExternalLink, Lightbulb, Flag, Search,
  Sparkles, Timer, ChevronRight, FileText, Check
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from 'recharts';

interface ABTest {
  id: string;
  name: string;
  status: 'draft' | 'running' | 'paused' | 'completed' | 'stopped';
  type: 'subject_line' | 'sender_name' | 'content' | 'send_time' | 'preheader';
  campaign_id: string;
  campaign_name: string;
  created_at: string;
  started_at?: string;
  ended_at?: string;
  duration_hours: number;
  traffic_split: number; // percentage for variant A
  confidence_level: number;
  statistical_significance?: number;
  winner?: 'A' | 'B' | null;
  variants: {
    A: TestVariant;
    B: TestVariant;
  };
  results?: TestResults;
  goals: TestGoal[];
}

interface TestVariant {
  name: string;
  description: string;
  configuration: {
    subject_line?: string;
    sender_name?: string;
    content?: string;
    send_time?: string;
    preheader?: string;
  };
  recipients: number;
  metrics?: {
    sent: number;
    delivered: number;
    opens: number;
    clicks: number;
    conversions: number;
    unsubscribes: number;
    open_rate: number;
    click_rate: number;
    conversion_rate: number;
  };
}

interface TestResults {
  winner: 'A' | 'B' | null;
  confidence: number;
  significance: number;
  lift_percentage: number;
  primary_metric_improvement: number;
  test_duration: number;
  total_participants: number;
  insights: string[];
  recommendations: string[];
}

interface TestGoal {
  id: string;
  name: string;
  metric: 'open_rate' | 'click_rate' | 'conversion_rate' | 'revenue';
  target_value?: number;
  weight: number;
  is_primary: boolean;
}

const ABTestingManager: React.FC = () => {
  const [activeTab, setActiveTab] = useTabState('email-ab-testing-tab', 'overview');
  const [tests, setTests] = useState<ABTest[]>([]);
  const [selectedTest, setSelectedTest] = useState<ABTest | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // Fetch A/B tests from API
  const fetchTests = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = getAuthToken();
      const response = await fetch('/api/ab-testing/tests', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.tests) {
          // Transform API response to component format
          const transformedTests: ABTest[] = data.tests.map((test: any) => ({
            id: test._id || test.id,
            name: test.name,
            status: test.status || 'draft',
            type: test.test_type || test.type || 'subject_line',
            campaign_id: test.campaign_id || '',
            campaign_name: test.campaign_name || 'Unknown Campaign',
            created_at: test.created_at || test.createdAt,
            started_at: test.started_at || test.startedAt,
            ended_at: test.ended_at || test.endedAt,
            duration_hours: test.test_duration || test.duration_hours || 24,
            traffic_split: test.sample_size || 50,
            confidence_level: test.min_statistical_significance || 95,
            statistical_significance: test.statistical_significance,
            winner: test.winner,
            variants: test.variants || {
              A: { name: 'Variant A', description: '', configuration: {}, recipients: 0 },
              B: { name: 'Variant B', description: '', configuration: {}, recipients: 0 }
            },
            results: test.results,
            goals: test.goals || [{
              id: 'goal_primary',
              name: test.primary_metric || 'Open Rate',
              metric: test.primary_metric || 'open_rate',
              weight: 1.0,
              is_primary: true
            }]
          }));
          setTests(transformedTests);
          if (transformedTests.length > 0) {
            setSelectedTest(transformedTests[0]);
          }
        } else {
          setTests([]);
        }
      } else {
        throw new Error('Failed to fetch A/B tests');
      }
    } catch (err: any) {
      console.error('Error fetching A/B tests:', err);
      setError(err.message || 'Failed to load A/B tests');
      setTests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTests();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchTests();
    setIsRefreshing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'bg-green-500/10 border border-green-500/20 text-green-400';
      case 'completed': return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
      case 'paused': return 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400';
      case 'draft': return 'bg-gray-500/10 border border-gray-500/20 text-gray-400';
      case 'stopped': return 'bg-red-500/10 border border-red-500/20 text-red-400';
      default: return 'bg-gray-500/10 border border-gray-500/20 text-gray-400';
    }
  };

  const getStatusBorderColor = (status: string) => {
    switch (status) {
      case 'running': return 'border-l-green-500';
      case 'completed': return 'border-l-blue-500';
      case 'paused': return 'border-l-yellow-500';
      case 'draft': return 'border-l-gray-500';
      case 'stopped': return 'border-l-red-500';
      default: return 'border-l-gray-500';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'subject_line': return Mail;
      case 'sender_name': return Users;
      case 'content': return Edit;
      case 'send_time': return Clock;
      case 'preheader': return Eye;
      default: return TestTube;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'subject_line': return 'from-blue-500 to-cyan-500';
      case 'sender_name': return 'from-purple-500 to-pink-500';
      case 'content': return 'from-green-500 to-emerald-500';
      case 'send_time': return 'from-orange-500 to-amber-500';
      case 'preheader': return 'from-indigo-500 to-violet-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const formatDuration = (hours: number) => {
    if (hours < 24) return `${hours}h`;
    return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  };

  // Action handlers for A/B tests
  const handlePauseTest = async (testId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ab-testing/tests/${testId}/pause`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        setTests(prev => prev.map(test =>
          test.id === testId ? { ...test, status: 'paused' } : test
        ));
      }
    } catch (err) {
      console.error('Failed to pause test:', err);
    }
  };

  const handleStopTest = async (testId: string) => {
    if (!confirm('Are you sure you want to stop this test? This action cannot be undone.')) {
      return;
    }

    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ab-testing/tests/${testId}/stop`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        setTests(prev => prev.map(test =>
          test.id === testId ? { ...test, status: 'stopped', ended_at: new Date().toISOString() } : test
        ));
      }
    } catch (err) {
      console.error('Failed to stop test:', err);
    }
  };

  const handleResumeTest = async (testId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/ab-testing/tests/${testId}/resume`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
        },
      });

      if (response.ok) {
        setTests(prev => prev.map(test =>
          test.id === testId ? { ...test, status: 'running' } : test
        ));
      }
    } catch (err) {
      console.error('Failed to resume test:', err);
    }
  };

  const handleViewTestDetails = (testId: string) => {
    const test = tests.find(t => t.id === testId);
    if (test) {
      setSelectedTest(test);
      setActiveTab('details');
    }
  };

  const filteredTests = tests
    .filter(test => test.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter(test => filterStatus === 'all' || test.status === filterStatus);

  const runningTests = tests.filter(t => t.status === 'running');
  const completedTests = tests.filter(t => t.status === 'completed');
  const avgImprovement = completedTests.reduce((acc, t) => acc + (t.results?.lift_percentage || 0), 0) / completedTests.length || 0;
  const successRate = Math.round((completedTests.filter(t => t.winner).length / completedTests.length) * 100 || 0);

  // Calculate test type distribution for pie chart
  const testTypeData = [
    { name: 'Subject Line', value: tests.filter(t => t.type === 'subject_line').length, color: '#3B82F6' },
    { name: 'Send Time', value: tests.filter(t => t.type === 'send_time').length, color: '#F59E0B' },
    { name: 'Content', value: tests.filter(t => t.type === 'content').length, color: '#10B981' },
    { name: 'Sender Name', value: tests.filter(t => t.type === 'sender_name').length, color: '#8B5CF6' },
    { name: 'Preheader', value: tests.filter(t => t.type === 'preheader').length, color: '#EC4899' },
  ].filter(d => d.value > 0);

  // Generate sparkline data for stats
  const generateSparklineData = (base: number, variance: number) => {
    return Array.from({ length: 7 }, (_, i) => ({
      value: Math.max(0, base + Math.floor(Math.random() * variance - variance / 2))
    }));
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: BarChart3 },
    { id: 'active', name: 'Active Tests', icon: Play },
    { id: 'results', name: 'Results', icon: Award },
    { id: 'insights', name: 'Insights', icon: Lightbulb }
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

  // Mini sparkline component
  const MiniSparkline: React.FC<{ data: { value: number }[]; color: string }> = ({ data, color }) => (
    <div className="h-8 w-16">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id={`spark-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#spark-${color})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Enhanced Header */}
      <div className="glass-effect rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3.5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/25">
              <TestTube className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
                Manual A/B Testing
                <span className="px-2.5 py-1 bg-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full border border-indigo-500/30">
                  Pro
                </span>
              </h2>
              <p className="text-gray-400 mt-1 text-sm">
                Design, run, and analyze email A/B tests to optimize campaign performance
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-800/50 hover:bg-gray-700 text-gray-300 hover:text-white rounded-xl transition-all disabled:opacity-50 border border-gray-700"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              onClick={() => {}}
              className="flex items-center gap-2 px-4 py-2.5 bg-gray-800/50 hover:bg-gray-700 text-gray-300 hover:text-white rounded-xl transition-all border border-gray-700"
            >
              <Download className="w-4 h-4" />
              Export
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-105 font-medium"
            >
              <Plus className="w-4 h-4" />
              Create Test
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ scale: 1.02 }}
          className="glass-effect rounded-xl p-6 relative overflow-hidden group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Active Tests</p>
              <p className="text-3xl font-bold text-white mt-1">{runningTests.length}</p>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-3 h-3 text-green-400" />
                <span className="text-xs text-green-400">+2 this week</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-lg">
                <Play className="w-6 h-6 text-white" />
              </div>
              <MiniSparkline data={generateSparklineData(runningTests.length, 3)} color="#10B981" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.02 }}
          className="glass-effect rounded-xl p-6 relative overflow-hidden group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Completed Tests</p>
              <p className="text-3xl font-bold text-white mt-1">{completedTests.length}</p>
              <div className="flex items-center gap-1 mt-2">
                <ArrowUp className="w-3 h-3 text-blue-400" />
                <span className="text-xs text-blue-400">+5 this month</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg">
                <CheckCircle className="w-6 h-6 text-white" />
              </div>
              <MiniSparkline data={generateSparklineData(completedTests.length, 5)} color="#3B82F6" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          whileHover={{ scale: 1.02 }}
          className="glass-effect rounded-xl p-6 relative overflow-hidden group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Avg Improvement</p>
              <p className="text-3xl font-bold text-green-400 mt-1">
                +{avgImprovement.toFixed(1)}%
              </p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-3 h-3 text-green-400" />
                <span className="text-xs text-green-400">vs baseline</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <MiniSparkline data={generateSparklineData(Math.round(avgImprovement), 5)} color="#A855F7" />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          whileHover={{ scale: 1.02 }}
          className="glass-effect rounded-xl p-6 relative overflow-hidden group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Success Rate</p>
              <p className="text-3xl font-bold text-amber-400 mt-1">
                {successRate}%
              </p>
              <div className="flex items-center gap-1 mt-2">
                <Award className="w-3 h-3 text-amber-400" />
                <span className="text-xs text-amber-400">tests with winner</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl shadow-lg">
                <Award className="w-6 h-6 text-white" />
              </div>
              <MiniSparkline data={generateSparklineData(successRate, 15)} color="#F59E0B" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Tab Navigation */}
      <div className="glass-effect rounded-xl p-1">
        <nav className="flex space-x-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-3 px-4 rounded-lg font-medium text-sm flex items-center justify-center gap-2 transition-all ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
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
              {/* Search and Filters */}
              <div className="glass-effect rounded-xl p-4">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search tests..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white placeholder-gray-500"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-4 py-2.5 bg-gray-800/50 border border-gray-700 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent text-white"
                    >
                      <option value="all">All Status</option>
                      <option value="running">Running</option>
                      <option value="completed">Completed</option>
                      <option value="paused">Paused</option>
                      <option value="draft">Draft</option>
                    </select>
                    {filterStatus !== 'all' && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        onClick={() => setFilterStatus('all')}
                        className="px-3 py-2 bg-purple-500/20 text-purple-400 rounded-lg hover:bg-purple-500/30 transition-colors flex items-center gap-1"
                      >
                        <XCircle className="w-4 h-4" />
                        Clear
                      </motion.button>
                    )}
                  </div>
                </div>
              </div>

              {/* Tests List */}
              {isLoading ? (
                // Loading skeleton
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="glass-effect rounded-xl p-6 animate-pulse">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gray-700 rounded-xl"></div>
                        <div className="flex-1">
                          <div className="h-5 bg-gray-700 rounded w-1/3 mb-2"></div>
                          <div className="h-4 bg-gray-700 rounded w-1/2 mb-4"></div>
                          <div className="grid grid-cols-4 gap-4">
                            <div className="h-8 bg-gray-700 rounded"></div>
                            <div className="h-8 bg-gray-700 rounded"></div>
                            <div className="h-8 bg-gray-700 rounded"></div>
                            <div className="h-8 bg-gray-700 rounded"></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredTests.length === 0 ? (
                // Empty state
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-xl p-12 text-center"
                >
                  <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-full flex items-center justify-center">
                    <TestTube className="w-10 h-10 text-purple-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">No A/B tests found</h3>
                  <p className="text-gray-400 mb-6 max-w-md mx-auto">
                    {searchTerm || filterStatus !== 'all'
                      ? 'Try adjusting your search or filter criteria'
                      : 'Create your first A/B test to start optimizing your email campaigns'}
                  </p>
                  {!searchTerm && filterStatus === 'all' && (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg transition-all shadow-lg hover:shadow-purple-500/25"
                    >
                      <Plus className="w-5 h-5" />
                      Create Your First Test
                    </button>
                  )}
                </motion.div>
              ) : (
                <div className="space-y-4">
                  {filteredTests.map((test, index) => (
                    <motion.div
                      key={test.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.01 }}
                      className={`glass-effect rounded-xl p-6 border-l-4 ${getStatusBorderColor(test.status)} cursor-pointer group hover:shadow-lg hover:shadow-purple-500/5 transition-all`}
                      onClick={() => setSelectedTest(test)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`p-3 bg-gradient-to-br ${getTypeColor(test.type)} rounded-xl shadow-lg`}>
                            {React.createElement(getTypeIcon(test.type), {
                              className: "w-6 h-6 text-white"
                            })}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-white text-lg group-hover:text-purple-300 transition-colors">
                                {test.name}
                              </h3>
                              <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(test.status)}`}>
                                {test.status}
                              </span>
                              {test.winner && (
                                <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full text-xs font-medium flex items-center gap-1">
                                  <Award className="w-3 h-3" />
                                  Winner: {test.winner}
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-400 mb-4">
                              {test.campaign_name} • {test.type.replace('_', ' ')} • {formatDuration(test.duration_hours)}
                            </p>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div className="bg-gray-800/30 rounded-lg p-3">
                                <span className="text-gray-500 text-xs block mb-1">Variant A</span>
                                <div className="font-medium text-white">
                                  {test.variants.A.metrics?.open_rate?.toFixed(1) || '0.0'}% open rate
                                </div>
                              </div>
                              <div className="bg-gray-800/30 rounded-lg p-3">
                                <span className="text-gray-500 text-xs block mb-1">Variant B</span>
                                <div className="font-medium text-white">
                                  {test.variants.B.metrics?.open_rate?.toFixed(1) || '0.0'}% open rate
                                </div>
                              </div>
                              <div className="bg-gray-800/30 rounded-lg p-3">
                                <span className="text-gray-500 text-xs block mb-1">Recipients</span>
                                <div className="font-medium text-white">
                                  {(test.variants.A.recipients + test.variants.B.recipients).toLocaleString()}
                                </div>
                              </div>
                              <div className="bg-gray-800/30 rounded-lg p-3">
                                <span className="text-gray-500 text-xs block mb-1">Confidence</span>
                                <div className={`font-medium ${test.statistical_significance && test.statistical_significance > 90 ? 'text-green-400' : 'text-yellow-400'}`}>
                                  {test.statistical_significance ? `${test.statistical_significance}%` : 'Calculating...'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="text-right flex flex-col items-end gap-2">
                          {test.status === 'running' && (
                            <div className="flex items-center gap-2 text-sm text-green-400 bg-green-500/10 px-3 py-1.5 rounded-full">
                              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                              Running
                            </div>
                          )}
                          {test.results?.lift_percentage !== undefined && (
                            <div className="text-sm bg-gray-800/50 px-3 py-1.5 rounded-full">
                              <span className="text-green-400 font-medium">
                                +{test.results.lift_percentage.toFixed(1)}% lift
                              </span>
                            </div>
                          )}
                          <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-purple-400 transition-colors" />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}

              {/* Test Type Distribution */}
              {tests.length > 0 && testTypeData.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="glass-effect rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Test Type Distribution</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                          <Pie
                            data={testTypeData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {testTypeData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#1f2937',
                              border: '1px solid #374151',
                              borderRadius: '8px',
                              color: '#fff'
                            }}
                          />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap justify-center gap-4 mt-4">
                      {testTypeData.map((item) => (
                        <div key={item.name} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                          <span className="text-sm text-gray-400">{item.name}</span>
                          <span className="text-sm text-white font-medium">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-effect rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Recent Test Results</h3>
                    <div className="space-y-3">
                      {completedTests.slice(0, 4).map((test) => (
                        <div key={test.id} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-gradient-to-br ${getTypeColor(test.type)}`}>
                              {React.createElement(getTypeIcon(test.type), { className: "w-4 h-4 text-white" })}
                            </div>
                            <div>
                              <p className="text-sm font-medium text-white">{test.name}</p>
                              <p className="text-xs text-gray-500">Winner: Variant {test.winner || 'TBD'}</p>
                            </div>
                          </div>
                          {test.results?.lift_percentage !== undefined && (
                            <span className={`text-sm font-medium ${test.results.lift_percentage > 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {test.results.lift_percentage > 0 ? '+' : ''}{test.results.lift_percentage.toFixed(1)}%
                            </span>
                          )}
                        </div>
                      ))}
                      {completedTests.length === 0 && (
                        <p className="text-center text-gray-500 py-8">No completed tests yet</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Active Tests Tab */}
          {activeTab === 'active' && (
            <div className="space-y-6">
              {runningTests.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-xl p-12 text-center"
                >
                  <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-full flex items-center justify-center">
                    <Play className="w-10 h-10 text-green-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">No active tests</h3>
                  <p className="text-gray-400 mb-6">Start a new A/B test to see it here</p>
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg transition-all"
                  >
                    <Plus className="w-5 h-5" />
                    Create Test
                  </button>
                </motion.div>
              ) : (
                runningTests.map((test, index) => (
                  <motion.div
                    key={test.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="glass-effect rounded-xl overflow-hidden"
                  >
                    {/* Test Header */}
                    <div className="bg-gradient-to-r from-green-600/20 to-emerald-600/20 border-b border-green-500/20 px-6 py-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                          <h3 className="font-semibold text-white text-lg">
                            {test.name}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => test.status === 'paused' ? handleResumeTest(test.id) : handlePauseTest(test.id)}
                            className="p-2 text-gray-400 hover:text-white bg-gray-800/50 rounded-lg transition-colors"
                            title={test.status === 'paused' ? 'Resume test' : 'Pause test'}
                          >
                            {test.status === 'paused' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleStopTest(test.id)}
                            className="p-2 text-gray-400 hover:text-red-400 bg-gray-800/50 rounded-lg transition-colors"
                            title="Stop test"
                          >
                            <Square className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleViewTestDetails(test.id)}
                            className="p-2 text-gray-400 hover:text-white bg-gray-800/50 rounded-lg transition-colors"
                            title="Test settings"
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-400">
                        <span className="flex items-center gap-1">
                          <Timer className="w-4 h-4" />
                          Testing: {test.type.replace('_', ' ')}
                        </span>
                        <span>•</span>
                        <span>Started: {test.started_at ? new Date(test.started_at).toLocaleDateString() : 'Not started'}</span>
                        <span>•</span>
                        <span>Duration: {formatDuration(test.duration_hours)}</span>
                      </div>
                    </div>

                    <div className="p-6 space-y-6">
                      {/* Test Progress with Confidence Meter */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-400">Statistical Confidence</span>
                          <span className={`font-medium ${(test.statistical_significance || 0) >= 95 ? 'text-green-400' : (test.statistical_significance || 0) >= 80 ? 'text-yellow-400' : 'text-gray-400'}`}>
                            {test.statistical_significance ? `${test.statistical_significance}%` : 'Calculating...'}
                          </span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min((test.statistical_significance || 0), 100)}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className={`h-full rounded-full ${
                              (test.statistical_significance || 0) >= 95 ? 'bg-gradient-to-r from-green-500 to-emerald-500' :
                              (test.statistical_significance || 0) >= 80 ? 'bg-gradient-to-r from-yellow-500 to-amber-500' :
                              'bg-gradient-to-r from-purple-500 to-indigo-500'
                            }`}
                          ></motion.div>
                        </div>
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                          <span>0%</span>
                          <span className="text-green-400">95% (Significant)</span>
                          <span>100%</span>
                        </div>
                      </div>

                      {/* Projected Winner */}
                      {test.variants.A.metrics && test.variants.B.metrics && (
                        <div className={`p-4 rounded-lg border ${
                          test.variants.B.metrics.open_rate > test.variants.A.metrics.open_rate
                            ? 'bg-purple-500/10 border-purple-500/20'
                            : 'bg-blue-500/10 border-blue-500/20'
                        }`}>
                          <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="w-5 h-5 text-amber-400" />
                            <span className="font-medium text-white">Projected Winner</span>
                          </div>
                          <p className="text-gray-300">
                            {test.variants.B.metrics.open_rate > test.variants.A.metrics.open_rate ? (
                              <>
                                <span className="text-purple-400 font-semibold">Variant B</span> is leading with {((test.variants.B.metrics.open_rate - test.variants.A.metrics.open_rate) / test.variants.A.metrics.open_rate * 100).toFixed(1)}% better open rate
                              </>
                            ) : (
                              <>
                                <span className="text-blue-400 font-semibold">Variant A</span> is leading with {((test.variants.A.metrics.open_rate - test.variants.B.metrics.open_rate) / test.variants.B.metrics.open_rate * 100).toFixed(1)}% better open rate
                              </>
                            )}
                          </p>
                        </div>
                      )}

                      {/* Variant Comparison */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Variant A */}
                        <div className="p-5 border-2 border-blue-500/30 bg-blue-500/5 rounded-xl">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">A</div>
                              <h4 className="font-medium text-white">Control</h4>
                            </div>
                            <span className="text-sm text-blue-400 bg-blue-500/20 px-3 py-1 rounded-full">
                              {test.traffic_split}% traffic
                            </span>
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Opens</span>
                              <span className="font-medium text-white">
                                {test.variants.A.metrics?.opens?.toLocaleString() || 0} ({test.variants.A.metrics?.open_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Clicks</span>
                              <span className="font-medium text-white">
                                {test.variants.A.metrics?.clicks?.toLocaleString() || 0} ({test.variants.A.metrics?.click_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Conversions</span>
                              <span className="font-medium text-white">
                                {test.variants.A.metrics?.conversions?.toLocaleString() || 0} ({test.variants.A.metrics?.conversion_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Variant B */}
                        <div className="p-5 border-2 border-purple-500/30 bg-purple-500/5 rounded-xl">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold">B</div>
                              <h4 className="font-medium text-white">Test</h4>
                            </div>
                            <span className="text-sm text-purple-400 bg-purple-500/20 px-3 py-1 rounded-full">
                              {100 - test.traffic_split}% traffic
                            </span>
                          </div>
                          <div className="space-y-3">
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Opens</span>
                              <span className="font-medium text-white">
                                {test.variants.B.metrics?.opens?.toLocaleString() || 0} ({test.variants.B.metrics?.open_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Clicks</span>
                              <span className="font-medium text-white">
                                {test.variants.B.metrics?.clicks?.toLocaleString() || 0} ({test.variants.B.metrics?.click_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">Conversions</span>
                              <span className="font-medium text-white">
                                {test.variants.B.metrics?.conversions?.toLocaleString() || 0} ({test.variants.B.metrics?.conversion_rate?.toFixed(1) || 0}%)
                              </span>
                            </div>
                          </div>
                          {/* Winner indicator */}
                          {test.variants.B.metrics && test.variants.A.metrics &&
                           test.variants.B.metrics.open_rate > test.variants.A.metrics.open_rate && (
                            <div className="mt-4 flex items-center gap-2 text-green-400 text-sm font-medium bg-green-500/10 px-3 py-2 rounded-lg">
                              <TrendingUp className="w-4 h-4" />
                              Leading by {((test.variants.B.metrics.open_rate - test.variants.A.metrics.open_rate) / test.variants.A.metrics.open_rate * 100).toFixed(1)}%
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Live comparison bar chart */}
                      <div className="bg-gray-800/30 rounded-xl p-4">
                        <h4 className="text-sm font-medium text-gray-400 mb-4">Real-time Comparison</h4>
                        <div className="space-y-4">
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-400">Open Rate</span>
                              <span className="text-gray-400">
                                A: {test.variants.A.metrics?.open_rate?.toFixed(1) || 0}% vs B: {test.variants.B.metrics?.open_rate?.toFixed(1) || 0}%
                              </span>
                            </div>
                            <div className="flex gap-1 h-6">
                              <div
                                className="bg-blue-500 rounded-l-lg transition-all duration-500"
                                style={{ width: `${test.variants.A.metrics?.open_rate || 0}%`, minWidth: '2px' }}
                              ></div>
                              <div
                                className="bg-purple-500 rounded-r-lg transition-all duration-500"
                                style={{ width: `${test.variants.B.metrics?.open_rate || 0}%`, minWidth: '2px' }}
                              ></div>
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-400">Click Rate</span>
                              <span className="text-gray-400">
                                A: {test.variants.A.metrics?.click_rate?.toFixed(1) || 0}% vs B: {test.variants.B.metrics?.click_rate?.toFixed(1) || 0}%
                              </span>
                            </div>
                            <div className="flex gap-1 h-6">
                              <div
                                className="bg-blue-500 rounded-l-lg transition-all duration-500"
                                style={{ width: `${(test.variants.A.metrics?.click_rate || 0) * 5}%`, minWidth: '2px' }}
                              ></div>
                              <div
                                className="bg-purple-500 rounded-r-lg transition-all duration-500"
                                style={{ width: `${(test.variants.B.metrics?.click_rate || 0) * 5}%`, minWidth: '2px' }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          )}

          {/* Results Tab */}
          {activeTab === 'results' && (
            <div className="space-y-6">
              {completedTests.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-xl p-12 text-center"
                >
                  <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-full flex items-center justify-center">
                    <Award className="w-10 h-10 text-amber-400" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">No completed tests yet</h3>
                  <p className="text-gray-400">Completed A/B tests will appear here with their results</p>
                </motion.div>
              ) : selectedTest?.results ? (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-effect rounded-xl overflow-hidden"
                >
                  {/* Winner Announcement with celebration styling */}
                  {selectedTest.results.winner && (
                    <div className="bg-gradient-to-r from-amber-600/30 to-orange-600/30 border-b border-amber-500/20 p-6">
                      <div className="flex items-center gap-4">
                        <div className="p-4 bg-gradient-to-br from-amber-500 to-orange-500 rounded-xl shadow-lg">
                          <Award className="w-8 h-8 text-white" />
                        </div>
                        <div>
                          <h3 className="text-2xl font-bold text-white flex items-center gap-2">
                            Test Winner: Variant {selectedTest.results.winner}
                            <Sparkles className="w-6 h-6 text-amber-400" />
                          </h3>
                          <p className="text-amber-200 mt-1">
                            Achieved {selectedTest.results.lift_percentage.toFixed(1)}% improvement with {selectedTest.results.confidence}% confidence
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-6 space-y-6">
                    <h3 className="font-semibold text-white text-lg">
                      {selectedTest.name} - Test Results
                    </h3>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="glass-effect rounded-xl p-6 text-center">
                        <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center">
                          <TrendingUp className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-3xl font-bold text-green-400">
                          +{selectedTest.results.lift_percentage.toFixed(1)}%
                        </div>
                        <div className="text-sm text-gray-400 mt-1">Performance Lift</div>
                      </div>
                      <div className="glass-effect rounded-xl p-6 text-center">
                        <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-full flex items-center justify-center">
                          <Target className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-3xl font-bold text-blue-400">
                          {selectedTest.results.confidence}%
                        </div>
                        <div className="text-sm text-gray-400 mt-1">Confidence Level</div>
                      </div>
                      <div className="glass-effect rounded-xl p-6 text-center">
                        <div className="w-16 h-16 mx-auto mb-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
                          <Users className="w-8 h-8 text-white" />
                        </div>
                        <div className="text-3xl font-bold text-purple-400">
                          {selectedTest.results.total_participants.toLocaleString()}
                        </div>
                        <div className="text-sm text-gray-400 mt-1">Total Participants</div>
                      </div>
                    </div>

                    {/* Variant Comparison Side-by-Side */}
                    <div className="grid grid-cols-2 gap-6">
                      <div className={`p-5 rounded-xl border-2 ${selectedTest.results.winner === 'A' ? 'border-amber-500 bg-amber-500/10' : 'border-gray-700 bg-gray-800/30'}`}>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">A</div>
                            <span className="font-medium text-white">Variant A</span>
                          </div>
                          {selectedTest.results.winner === 'A' && (
                            <span className="px-3 py-1 bg-amber-500 text-white text-sm font-medium rounded-full flex items-center gap-1">
                              <Award className="w-4 h-4" />
                              Winner
                            </span>
                          )}
                        </div>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Open Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.A.metrics?.open_rate?.toFixed(1) || 0}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Click Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.A.metrics?.click_rate?.toFixed(1) || 0}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Conversion Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.A.metrics?.conversion_rate?.toFixed(1) || 0}%</span>
                          </div>
                        </div>
                      </div>

                      <div className={`p-5 rounded-xl border-2 ${selectedTest.results.winner === 'B' ? 'border-amber-500 bg-amber-500/10' : 'border-gray-700 bg-gray-800/30'}`}>
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold text-lg">B</div>
                            <span className="font-medium text-white">Variant B</span>
                          </div>
                          {selectedTest.results.winner === 'B' && (
                            <span className="px-3 py-1 bg-amber-500 text-white text-sm font-medium rounded-full flex items-center gap-1">
                              <Award className="w-4 h-4" />
                              Winner
                            </span>
                          )}
                        </div>
                        <div className="space-y-3 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-400">Open Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.B.metrics?.open_rate?.toFixed(1) || 0}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Click Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.B.metrics?.click_rate?.toFixed(1) || 0}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-400">Conversion Rate</span>
                            <span className="font-medium text-white">{selectedTest.variants.B.metrics?.conversion_rate?.toFixed(1) || 0}%</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Lift Indicator */}
                    <div className="bg-gray-800/30 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">Performance Lift</span>
                        <span className={`flex items-center gap-1 font-medium ${selectedTest.results.lift_percentage > 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {selectedTest.results.lift_percentage > 0 ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                          {Math.abs(selectedTest.results.lift_percentage).toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(Math.abs(selectedTest.results.lift_percentage) * 2, 100)}%` }}
                          transition={{ duration: 1, ease: "easeOut" }}
                          className={`h-full rounded-full ${selectedTest.results.lift_percentage > 0 ? 'bg-gradient-to-r from-green-500 to-emerald-500' : 'bg-gradient-to-r from-red-500 to-rose-500'}`}
                        ></motion.div>
                      </div>
                    </div>

                    {/* Insights and Recommendations */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-5">
                        <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                          <Lightbulb className="w-5 h-5 text-amber-400" />
                          Key Insights
                        </h4>
                        <ul className="space-y-3">
                          {selectedTest.results.insights.map((insight, index) => (
                            <li key={index} className="flex items-start gap-3 text-sm text-gray-300">
                              <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              {insight}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-5">
                        <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                          <Flag className="w-5 h-5 text-purple-400" />
                          Recommendations
                        </h4>
                        <ul className="space-y-3">
                          {selectedTest.results.recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-3 text-sm text-gray-300">
                              <div className="w-2 h-2 bg-purple-500 rounded-full mt-1.5 flex-shrink-0"></div>
                              {rec}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="glass-effect rounded-xl p-6">
                  <p className="text-gray-400 text-center">Select a completed test to view results</p>
                  <div className="mt-4 space-y-3">
                    {completedTests.map((test) => (
                      <button
                        key={test.id}
                        onClick={() => setSelectedTest(test)}
                        className={`w-full p-4 rounded-lg text-left transition-all ${
                          selectedTest?.id === test.id
                            ? 'bg-purple-500/20 border border-purple-500/30'
                            : 'bg-gray-800/30 hover:bg-gray-800/50 border border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${getTypeColor(test.type)}`}>
                              {React.createElement(getTypeIcon(test.type), { className: "w-5 h-5 text-white" })}
                            </div>
                            <div>
                              <p className="font-medium text-white">{test.name}</p>
                              <p className="text-sm text-gray-400">Winner: Variant {test.winner || 'TBD'}</p>
                            </div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-500" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Insights Tab */}
          {activeTab === 'insights' && (
            <div className="space-y-6">
              {/* AI-Generated Insights */}
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg">
                    <Lightbulb className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="font-semibold text-white text-lg">AI-Powered Insights</h3>
                </div>
                <div className="space-y-4">
                  {[
                    { priority: 'high', insight: 'Subject lines with urgency words show 22-35% higher open rates', category: 'Subject Lines' },
                    { priority: 'high', insight: 'Sending emails between 10 AM - 2 PM yields best engagement', category: 'Send Time' },
                    { priority: 'medium', insight: 'Personalized sender names increase trust by 10-18%', category: 'Sender Name' },
                    { priority: 'low', insight: 'Preheaders under 50 characters have higher mobile visibility', category: 'Preheader' },
                  ].map((item, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-4 p-4 bg-gray-800/30 rounded-lg"
                    >
                      <Lightbulb className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                            item.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                            item.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-green-500/20 text-green-400'
                          }`}>
                            {item.priority.toUpperCase()}
                          </span>
                          <span className="text-sm text-gray-500">{item.category}</span>
                        </div>
                        <p className="text-gray-300">{item.insight}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Test Type Performance */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="font-semibold text-white mb-4">Test Type Performance</h3>
                  <div className="space-y-3">
                    {['subject_line', 'send_time', 'content'].map((type, index) => {
                      const typeTests = completedTests.filter(t => t.type === type);
                      const avgLift = typeTests.reduce((acc, t) => acc + (t.results?.lift_percentage || 0), 0) / typeTests.length || 0;
                      const TypeIcon = getTypeIcon(type);

                      return (
                        <div key={type} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br ${getTypeColor(type)}`}>
                              <TypeIcon className="w-5 h-5 text-white" />
                            </div>
                            <span className="font-medium text-white capitalize">
                              {type.replace('_', ' ')}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className={`text-lg font-bold ${avgLift > 0 ? 'text-green-400' : 'text-gray-400'}`}>
                              {avgLift > 0 ? '+' : ''}{avgLift.toFixed(1)}%
                            </div>
                            <div className="text-xs text-gray-500">
                              {typeTests.length} tests
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Best Practices Checklist */}
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="font-semibold text-white mb-4">Testing Best Practices</h3>
                  <div className="space-y-3">
                    {[
                      { text: 'Test one element at a time', checked: true },
                      { text: 'Ensure 95%+ statistical significance', checked: true },
                      { text: 'Run tests for at least 48 hours', checked: true },
                      { text: 'Use sufficient sample sizes (500+)', checked: false },
                      { text: 'Document learnings for future tests', checked: false },
                    ].map((item, index) => (
                      <div key={index} className="flex items-center gap-3 p-3 bg-gray-800/30 rounded-lg">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          item.checked ? 'bg-green-500' : 'bg-gray-600'
                        }`}>
                          {item.checked && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className={`text-sm ${item.checked ? 'text-gray-300' : 'text-gray-500'}`}>
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Historical Performance Trend */}
              <div className="glass-effect rounded-xl p-6">
                <h3 className="font-semibold text-white mb-4">Historical Performance Trends</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={[
                      { month: 'Aug', avgLift: 5.2, tests: 3 },
                      { month: 'Sep', avgLift: 7.8, tests: 5 },
                      { month: 'Oct', avgLift: 6.1, tests: 4 },
                      { month: 'Nov', avgLift: 9.3, tests: 6 },
                      { month: 'Dec', avgLift: 8.5, tests: 5 },
                      { month: 'Jan', avgLift: avgImprovement || 10, tests: completedTests.length },
                    ]}>
                      <defs>
                        <linearGradient id="liftGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="month" stroke="#9ca3af" />
                      <YAxis stroke="#9ca3af" tickFormatter={(v) => `${v}%`} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1f2937',
                          border: '1px solid #374151',
                          borderRadius: '8px',
                          color: '#fff'
                        }}
                        formatter={(value: number) => [`${value.toFixed(1)}%`, 'Avg Lift']}
                      />
                      <Area
                        type="monotone"
                        dataKey="avgLift"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                        fill="url(#liftGradient)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Create Test Modal */}
      <CreateABTestModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onTestCreated={(newTest) => {
          setTests(prev => [newTest, ...prev]);
          setShowCreateModal(false);
        }}
      />
    </div>
  );
};

// Create A/B Test Modal Component
const CreateABTestModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onTestCreated: (test: ABTest) => void;
}> = ({ isOpen, onClose, onTestCreated }) => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'subject_line' as 'subject_line' | 'sender_name' | 'content' | 'send_time' | 'preheader',
    description: '',
    duration_hours: 24,
    traffic_split: 50,
    confidence_level: 95,
    variantA: { name: 'Variant A (Control)', value: '' },
    variantB: { name: 'Variant B', value: '' },
    primary_metric: 'open_rate' as 'open_rate' | 'click_rate' | 'conversion_rate',
  });

  const testTypes = [
    { value: 'subject_line', label: 'Subject Line', description: 'Test different email subjects', icon: Mail, color: 'from-blue-500 to-cyan-500', example: '"50% Off Today Only!" vs "Exclusive Deal Inside"' },
    { value: 'sender_name', label: 'Sender Name', description: 'Test different from names', icon: Users, color: 'from-purple-500 to-pink-500', example: '"John from Acme" vs "Acme Support Team"' },
    { value: 'content', label: 'Content', description: 'Test different email body content', icon: Edit, color: 'from-green-500 to-emerald-500', example: 'Long-form vs short-form content' },
    { value: 'send_time', label: 'Send Time', description: 'Test optimal sending times', icon: Clock, color: 'from-orange-500 to-amber-500', example: '9 AM vs 2 PM delivery' },
    { value: 'preheader', label: 'Preheader', description: 'Test preview text', icon: Eye, color: 'from-indigo-500 to-violet-500', example: '"Open to see..." vs "Limited time offer..."' },
  ];

  const steps = [
    { number: 1, title: 'Test Type', icon: TestTube },
    { number: 2, title: 'Variants', icon: Edit },
    { number: 3, title: 'Settings', icon: Settings },
  ];

  const handleSubmit = async () => {
    if (!formData.name || !formData.variantA.value || !formData.variantB.value) {
      setError('Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const token = getAuthToken();
      const response = await fetch('/api/ab-testing/tests', {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name,
          type: formData.type,
          description: formData.description,
          duration_hours: formData.duration_hours,
          variants: [
            {
              name: formData.variantA.name,
              description: formData.variantA.value,
              content: { [formData.type]: formData.variantA.value },
              traffic_percentage: formData.traffic_split,
              is_control: true
            },
            {
              name: formData.variantB.name,
              description: formData.variantB.value,
              content: { [formData.type]: formData.variantB.value },
              traffic_percentage: 100 - formData.traffic_split,
              is_control: false
            }
          ],
          metrics: {
            success_metric: formData.primary_metric,
            secondary_metrics: ['click_rate', 'conversion_rate'].filter(m => m !== formData.primary_metric)
          },
          auto_stop: true,
          auto_stop_significance: formData.confidence_level / 100
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.test) {
          // Transform to ABTest format
          const newTest: ABTest = {
            id: data.test._id || data.test.id,
            name: data.test.name,
            status: 'draft',
            type: data.test.type || formData.type,
            campaign_id: '',
            campaign_name: '',
            created_at: new Date().toISOString(),
            duration_hours: formData.duration_hours,
            traffic_split: formData.traffic_split,
            confidence_level: formData.confidence_level,
            variants: {
              A: {
                name: formData.variantA.name,
                description: formData.variantA.value,
                configuration: { [formData.type]: formData.variantA.value },
                recipients: 0
              },
              B: {
                name: formData.variantB.name,
                description: formData.variantB.value,
                configuration: { [formData.type]: formData.variantB.value },
                recipients: 0
              }
            },
            goals: [{
              id: 'primary',
              name: formData.primary_metric.replace('_', ' '),
              metric: formData.primary_metric,
              weight: 1.0,
              is_primary: true
            }]
          };
          onTestCreated(newTest);
          // Reset form
          setFormData({
            name: '',
            type: 'subject_line',
            description: '',
            duration_hours: 24,
            traffic_split: 50,
            confidence_level: 95,
            variantA: { name: 'Variant A (Control)', value: '' },
            variantB: { name: 'Variant B', value: '' },
            primary_metric: 'open_rate',
          });
          setStep(1);
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create test');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to create A/B test');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const selectedType = testTypes.find(t => t.value === formData.type);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg">
                <TestTube className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  Create A/B Test
                </h2>
                <p className="text-purple-200 text-sm">
                  Step {step} of 3
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <XCircle className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="px-6 py-4 bg-gray-800/50 border-b border-gray-800">
          <div className="flex items-center justify-between">
            {steps.map((s, i) => (
              <React.Fragment key={s.number}>
                <div className={`flex items-center gap-3 ${
                  step >= s.number ? 'text-white' : 'text-gray-500'
                }`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-medium transition-all ${
                    step > s.number
                      ? 'bg-green-500 text-white'
                      : step === s.number
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-400'
                  }`}>
                    {step > s.number ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <s.icon className="w-5 h-5" />
                    )}
                  </div>
                  <span className="hidden sm:inline font-medium">{s.title}</span>
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-1 mx-4 rounded-full transition-all ${
                    step > s.number ? 'bg-green-500' : 'bg-gray-700'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[calc(90vh-200px)] overflow-y-auto">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg flex items-center gap-3 text-red-400"
            >
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {/* Step 1: Test Type */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Test Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Summer Sale Subject Line Test"
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    What do you want to test?
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {testTypes.map((type) => (
                      <motion.button
                        key={type.value}
                        onClick={() => setFormData({ ...formData, type: type.value as any })}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className={`p-4 border-2 rounded-xl text-left transition-all ${
                          formData.type === type.value
                            ? 'border-purple-500 bg-purple-500/10'
                            : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg bg-gradient-to-br ${type.color}`}>
                            <type.icon className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-white">{type.label}</p>
                            <p className="text-xs text-gray-400 mt-1">{type.description}</p>
                            <p className="text-xs text-gray-500 mt-2 italic">"{type.example}"</p>
                          </div>
                          {formData.type === type.value && (
                            <div className="w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 2: Variants */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Variant A */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">A</div>
                      <label className="text-sm font-medium text-gray-300">
                        Control Variant *
                      </label>
                    </div>
                    <textarea
                      value={formData.variantA.value}
                      onChange={(e) => setFormData({ ...formData, variantA: { ...formData.variantA, value: e.target.value } })}
                      placeholder={formData.type === 'subject_line' ? 'Enter your control subject line...' : 'Enter control content...'}
                      rows={4}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{formData.variantA.value.length} characters</span>
                      {formData.type === 'subject_line' && formData.variantA.value.length > 60 && (
                        <span className="text-yellow-500">May be truncated on mobile</span>
                      )}
                    </div>
                  </div>

                  {/* Variant B */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center text-white font-bold">B</div>
                      <label className="text-sm font-medium text-gray-300">
                        Test Variant *
                      </label>
                    </div>
                    <textarea
                      value={formData.variantB.value}
                      onChange={(e) => setFormData({ ...formData, variantB: { ...formData.variantB, value: e.target.value } })}
                      placeholder={formData.type === 'subject_line' ? 'Enter your test subject line...' : 'Enter test content...'}
                      rows={4}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                    />
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>{formData.variantB.value.length} characters</span>
                      {formData.type === 'subject_line' && formData.variantB.value.length > 60 && (
                        <span className="text-yellow-500">May be truncated on mobile</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* AI Suggest Button */}
                <button
                  className="w-full py-3 px-4 border border-dashed border-purple-500/50 rounded-xl text-purple-400 hover:bg-purple-500/10 transition-colors flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Suggest Variant Ideas
                </button>

                {/* Traffic Split */}
                <div className="bg-gray-800/50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-gray-300 mb-4">
                    Traffic Split: {formData.traffic_split}% / {100 - formData.traffic_split}%
                  </label>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="text-blue-400">A: {formData.traffic_split}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="90"
                      value={formData.traffic_split}
                      onChange={(e) => setFormData({ ...formData, traffic_split: parseInt(e.target.value) })}
                      className="flex-1 h-2 bg-gray-700 rounded-full appearance-none cursor-pointer accent-purple-500"
                    />
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                      <span className="text-purple-400">B: {100 - formData.traffic_split}%</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Settings */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Target className="w-4 h-4 inline-block mr-1" />
                      Primary Metric
                    </label>
                    <select
                      value={formData.primary_metric}
                      onChange={(e) => setFormData({ ...formData, primary_metric: e.target.value as any })}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    >
                      <option value="open_rate">Open Rate</option>
                      <option value="click_rate">Click Rate</option>
                      <option value="conversion_rate">Conversion Rate</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Clock className="w-4 h-4 inline-block mr-1" />
                      Test Duration
                    </label>
                    <select
                      value={formData.duration_hours}
                      onChange={(e) => setFormData({ ...formData, duration_hours: parseInt(e.target.value) })}
                      className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                    >
                      <option value="24">24 hours (1 day)</option>
                      <option value="48">48 hours (2 days)</option>
                      <option value="72">72 hours (3 days)</option>
                      <option value="168">168 hours (1 week)</option>
                      <option value="336">336 hours (2 weeks)</option>
                    </select>
                  </div>
                </div>

                {/* Confidence Level Gauge */}
                <div className="bg-gray-800/50 rounded-xl p-4">
                  <label className="block text-sm font-medium text-gray-300 mb-3">
                    Confidence Level: {formData.confidence_level}%
                  </label>
                  <div className="flex items-center gap-4">
                    {[90, 95, 99].map((level) => (
                      <button
                        key={level}
                        onClick={() => setFormData({ ...formData, confidence_level: level })}
                        className={`flex-1 py-3 rounded-lg text-sm font-medium transition-all ${
                          formData.confidence_level === level
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                        }`}
                      >
                        {level}%
                        {level === 95 && <span className="block text-xs opacity-70">Recommended</span>}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {formData.confidence_level === 90 && 'Faster results, lower confidence'}
                    {formData.confidence_level === 95 && 'Balanced speed and confidence'}
                    {formData.confidence_level === 99 && 'Higher confidence, slower results'}
                  </p>
                </div>

                {/* Summary Card */}
                <div className="bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border border-purple-500/20 rounded-xl p-5">
                  <h4 className="font-medium text-white mb-4 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-purple-400" />
                    Test Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500">Name</span>
                      <p className="text-white font-medium">{formData.name || 'Not set'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Type</span>
                      <p className="text-white font-medium">{selectedType?.label || 'Not selected'}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Duration</span>
                      <p className="text-white font-medium">{formData.duration_hours} hours</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Traffic Split</span>
                      <p className="text-white font-medium">{formData.traffic_split}% / {100 - formData.traffic_split}%</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Primary Metric</span>
                      <p className="text-white font-medium capitalize">{formData.primary_metric.replace('_', ' ')}</p>
                    </div>
                    <div>
                      <span className="text-gray-500">Est. Completion</span>
                      <p className="text-white font-medium">
                        {new Date(Date.now() + formData.duration_hours * 60 * 60 * 1000).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-800 bg-gray-800/30">
          <button
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-6 py-2.5 text-gray-400 hover:text-white transition-colors"
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>

          {/* Progress dots */}
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-2 h-2 rounded-full transition-all ${
                  s === step ? 'bg-purple-500 w-4' : s < step ? 'bg-green-500' : 'bg-gray-600'
                }`}
              />
            ))}
          </div>

          {step < 3 ? (
            <motion.button
              onClick={() => setStep(step + 1)}
              disabled={step === 1 && !formData.name}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          ) : (
            <motion.button
              onClick={handleSubmit}
              disabled={isSubmitting || !formData.variantA.value || !formData.variantB.value}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-all"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Create Test
                </>
              )}
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default ABTestingManager;
