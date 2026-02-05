import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Clock,
  Calendar,
  Repeat,
  Target,
  TrendingUp,
  Users,
  MessageCircle,
  Hash,
  AtSign,
  Globe,
  AlertCircle,
  CheckCircle,
  Settings,
  Play,
  Pause,
  Edit3,
  Trash2,
  Plus,
  Filter,
  Search,
  ArrowRight,
  Bot,
  Sparkles,
  Loader,
  BarChart2,
  Send
} from 'lucide-react';
import axios from 'axios';
import { SocialPlatform } from '../../types/socialMedia';
import { WorkflowBuilderService } from '../../services/workflowBuilderService';
import WORKFLOW_TEMPLATES from '../../data/workflowTemplates';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  trigger: {
    type: 'schedule' | 'engagement' | 'hashtag' | 'mention' | 'keyword';
    conditions: any;
  };
  actions: {
    type: 'post' | 'repost' | 'reply' | 'dm' | 'follow' | 'like' | 'comment';
    settings: any;
  }[];
  platforms: SocialPlatform[];
  isActive: boolean;
  runsCount: number;
  lastRun?: string;
  nextRun?: string;
  successRate: number;
  createdAt: string;
}

const AutomationHub: React.FC = () => {
  const { userId, company } = useAuth();
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'rules' | 'templates' | 'analytics'>('social-automation-hub', 'rules');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [selectedRule, setSelectedRule] = useState<AutomationRule | null>(null);
  const [workflowService, setWorkflowService] = useState<WorkflowBuilderService | null>(null);

  // Workflow automation state
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [isFetchingPerformance, setIsFetchingPerformance] = useState(false);
  const [workflowError, setWorkflowError] = useState<string | null>(null);
  const [workflowSuccess, setWorkflowSuccess] = useState<string | null>(null);

  // Initialize workflow service
  useEffect(() => {
    const service = new WorkflowBuilderService({
      user_id: userId,
      agency_id: company || 'default-agency'
    });
    setWorkflowService(service);
  }, [userId, company]);

  // Automation rules state
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([]);
  const [loadingRules, setLoadingRules] = useState(true);

  // Fetch automation rules from API
  const fetchAutomationRules = useCallback(async () => {
    try {
      setLoadingRules(true);
      const token = getAuthToken();
      const response = await axios.get('/api/social-media/automation-rules', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const rules = (response.data.rules || response.data || []).map((rule: any) => ({
        id: rule._id || rule.id,
        name: rule.name,
        description: rule.description,
        trigger: rule.trigger,
        actions: rule.actions,
        platforms: rule.platforms || [],
        isActive: rule.isActive ?? rule.active ?? false,
        runsCount: rule.runsCount || rule.executionCount || 0,
        lastRun: rule.lastRun || rule.lastExecutedAt,
        nextRun: rule.nextRun || rule.nextScheduledAt,
        successRate: rule.successRate || 0,
        createdAt: rule.createdAt
      }));

      setAutomationRules(rules);
    } catch (error) {
      console.error('Error fetching automation rules:', error);
      // Keep empty state on error
      setAutomationRules([]);
    } finally {
      setLoadingRules(false);
    }
  }, []);

  useEffect(() => {
    fetchAutomationRules();
  }, [fetchAutomationRules]);

  // Get workflow templates from the service
  const workflowTemplates = workflowService?.getTemplates({ category: 'social_media' }) || [];

  const getIconForTemplate = (templateId: string) => {
    const iconMap: Record<string, React.ElementType> = {
      'social-scheduler': Calendar,
      'engagement-booster': TrendingUp,
      'hashtag-optimizer': Hash,
      'mention-responder': AtSign,
      'content-recycler': Repeat,
      'follower-growth': Users,
      'social-listening': MessageCircle,
      'lead-capture': Target
    };
    return iconMap[templateId] || Sparkles;
  };

  const automationTemplates = workflowTemplates.map(template => ({
    id: template.id,
    name: template.name,
    description: template.description,
    icon: getIconForTemplate(template.id),
    category: template.tags[0] || 'Automation'
  }));

  const filteredRules = automationRules.filter(rule => {
    const matchesSearch = rule.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         rule.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' ||
                         (filterStatus === 'active' && rule.isActive) ||
                         (filterStatus === 'inactive' && !rule.isActive);

    return matchesSearch && matchesStatus;
  });

  const toggleRule = (ruleId: string) => {
    setAutomationRules(prev => prev.map(rule =>
      rule.id === ruleId ? { ...rule, isActive: !rule.isActive } : rule
    ));
  };

  const deleteRule = (ruleId: string) => {
    if (confirm('Are you sure you want to delete this automation rule?')) {
      setAutomationRules(prev => prev.filter(rule => rule.id !== ruleId));
    }
  };

  const getPlatformIcon = (platform: SocialPlatform) => {
    const icons = {
      facebook: <div className="w-4 h-4 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">f</div>,
      instagram: <div className="w-4 h-4 bg-gradient-to-tr from-purple-600 to-pink-600 rounded text-white text-xs flex items-center justify-center font-bold">ig</div>,
      linkedin: <div className="w-4 h-4 bg-blue-700 rounded text-white text-xs flex items-center justify-center font-bold">in</div>,
      youtube: <div className="w-4 h-4 bg-red-600 rounded text-white text-xs flex items-center justify-center font-bold">yt</div>,
      twitter: <div className="w-4 h-4 bg-blue-500 rounded text-white text-xs flex items-center justify-center font-bold">𝕏</div>,
      threads: <div className="w-4 h-4 bg-black rounded text-white text-xs flex items-center justify-center font-bold">@</div>
    };
    return icons[platform] || <Globe className="w-4 h-4" />;
  };

  // Workflow automation functions
  const handleSyncCalendar = async () => {
    setIsSyncingCalendar(true);
    setWorkflowError(null);
    setWorkflowSuccess(null);

    try {
      const token = getAuthToken();
      const today = new Date();
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + 30);

      const response = await axios.post(
        '/api/social-media/sync-calendar',
        {
          agency_id: 'current-agency-id',
          start_date: today.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
          platforms: ['facebook', 'instagram', 'linkedin', 'twitter', 'threads'],
          sync_type: 'full',
          include_drafts: true,
          include_published: true,
          include_scheduled: true
        },
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      setWorkflowSuccess('Calendar synced successfully! Found ' + (response.data.data?.summary?.total_posts || 0) + ' posts across all platforms.');
      console.log('Calendar sync result:', response.data);
    } catch (error: any) {
      console.error('Calendar sync error:', error);
      setWorkflowError(error.response?.data?.message || 'Failed to sync calendar. Please try again.');
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  const handleFetchPerformance = async () => {
    setIsFetchingPerformance(true);
    setWorkflowError(null);
    setWorkflowSuccess(null);

    try {
      const token = getAuthToken();

      const response = await axios.get(
        '/api/social-media/performance',
        {
          params: {
            agency_id: 'current-agency-id',
            platforms: 'facebook,instagram,linkedin,twitter,threads',
            time_range: '30d',
            include_demographics: true,
            include_best_times: true,
            include_content_analysis: true
          },
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      const performanceData = response.data.data;
      setWorkflowSuccess(
        `Performance data retrieved! Overall engagement rate: ${performanceData?.summary?.overall_engagement_rate || '0'}%. ` +
        `Total engagement: ${(performanceData?.summary?.total_engagement || 0).toLocaleString()}.`
      );
      console.log('Performance data:', performanceData);
    } catch (error: any) {
      console.error('Performance tracking error:', error);
      setWorkflowError(error.response?.data?.message || 'Failed to fetch performance data. Please try again.');
    } finally {
      setIsFetchingPerformance(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center space-x-2">
            <Bot className="w-8 h-8 text-purple-400" />
            <span>Automation Hub</span>
          </h2>
          <p className="text-gray-400">Create and manage automated workflows for your social media</p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Create Automation</span>
        </button>
      </div>

      {/* Quick Actions - n8n Workflow Triggers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleSyncCalendar}
          disabled={isSyncingCalendar}
          className="glass-effect rounded-xl p-4 text-left hover:border-purple-500/50 border border-gray-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-400" />
            </div>
            {isSyncingCalendar && <Loader className="w-5 h-5 text-blue-400 animate-spin" />}
          </div>
          <h3 className="text-white font-semibold mb-1">Sync Calendar</h3>
          <p className="text-sm text-gray-400">
            Sync all platform calendars and get content overview
          </p>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleFetchPerformance}
          disabled={isFetchingPerformance}
          className="glass-effect rounded-xl p-4 text-left hover:border-purple-500/50 border border-gray-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <BarChart2 className="w-6 h-6 text-green-400" />
            </div>
            {isFetchingPerformance && <Loader className="w-5 h-5 text-green-400 animate-spin" />}
          </div>
          <h3 className="text-white font-semibold mb-1">Track Performance</h3>
          <p className="text-sm text-gray-400">
            Fetch analytics and performance metrics from all platforms
          </p>
        </motion.button>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className="glass-effect rounded-xl p-4 text-left border border-gray-700"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Send className="w-6 h-6 text-purple-400" />
            </div>
            <span className="text-xs text-purple-400 bg-purple-500/20 px-2 py-1 rounded-full">
              Use Post Composer
            </span>
          </div>
          <h3 className="text-white font-semibold mb-1">Schedule Posts</h3>
          <p className="text-sm text-gray-400">
            Create posts in Post Composer to trigger scheduling workflow
          </p>
        </motion.div>
      </div>

      {/* Success/Error Messages */}
      {workflowSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-green-500/10 border border-green-500/30 rounded-lg p-4"
        >
          <div className="flex items-start space-x-3">
            <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-green-400 font-medium mb-1">Success!</h4>
              <p className="text-sm text-gray-300">{workflowSuccess}</p>
            </div>
            <button
              onClick={() => setWorkflowSuccess(null)}
              className="text-gray-400 hover:text-gray-300"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}

      {workflowError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-500/10 border border-red-500/30 rounded-lg p-4"
        >
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-red-400 font-medium mb-1">Error</h4>
              <p className="text-sm text-gray-300">{workflowError}</p>
            </div>
            <button
              onClick={() => setWorkflowError(null)}
              className="text-gray-400 hover:text-gray-300"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}

      {/* Navigation Tabs */}
      <div className="flex space-x-6 border-b border-gray-700">
        {[
          { id: 'rules', label: 'Active Rules', icon: Zap },
          { id: 'templates', label: 'Templates', icon: Sparkles },
          { id: 'analytics', label: 'Analytics', icon: TrendingUp }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 px-4 py-3 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-gray-400 hover:text-gray-300'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
            {tab.id === 'rules' && (
              <span className="bg-purple-500 text-white text-xs rounded-full px-2 py-0.5">
                {automationRules.filter(r => r.isActive).length}
              </span>
            )}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Rules Tab */}
        {activeTab === 'rules' && (
          <motion.div
            key="rules"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search automation rules..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-800/50 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-3 py-2 bg-gray-800/50 text-white border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">All Rules</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>

            {/* Rules Grid */}
            {loadingRules ? (
              <div className="flex items-center justify-center py-12">
                <Loader className="w-8 h-8 text-purple-500 animate-spin" />
              </div>
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredRules.map((rule) => (
                <motion.div
                  key={rule.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-effect rounded-xl p-6 border border-white/10"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-2">
                      <div className={`p-2 rounded-lg ${rule.isActive ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}`}>
                        <Zap className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{rule.name}</h3>
                        <div className="flex items-center space-x-1">
                          {rule.platforms.map(platform => (
                            <div key={platform} className="mr-1">
                              {getPlatformIcon(platform)}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => toggleRule(rule.id)}
                        className={`p-1 rounded ${rule.isActive ? 'text-green-400 hover:bg-green-500/20' : 'text-gray-400 hover:bg-gray-500/20'}`}
                        title={rule.isActive ? 'Pause' : 'Activate'}
                      >
                        {rule.isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => setSelectedRule(rule)}
                        className="p-1 text-gray-400 hover:text-gray-300 hover:bg-gray-500/20 rounded"
                        title="Edit"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteRule(rule.id)}
                        className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/20 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-gray-400 text-sm mb-4">{rule.description}</p>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Runs</div>
                      <div className="font-semibold text-white">{rule.runsCount.toLocaleString()}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-500 mb-1">Success Rate</div>
                      <div className="font-semibold text-green-400">{rule.successRate}%</div>
                    </div>
                  </div>

                  {/* Next Run */}
                  {rule.nextRun && rule.isActive && (
                    <div className="flex items-center space-x-2 text-xs text-blue-400 bg-blue-500/10 rounded-lg p-2">
                      <Clock className="w-3 h-3" />
                      <span>Next: {new Date(rule.nextRun).toLocaleString()}</span>
                    </div>
                  )}

                  {/* Status */}
                  <div className={`flex items-center justify-center mt-3 py-2 rounded-lg text-xs font-medium ${
                    rule.isActive
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-gray-500/20 text-gray-400'
                  }`}>
                    {rule.isActive ? (
                      <>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Active
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Paused
                      </>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
            )}

            {filteredRules.length === 0 && !loadingRules && (
              <div className="text-center py-12">
                <Bot className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-medium text-white mb-2">No automation rules found</h3>
                <p className="text-gray-400 mb-6">Create your first automation rule to get started</p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Create First Rule
                </button>
              </div>
            )}
          </motion.div>
        )}

        {/* Templates Tab */}
        {activeTab === 'templates' && (
          <motion.div
            key="templates"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {automationTemplates.map((template) => (
                <motion.div
                  key={template.id}
                  whileHover={{ scale: 1.02 }}
                  className="glass-effect rounded-xl p-6 border border-white/10 cursor-pointer group"
                  onClick={() => setShowCreateModal(true)}
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="p-3 rounded-lg bg-purple-500/20 text-purple-400 group-hover:bg-purple-500/30 transition-colors">
                      <template.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-white group-hover:text-purple-300 transition-colors">
                        {template.name}
                      </h3>
                      <div className="text-xs text-purple-400 font-medium">
                        {template.category}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-purple-400 transition-colors" />
                  </div>
                  <p className="text-gray-400 text-sm">{template.description}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Total Rules</p>
                    <p className="text-2xl font-bold text-white">{automationRules.length}</p>
                  </div>
                  <Zap className="w-8 h-8 text-purple-400" />
                </div>
                <div className="text-xs text-gray-500">
                  {automationRules.filter(r => r.isActive).length} active
                </div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Total Runs</p>
                    <p className="text-2xl font-bold text-white">
                      {automationRules.reduce((acc, rule) => acc + rule.runsCount, 0).toLocaleString()}
                    </p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-green-400" />
                </div>
                <div className="text-xs text-gray-500">This month</div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Success Rate</p>
                    <p className="text-2xl font-bold text-green-400">
                      {Math.round(automationRules.reduce((acc, rule) => acc + rule.successRate, 0) / automationRules.length)}%
                    </p>
                  </div>
                  <CheckCircle className="w-8 h-8 text-green-400" />
                </div>
                <div className="text-xs text-gray-500">Average across all rules</div>
              </div>

              <div className="glass-effect rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-medium text-gray-400">Time Saved</p>
                    <p className="text-2xl font-bold text-blue-400">24h</p>
                  </div>
                  <Clock className="w-8 h-8 text-blue-400" />
                </div>
                <div className="text-xs text-gray-500">This week</div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Automation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-gray-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-white">Create Automation Rule</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-300"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              <div className="text-center py-8">
                <Bot className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                <h4 className="text-lg font-medium text-white mb-2">Advanced Workflow Builder</h4>
                <p className="text-gray-400 mb-6">
                  Create powerful automations using our workflow builder with drag-and-drop components,
                  conditional logic, API integrations, and real-time testing capabilities.
                </p>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  {automationTemplates.slice(0, 4).map((template) => (
                    <button
                      key={template.id}
                      onClick={() => {
                        if (workflowService) {
                          workflowService.instantiateTemplate(template.id, `${template.name} - ${new Date().toLocaleString()}`)
                            .then(() => {
                              setShowCreateModal(false);
                              alert('Workflow template instantiated successfully!');
                            })
                            .catch((error) => {
                              console.error('Error instantiating template:', error);
                              alert('Failed to create workflow. Please try again.');
                            });
                        }
                      }}
                      className="p-4 bg-gray-700/50 hover:bg-gray-600/50 rounded-lg text-left transition-colors group"
                    >
                      <div className="flex items-center space-x-3 mb-2">
                        <template.icon className="w-5 h-5 text-purple-400 group-hover:text-purple-300" />
                        <h5 className="font-medium text-white text-sm group-hover:text-purple-300">{template.name}</h5>
                      </div>
                      <p className="text-xs text-gray-400">{template.description}</p>
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="mt-4 px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default AutomationHub;