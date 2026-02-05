import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Settings, Plus, X, Clock, Users, Mail, TrendingUp, Filter, ChevronDown } from 'lucide-react';
import { getAuthToken } from '../../utils/authStorage';

interface Rule {
  id: string;
  name: string;
  description: string;
  trigger: {
    type: 'subscriber_action' | 'time_based' | 'engagement' | 'custom_event';
    conditions: any[];
  };
  actions: {
    type: 'send_email' | 'tag_subscriber' | 'move_list' | 'webhook' | 'wait';
    config: any;
  }[];
  status: 'active' | 'inactive' | 'draft';
  created: string;
  lastRun?: string;
  executions: number;
  successRate: number;
}

interface N8NWorkflow {
  id: string;
  name: string;
  description: string;
  nodes: any[];
  connections: any;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

const AutomationRulesBuilder: React.FC = () => {
  const [rules, setRules] = useState<Rule[]>([]);
  const [workflows, setWorkflows] = useState<N8NWorkflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch automation rules and workflows on mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = getAuthToken();
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }

        // Fetch rules and workflows in parallel
        const [rulesRes, workflowsRes] = await Promise.all([
          fetch('/api/email-marketing/automation-rules', { headers }),
          fetch('/api/email-marketing/n8n-workflows', { headers })
        ]);

        if (rulesRes.ok) {
          const rulesData = await rulesRes.json();
          if (rulesData.success && Array.isArray(rulesData.data)) {
            setRules(rulesData.data);
          }
        }

        if (workflowsRes.ok) {
          const workflowsData = await workflowsRes.json();
          if (workflowsData.success && Array.isArray(workflowsData.data)) {
            setWorkflows(workflowsData.data);
          }
        }
      } catch (err) {
        console.error('Error fetching automation data:', err);
        setError('Failed to load automation data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const [showRuleBuilder, setShowRuleBuilder] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [selectedTab, setSelectedTab] = useState<'rules' | 'workflows' | 'templates'>('rules');

  // New rule form state
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleDescription, setNewRuleDescription] = useState('');
  const [selectedTrigger, setSelectedTrigger] = useState<string | null>(null);
  const [creatingRule, setCreatingRule] = useState(false);

  const triggerTypes = [
    { value: 'subscriber_action', label: 'Subscriber Action', icon: Users },
    { value: 'time_based', label: 'Time Based', icon: Clock },
    { value: 'engagement', label: 'Engagement', icon: TrendingUp },
    { value: 'custom_event', label: 'Custom Event', icon: Settings }
  ];

  const actionTypes = [
    { value: 'send_email', label: 'Send Email', icon: Mail },
    { value: 'tag_subscriber', label: 'Tag Subscriber', icon: Users },
    { value: 'move_list', label: 'Move to List', icon: Users },
    { value: 'webhook', label: 'Webhook', icon: Settings },
    { value: 'wait', label: 'Wait/Delay', icon: Clock }
  ];

  const toggleRuleStatus = async (ruleId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/email-marketing/automation-rules/${ruleId}/toggle`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setRules(prev => prev.map(rule =>
            rule.id === ruleId
              ? { ...rule, status: data.data.status }
              : rule
          ));
        }
      }
    } catch (err) {
      console.error('Error toggling rule status:', err);
      // Fallback to local state update
      setRules(prev => prev.map(rule =>
        rule.id === ruleId
          ? { ...rule, status: rule.status === 'active' ? 'inactive' : 'active' }
          : rule
      ));
    }
  };

  const deleteRule = async (ruleId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/email-marketing/automation-rules/${ruleId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      if (response.ok) {
        setRules(prev => prev.filter(rule => rule.id !== ruleId));
      }
    } catch (err) {
      console.error('Error deleting rule:', err);
      // Fallback to local state update
      setRules(prev => prev.filter(rule => rule.id !== ruleId));
    }
  };

  const duplicateRule = (rule: Rule) => {
    const newRule = {
      ...rule,
      id: `${Date.now()}`,
      name: `${rule.name} (Copy)`,
      status: 'draft' as const,
      created: new Date().toISOString().split('T')[0],
      executions: 0,
      successRate: 0,
      lastRun: undefined
    };
    setRules(prev => [...prev, newRule]);
  };

  // Create new automation rule
  const handleCreateRule = async () => {
    if (!newRuleName.trim() || !selectedTrigger) return;

    setCreatingRule(true);
    try {
      const token = getAuthToken();
      const response = await fetch('/api/email-marketing/automation-rules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          name: newRuleName,
          description: newRuleDescription,
          trigger: {
            type: selectedTrigger,
            conditions: []
          },
          actions: [],
          status: 'draft'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setRules(prev => [...prev, data.data]);
        } else {
          // Fallback: Create locally
          const newRule: Rule = {
            id: `rule_${Date.now()}`,
            name: newRuleName,
            description: newRuleDescription,
            trigger: {
              type: selectedTrigger as any,
              conditions: []
            },
            actions: [],
            status: 'draft',
            created: new Date().toISOString().split('T')[0],
            executions: 0,
            successRate: 0
          };
          setRules(prev => [...prev, newRule]);
        }
      }

      // Reset form and close modal
      setNewRuleName('');
      setNewRuleDescription('');
      setSelectedTrigger(null);
      setShowRuleBuilder(false);
    } catch (err) {
      console.error('Error creating rule:', err);
      // Fallback: Create locally
      const newRule: Rule = {
        id: `rule_${Date.now()}`,
        name: newRuleName,
        description: newRuleDescription,
        trigger: {
          type: selectedTrigger as any,
          conditions: []
        },
        actions: [],
        status: 'draft',
        created: new Date().toISOString().split('T')[0],
        executions: 0,
        successRate: 0
      };
      setRules(prev => [...prev, newRule]);
      setNewRuleName('');
      setNewRuleDescription('');
      setSelectedTrigger(null);
      setShowRuleBuilder(false);
    } finally {
      setCreatingRule(false);
    }
  };

  // Open workflow in n8n
  const openInN8n = (workflow: N8NWorkflow) => {
    // Use the n8n base URL from environment or default
    const n8nBaseUrl = import.meta.env.VITE_N8N_URL || 'http://localhost:5678';
    window.open(`${n8nBaseUrl}/workflow/${workflow.id}`, '_blank');
  };

  // Toggle workflow status
  const toggleWorkflowStatus = async (workflowId: string) => {
    try {
      const token = getAuthToken();
      const response = await fetch(`/api/email-marketing/n8n-workflows/${workflowId}/toggle`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setWorkflows(prev => prev.map(w =>
            w.id === workflowId ? { ...w, active: !w.active } : w
          ));
        }
      }
    } catch (err) {
      console.error('Error toggling workflow:', err);
      // Fallback to local update
      setWorkflows(prev => prev.map(w =>
        w.id === workflowId ? { ...w, active: !w.active } : w
      ));
    }
  };

  const renderRuleCard = (rule: Rule) => (
    <motion.div
      key={rule.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-white">{rule.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              rule.status === 'active' ? 'bg-green-900 text-green-300' :
              rule.status === 'inactive' ? 'bg-red-900 text-red-300' :
              'bg-yellow-900 text-yellow-300'
            }`}>
              {rule.status}
            </span>
          </div>
          <p className="text-gray-400 text-sm mb-3">{rule.description}</p>

          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <span>Executions: {rule.executions}</span>
            <span>Success Rate: {rule.successRate}%</span>
            {rule.lastRun && <span>Last Run: {rule.lastRun}</span>}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => toggleRuleStatus(rule.id)}
            className={`p-2 rounded-lg transition-colors ${
              rule.status === 'active'
                ? 'bg-red-900 hover:bg-red-800 text-red-300'
                : 'bg-green-900 hover:bg-green-800 text-green-300'
            }`}
          >
            {rule.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            onClick={() => setEditingRule(rule)}
            className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={() => duplicateRule(rule)}
            className="p-2 bg-blue-900 hover:bg-blue-800 text-blue-300 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            onClick={() => deleteRule(rule.id)}
            className="p-2 bg-red-900 hover:bg-red-800 text-red-300 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="border-t border-gray-700 pt-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-2">Trigger</h4>
            <div className="flex items-center space-x-2 text-sm text-gray-400">
              {React.createElement(triggerTypes.find(t => t.value === rule.trigger.type)?.icon || Settings, { className: "w-4 h-4" })}
              <span>{triggerTypes.find(t => t.value === rule.trigger.type)?.label}</span>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-300 mb-2">Actions ({rule.actions.length})</h4>
            <div className="flex space-x-2">
              {rule.actions.slice(0, 3).map((action, index) => {
                const ActionIcon = actionTypes.find(t => t.value === action.type)?.icon || Settings;
                return (
                  <div key={index} className="p-1 bg-gray-700 rounded">
                    <ActionIcon className="w-3 h-3 text-gray-400" />
                  </div>
                );
              })}
              {rule.actions.length > 3 && (
                <div className="p-1 bg-gray-700 rounded text-xs text-gray-400">
                  +{rule.actions.length - 3}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );

  const renderWorkflowCard = (workflow: N8NWorkflow) => (
    <motion.div
      key={workflow.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-gray-600 transition-all duration-200"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-white">{workflow.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              workflow.active ? 'bg-green-900 text-green-300' : 'bg-gray-900 text-gray-300'
            }`}>
              {workflow.active ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="text-gray-400 text-sm mb-3">{workflow.description}</p>

          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <span>Nodes: {workflow.nodes.length}</span>
            <span>Created: {workflow.createdAt}</span>
            <span>Updated: {workflow.updatedAt}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => openInN8n(workflow)}
            className="px-3 py-2 bg-blue-900 hover:bg-blue-800 text-blue-300 rounded-lg text-sm transition-colors"
          >
            Open in N8N
          </button>
          <button
            onClick={() => toggleWorkflowStatus(workflow.id)}
            className={`p-2 rounded-lg transition-colors ${
              workflow.active
                ? 'bg-red-900 hover:bg-red-800 text-red-300'
                : 'bg-green-900 hover:bg-green-800 text-green-300'
            }`}
            title={workflow.active ? 'Deactivate workflow' : 'Activate workflow'}
          >
            {workflow.active ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="border-t border-gray-700 pt-4">
        <div className="flex flex-wrap gap-2">
          {workflow.nodes.map((node, index) => (
            <div key={index} className="px-3 py-1 bg-gray-700 rounded-full text-xs text-gray-300">
              {node.name}
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );

  // Loading skeleton component
  const LoadingSkeleton = () => (
    <div className="space-y-4">
      {[1, 2, 3].map(i => (
        <div key={i} className="bg-gray-800 rounded-xl p-6 border border-gray-700 animate-pulse">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="h-6 bg-gray-700 rounded w-1/3 mb-2"></div>
              <div className="h-4 bg-gray-700 rounded w-2/3 mb-3"></div>
              <div className="flex space-x-4">
                <div className="h-3 bg-gray-700 rounded w-20"></div>
                <div className="h-3 bg-gray-700 rounded w-24"></div>
              </div>
            </div>
            <div className="flex space-x-2">
              <div className="h-8 w-8 bg-gray-700 rounded-lg"></div>
              <div className="h-8 w-8 bg-gray-700 rounded-lg"></div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // Empty state component
  const EmptyState = ({ type }: { type: 'rules' | 'workflows' }) => (
    <div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
      {type === 'rules' ? (
        <>
          <Settings className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No Automation Rules Yet</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            Create your first automation rule to start sending targeted emails based on subscriber actions, engagement, or custom events.
          </p>
          <button
            onClick={() => setShowRuleBuilder(true)}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg inline-flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>Create First Rule</span>
          </button>
        </>
      ) : (
        <>
          <Settings className="w-16 h-16 text-gray-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">N8N Workflows</h3>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            Connect your n8n workflows to automate email marketing tasks. Workflows will appear here once configured.
          </p>
          <a
            href="https://n8n.io"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg inline-flex items-center space-x-2 transition-colors"
          >
            <span>Learn About N8N</span>
          </a>
        </>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Automation Rules Builder</h2>
          <p className="text-gray-400 mt-2">Create and manage email automation workflows</p>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex bg-gray-800 rounded-lg p-1">
            {[
              { key: 'rules', label: 'Rules' },
              { key: 'workflows', label: 'N8N Workflows' },
              { key: 'templates', label: 'Templates' }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setSelectedTab(tab.key as any)}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  selectedTab === tab.key
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowRuleBuilder(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Rule</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Active Rules</h3>
            <Play className="w-5 h-5 text-green-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">
            {rules.filter(r => r.status === 'active').length}
          </div>
          <div className="text-sm text-gray-400">
            {((rules.filter(r => r.status === 'active').length / rules.length) * 100).toFixed(1)}% of total
          </div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Total Executions</h3>
            <TrendingUp className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">
            {rules.reduce((sum, rule) => sum + rule.executions, 0).toLocaleString()}
          </div>
          <div className="text-sm text-gray-400">This month</div>
        </div>

        <div className="bg-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Avg Success Rate</h3>
            <Users className="w-5 h-5 text-purple-400" />
          </div>
          <div className="text-3xl font-bold text-white mb-2">
            {(rules.reduce((sum, rule) => sum + rule.successRate, 0) / rules.length).toFixed(1)}%
          </div>
          <div className="text-sm text-gray-400">Across all rules</div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selectedTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="space-y-4"
        >
          {selectedTab === 'rules' && (
            <div className="space-y-4">
              {loading ? (
                <LoadingSkeleton />
              ) : rules.length === 0 ? (
                <EmptyState type="rules" />
              ) : (
                rules.map(renderRuleCard)
              )}
            </div>
          )}

          {selectedTab === 'workflows' && (
            <div className="space-y-4">
              {loading ? (
                <LoadingSkeleton />
              ) : workflows.length === 0 ? (
                <EmptyState type="workflows" />
              ) : (
                workflows.map(renderWorkflowCard)
              )}
            </div>
          )}

          {selectedTab === 'templates' && (
            <div className="bg-gray-800 rounded-xl p-8 text-center">
              <Settings className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Rule Templates</h3>
              <p className="text-gray-400 mb-6">Pre-built automation templates will be available here</p>
              <button className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors">
                Browse Templates
              </button>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {showRuleBuilder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRuleBuilder(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-900 rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-white">Create New Rule</h2>
                <button
                  onClick={() => setShowRuleBuilder(false)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Rule Name</label>
                  <input
                    type="text"
                    value={newRuleName}
                    onChange={(e) => setNewRuleName(e.target.value)}
                    placeholder="Enter rule name..."
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
                  <textarea
                    value={newRuleDescription}
                    onChange={(e) => setNewRuleDescription(e.target.value)}
                    placeholder="Describe what this rule does..."
                    className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-blue-500 focus:outline-none h-20 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-3">Trigger Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    {triggerTypes.map((trigger) => (
                      <button
                        key={trigger.value}
                        onClick={() => setSelectedTrigger(trigger.value)}
                        className={`p-4 border rounded-lg transition-all text-left ${
                          selectedTrigger === trigger.value
                            ? 'bg-blue-900/50 border-blue-500'
                            : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                        }`}
                      >
                        <div className="flex items-center space-x-3 mb-2">
                          <trigger.icon className={`w-5 h-5 ${selectedTrigger === trigger.value ? 'text-blue-300' : 'text-blue-400'}`} />
                          <span className="font-medium text-white">{trigger.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-700">
                  <button
                    onClick={() => {
                      setShowRuleBuilder(false);
                      setNewRuleName('');
                      setNewRuleDescription('');
                      setSelectedTrigger(null);
                    }}
                    className="px-6 py-3 text-gray-400 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateRule}
                    disabled={!newRuleName.trim() || !selectedTrigger || creatingRule}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    {creatingRule ? (
                      <>
                        <Clock className="w-4 h-4 animate-spin" />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <span>Create Rule</span>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AutomationRulesBuilder;