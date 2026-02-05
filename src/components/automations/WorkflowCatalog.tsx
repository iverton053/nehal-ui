import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Play,
  Pause,
  Settings,
  Clock,
  CheckCircle,
  AlertTriangle,
  Search,
  Filter,
  Grid,
  List,
  Mail,
  Users,
  DollarSign,
  FileText,
  MessageSquare,
  Calendar,
  TrendingUp,
  ChevronRight,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { translateWorkflowStatus, formatExecutionTime } from '../../utils/workflowStatusTranslator';

export interface Workflow {
  id: string;
  name: string;
  description: string;
  category: 'email' | 'social' | 'crm' | 'billing' | 'content' | 'analytics' | 'other';
  status: 'active' | 'inactive' | 'error';
  triggerType: 'webhook' | 'schedule' | 'manual' | 'event';
  lastRun?: Date;
  nextRun?: Date;
  runCount: number;
  successRate: number;
  avgExecutionTime: number;
  createdAt: Date;
  n8nWorkflowId?: string;
}

interface WorkflowCatalogProps {
  onWorkflowSelect?: (workflow: Workflow) => void;
  onTriggerWorkflow?: (workflow: Workflow) => Promise<void>;
}

const WorkflowCatalog: React.FC<WorkflowCatalogProps> = ({
  onWorkflowSelect,
  onTriggerWorkflow
}) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [filteredWorkflows, setFilteredWorkflows] = useState<Workflow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [triggeringWorkflow, setTriggeringWorkflow] = useState<string | null>(null);

  const categories = [
    { id: 'email', label: 'Email', icon: Mail, color: 'purple' },
    { id: 'social', label: 'Social Media', icon: MessageSquare, color: 'blue' },
    { id: 'crm', label: 'CRM', icon: Users, color: 'green' },
    { id: 'billing', label: 'Billing', icon: DollarSign, color: 'emerald' },
    { id: 'content', label: 'Content', icon: FileText, color: 'pink' },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp, color: 'orange' }
  ];

  // Fetch workflows
  useEffect(() => {
    const fetchWorkflows = async () => {
      setIsLoading(true);

      // Simulate API call - replace with actual n8n API
      await new Promise(resolve => setTimeout(resolve, 500));

      const sampleWorkflows: Workflow[] = [
        {
          id: 'wf-1',
          name: 'Welcome Email Sequence',
          description: 'Sends a series of welcome emails to new subscribers',
          category: 'email',
          status: 'active',
          triggerType: 'webhook',
          lastRun: new Date(Date.now() - 30 * 60 * 1000),
          runCount: 1523,
          successRate: 98.5,
          avgExecutionTime: 2340,
          createdAt: new Date('2024-01-01'),
          n8nWorkflowId: 'n8n-wf-email-welcome'
        },
        {
          id: 'wf-2',
          name: 'Lead Enrichment',
          description: 'Automatically enriches new leads with company data',
          category: 'crm',
          status: 'active',
          triggerType: 'webhook',
          lastRun: new Date(Date.now() - 5 * 60 * 1000),
          runCount: 892,
          successRate: 95.2,
          avgExecutionTime: 5670,
          createdAt: new Date('2024-02-15'),
          n8nWorkflowId: 'n8n-wf-lead-enrichment'
        },
        {
          id: 'wf-3',
          name: 'Social Media Scheduler',
          description: 'Posts scheduled content to all connected social platforms',
          category: 'social',
          status: 'active',
          triggerType: 'schedule',
          lastRun: new Date(Date.now() - 60 * 60 * 1000),
          nextRun: new Date(Date.now() + 30 * 60 * 1000),
          runCount: 456,
          successRate: 99.1,
          avgExecutionTime: 1890,
          createdAt: new Date('2024-01-15'),
          n8nWorkflowId: 'n8n-wf-social-scheduler'
        },
        {
          id: 'wf-4',
          name: 'Invoice Reminder',
          description: 'Sends payment reminders for overdue invoices',
          category: 'billing',
          status: 'error',
          triggerType: 'schedule',
          lastRun: new Date(Date.now() - 24 * 60 * 60 * 1000),
          runCount: 234,
          successRate: 82.3,
          avgExecutionTime: 3450,
          createdAt: new Date('2024-03-01'),
          n8nWorkflowId: 'n8n-wf-invoice-reminder'
        },
        {
          id: 'wf-5',
          name: 'Weekly Analytics Report',
          description: 'Generates and sends weekly performance reports',
          category: 'analytics',
          status: 'active',
          triggerType: 'schedule',
          lastRun: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          nextRun: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
          runCount: 52,
          successRate: 100,
          avgExecutionTime: 12450,
          createdAt: new Date('2024-01-01'),
          n8nWorkflowId: 'n8n-wf-weekly-report'
        },
        {
          id: 'wf-6',
          name: 'Content Approval Workflow',
          description: 'Routes content for approval and publishes when approved',
          category: 'content',
          status: 'inactive',
          triggerType: 'webhook',
          runCount: 89,
          successRate: 97.8,
          avgExecutionTime: 890,
          createdAt: new Date('2024-02-20'),
          n8nWorkflowId: 'n8n-wf-content-approval'
        }
      ];

      setWorkflows(sampleWorkflows);
      setIsLoading(false);
    };

    fetchWorkflows();
  }, []);

  // Filter workflows
  useEffect(() => {
    let filtered = [...workflows];

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        w => w.name.toLowerCase().includes(q) || w.description.toLowerCase().includes(q)
      );
    }

    if (selectedCategory) {
      filtered = filtered.filter(w => w.category === selectedCategory);
    }

    if (statusFilter) {
      filtered = filtered.filter(w => w.status === statusFilter);
    }

    setFilteredWorkflows(filtered);
  }, [workflows, searchQuery, selectedCategory, statusFilter]);

  const handleTrigger = async (workflow: Workflow) => {
    if (workflow.triggerType !== 'manual' && workflow.triggerType !== 'webhook') {
      return;
    }

    setTriggeringWorkflow(workflow.id);

    try {
      if (onTriggerWorkflow) {
        await onTriggerWorkflow(workflow);
      } else {
        // Simulate trigger
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      // Update last run
      setWorkflows(prev =>
        prev.map(w =>
          w.id === workflow.id ? { ...w, lastRun: new Date(), runCount: w.runCount + 1 } : w
        )
      );
    } finally {
      setTriggeringWorkflow(null);
    }
  };

  const getCategoryIcon = (category: string) => {
    const cat = categories.find(c => c.id === category);
    return cat ? cat.icon : Zap;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      email: 'text-purple-500 bg-purple-500/10',
      social: 'text-blue-500 bg-blue-500/10',
      crm: 'text-green-500 bg-green-500/10',
      billing: 'text-emerald-500 bg-emerald-500/10',
      content: 'text-pink-500 bg-pink-500/10',
      analytics: 'text-orange-500 bg-orange-500/10',
      other: 'text-gray-500 bg-gray-500/10'
    };
    return colors[category] || colors.other;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
            <CheckCircle className="w-3 h-3" /> Active
          </span>
        );
      case 'error':
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
            <AlertTriangle className="w-3 h-3" /> Error
          </span>
        );
      case 'inactive':
        return (
          <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
            <Pause className="w-3 h-3" /> Inactive
          </span>
        );
      default:
        return null;
    }
  };

  const formatTimeAgo = (date?: Date) => {
    if (!date) return 'Never';
    const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div>
          <div className="grid grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-48 bg-gray-200 dark:bg-gray-700 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-yellow-500" />
            Workflow Catalog
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Manage and monitor your automation workflows
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            {viewMode === 'grid' ? <List className="w-5 h-5" /> : <Grid className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex-1 min-w-64 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search workflows..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <div className="flex gap-2">
          {categories.map(cat => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.id ? null : cat.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  selectedCategory === cat.id
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                <Icon className="w-4 h-4" />
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workflow Grid */}
      <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
        <AnimatePresence>
          {filteredWorkflows.map((workflow, index) => {
            const CategoryIcon = getCategoryIcon(workflow.category);

            return (
              <motion.div
                key={workflow.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => onWorkflowSelect?.(workflow)}
                className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg hover:border-blue-500 transition-all cursor-pointer ${
                  viewMode === 'list' ? 'flex items-center p-4 gap-4' : 'p-4'
                }`}
              >
                {/* Icon */}
                <div className={`${getCategoryColor(workflow.category)} p-3 rounded-lg ${viewMode === 'grid' ? 'w-fit mb-3' : ''}`}>
                  <CategoryIcon className="w-5 h-5" />
                </div>

                {/* Content */}
                <div className={viewMode === 'list' ? 'flex-1' : ''}>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      {workflow.name}
                    </h3>
                    {getStatusBadge(workflow.status)}
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 mb-3">
                    {workflow.description}
                  </p>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatTimeAgo(workflow.lastRun)}
                    </span>
                    <span>{workflow.runCount} runs</span>
                    <span className={workflow.successRate >= 95 ? 'text-green-500' : 'text-yellow-500'}>
                      {workflow.successRate}% success
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    {(workflow.triggerType === 'manual' || workflow.triggerType === 'webhook') && workflow.status === 'active' && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          handleTrigger(workflow);
                        }}
                        disabled={triggeringWorkflow === workflow.id}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-white bg-blue-500 rounded-lg hover:bg-blue-600 disabled:opacity-50"
                      >
                        {triggeringWorkflow === workflow.id ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        Run Now
                      </button>
                    )}
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        // Open settings
                      }}
                      className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredWorkflows.length === 0 && (
        <div className="text-center py-12">
          <Zap className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">No workflows found</p>
        </div>
      )}
    </div>
  );
};

export default WorkflowCatalog;
