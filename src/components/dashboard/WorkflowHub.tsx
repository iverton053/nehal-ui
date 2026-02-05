import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAuthToken } from '../../utils/authStorage';
import { useTabState } from '../../hooks/useSectionState';
import {
  Workflow,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  Clock,
  Activity,
  Zap,
  BarChart3,
  RefreshCw,
  Settings,
  ChevronRight,
  AlertTriangle,
  TrendingUp,
  Calendar,
  FileText,
  Search,
  Filter,
  MoreVertical,
  Eye,
  History,
  ArrowUpRight,
  Loader2,
  WifiOff,
  X,
  RotateCcw,
  ExternalLink,
  Bell,
  Plus,
  Edit3,
  Trash2,
  Globe,
  ChevronDown,
  Timer,
  CalendarClock,
  Info
} from 'lucide-react';

interface WorkflowSchedule {
  type: 'cron' | 'interval' | 'webhook' | 'manual';
  cron_expression?: string;
  interval_value?: number;
  interval_unit?: string;
  next_run?: string;
  timezone?: string;
  webhook_url?: string;
}

interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused' | 'error' | 'completed';
  lastRun: string;
  nextRun?: string;
  executions: number;
  successRate: number;
  category: string;
  icon: string;
  healthScore?: number;
  schedule?: WorkflowSchedule | null;
}

interface ExecutionLog {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'success' | 'error' | 'running';
  startedAt: string;
  completedAt?: string;
  duration?: string;
  message?: string;
}

interface WorkflowStats {
  totalWorkflows: number;
  activeWorkflows: number;
  totalExecutions: number;
  avgSuccessRate: number;
  errorCount: number;
}

interface WorkflowAlert {
  type: 'critical' | 'warning';
  message: string;
  severity: string;
  timestamp: string;
  workflow_id: string;
  workflow_name: string;
}

// Managed Schedule interface (from our schedule management system)
interface ManagedSchedule {
  id: string;
  workflowId: string;
  workflowName: string;
  scheduleType: 'cron' | 'interval' | 'webhook' | 'manual';
  cronExpression?: string;
  intervalValue?: number;
  intervalUnit?: 'minutes' | 'hours' | 'days' | 'weeks';
  timezone: string;
  isActive: boolean;
  nextRunAt?: string;
  lastRunAt?: string;
  runCount: number;
  createdAt: string;
  updatedAt: string;
}

// Common timezones list
const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
  { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
  { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Paris (CET/CEST)' },
  { value: 'Europe/Berlin', label: 'Berlin (CET/CEST)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Shanghai', label: 'Shanghai (CST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZST/NZDT)' },
];

// Cron presets for visual builder
const CRON_PRESETS = [
  { label: 'Every minute', value: '* * * * *', description: 'Runs every minute' },
  { label: 'Every 5 minutes', value: '*/5 * * * *', description: 'Runs every 5 minutes' },
  { label: 'Every 15 minutes', value: '*/15 * * * *', description: 'Runs every 15 minutes' },
  { label: 'Every 30 minutes', value: '*/30 * * * *', description: 'Runs every 30 minutes' },
  { label: 'Every hour', value: '0 * * * *', description: 'Runs at the start of every hour' },
  { label: 'Every 6 hours', value: '0 */6 * * *', description: 'Runs every 6 hours' },
  { label: 'Every 12 hours', value: '0 */12 * * *', description: 'Runs twice a day' },
  { label: 'Daily at midnight', value: '0 0 * * *', description: 'Runs at 12:00 AM every day' },
  { label: 'Daily at 9 AM', value: '0 9 * * *', description: 'Runs at 9:00 AM every day' },
  { label: 'Daily at 6 PM', value: '0 18 * * *', description: 'Runs at 6:00 PM every day' },
  { label: 'Weekly on Monday', value: '0 9 * * 1', description: 'Runs at 9:00 AM every Monday' },
  { label: 'Weekly on Friday', value: '0 17 * * 5', description: 'Runs at 5:00 PM every Friday' },
  { label: 'First day of month', value: '0 0 1 * *', description: 'Runs at midnight on the 1st' },
  { label: 'Custom', value: 'custom', description: 'Enter a custom cron expression' },
];

// Use environment variable for API URL, fallback to empty string for same-origin requests (via proxy)
const API_URL = import.meta.env.VITE_API_URL || '';

// Helper to determine category from workflow name
const getCategoryFromName = (name: string): string => {
  const lowerName = name.toLowerCase();
  if (lowerName.includes('seo') || lowerName.includes('keyword') || lowerName.includes('backlink') || lowerName.includes('content')) return 'SEO';
  if (lowerName.includes('social') || lowerName.includes('hashtag') || lowerName.includes('instagram') || lowerName.includes('facebook')) return 'Social Media';
  if (lowerName.includes('email') || lowerName.includes('nurture')) return 'Email';
  if (lowerName.includes('client') || lowerName.includes('crm') || lowerName.includes('onboarding')) return 'CRM';
  if (lowerName.includes('competitor') || lowerName.includes('market') || lowerName.includes('analytics') || lowerName.includes('performance') || lowerName.includes('tech')) return 'Analytics';
  return 'Automation';
};

// Helper to format relative time
const formatRelativeTime = (dateString: string | null | undefined): string => {
  if (!dateString) return 'Never';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return date.toLocaleDateString();
};

// Helper to calculate duration
const calculateDuration = (startedAt: string, finishedAt?: string): string => {
  if (!finishedAt) return 'Running...';
  const start = new Date(startedAt).getTime();
  const end = new Date(finishedAt).getTime();
  const diffMs = end - start;
  const diffSecs = Math.floor(diffMs / 1000);
  const mins = Math.floor(diffSecs / 60);
  const secs = diffSecs % 60;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
};

const WorkflowHub: React.FC = () => {
  // Use persisted tab state - survives section switching
  const [activeTab, setActiveTab] = useTabState<'overview' | 'workflows' | 'executions' | 'schedules'>('workflow-hub', 'overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Real data from API
  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([]);
  const [alerts, setAlerts] = useState<WorkflowAlert[]>([]);
  const [stats, setStats] = useState<WorkflowStats>({
    totalWorkflows: 0,
    activeWorkflows: 0,
    totalExecutions: 0,
    avgSuccessRate: 0,
    errorCount: 0
  });

  // UI state for modals and actions
  const [selectedWorkflow, setSelectedWorkflow] = useState<WorkflowItem | null>(null);
  const [selectedExecution, setSelectedExecution] = useState<ExecutionLog | null>(null);
  const [triggeringWorkflowId, setTriggeringWorkflowId] = useState<string | null>(null);
  const [retryingExecutionId, setRetryingExecutionId] = useState<string | null>(null);
  const [actionMenuWorkflowId, setActionMenuWorkflowId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Schedule management state
  const [managedSchedules, setManagedSchedules] = useState<ManagedSchedule[]>([]);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ManagedSchedule | null>(null);
  const [deleteConfirmSchedule, setDeleteConfirmSchedule] = useState<ManagedSchedule | null>(null);
  const [scheduleActionMenuId, setScheduleActionMenuId] = useState<string | null>(null);
  const [togglingScheduleId, setTogglingScheduleId] = useState<string | null>(null);
  const [deletingScheduleId, setDeletingScheduleId] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Schedule form state
  const [scheduleForm, setScheduleForm] = useState({
    workflowId: '',
    workflowName: '',
    scheduleType: 'cron' as 'cron' | 'interval' | 'webhook' | 'manual',
    cronExpression: '0 9 * * *',
    cronPreset: '0 9 * * *',
    intervalValue: 1,
    intervalUnit: 'hours' as 'minutes' | 'hours' | 'days' | 'weeks',
    timezone: 'UTC',
  });
  const [previewRuns, setPreviewRuns] = useState<string[]>([]);

  // Helper to get auth headers
  const getAuthHeaders = (): HeadersInit => {
    const token = getAuthToken();
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return headers;
  };

  // Helper to format schedule display
  const formatSchedule = (schedule: WorkflowSchedule | null | undefined): string => {
    if (!schedule) return 'No schedule';

    switch (schedule.type) {
      case 'cron':
        if (schedule.cron_expression) {
          return `Cron: ${schedule.cron_expression}`;
        }
        if (schedule.interval_value && schedule.interval_unit) {
          return `Every ${schedule.interval_value} ${schedule.interval_unit}`;
        }
        return 'Scheduled';
      case 'interval':
        return `Every ${schedule.interval_value || 1} ${schedule.interval_unit || 'minutes'}`;
      case 'webhook':
        return 'Webhook trigger';
      case 'manual':
        return 'Manual trigger';
      default:
        return 'Unknown trigger';
    }
  };

  // Trigger a workflow manually
  const triggerWorkflow = async (workflowId: string, webhookUrl?: string) => {
    setTriggeringWorkflowId(workflowId);
    setActionMessage(null);

    try {
      const response = await fetch(`${API_URL}/api/workflow-status/trigger/${workflowId}`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          parameters: {},
          webhookUrl: webhookUrl
        })
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({ type: 'success', text: `Workflow triggered successfully! Execution ID: ${data.data?.executionId || 'pending'}` });
        // Refresh data after a short delay
        setTimeout(() => fetchWorkflowData(), 2000);
      } else {
        setActionMessage({ type: 'error', text: data.message || 'Failed to trigger workflow' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to trigger workflow' });
    } finally {
      setTriggeringWorkflowId(null);
      // Auto-hide message after 5 seconds
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // Retry a failed execution
  const retryExecution = async (executionId: string, workflowId: string) => {
    setRetryingExecutionId(executionId);
    setActionMessage(null);

    try {
      // Trigger the workflow again (retry is essentially re-triggering)
      const response = await fetch(`${API_URL}/api/workflow-status/trigger/${workflowId}`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          parameters: { retryOf: executionId }
        })
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({ type: 'success', text: 'Execution retry started successfully!' });
        setTimeout(() => fetchWorkflowData(), 2000);
      } else {
        setActionMessage({ type: 'error', text: data.message || 'Failed to retry execution' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to retry execution' });
    } finally {
      setRetryingExecutionId(null);
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // ============================================
  // SCHEDULE MANAGEMENT FUNCTIONS
  // ============================================

  // Fetch managed schedules
  const fetchManagedSchedules = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/workflow-status/schedules`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      if (data.success) {
        setManagedSchedules(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching managed schedules:', err);
    }
  }, []);

  // Reset schedule form
  const resetScheduleForm = useCallback(() => {
    setScheduleForm({
      workflowId: '',
      workflowName: '',
      scheduleType: 'cron',
      cronExpression: '0 9 * * *',
      cronPreset: '0 9 * * *',
      intervalValue: 1,
      intervalUnit: 'hours',
      timezone: 'UTC',
    });
    setPreviewRuns([]);
    setEditingSchedule(null);
  }, []);

  // Open create schedule modal
  const openCreateScheduleModal = useCallback(() => {
    resetScheduleForm();
    setShowScheduleModal(true);
  }, [resetScheduleForm]);

  // Open edit schedule modal
  const openEditScheduleModal = useCallback((schedule: ManagedSchedule) => {
    setEditingSchedule(schedule);
    const preset = CRON_PRESETS.find(p => p.value === schedule.cronExpression);
    setScheduleForm({
      workflowId: schedule.workflowId,
      workflowName: schedule.workflowName,
      scheduleType: schedule.scheduleType,
      cronExpression: schedule.cronExpression || '0 9 * * *',
      cronPreset: preset ? preset.value : 'custom',
      intervalValue: schedule.intervalValue || 1,
      intervalUnit: schedule.intervalUnit || 'hours',
      timezone: schedule.timezone,
    });
    setShowScheduleModal(true);
  }, []);

  // Fetch preview runs
  const fetchPreviewRuns = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        scheduleType: scheduleForm.scheduleType,
        timezone: scheduleForm.timezone,
        count: '5',
      });

      if (scheduleForm.scheduleType === 'cron') {
        params.append('cronExpression', scheduleForm.cronExpression);
      } else if (scheduleForm.scheduleType === 'interval') {
        params.append('intervalValue', String(scheduleForm.intervalValue));
        params.append('intervalUnit', scheduleForm.intervalUnit);
      }

      const response = await fetch(
        `${API_URL}/api/workflow-status/schedules/preview-runs?${params.toString()}`,
        { headers: getAuthHeaders() }
      );
      const data = await response.json();
      if (data.success) {
        setPreviewRuns(data.data.runs || []);
      }
    } catch (err) {
      console.error('Error fetching preview runs:', err);
      setPreviewRuns([]);
    }
  }, [scheduleForm.scheduleType, scheduleForm.cronExpression, scheduleForm.intervalValue, scheduleForm.intervalUnit, scheduleForm.timezone]);

  // Create or update schedule
  const saveSchedule = async () => {
    if (!scheduleForm.workflowId || !scheduleForm.workflowName) {
      setActionMessage({ type: 'error', text: 'Please select a workflow' });
      setTimeout(() => setActionMessage(null), 3000);
      return;
    }

    setSavingSchedule(true);
    setActionMessage(null);

    try {
      const payload = {
        workflowId: scheduleForm.workflowId,
        workflowName: scheduleForm.workflowName,
        scheduleType: scheduleForm.scheduleType,
        timezone: scheduleForm.timezone,
        ...(scheduleForm.scheduleType === 'cron' && { cronExpression: scheduleForm.cronExpression }),
        ...(scheduleForm.scheduleType === 'interval' && {
          intervalValue: scheduleForm.intervalValue,
          intervalUnit: scheduleForm.intervalUnit,
        }),
      };

      const url = editingSchedule
        ? `${API_URL}/api/workflow-status/schedules/${editingSchedule.id}`
        : `${API_URL}/api/workflow-status/schedules`;

      const response = await fetch(url, {
        method: editingSchedule ? 'PUT' : 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({
          type: 'success',
          text: editingSchedule ? 'Schedule updated successfully!' : 'Schedule created successfully!'
        });
        setShowScheduleModal(false);
        resetScheduleForm();
        fetchManagedSchedules();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'Failed to save schedule' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to save schedule' });
    } finally {
      setSavingSchedule(false);
      setTimeout(() => setActionMessage(null), 5000);
    }
  };

  // Toggle schedule active status
  const toggleSchedule = async (scheduleId: string) => {
    setTogglingScheduleId(scheduleId);
    setActionMessage(null);

    try {
      const response = await fetch(`${API_URL}/api/workflow-status/schedules/${scheduleId}/toggle`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({
          type: 'success',
          text: data.data.isActive ? 'Schedule activated!' : 'Schedule paused!'
        });
        fetchManagedSchedules();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'Failed to toggle schedule' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to toggle schedule' });
    } finally {
      setTogglingScheduleId(null);
      setTimeout(() => setActionMessage(null), 3000);
    }
  };

  // Delete schedule
  const deleteSchedule = async (scheduleId: string) => {
    setDeletingScheduleId(scheduleId);
    setActionMessage(null);

    try {
      const response = await fetch(`${API_URL}/api/workflow-status/schedules/${scheduleId}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({ type: 'success', text: 'Schedule deleted successfully!' });
        setDeleteConfirmSchedule(null);
        fetchManagedSchedules();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'Failed to delete schedule' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to delete schedule' });
    } finally {
      setDeletingScheduleId(null);
      setTimeout(() => setActionMessage(null), 3000);
    }
  };

  // Run schedule now
  const runScheduleNow = async (scheduleId: string) => {
    setTogglingScheduleId(scheduleId);
    setActionMessage(null);

    try {
      const response = await fetch(`${API_URL}/api/workflow-status/schedules/${scheduleId}/run`, {
        method: 'POST',
        headers: getAuthHeaders(),
      });

      const data = await response.json();

      if (data.success) {
        setActionMessage({ type: 'success', text: 'Workflow triggered successfully!' });
        fetchManagedSchedules();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'Failed to run workflow' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err.message || 'Failed to run workflow' });
    } finally {
      setTogglingScheduleId(null);
      setTimeout(() => setActionMessage(null), 3000);
    }
  };

  // Fetch workflow data from backend
  const fetchWorkflowData = useCallback(async () => {
    try {
      const headers = getAuthHeaders();

      // Fetch workflow status and executions in parallel
      const [statusResponse, executionsResponse] = await Promise.all([
        fetch(`${API_URL}/api/workflow-status`, { headers }),
        fetch(`${API_URL}/api/workflow-status/executions?limit=100`, { headers })
      ]);

      // Handle authentication errors
      if (statusResponse.status === 401 || executionsResponse.status === 401) {
        setError('Authentication required. Please log in to view workflow data.');
        setWorkflows([]);
        setExecutionLogs([]);
        setAlerts([]);
        return;
      }

      if (statusResponse.status === 403 || executionsResponse.status === 403) {
        setError('You do not have permission to view workflow data.');
        setWorkflows([]);
        setExecutionLogs([]);
        setAlerts([]);
        return;
      }

      const statusData = await statusResponse.json();
      const executionsData = await executionsResponse.json();

      if (statusData.success && statusData.data) {
        const data = statusData.data;

        // Transform workflows from API response
        const transformedWorkflows: WorkflowItem[] = (data.workflows || []).map((wf: any) => {
          let status: 'active' | 'paused' | 'error' | 'completed' = 'paused';
          if (wf.active && wf.health_status === 'healthy') status = 'active';
          else if (wf.active && (wf.health_status === 'critical' || wf.health_status === 'degraded')) status = 'error';
          else if (!wf.active && wf.total_executions > 0) status = 'completed';

          // Calculate next run from schedule
          let nextRun: string | undefined;
          if (wf.active && wf.schedule) {
            if (wf.schedule.next_run) {
              nextRun = formatRelativeTime(wf.schedule.next_run);
            } else if (wf.schedule.type === 'cron' || wf.schedule.type === 'interval') {
              nextRun = formatSchedule(wf.schedule);
            } else if (wf.schedule.type === 'webhook') {
              nextRun = 'On webhook';
            }
          }

          return {
            id: wf.id,
            name: wf.display_name || wf.name,
            description: `${wf.node_count || 0} nodes • Health: ${wf.health_status || 'unknown'}`,
            status,
            lastRun: formatRelativeTime(wf.last_execution?.started_at),
            nextRun,
            executions: wf.total_executions || 0,
            successRate: wf.success_rate || 0,
            category: getCategoryFromName(wf.name),
            icon: 'Workflow',
            healthScore: wf.health_score || 0,
            schedule: wf.schedule || null
          };
        });

        // Use full execution history from dedicated endpoint if available
        let executions: ExecutionLog[] = [];
        if (executionsData.success && executionsData.data) {
          executions = executionsData.data.map((exec: any) => ({
            id: exec.id,
            workflowId: exec.workflow_id,
            workflowName: exec.workflow_name,
            status: exec.status === 'failed' ? 'error' : exec.status as 'success' | 'error' | 'running',
            startedAt: exec.started_at,
            completedAt: exec.finished_at,
            duration: exec.duration_ms
              ? `${Math.floor(exec.duration_ms / 60000)}m ${Math.floor((exec.duration_ms % 60000) / 1000)}s`
              : calculateDuration(exec.started_at, exec.finished_at),
            message: exec.status === 'failed' ? 'Execution failed' : undefined
          }));
        } else {
          // Fallback to last execution per workflow if executions endpoint fails
          executions = (data.workflows || [])
            .filter((wf: any) => wf.last_execution)
            .map((wf: any) => ({
              id: wf.last_execution.id,
              workflowId: wf.id,
              workflowName: wf.display_name || wf.name,
              status: wf.last_execution.status as 'success' | 'error' | 'running',
              startedAt: wf.last_execution.started_at,
              completedAt: wf.last_execution.finished_at,
              duration: calculateDuration(wf.last_execution.started_at, wf.last_execution.finished_at),
              message: wf.last_execution.status === 'failed' ? 'Execution failed' : undefined
            }))
            .sort((a: ExecutionLog, b: ExecutionLog) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
        }

        setWorkflows(transformedWorkflows);
        setExecutionLogs(executions);

        // Set alerts from API response
        setAlerts(data.alerts || []);

        // Calculate stats from system overview
        const overview = data.system_overview || {};
        setStats({
          totalWorkflows: overview.total_workflows || transformedWorkflows.length,
          activeWorkflows: overview.active_workflows || transformedWorkflows.filter(w => w.status === 'active').length,
          totalExecutions: overview.total_executions || transformedWorkflows.reduce((sum, w) => sum + w.executions, 0),
          avgSuccessRate: overview.overall_success_rate || (transformedWorkflows.length > 0
            ? +(transformedWorkflows.reduce((sum, w) => sum + w.successRate, 0) / transformedWorkflows.length).toFixed(1)
            : 0),
          errorCount: overview.critical_workflows || transformedWorkflows.filter(w => w.status === 'error').length
        });

        setError(null);
      } else if (statusData.fallback_data) {
        // Handle fallback data when n8n is not available
        setWorkflows([]);
        setExecutionLogs([]);
        setAlerts([]);
        setStats({
          totalWorkflows: 0,
          activeWorkflows: 0,
          totalExecutions: 0,
          avgSuccessRate: 0,
          errorCount: 0
        });
        setError(statusData.error || 'n8n service not available');
      }
    } catch (err: any) {
      console.error('Error fetching workflow data:', err);
      setError(err.message || 'Failed to fetch workflow data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchWorkflowData();
    fetchManagedSchedules();
  }, [fetchWorkflowData, fetchManagedSchedules]);

  // Fetch preview runs when schedule form changes
  useEffect(() => {
    if (showScheduleModal && (scheduleForm.scheduleType === 'cron' || scheduleForm.scheduleType === 'interval')) {
      const timeoutId = setTimeout(() => {
        fetchPreviewRuns();
      }, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [showScheduleModal, scheduleForm.scheduleType, scheduleForm.cronExpression, scheduleForm.intervalValue, scheduleForm.intervalUnit, scheduleForm.timezone, fetchPreviewRuns]);

  // Close schedule action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setScheduleActionMenuId(null);
    if (scheduleActionMenuId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [scheduleActionMenuId]);

  // Close action menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setActionMenuWorkflowId(null);
    if (actionMenuWorkflowId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [actionMenuWorkflowId]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchWorkflowData();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-400 bg-green-600/20 border-green-500/30';
      case 'paused': return 'text-yellow-400 bg-yellow-600/20 border-yellow-500/30';
      case 'error': return 'text-red-400 bg-red-600/20 border-red-500/30';
      case 'completed': return 'text-blue-400 bg-blue-600/20 border-blue-500/30';
      case 'success': return 'text-green-400 bg-green-600/20 border-green-500/30';
      case 'running': return 'text-purple-400 bg-purple-600/20 border-purple-500/30';
      default: return 'text-gray-400 bg-gray-600/20 border-gray-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <Play className="w-3 h-3" />;
      case 'paused': return <Pause className="w-3 h-3" />;
      case 'error': return <XCircle className="w-3 h-3" />;
      case 'completed': return <CheckCircle className="w-3 h-3" />;
      case 'success': return <CheckCircle className="w-3 h-3" />;
      case 'running': return <RefreshCw className="w-3 h-3 animate-spin" />;
      default: return <Clock className="w-3 h-3" />;
    }
  };

  const filteredWorkflows = workflows.filter(workflow => {
    const matchesSearch = workflow.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         workflow.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || workflow.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { id: 'workflows' as const, label: 'Workflows', icon: Workflow },
    { id: 'executions' as const, label: 'Executions', icon: History },
    { id: 'schedules' as const, label: 'Schedules', icon: Calendar }
  ];

  // Loading state
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
        <p className="text-gray-400">Loading workflow data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Message Toast */}
      <AnimatePresence>
        {actionMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-4 right-4 z-50 p-4 rounded-xl shadow-lg flex items-center gap-3 ${
              actionMessage.type === 'success'
                ? 'bg-green-600/90 border border-green-500'
                : 'bg-red-600/90 border border-red-500'
            }`}
          >
            {actionMessage.type === 'success' ? (
              <CheckCircle className="w-5 h-5 text-white" />
            ) : (
              <XCircle className="w-5 h-5 text-white" />
            )}
            <span className="text-white font-medium">{actionMessage.text}</span>
            <button onClick={() => setActionMessage(null)} className="text-white/80 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Workflow Details Modal */}
      <AnimatePresence>
        {selectedWorkflow && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 flex items-center justify-center p-4"
            onClick={() => setSelectedWorkflow(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl max-w-lg w-full p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-purple-600/20 rounded-lg">
                    <Workflow className="w-6 h-6 text-purple-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">{selectedWorkflow.name}</h3>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${getStatusColor(selectedWorkflow.status)}`}>
                      {getStatusIcon(selectedWorkflow.status)}
                      <span className="capitalize">{selectedWorkflow.status}</span>
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedWorkflow(null)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Category</p>
                    <p className="text-white font-medium">{selectedWorkflow.category}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Health Score</p>
                    <p className="text-white font-medium">{selectedWorkflow.healthScore || 0}%</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Total Executions</p>
                    <p className="text-white font-medium">{selectedWorkflow.executions}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Success Rate</p>
                    <p className="text-green-400 font-medium">{selectedWorkflow.successRate}%</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Last Run</p>
                    <p className="text-white font-medium">{selectedWorkflow.lastRun}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Schedule</p>
                    <p className="text-white font-medium">{formatSchedule(selectedWorkflow.schedule)}</p>
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={() => {
                      triggerWorkflow(selectedWorkflow.id, selectedWorkflow.schedule?.webhook_url);
                      setSelectedWorkflow(null);
                    }}
                    disabled={triggeringWorkflowId === selectedWorkflow.id}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                  >
                    {triggeringWorkflowId === selectedWorkflow.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    Run Now
                  </button>
                  <button
                    onClick={() => setSelectedWorkflow(null)}
                    className="px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Execution Details Modal */}
      <AnimatePresence>
        {selectedExecution && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 flex items-center justify-center p-4"
            onClick={() => setSelectedExecution(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl max-w-lg w-full p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${getStatusColor(selectedExecution.status).replace('text-', 'bg-').replace('-400', '-600/20')}`}>
                    {getStatusIcon(selectedExecution.status)}
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">{selectedExecution.workflowName}</h3>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${getStatusColor(selectedExecution.status)}`}>
                      {getStatusIcon(selectedExecution.status)}
                      <span className="capitalize">{selectedExecution.status}</span>
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedExecution(null)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Execution ID</p>
                    <p className="text-white font-medium text-sm truncate">{selectedExecution.id}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Duration</p>
                    <p className="text-white font-medium">{selectedExecution.duration || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Started</p>
                    <p className="text-white font-medium">{formatRelativeTime(selectedExecution.startedAt)}</p>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-3">
                    <p className="text-gray-400 text-sm">Completed</p>
                    <p className="text-white font-medium">
                      {selectedExecution.completedAt ? formatRelativeTime(selectedExecution.completedAt) : 'In progress'}
                    </p>
                  </div>
                </div>

                {selectedExecution.message && (
                  <div className="bg-red-600/10 border border-red-500/30 rounded-lg p-3">
                    <p className="text-red-400 text-sm">{selectedExecution.message}</p>
                  </div>
                )}

                <div className="flex gap-3 pt-4 border-t border-gray-700">
                  {selectedExecution.status === 'error' && (
                    <button
                      onClick={() => {
                        retryExecution(selectedExecution.id, selectedExecution.workflowId);
                        setSelectedExecution(null);
                      }}
                      disabled={retryingExecutionId === selectedExecution.id}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                    >
                      {retryingExecutionId === selectedExecution.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RotateCcw className="w-4 h-4" />
                      )}
                      Retry Execution
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedExecution(null)}
                    className={`${selectedExecution.status === 'error' ? '' : 'flex-1'} px-4 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors`}
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create/Edit Schedule Modal */}
      <AnimatePresence>
        {showScheduleModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 flex items-center justify-center p-4"
            onClick={() => {
              setShowScheduleModal(false);
              resetScheduleForm();
            }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-green-600/20 rounded-lg">
                    <CalendarClock className="w-6 h-6 text-green-400" />
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-white">
                      {editingSchedule ? 'Edit Schedule' : 'Create Schedule'}
                    </h3>
                    <p className="text-gray-400 text-sm">
                      {editingSchedule ? 'Modify the schedule settings' : 'Schedule a workflow to run automatically'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowScheduleModal(false);
                    resetScheduleForm();
                  }}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Workflow Selector */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Select Workflow
                  </label>
                  <select
                    value={scheduleForm.workflowId}
                    onChange={(e) => {
                      const wf = workflows.find(w => w.id === e.target.value);
                      setScheduleForm(prev => ({
                        ...prev,
                        workflowId: e.target.value,
                        workflowName: wf?.name || ''
                      }));
                    }}
                    disabled={!!editingSchedule}
                    className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-green-500/50 focus:outline-none transition-colors disabled:opacity-50"
                  >
                    <option value="">Choose a workflow...</option>
                    {workflows.map(wf => (
                      <option key={wf.id} value={wf.id}>
                        {wf.name} ({wf.category})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Schedule Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Schedule Type
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                      { type: 'cron' as const, label: 'Cron', icon: Clock, desc: 'Custom schedule' },
                      { type: 'interval' as const, label: 'Interval', icon: Timer, desc: 'Every X time' },
                      { type: 'webhook' as const, label: 'Webhook', icon: Zap, desc: 'Event triggered' },
                      { type: 'manual' as const, label: 'Manual', icon: Play, desc: 'On demand' },
                    ].map(({ type, label, icon: Icon, desc }) => (
                      <button
                        key={type}
                        onClick={() => setScheduleForm(prev => ({ ...prev, scheduleType: type }))}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          scheduleForm.scheduleType === type
                            ? 'bg-green-600/20 border-green-500/50 text-white'
                            : 'bg-gray-800/30 border-gray-700 text-gray-400 hover:border-gray-600'
                        }`}
                      >
                        <Icon className={`w-5 h-5 mb-2 ${scheduleForm.scheduleType === type ? 'text-green-400' : ''}`} />
                        <p className="font-medium text-white">{label}</p>
                        <p className="text-xs text-gray-500">{desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cron Configuration */}
                {scheduleForm.scheduleType === 'cron' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Frequency Preset
                      </label>
                      <select
                        value={scheduleForm.cronPreset}
                        onChange={(e) => {
                          const preset = e.target.value;
                          setScheduleForm(prev => ({
                            ...prev,
                            cronPreset: preset,
                            cronExpression: preset === 'custom' ? prev.cronExpression : preset
                          }));
                        }}
                        className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-green-500/50 focus:outline-none transition-colors"
                      >
                        {CRON_PRESETS.map(preset => (
                          <option key={preset.value} value={preset.value}>
                            {preset.label} - {preset.description}
                          </option>
                        ))}
                      </select>
                    </div>

                    {scheduleForm.cronPreset === 'custom' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Custom Cron Expression
                        </label>
                        <input
                          type="text"
                          value={scheduleForm.cronExpression}
                          onChange={(e) => setScheduleForm(prev => ({ ...prev, cronExpression: e.target.value }))}
                          placeholder="* * * * * (minute hour day month weekday)"
                          className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-green-500/50 focus:outline-none transition-colors font-mono"
                        />
                        <p className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                          <Info className="w-3 h-3" />
                          Format: minute (0-59) hour (0-23) day (1-31) month (1-12) weekday (0-6)
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Interval Configuration */}
                {scheduleForm.scheduleType === 'interval' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Run Every
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="number"
                        min="1"
                        max="999"
                        value={scheduleForm.intervalValue}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, intervalValue: parseInt(e.target.value) || 1 }))}
                        className="w-24 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-green-500/50 focus:outline-none transition-colors"
                      />
                      <select
                        value={scheduleForm.intervalUnit}
                        onChange={(e) => setScheduleForm(prev => ({ ...prev, intervalUnit: e.target.value as any }))}
                        className="flex-1 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-green-500/50 focus:outline-none transition-colors"
                      >
                        <option value="minutes">Minutes</option>
                        <option value="hours">Hours</option>
                        <option value="days">Days</option>
                        <option value="weeks">Weeks</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Timezone Selector */}
                {(scheduleForm.scheduleType === 'cron' || scheduleForm.scheduleType === 'interval') && (
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Globe className="w-4 h-4 inline mr-1" />
                      Timezone
                    </label>
                    <select
                      value={scheduleForm.timezone}
                      onChange={(e) => setScheduleForm(prev => ({ ...prev, timezone: e.target.value }))}
                      className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-green-500/50 focus:outline-none transition-colors"
                    >
                      {TIMEZONES.map(tz => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Preview Runs */}
                {(scheduleForm.scheduleType === 'cron' || scheduleForm.scheduleType === 'interval') && previewRuns.length > 0 && (
                  <div className="bg-gray-800/30 rounded-xl p-4 border border-gray-700">
                    <h4 className="text-sm font-medium text-gray-300 mb-3 flex items-center gap-2">
                      <CalendarClock className="w-4 h-4 text-green-400" />
                      Next 5 Scheduled Runs
                    </h4>
                    <div className="space-y-2">
                      {previewRuns.map((run, index) => (
                        <div key={index} className="flex items-center gap-3 text-sm">
                          <span className="text-green-400 font-mono">{index + 1}.</span>
                          <span className="text-gray-300">
                            {new Date(run).toLocaleString(undefined, {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZoneName: 'short'
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Webhook/Manual Info */}
                {scheduleForm.scheduleType === 'webhook' && (
                  <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-4">
                    <p className="text-blue-300 text-sm flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      Webhook triggers run when an external event calls the workflow's webhook URL.
                    </p>
                  </div>
                )}

                {scheduleForm.scheduleType === 'manual' && (
                  <div className="bg-purple-600/10 border border-purple-500/30 rounded-xl p-4">
                    <p className="text-purple-300 text-sm flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      Manual triggers only run when you explicitly click "Run Now".
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t border-gray-700">
                  <button
                    onClick={saveSchedule}
                    disabled={savingSchedule || !scheduleForm.workflowId}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                  >
                    {savingSchedule ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4" />
                    )}
                    {editingSchedule ? 'Update Schedule' : 'Create Schedule'}
                  </button>
                  <button
                    onClick={() => {
                      setShowScheduleModal(false);
                      resetScheduleForm();
                    }}
                    className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmSchedule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setDeleteConfirmSchedule(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-2xl max-w-md w-full p-6"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="p-3 bg-red-600/20 rounded-lg">
                  <Trash2 className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">Delete Schedule</h3>
                  <p className="text-gray-400 text-sm">This action cannot be undone</p>
                </div>
              </div>

              <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
                <p className="text-gray-300">
                  Are you sure you want to delete the schedule for{' '}
                  <span className="text-white font-medium">{deleteConfirmSchedule.workflowName}</span>?
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => deleteSchedule(deleteConfirmSchedule.id)}
                  disabled={deletingScheduleId === deleteConfirmSchedule.id}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
                >
                  {deletingScheduleId === deleteConfirmSchedule.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                  Delete
                </button>
                <button
                  onClick={() => setDeleteConfirmSchedule(null)}
                  className="px-6 py-2.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Banner */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-yellow-600/20 border border-yellow-500/30 rounded-xl flex items-center gap-3"
        >
          <WifiOff className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-yellow-300 font-medium">n8n Service Unavailable</p>
            <p className="text-yellow-400/70 text-sm">
              {error}. Showing cached data or configure N8N_API_KEY in environment.
            </p>
          </div>
          <button
            onClick={handleRefresh}
            className="px-3 py-1.5 bg-yellow-600/30 hover:bg-yellow-600/40 rounded-lg text-yellow-300 text-sm"
          >
            Retry
          </button>
        </motion.div>
      )}

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Workflow Hub</h1>
          <p className="text-gray-400">Monitor and manage your automation workflows</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </motion.div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 bg-gray-800/50 p-1.5 rounded-xl">
        {tabs.map(tab => (
          <motion.button
            key={tab.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium transition-all ${
              activeTab === tab.id
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            <span className="hidden sm:inline">{tab.label}</span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Alerts Section */}
            {alerts.length > 0 && (
              <div className="glass-effect rounded-xl p-4 border border-red-500/30">
                <div className="flex items-center gap-2 mb-3">
                  <Bell className="w-5 h-5 text-red-400" />
                  <h3 className="text-lg font-semibold text-white">Active Alerts ({alerts.length})</h3>
                </div>
                <div className="space-y-2">
                  {alerts.slice(0, 3).map((alert, index) => (
                    <div
                      key={index}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        alert.type === 'critical'
                          ? 'bg-red-600/10 border border-red-500/30'
                          : 'bg-yellow-600/10 border border-yellow-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <AlertTriangle className={`w-4 h-4 ${alert.type === 'critical' ? 'text-red-400' : 'text-yellow-400'}`} />
                        <div>
                          <p className={`font-medium ${alert.type === 'critical' ? 'text-red-300' : 'text-yellow-300'}`}>
                            {alert.workflow_name}
                          </p>
                          <p className="text-sm text-gray-400">{alert.message}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          const wf = workflows.find(w => w.id === alert.workflow_id);
                          if (wf) setSelectedWorkflow(wf);
                        }}
                        className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-white"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="glass-effect rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-purple-600/20 rounded-lg">
                    <Workflow className="w-4 h-4 text-purple-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-white">{stats.totalWorkflows}</div>
                <div className="text-sm text-gray-400">Total Workflows</div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-green-600/20 rounded-lg">
                    <Play className="w-4 h-4 text-green-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-green-400">{stats.activeWorkflows}</div>
                <div className="text-sm text-gray-400">Active</div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-600/20 rounded-lg">
                    <Zap className="w-4 h-4 text-blue-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-400">{stats.totalExecutions}</div>
                <div className="text-sm text-gray-400">Executions</div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-cyan-600/20 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-cyan-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-cyan-400">{stats.avgSuccessRate}%</div>
                <div className="text-sm text-gray-400">Success Rate</div>
              </div>

              <div className="glass-effect rounded-xl p-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-red-600/20 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-400" />
                  </div>
                </div>
                <div className="text-2xl font-bold text-red-400">{stats.errorCount}</div>
                <div className="text-sm text-gray-400">Errors</div>
              </div>
            </div>

            {/* Recent Executions */}
            <div className="glass-effect rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-400" />
                  Recent Executions
                </h3>
                <button
                  onClick={() => setActiveTab('executions')}
                  className="text-purple-400 hover:text-purple-300 text-sm font-medium flex items-center gap-1"
                >
                  View All <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                {executionLogs.length === 0 ? (
                  <div className="text-center py-8">
                    <Activity className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400">No recent executions</p>
                    <p className="text-gray-500 text-sm">Workflow executions will appear here</p>
                  </div>
                ) : executionLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedExecution(log)}
                    className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs border ${getStatusColor(log.status)}`}>
                        {getStatusIcon(log.status)}
                        <span className="capitalize">{log.status}</span>
                      </div>
                      <div>
                        <p className="text-white font-medium">{log.workflowName}</p>
                        <p className="text-sm text-gray-500">{formatRelativeTime(log.startedAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        {log.duration && (
                          <p className="text-gray-400 text-sm">{log.duration}</p>
                        )}
                        {log.message && (
                          <p className="text-red-400 text-xs">{log.message}</p>
                        )}
                      </div>
                      {log.status === 'error' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            retryExecution(log.id, log.workflowId);
                          }}
                          disabled={retryingExecutionId === log.id}
                          className="p-1.5 bg-orange-600/20 hover:bg-orange-600/30 rounded text-orange-400"
                          title="Retry execution"
                        >
                          {retryingExecutionId === log.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <RotateCcw className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="glass-effect rounded-xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />
                Quick Actions
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('workflows')}
                  className="p-4 bg-gradient-to-r from-purple-600/20 to-pink-600/20 border border-purple-500/30 rounded-xl text-left hover:border-purple-500/50 transition-all"
                >
                  <Workflow className="w-6 h-6 text-purple-400 mb-2" />
                  <h4 className="text-white font-medium">Manage Workflows</h4>
                  <p className="text-sm text-gray-400">View and configure all workflows</p>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('executions')}
                  className="p-4 bg-gradient-to-r from-cyan-600/20 to-blue-600/20 border border-cyan-500/30 rounded-xl text-left hover:border-cyan-500/50 transition-all"
                >
                  <History className="w-6 h-6 text-cyan-400 mb-2" />
                  <h4 className="text-white font-medium">Execution History</h4>
                  <p className="text-sm text-gray-400">View past workflow runs</p>
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveTab('schedules')}
                  className="p-4 bg-gradient-to-r from-green-600/20 to-emerald-600/20 border border-green-500/30 rounded-xl text-left hover:border-green-500/50 transition-all"
                >
                  <Calendar className="w-6 h-6 text-green-400 mb-2" />
                  <h4 className="text-white font-medium">View Schedules</h4>
                  <p className="text-sm text-gray-400">Upcoming workflow runs</p>
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Workflows Tab */}
        {activeTab === 'workflows' && (
          <motion.div
            key="workflows"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search workflows..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none transition-colors"
                />
              </div>
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="pl-10 pr-8 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:border-purple-500/50 focus:outline-none transition-colors appearance-none"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="error">Error</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            {/* Workflow List */}
            <div className="space-y-4">
              {filteredWorkflows.length === 0 ? (
                <div className="glass-effect rounded-xl p-12 text-center">
                  <Workflow className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Workflows Found</h3>
                  <p className="text-gray-400 mb-4">
                    {workflows.length === 0
                      ? 'No workflows are available. Configure n8n to create automation workflows.'
                      : 'No workflows match your search criteria.'}
                  </p>
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2 bg-purple-600/20 border border-purple-500/30 rounded-lg text-purple-400 hover:bg-purple-600/30 transition-colors"
                    >
                      Clear Search
                    </button>
                  )}
                </div>
              ) : filteredWorkflows.map((workflow, index) => (
                <motion.div
                  key={workflow.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="glass-effect rounded-xl p-4 hover:border-purple-500/30 border border-transparent transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="p-3 bg-purple-600/20 rounded-lg">
                        <Workflow className="w-6 h-6 text-purple-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h4 className="text-white font-semibold">{workflow.name}</h4>
                          <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border ${getStatusColor(workflow.status)}`}>
                            {getStatusIcon(workflow.status)}
                            <span className="capitalize">{workflow.status}</span>
                          </span>
                          {workflow.healthScore !== undefined && workflow.healthScore > 0 && (
                            <span className="text-xs text-gray-500">
                              Health: {workflow.healthScore}%
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-400">{workflow.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500 flex-wrap">
                          <span>Last run: {workflow.lastRun}</span>
                          {workflow.nextRun && <span>Next: {workflow.nextRun}</span>}
                          <span>{workflow.executions} executions</span>
                          <span className="text-green-400">{workflow.successRate}% success</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      {/* Run Now Button */}
                      <button
                        onClick={() => triggerWorkflow(workflow.id, workflow.schedule?.webhook_url)}
                        disabled={triggeringWorkflowId === workflow.id}
                        className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5"
                        title="Run workflow now"
                      >
                        {triggeringWorkflowId === workflow.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Play className="w-4 h-4" />
                        )}
                        <span className="hidden sm:inline">Run</span>
                      </button>
                      {/* View Details Button */}
                      <button
                        onClick={() => setSelectedWorkflow(workflow)}
                        className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {/* Action Menu */}
                      <div className="relative">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActionMenuWorkflowId(actionMenuWorkflowId === workflow.id ? null : workflow.id);
                          }}
                          className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        {/* Dropdown Menu */}
                        <AnimatePresence>
                          {actionMenuWorkflowId === workflow.id && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="absolute right-0 top-full mt-1 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-20 overflow-hidden"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                onClick={() => {
                                  setSelectedWorkflow(workflow);
                                  setActionMenuWorkflowId(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-white hover:bg-gray-700 flex items-center gap-2"
                              >
                                <Eye className="w-4 h-4" />
                                View Details
                              </button>
                              <button
                                onClick={() => {
                                  triggerWorkflow(workflow.id, workflow.schedule?.webhook_url);
                                  setActionMenuWorkflowId(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-white hover:bg-gray-700 flex items-center gap-2"
                              >
                                <Play className="w-4 h-4" />
                                Run Now
                              </button>
                              <button
                                onClick={() => {
                                  setActiveTab('executions');
                                  setActionMenuWorkflowId(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-white hover:bg-gray-700 flex items-center gap-2"
                              >
                                <History className="w-4 h-4" />
                                View Executions
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Executions Tab */}
        {activeTab === 'executions' && (
          <motion.div
            key="executions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass-effect rounded-xl p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <History className="w-5 h-5 text-purple-400" />
              Execution History
            </h3>
            <div className="space-y-3">
              {executionLogs.length === 0 ? (
                <div className="text-center py-12">
                  <History className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-white mb-2">No Execution History</h3>
                  <p className="text-gray-400">
                    Workflow executions will appear here once workflows are triggered.
                  </p>
                </div>
              ) : executionLogs.map((log, index) => (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => setSelectedExecution(log)}
                  className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm border ${getStatusColor(log.status)}`}>
                      {getStatusIcon(log.status)}
                      <span className="capitalize">{log.status}</span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{log.workflowName}</p>
                      <p className="text-sm text-gray-500">Started: {formatRelativeTime(log.startedAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      {log.duration && (
                        <p className="text-gray-400">Duration: {log.duration}</p>
                      )}
                      {log.completedAt && (
                        <p className="text-sm text-gray-500">Completed: {formatRelativeTime(log.completedAt)}</p>
                      )}
                      {log.message && (
                        <p className="text-red-400 text-sm mt-1">{log.message}</p>
                      )}
                    </div>
                    {log.status === 'error' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          retryExecution(log.id, log.workflowId);
                        }}
                        disabled={retryingExecutionId === log.id}
                        className="p-2 bg-orange-600/20 hover:bg-orange-600/30 rounded-lg text-orange-400 transition-colors"
                        title="Retry execution"
                      >
                        {retryingExecutionId === log.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <RotateCcw className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Schedules Tab */}
        {activeTab === 'schedules' && (
          <motion.div
            key="schedules"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Header with Create Button */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-600/20 rounded-lg">
                  <CalendarClock className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Workflow Schedules</h3>
                  <p className="text-sm text-gray-400">Manage automated workflow execution</p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={openCreateScheduleModal}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create Schedule
              </motion.button>
            </div>

            {/* Managed Schedules Section */}
            {managedSchedules.length > 0 && (
              <div className="glass-effect rounded-xl p-6">
                <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                  <Timer className="w-5 h-5 text-green-400" />
                  Custom Schedules ({managedSchedules.length})
                </h4>
                <div className="space-y-3">
                  {managedSchedules.map((schedule, index) => (
                    <motion.div
                      key={schedule.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`flex items-center justify-between p-4 rounded-lg border transition-all ${
                        schedule.isActive
                          ? 'bg-gray-800/50 border-green-500/30'
                          : 'bg-gray-800/30 border-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-2 rounded-lg ${schedule.isActive ? 'bg-green-600/20' : 'bg-gray-600/20'}`}>
                          {schedule.scheduleType === 'cron' && <Clock className={`w-5 h-5 ${schedule.isActive ? 'text-green-400' : 'text-gray-400'}`} />}
                          {schedule.scheduleType === 'interval' && <Timer className={`w-5 h-5 ${schedule.isActive ? 'text-green-400' : 'text-gray-400'}`} />}
                          {schedule.scheduleType === 'webhook' && <Zap className={`w-5 h-5 ${schedule.isActive ? 'text-blue-400' : 'text-gray-400'}`} />}
                          {schedule.scheduleType === 'manual' && <Play className={`w-5 h-5 ${schedule.isActive ? 'text-purple-400' : 'text-gray-400'}`} />}
                        </div>
                        <div>
                          <p className="text-white font-medium">{schedule.workflowName}</p>
                          <p className="text-sm text-gray-500">
                            {schedule.scheduleType === 'cron' && `Cron: ${schedule.cronExpression}`}
                            {schedule.scheduleType === 'interval' && `Every ${schedule.intervalValue} ${schedule.intervalUnit}`}
                            {schedule.scheduleType === 'webhook' && 'Webhook trigger'}
                            {schedule.scheduleType === 'manual' && 'Manual trigger'}
                            {schedule.timezone !== 'UTC' && ` • ${schedule.timezone}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right mr-2">
                          {schedule.nextRunAt ? (
                            <p className="text-green-400 font-medium text-sm">
                              Next: {formatRelativeTime(schedule.nextRunAt)}
                            </p>
                          ) : (
                            <p className={`text-sm ${schedule.isActive ? 'text-green-400' : 'text-gray-500'}`}>
                              {schedule.isActive ? 'Active' : 'Paused'}
                            </p>
                          )}
                          <p className="text-xs text-gray-500">
                            {schedule.runCount} runs • {schedule.lastRunAt ? `Last: ${formatRelativeTime(schedule.lastRunAt)}` : 'Never run'}
                          </p>
                        </div>

                        {/* Pause/Resume Toggle */}
                        <button
                          onClick={() => toggleSchedule(schedule.id)}
                          disabled={togglingScheduleId === schedule.id}
                          className={`p-2 rounded-lg transition-colors ${
                            schedule.isActive
                              ? 'bg-yellow-600/20 hover:bg-yellow-600/30 text-yellow-400'
                              : 'bg-green-600/20 hover:bg-green-600/30 text-green-400'
                          }`}
                          title={schedule.isActive ? 'Pause schedule' : 'Resume schedule'}
                        >
                          {togglingScheduleId === schedule.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : schedule.isActive ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>

                        {/* Run Now */}
                        <button
                          onClick={() => runScheduleNow(schedule.id)}
                          disabled={togglingScheduleId === schedule.id}
                          className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors"
                          title="Run now"
                        >
                          <Zap className="w-4 h-4" />
                        </button>

                        {/* Action Menu */}
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setScheduleActionMenuId(scheduleActionMenuId === schedule.id ? null : schedule.id);
                            }}
                            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {/* Dropdown Menu */}
                          <AnimatePresence>
                            {scheduleActionMenuId === schedule.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                className="absolute right-0 top-full mt-1 w-40 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-20 overflow-hidden"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => {
                                    openEditScheduleModal(schedule);
                                    setScheduleActionMenuId(null);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-white hover:bg-gray-700 flex items-center gap-2"
                                >
                                  <Edit3 className="w-4 h-4" />
                                  Edit
                                </button>
                                <button
                                  onClick={() => {
                                    setDeleteConfirmSchedule(schedule);
                                    setScheduleActionMenuId(null);
                                  }}
                                  className="w-full px-4 py-2.5 text-left text-red-400 hover:bg-gray-700 flex items-center gap-2"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  Delete
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Workflow Schedules from n8n */}
            <div className="glass-effect rounded-xl p-6">
              <h4 className="text-md font-semibold text-white mb-4 flex items-center gap-2">
                <Workflow className="w-5 h-5 text-purple-400" />
                Workflow Triggers
              </h4>
              <div className="space-y-3">
                {(() => {
                  // Show all workflows with schedules (active or with schedule data)
                  const scheduledWorkflows = workflows.filter(w =>
                    w.schedule || (w.status === 'active' && w.nextRun)
                  );

                  if (scheduledWorkflows.length === 0 && managedSchedules.length === 0) {
                    return (
                      <div className="text-center py-12">
                        <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-white mb-2">No Scheduled Workflows</h3>
                        <p className="text-gray-400 mb-4">
                          Create a schedule to automate your workflows.
                        </p>
                        <button
                          onClick={openCreateScheduleModal}
                          className="px-4 py-2 bg-green-600/20 border border-green-500/30 rounded-lg text-green-400 hover:bg-green-600/30 transition-colors"
                        >
                          Create Your First Schedule
                        </button>
                      </div>
                    );
                  }

                  if (scheduledWorkflows.length === 0) {
                    return (
                      <p className="text-gray-500 text-center py-4">
                        No workflow triggers from n8n. Schedules above are managed locally.
                      </p>
                    );
                  }

                  // Group by trigger type
                  const cronWorkflows = scheduledWorkflows.filter(w => w.schedule?.type === 'cron' || w.schedule?.type === 'interval');
                  const webhookWorkflows = scheduledWorkflows.filter(w => w.schedule?.type === 'webhook');
                  const manualWorkflows = scheduledWorkflows.filter(w => w.schedule?.type === 'manual');
                  const otherWorkflows = scheduledWorkflows.filter(w =>
                    !w.schedule || (!['cron', 'interval', 'webhook', 'manual'].includes(w.schedule.type))
                  );

                  return (
                    <>
                      {/* Scheduled (Cron/Interval) Workflows */}
                      {cronWorkflows.length > 0 && (
                        <div className="mb-4">
                          <h5 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            Scheduled ({cronWorkflows.length})
                          </h5>
                          {cronWorkflows.map((workflow, index) => (
                            <motion.div
                              key={workflow.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg mb-2"
                            >
                              <div className="flex items-center gap-4">
                                <div className={`p-2 rounded-lg ${workflow.status === 'active' ? 'bg-green-600/20' : 'bg-gray-600/20'}`}>
                                  <Clock className={`w-5 h-5 ${workflow.status === 'active' ? 'text-green-400' : 'text-gray-400'}`} />
                                </div>
                                <div>
                                  <p className="text-white font-medium">{workflow.name}</p>
                                  <p className="text-sm text-gray-500">
                                    {workflow.schedule?.cron_expression
                                      ? `Cron: ${workflow.schedule.cron_expression}`
                                      : workflow.schedule?.interval_value
                                        ? `Every ${workflow.schedule.interval_value} ${workflow.schedule.interval_unit}`
                                        : workflow.category}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  {workflow.schedule?.next_run ? (
                                    <p className="text-green-400 font-medium">
                                      Next: {formatRelativeTime(workflow.schedule.next_run)}
                                    </p>
                                  ) : workflow.nextRun ? (
                                    <p className="text-green-400 font-medium">{workflow.nextRun}</p>
                                  ) : (
                                    <p className="text-gray-500 text-sm">
                                      {workflow.status === 'active' ? 'Active' : 'Paused'}
                                    </p>
                                  )}
                                  <p className="text-sm text-gray-500">Last: {workflow.lastRun}</p>
                                </div>
                                <button
                                  onClick={() => triggerWorkflow(workflow.id, workflow.schedule?.webhook_url)}
                                  disabled={triggeringWorkflowId === workflow.id}
                                  className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors"
                                  title="Run now"
                                >
                                  {triggeringWorkflowId === workflow.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Play className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}

                      {/* Webhook Triggered Workflows */}
                      {webhookWorkflows.length > 0 && (
                        <div className="mb-4">
                          <h5 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                            <Zap className="w-4 h-4" />
                            Webhook Triggered ({webhookWorkflows.length})
                          </h5>
                          {webhookWorkflows.map((workflow, index) => (
                            <motion.div
                              key={workflow.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.05 }}
                              className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg mb-2"
                            >
                              <div className="flex items-center gap-4">
                                <div className={`p-2 rounded-lg ${workflow.status === 'active' ? 'bg-blue-600/20' : 'bg-gray-600/20'}`}>
                                  <Zap className={`w-5 h-5 ${workflow.status === 'active' ? 'text-blue-400' : 'text-gray-400'}`} />
                                </div>
                                <div>
                                  <p className="text-white font-medium">{workflow.name}</p>
                                  <p className="text-sm text-gray-500">
                                    {workflow.schedule?.webhook_url || 'Webhook trigger'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="text-right">
                                  <p className={`font-medium ${workflow.status === 'active' ? 'text-blue-400' : 'text-gray-500'}`}>
                                    {workflow.status === 'active' ? 'Listening' : 'Inactive'}
                                  </p>
                                  <p className="text-sm text-gray-500">Last: {workflow.lastRun}</p>
                                </div>
                                <button
                                  onClick={() => triggerWorkflow(workflow.id, workflow.schedule?.webhook_url)}
                                  disabled={triggeringWorkflowId === workflow.id}
                                  className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors"
                                  title="Run now"
                                >
                                  {triggeringWorkflowId === workflow.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Play className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}

                      {/* Manual Trigger Workflows */}
                      {manualWorkflows.length > 0 && (
                        <div className="mb-4">
                          <h5 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                            <Play className="w-4 h-4" />
                            Manual Trigger ({manualWorkflows.length})
                          </h5>
                          {manualWorkflows.map((workflow, index) => (
                          <motion.div
                            key={workflow.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg mb-2"
                          >
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-purple-600/20 rounded-lg">
                                <Play className="w-5 h-5 text-purple-400" />
                              </div>
                              <div>
                                <p className="text-white font-medium">{workflow.name}</p>
                                <p className="text-sm text-gray-500">Manual trigger only</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="text-purple-400 font-medium">On demand</p>
                                <p className="text-sm text-gray-500">Last: {workflow.lastRun}</p>
                              </div>
                              <button
                                onClick={() => triggerWorkflow(workflow.id)}
                                disabled={triggeringWorkflowId === workflow.id}
                                className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors"
                                title="Run now"
                              >
                                {triggeringWorkflowId === workflow.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {/* Other/Unknown Trigger Workflows */}
                    {otherWorkflows.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
                          <Activity className="w-4 h-4" />
                          Other ({otherWorkflows.length})
                        </h4>
                        {otherWorkflows.map((workflow, index) => (
                          <motion.div
                            key={workflow.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg mb-2"
                          >
                            <div className="flex items-center gap-4">
                              <div className={`p-2 rounded-lg ${workflow.status === 'active' ? 'bg-green-600/20' : 'bg-gray-600/20'}`}>
                                <Workflow className={`w-5 h-5 ${workflow.status === 'active' ? 'text-green-400' : 'text-gray-400'}`} />
                              </div>
                              <div>
                                <p className="text-white font-medium">{workflow.name}</p>
                                <p className="text-sm text-gray-500">{workflow.category}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                {workflow.nextRun ? (
                                  <p className="text-green-400 font-medium">{workflow.nextRun}</p>
                                ) : (
                                  <p className="text-gray-500 text-sm">
                                    {workflow.status === 'active' ? 'Active' : 'Paused'}
                                  </p>
                                )}
                                <p className="text-sm text-gray-500">Last: {workflow.lastRun}</p>
                              </div>
                              <button
                                onClick={() => triggerWorkflow(workflow.id)}
                                disabled={triggeringWorkflowId === workflow.id}
                                className="p-2 bg-purple-600/20 hover:bg-purple-600/30 rounded-lg text-purple-400 transition-colors"
                                title="Run now"
                              >
                                {triggeringWorkflowId === workflow.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Play className="w-4 h-4" />
                                )}
                              </button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WorkflowHub;
