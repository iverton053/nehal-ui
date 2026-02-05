import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import { useToast } from '../../contexts/ToastContext';
import {
  Zap,
  Play,
  Pause,
  Settings,
  Plus,
  Trash2,
  Edit,
  RefreshCw,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Eye,
  Bell,
  Loader2,
  ChevronDown,
  ChevronRight,
  Info,
  History,
  ArrowRight
} from 'lucide-react';

interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  condition: {
    metric: string;
    operator: string;
    value: number;
    value2?: number;
  };
  action: {
    type: string;
    value?: number;
    alertSeverity?: string;
    maxBudgetLimit?: number;
  };
  enabled: boolean;
  recommended?: boolean;
  cooldownMinutes?: number;
  campaignIds?: string[];
  executionCount?: number;
  lastExecutedAt?: string;
}

interface ExecutionLog {
  _id: string;
  campaignId: string;
  campaignName: string;
  ruleId: string;
  ruleName: string;
  action: string;
  actionType: string;
  previousValue?: any;
  newValue?: any;
  success: boolean;
  error?: string;
  createdAt: string;
}

interface AutomationConfig {
  enabled: boolean;
  checkInterval: number;
  rules: AutomationRule[];
  notifications: {
    email: boolean;
    inApp: boolean;
  };
}

interface AutomationStatus {
  isRunning: boolean;
  config: AutomationConfig;
  lastRun?: Date;
}

const CampaignAutomationPanel: React.FC = () => {
  const toast = useToast();
  const [status, setStatus] = useState<AutomationStatus | null>(null);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [defaultRules, setDefaultRules] = useState<AutomationRule[]>([]);
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [showAddRule, setShowAddRule] = useState(false);
  const [expandedRules, setExpandedRules] = useState<string[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const [newRule, setNewRule] = useState<Partial<AutomationRule>>({
    name: '',
    condition: { metric: 'ctr', operator: 'less_than', value: 0 },
    action: { type: 'alert', alertSeverity: 'warning' },
    enabled: true,
    cooldownMinutes: 60
  });

  const metrics = [
    { id: 'ctr', name: 'CTR (%)', icon: Target },
    { id: 'cpc', name: 'CPC (₹)', icon: DollarSign },
    { id: 'cpa', name: 'CPA (₹)', icon: DollarSign },
    { id: 'roas', name: 'ROAS', icon: TrendingUp },
    { id: 'spend', name: 'Budget Spent (%)', icon: DollarSign },
    { id: 'frequency', name: 'Frequency', icon: RefreshCw },
    { id: 'impressions', name: 'Impressions', icon: Eye },
    { id: 'conversions', name: 'Conversions', icon: CheckCircle }
  ];

  const operators = [
    { id: 'less_than', name: 'is less than' },
    { id: 'greater_than', name: 'is greater than' },
    { id: 'equals', name: 'equals' },
    { id: 'between', name: 'is between' }
  ];

  const actions = [
    { id: 'alert', name: 'Send Alert', icon: Bell, description: 'Send notification without changing campaign' },
    { id: 'pause', name: 'Pause Campaign', icon: Pause, description: 'Automatically pause the campaign' },
    { id: 'resume', name: 'Resume Campaign', icon: Play, description: 'Automatically resume paused campaign' },
    { id: 'adjust_budget', name: 'Adjust Budget', icon: DollarSign, description: 'Increase or decrease budget by percentage' },
    { id: 'adjust_bid', name: 'Adjust Bid', icon: TrendingUp, description: 'Increase or decrease bid by percentage' },
    { id: 'end', name: 'End Campaign', icon: XCircle, description: 'Permanently end the campaign' }
  ];

  useEffect(() => {
    fetchStatus();
    fetchDefaultRules();
    fetchExecutionLogs();
  }, []);

  const fetchStatus = async () => {
    try {
      const token = getAuthToken();
      const [statusRes, rulesRes] = await Promise.all([
        axios.get('/api/campaign-automation/status', {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get('/api/campaign-automation/rules', {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setStatus(statusRes.data.data);
      setRules(rulesRes.data.data || []);
    } catch (error) {
      console.error('Failed to fetch automation status:', error);
      toast.error('Failed to load automation status', 'Please refresh the page to try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDefaultRules = async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get('/api/campaign-automation/default-rules', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDefaultRules(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch default rules:', error);
      // Non-critical - fail silently
    }
  };

  const fetchExecutionLogs = async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get('/api/campaign-automation/logs?limit=50', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setExecutionLogs(response.data.data || []);
    } catch (error) {
      console.error('Failed to fetch execution logs:', error);
      // Non-critical - fail silently
    }
  };

  const toggleService = async () => {
    try {
      const token = getAuthToken();
      const endpoint = status?.isRunning ? '/api/campaign-automation/stop' : '/api/campaign-automation/start';

      await axios.post(endpoint, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      await fetchStatus();
      toast.success(status?.isRunning ? 'Automation stopped' : 'Automation started');
    } catch (error) {
      console.error('Failed to toggle automation service:', error);
      toast.error('Failed to toggle automation', 'Could not start/stop the automation service.');
    }
  };

  const runNow = async () => {
    setRunning(true);
    try {
      const token = getAuthToken();
      const response = await axios.post('/api/campaign-automation/run/user', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Automation complete', `${response.data.data.successful} actions taken.`);
      // Refresh logs to show new executions
      fetchExecutionLogs();
    } catch (error) {
      console.error('Failed to run automation:', error);
      toast.error('Automation failed', 'Could not run the automation cycle.');
    } finally {
      setRunning(false);
    }
  };

  const toggleRule = async (ruleId: string, enabled: boolean) => {
    try {
      const token = getAuthToken();
      await axios.put(`/api/campaign-automation/rules/${ruleId}`, { enabled }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRules(prev => prev.map(r =>
        r.id === ruleId ? { ...r, enabled } : r
      ));
      toast.success(enabled ? 'Rule enabled' : 'Rule disabled');
    } catch (error) {
      console.error('Failed to toggle rule:', error);
      toast.error('Failed to update rule', 'Could not toggle the rule status.');
    }
  };

  const deleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) return;

    try {
      const token = getAuthToken();
      await axios.delete(`/api/campaign-automation/rules/${ruleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRules(prev => prev.filter(r => r.id !== ruleId));
      toast.success('Rule deleted');
    } catch (error) {
      console.error('Failed to delete rule:', error);
      toast.error('Failed to delete rule', 'Could not remove the automation rule.');
    }
  };

  const addRule = async () => {
    if (!newRule.name || !newRule.condition || !newRule.action) {
      toast.warning('Missing fields', 'Please fill in all required fields.');
      return;
    }

    try {
      const token = getAuthToken();
      const response = await axios.post('/api/campaign-automation/rules', {
        id: `custom_${Date.now()}`,
        ...newRule
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRules(prev => [...prev, response.data.data]);
      setShowAddRule(false);
      setNewRule({
        name: '',
        condition: { metric: 'ctr', operator: 'less_than', value: 0 },
        action: { type: 'alert', alertSeverity: 'warning' },
        enabled: true
      });
      toast.success('Rule created', 'Your automation rule has been added.');
    } catch (error) {
      console.error('Failed to add rule:', error);
      toast.error('Failed to create rule', 'Could not add the automation rule.');
    }
  };

  const addDefaultRule = async (rule: AutomationRule) => {
    try {
      const token = getAuthToken();
      const response = await axios.post('/api/campaign-automation/rules', rule, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setRules(prev => [...prev, response.data.data]);
      toast.success('Default rule added');
    } catch (error) {
      console.error('Failed to add default rule:', error);
      toast.error('Failed to add rule', 'Could not add the default rule.');
    }
  };

  const getMetricName = (metricId: string) => metrics.find(m => m.id === metricId)?.name || metricId;
  const getOperatorName = (opId: string) => operators.find(o => o.id === opId)?.name || opId;
  const getActionName = (actionId: string) => actions.find(a => a.id === actionId)?.name || actionId;

  const toggleExpandRule = (ruleId: string) => {
    setExpandedRules(prev =>
      prev.includes(ruleId) ? prev.filter(id => id !== ruleId) : [...prev, ruleId]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Campaign Automation</h2>
            <p className="text-sm text-gray-400">Automated rules to optimize your campaigns</p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              showHistory
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            onClick={runNow}
            disabled={running}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {running ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>Run Now</span>
          </button>

          <button
            onClick={toggleService}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
              status?.isRunning
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {status?.isRunning ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Stop Service</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Start Service</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status Card */}
      <div className={`p-4 rounded-lg border ${
        status?.isRunning
          ? 'bg-green-900/20 border-green-500/30'
          : 'bg-yellow-900/20 border-yellow-500/30'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {status?.isRunning ? (
              <CheckCircle className="w-6 h-6 text-green-400" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-yellow-400" />
            )}
            <div>
              <p className="font-medium text-white">
                Automation is {status?.isRunning ? 'Active' : 'Inactive'}
              </p>
              <p className="text-sm text-gray-400">
                {status?.isRunning
                  ? `Checking every ${status.config.checkInterval} minutes`
                  : 'Start the service to enable automated actions'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-400">Active Rules</p>
            <p className="text-2xl font-bold text-white">
              {rules.filter(r => r.enabled).length} / {rules.length}
            </p>
          </div>
        </div>
      </div>

      {/* Execution History Section */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white flex items-center space-x-2">
                <History className="w-5 h-5 text-purple-400" />
                <span>Execution History</span>
              </h3>
              <button
                onClick={fetchExecutionLogs}
                className="text-sm text-gray-400 hover:text-white flex items-center space-x-1"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Refresh</span>
              </button>
            </div>

            {executionLogs.length > 0 ? (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {executionLogs.map(log => (
                  <div
                    key={log._id}
                    className={`p-3 rounded-lg border ${
                      log.success
                        ? 'bg-gray-800/50 border-gray-700'
                        : 'bg-red-900/20 border-red-500/30'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3">
                        {log.success ? (
                          <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-400 mt-0.5" />
                        )}
                        <div>
                          <p className="font-medium text-white">{log.ruleName}</p>
                          <p className="text-sm text-gray-400">
                            {log.campaignName}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-xs px-2 py-0.5 bg-purple-900/50 text-purple-400 rounded">
                              {log.action}
                            </span>
                            {log.previousValue !== undefined && log.newValue !== undefined && (
                              <span className="text-xs text-gray-500 flex items-center">
                                {log.previousValue} <ArrowRight className="w-3 h-3 mx-1" /> {log.newValue}
                              </span>
                            )}
                          </div>
                          {log.error && (
                            <p className="text-xs text-red-400 mt-1">{log.error}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-800/30 rounded-lg border border-gray-700">
                <History className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                <p className="text-gray-400">No execution history yet</p>
                <p className="text-sm text-gray-500">Rules will be logged here when they execute</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rules Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Automation Rules</h3>
          <button
            onClick={() => setShowAddRule(true)}
            className="flex items-center space-x-2 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Rule</span>
          </button>
        </div>

        {/* Existing Rules */}
        <div className="space-y-3">
          {rules.map(rule => (
            <motion.div
              key={rule.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-lg border ${
                rule.enabled
                  ? 'bg-gray-800/50 border-gray-700'
                  : 'bg-gray-800/30 border-gray-700/50 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => toggleExpandRule(rule.id)}
                    className="p-1 text-gray-400 hover:text-white"
                  >
                    {expandedRules.includes(rule.id) ? (
                      <ChevronDown className="w-5 h-5" />
                    ) : (
                      <ChevronRight className="w-5 h-5" />
                    )}
                  </button>
                  <div>
                    <h4 className="font-medium text-white">{rule.name}</h4>
                    <p className="text-sm text-gray-400">
                      When <span className="text-purple-400">{getMetricName(rule.condition.metric)}</span>{' '}
                      {getOperatorName(rule.condition.operator)}{' '}
                      <span className="text-purple-400">{rule.condition.value}</span>{' '}
                      → <span className="text-blue-400">{getActionName(rule.action.type)}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => toggleRule(rule.id, !rule.enabled)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                      rule.enabled ? 'bg-purple-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <button
                    onClick={() => deleteRule(rule.id)}
                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Expanded Details */}
              <AnimatePresence>
                {expandedRules.includes(rule.id) && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="mt-4 pt-4 border-t border-gray-700"
                  >
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400">Condition</p>
                        <p className="text-white">
                          {getMetricName(rule.condition.metric)} {getOperatorName(rule.condition.operator)} {rule.condition.value}
                          {rule.condition.value2 && ` - ${rule.condition.value2}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-gray-400">Action</p>
                        <p className="text-white">
                          {getActionName(rule.action.type)}
                          {rule.action.value && ` (${rule.action.value}%)`}
                          {rule.action.alertSeverity && ` - ${rule.action.alertSeverity}`}
                        </p>
                        {rule.action.maxBudgetLimit && (
                          <p className="text-xs text-gray-500">Max: ₹{rule.action.maxBudgetLimit}</p>
                        )}
                      </div>
                      <div>
                        <p className="text-gray-400">Cooldown</p>
                        <p className="text-white">{rule.cooldownMinutes || 60} minutes</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Executions</p>
                        <p className="text-white">{rule.executionCount || 0} times</p>
                        {rule.lastExecutedAt && (
                          <p className="text-xs text-gray-500">
                            Last: {new Date(rule.lastExecutedAt).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}

          {rules.length === 0 && (
            <div className="text-center py-8 bg-gray-800/30 rounded-lg border border-gray-700">
              <Zap className="w-12 h-12 text-gray-500 mx-auto mb-3" />
              <p className="text-gray-400">No automation rules configured</p>
              <p className="text-sm text-gray-500">Add rules to automate campaign optimization</p>
            </div>
          )}
        </div>
      </div>

      {/* Recommended Rules */}
      {defaultRules.filter(dr => !rules.find(r => r.id === dr.id)).length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white">Recommended Rules</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {defaultRules
              .filter(dr => !rules.find(r => r.id === dr.id))
              .map(rule => (
                <div
                  key={rule.id}
                  className="p-4 bg-gray-800/30 border border-gray-700 rounded-lg"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-medium text-white">{rule.name}</h4>
                      <p className="text-sm text-gray-400 mt-1">{rule.description}</p>
                    </div>
                    <button
                      onClick={() => addDefaultRule(rule)}
                      className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded transition-colors"
                    >
                      Add
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Add Rule Modal */}
      <AnimatePresence>
        {showAddRule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-gray-800 rounded-xl w-full max-w-lg"
            >
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">Create Automation Rule</h3>
                <button
                  onClick={() => setShowAddRule(false)}
                  className="p-2 text-gray-400 hover:text-white rounded"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                {/* Rule Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Rule Name</label>
                  <input
                    type="text"
                    value={newRule.name}
                    onChange={(e) => setNewRule(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="e.g., Pause Low CTR Campaigns"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                  />
                </div>

                {/* Condition */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Condition</label>
                  <div className="flex items-center space-x-2">
                    <select
                      value={newRule.condition?.metric}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        condition: { ...prev.condition!, metric: e.target.value }
                      }))}
                      className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    >
                      {metrics.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                    <select
                      value={newRule.condition?.operator}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        condition: { ...prev.condition!, operator: e.target.value }
                      }))}
                      className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    >
                      {operators.map(o => (
                        <option key={o.id} value={o.id}>{o.name}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={newRule.condition?.value || ''}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        condition: { ...prev.condition!, value: parseFloat(e.target.value) || 0 }
                      }))}
                      placeholder="Value"
                      className="w-24 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    />
                  </div>
                </div>

                {/* Action */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Action</label>
                  <div className="grid grid-cols-2 gap-2">
                    {actions.map(action => (
                      <button
                        key={action.id}
                        onClick={() => setNewRule(prev => ({
                          ...prev,
                          action: {
                            ...prev.action!,
                            type: action.id,
                            alertSeverity: action.id === 'alert' ? 'warning' : undefined
                          }
                        }))}
                        className={`p-3 rounded-lg border text-left transition-colors ${
                          newRule.action?.type === action.id
                            ? 'border-purple-500 bg-purple-900/30'
                            : 'border-gray-600 hover:border-gray-500'
                        }`}
                      >
                        <div className="flex items-center space-x-2">
                          <action.icon className={`w-4 h-4 ${newRule.action?.type === action.id ? 'text-purple-400' : 'text-gray-400'}`} />
                          <span className="text-sm font-medium text-white">{action.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Value (for budget/bid adjustments) */}
                {(newRule.action?.type === 'adjust_budget' || newRule.action?.type === 'adjust_bid') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Adjustment Percentage
                    </label>
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        value={newRule.action?.value || 10}
                        onChange={(e) => setNewRule(prev => ({
                          ...prev,
                          action: { ...prev.action!, value: parseInt(e.target.value) || 10 }
                        }))}
                        className="w-24 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                      />
                      <span className="text-gray-400">%</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Positive values increase, negative values decrease
                    </p>
                  </div>
                )}

                {/* Alert Severity */}
                {newRule.action?.type === 'alert' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Alert Severity</label>
                    <div className="flex space-x-2">
                      {['info', 'warning', 'critical'].map(severity => (
                        <button
                          key={severity}
                          onClick={() => setNewRule(prev => ({
                            ...prev,
                            action: { ...prev.action!, alertSeverity: severity }
                          }))}
                          className={`flex-1 py-2 rounded-lg border capitalize transition-colors ${
                            newRule.action?.alertSeverity === severity
                              ? severity === 'critical' ? 'border-red-500 bg-red-900/30 text-red-400' :
                                severity === 'warning' ? 'border-yellow-500 bg-yellow-900/30 text-yellow-400' :
                                'border-blue-500 bg-blue-900/30 text-blue-400'
                              : 'border-gray-600 text-gray-400 hover:border-gray-500'
                          }`}
                        >
                          {severity}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Max Budget Limit (for budget adjustments) */}
                {newRule.action?.type === 'adjust_budget' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Maximum Budget Limit (optional)
                    </label>
                    <div className="flex items-center space-x-2">
                      <span className="text-gray-400">₹</span>
                      <input
                        type="number"
                        value={newRule.action?.maxBudgetLimit || ''}
                        onChange={(e) => setNewRule(prev => ({
                          ...prev,
                          action: { ...prev.action!, maxBudgetLimit: parseInt(e.target.value) || undefined }
                        }))}
                        placeholder="No limit"
                        className="w-32 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Prevents budget from exceeding this amount
                    </p>
                  </div>
                )}

                {/* Cooldown Period */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Cooldown Period
                  </label>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      value={newRule.cooldownMinutes || 60}
                      onChange={(e) => setNewRule(prev => ({
                        ...prev,
                        cooldownMinutes: parseInt(e.target.value) || 60
                      }))}
                      className="w-24 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                    />
                    <span className="text-gray-400">minutes</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Minimum time between rule triggers on the same campaign
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
                <button
                  onClick={() => setShowAddRule(false)}
                  className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={addRule}
                  disabled={!newRule.name}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg"
                >
                  Create Rule
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CampaignAutomationPanel;
