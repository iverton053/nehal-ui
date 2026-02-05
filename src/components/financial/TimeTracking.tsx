import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  Square,
  Clock,
  Calendar,
  Plus,
  Edit3,
  Trash2,
  Filter,
  Download,
  Timer,
  DollarSign,
  BarChart3,
  CheckCircle,
  AlertCircle,
  Search,
  X,
  Send,
  Check,
  XCircle,
  Receipt,
  ChevronDown,
  TrendingUp,
  Loader2
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { TimeEntry, TimeTrackingSession, Project } from '../../types/financial';
import { format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isToday } from 'date-fns';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import GenerateInvoiceModal from './GenerateInvoiceModal';
import { TimeEntryForInvoice } from '../../hooks/useTimeToInvoice';

// Categories for time entries
const CATEGORIES = [
  { value: 'meeting', label: 'Meeting', color: 'blue' },
  { value: 'development', label: 'Development', color: 'purple' },
  { value: 'design', label: 'Design', color: 'pink' },
  { value: 'marketing', label: 'Marketing', color: 'orange' },
  { value: 'admin', label: 'Admin', color: 'gray' },
  { value: 'support', label: 'Support', color: 'green' },
  { value: 'research', label: 'Research', color: 'cyan' },
  { value: 'other', label: 'Other', color: 'slate' },
];

// Status configurations
const STATUS_CONFIG = {
  draft: { label: 'Draft', color: 'gray', bgColor: 'bg-gray-500/20', textColor: 'text-gray-400' },
  submitted: { label: 'Submitted', color: 'yellow', bgColor: 'bg-yellow-500/20', textColor: 'text-yellow-400' },
  approved: { label: 'Approved', color: 'green', bgColor: 'bg-green-500/20', textColor: 'text-green-400' },
  rejected: { label: 'Rejected', color: 'red', bgColor: 'bg-red-500/20', textColor: 'text-red-400' },
};

interface TimeTrackingProps {
  isOverview?: boolean;
}

const TimeTracking: React.FC<TimeTrackingProps> = ({ isOverview = false }) => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  // Financial store
  const {
    timeEntries: storeTimeEntries,
    projects: storeProjects,
    loading,
    fetchTimeEntries,
    fetchProjects,
    createTimeEntry,
    updateTimeEntry,
    deleteTimeEntry,
    startTimeTracking,
    stopTimeTracking,
    getActiveTimeSessions,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Get currency settings from client
  const currency = selectedClient?.business?.currency || 'INR';
  const currencySymbol = currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  // Get client ID for filtering
  const clientId = selectedClient?.id || selectedClient?._id;

  // Local State
  const [activeSessions, setActiveSessions] = useState<TimeTrackingSession[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [taskDescription, setTaskDescription] = useState<string>('');
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentTime, setCurrentTime] = useState(new Date());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // Edit/Delete
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Generate Invoice Modal
  const [showGenerateInvoiceModal, setShowGenerateInvoiceModal] = useState(false);

  // Manual time entry form
  const [manualEntry, setManualEntry] = useState({
    project_id: '',
    task_description: '',
    hours: 0,
    entry_date: format(new Date(), 'yyyy-MM-dd'),
    billable: true,
    category: 'other'
  });

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      await Promise.all([fetchTimeEntries(), fetchProjects()]);
    };
    loadData();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, [fetchTimeEntries, fetchProjects]);

  // Load active sessions
  useEffect(() => {
    const loadActiveSessions = async () => {
      try {
        const sessions = await getActiveTimeSessions();
        setActiveSessions(sessions || []);
      } catch (error) {
        console.error('Error loading active sessions:', error);
      }
    };
    loadActiveSessions();
  }, [getActiveTimeSessions]);

  // Filter time entries based on client
  const timeEntries = useMemo(() => {
    if (!clientId) return storeTimeEntries;
    return storeTimeEntries.filter((entry: TimeEntry) =>
      entry.project?.client?.id === clientId ||
      entry.project?.client?._id === clientId ||
      entry.client_id === clientId
    );
  }, [storeTimeEntries, clientId]);

  // Filter projects for active ones for the client
  const projects = useMemo(() => {
    const activeProjects = storeProjects.filter((p: Project) => p.status === 'active');
    if (!clientId) return activeProjects;
    return activeProjects.filter((p: Project) =>
      p.client?.id === clientId ||
      p.client?._id === clientId ||
      p.client_id === clientId
    );
  }, [storeProjects, clientId]);

  // Loading state
  const isLoading = loading.timeEntries || loading.projects;

  const handleStartTimer = async () => {
    if (!selectedProject || !taskDescription.trim()) {
      alert('Please select a project and enter a task description');
      return;
    }

    try {
      const session = await startTimeTracking({
        project_id: selectedProject,
        user_id: 'current_user',
        task_description: taskDescription.trim()
      });

      setActiveSessions(prev => [...prev, session]);
      setTaskDescription('');
      setSelectedProject('');
      showSuccess('Timer Started', 'Time tracking has started');
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  };

  const handleStopTimer = async (sessionId: string) => {
    try {
      await stopTimeTracking(sessionId);
      setActiveSessions(prev => prev.filter(s => s.id !== sessionId));
      showSuccess('Timer Stopped', 'Time entry has been recorded');
    } catch (error) {
      console.error('Error stopping timer:', error);
    }
  };

  const addManualEntry = async () => {
    if (!manualEntry.project_id || !manualEntry.task_description.trim() || manualEntry.hours <= 0) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const project = projects.find(p => (p.id || p._id) === manualEntry.project_id);
      if (!project) return;

      await createTimeEntry({
        project_id: manualEntry.project_id,
        project: project,
        user_id: 'current_user',
        user_name: 'Current User',
        task_description: manualEntry.task_description.trim(),
        hours: manualEntry.hours,
        billable: manualEntry.billable,
        billable_rate: project.hourly_rate,
        entry_date: manualEntry.entry_date,
        is_running: false,
        category: manualEntry.category,
        status: 'draft'
      });

      showSuccess('Entry Added', 'Time entry has been created');
      resetForm();
      setShowManualEntry(false);
    } catch (error) {
      console.error('Error adding manual entry:', error);
    }
  };

  const handleUpdateEntry = async () => {
    if (!editingEntry) return;
    const entryId = editingEntry.id || editingEntry._id;
    setActionLoading('update');
    try {
      await updateTimeEntry(entryId, {
        task_description: manualEntry.task_description,
        hours: manualEntry.hours,
        entry_date: manualEntry.entry_date,
        billable: manualEntry.billable,
        category: manualEntry.category
      });
      showSuccess('Entry Updated', 'Time entry has been updated');
      resetForm();
      setEditingEntry(null);
    } catch (error) {
      console.error('Error updating entry:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this time entry?')) return;
    setActionLoading(`delete-${entryId}`);
    try {
      await deleteTimeEntry(entryId);
      showSuccess('Entry Deleted', 'Time entry has been deleted');
    } catch (error) {
      console.error('Error deleting entry:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const submitEntry = async (entryId: string) => {
    setActionLoading(`submit-${entryId}`);
    try {
      await updateTimeEntry(entryId, { status: 'submitted' });
      showSuccess('Entry Submitted', 'Time entry submitted for approval');
    } catch (error) {
      console.error('Error submitting entry:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const approveEntry = async (entryId: string) => {
    setActionLoading(`approve-${entryId}`);
    try {
      await updateTimeEntry(entryId, { status: 'approved' });
      showSuccess('Entry Approved', 'Time entry has been approved');
    } catch (error) {
      console.error('Error approving entry:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectEntry = async (entryId: string) => {
    setActionLoading(`reject-${entryId}`);
    try {
      await updateTimeEntry(entryId, { status: 'rejected' });
      showSuccess('Entry Rejected', 'Time entry has been rejected');
    } catch (error) {
      console.error('Error rejecting entry:', error);
    } finally {
      setActionLoading(null);
    }
  };

  const openEditModal = (entry: TimeEntry) => {
    setManualEntry({
      project_id: entry.project_id || entry.project?.id || '',
      task_description: entry.task_description,
      hours: entry.hours,
      entry_date: entry.entry_date?.split('T')[0] || format(new Date(), 'yyyy-MM-dd'),
      billable: entry.billable,
      category: entry.category || 'other'
    });
    setEditingEntry(entry);
    setShowManualEntry(true);
  };

  const resetForm = () => {
    setManualEntry({
      project_id: '',
      task_description: '',
      hours: 0,
      entry_date: format(new Date(), 'yyyy-MM-dd'),
      billable: true,
      category: 'other'
    });
  };

  const formatDuration = (hours: number): string => {
    const totalMinutes = Math.floor(hours * 60);
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${m}m`;
  };

  const getSessionDuration = (session: TimeTrackingSession): string => {
    const startTime = parseISO(session.start_time);
    const duration = (currentTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);
    return formatDuration(duration);
  };

  const getCategoryColor = (category: string) => {
    const cat = CATEGORIES.find(c => c.value === category);
    return cat?.color || 'gray';
  };

  // Filter entries
  const filteredEntries = timeEntries.filter(entry => {
    // Search filter
    if (searchQuery && !entry.task_description.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    // Status filter
    if (statusFilter !== 'all' && entry.status !== statusFilter) {
      return false;
    }
    // Category filter
    if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
      return false;
    }
    // Date range filter
    if (dateRange.start && entry.entry_date < dateRange.start) {
      return false;
    }
    if (dateRange.end && entry.entry_date > dateRange.end) {
      return false;
    }
    return true;
  });

  // Calculate summary statistics
  const todayEntries = timeEntries.filter(entry => isToday(parseISO(entry.entry_date)));
  const thisWeekEntries = timeEntries.filter(entry => {
    const entryDate = parseISO(entry.entry_date);
    return entryDate >= startOfWeek(selectedDate) && entryDate <= endOfWeek(selectedDate);
  });
  const thisMonthEntries = timeEntries.filter(entry => {
    const entryDate = parseISO(entry.entry_date);
    return entryDate >= startOfMonth(selectedDate) && entryDate <= endOfMonth(selectedDate);
  });

  const todayHours = todayEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const thisWeekHours = thisWeekEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const thisMonthHours = thisMonthEntries.reduce((sum, entry) => sum + entry.hours, 0);
  const todayEarnings = todayEntries
    .filter(entry => entry.billable)
    .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 0)), 0);
  const thisWeekEarnings = thisWeekEntries
    .filter(entry => entry.billable)
    .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 0)), 0);
  const thisMonthEarnings = thisMonthEntries
    .filter(entry => entry.billable)
    .reduce((sum, entry) => sum + (entry.hours * (entry.billable_rate || 0)), 0);

  // Count approved billable entries for invoice generation
  const approvedBillableCount = timeEntries.filter(
    e => e.billable && e.status === 'approved'
  ).length;

  // Transform time entries to format expected by GenerateInvoiceModal
  const timeEntriesForInvoice: TimeEntryForInvoice[] = useMemo(() => {
    return timeEntries.map(entry => ({
      id: entry._id || entry.id || '',
      description: entry.task_description || entry.description || 'Untitled',
      hours: entry.hours || 0,
      date: entry.entry_date || entry.date || new Date().toISOString(),
      hourlyRate: entry.billable_rate || entry.hourlyRate,
      billedAmount: entry.billable_amount || entry.billedAmount,
      category: entry.category,
      isBillable: entry.billable || false,
      status: (entry.status as 'draft' | 'submitted' | 'approved' | 'rejected') || 'draft',
      relatedTo: entry.project_id ? {
        entityType: 'project',
        entityId: entry.project_id
      } : undefined
    }));
  }, [timeEntries]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Clock className="w-8 h-8 text-purple-400" />
            Time Tracking
          </h1>
          <p className="text-gray-400 mt-1">Track billable hours for projects and clients</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Generate Invoice Button */}
          <button
            onClick={() => setShowGenerateInvoiceModal(true)}
            disabled={approvedBillableCount === 0}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title={approvedBillableCount === 0 ? 'No approved billable entries' : `Generate invoice from ${approvedBillableCount} approved entries`}
          >
            <Receipt className="w-5 h-5" />
            <span className="hidden sm:inline">Generate Invoice</span>
            {approvedBillableCount > 0 && (
              <span className="px-1.5 py-0.5 bg-white/20 rounded text-xs">
                {approvedBillableCount}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              resetForm();
              setEditingEntry(null);
              setShowManualEntry(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Log Time</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{formatDuration(todayHours)}</p>
              <p className="text-sm text-blue-400">Today</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Calendar className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{formatDuration(thisWeekHours)}</p>
              <p className="text-sm text-purple-400">This Week</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-500/20">
              <TrendingUp className="w-5 h-5 text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{formatDuration(thisMonthHours)}</p>
              <p className="text-sm text-green-400">This Month</p>
            </div>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-orange-500/20">
              <DollarSign className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <p className="text-2xl font-bold text-white">
                {currencySymbol}{thisMonthEarnings.toLocaleString(locale)}
              </p>
              <p className="text-sm text-orange-400">Month Earnings</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Tracker */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-6">Start Time Tracking</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Project
              </label>
              <select
                value={selectedProject}
                onChange={(e) => setSelectedProject(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Select a project</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>
                    {project.name} {project.client?.name ? `- ${project.client.name}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Task Description
              </label>
              <input
                type="text"
                value={taskDescription}
                onChange={(e) => setTaskDescription(e.target.value)}
                placeholder="What are you working on?"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>

            <button
              onClick={handleStartTimer}
              disabled={!selectedProject || !taskDescription.trim()}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
            >
              <Play className="w-5 h-5" />
              <span>Start Timer</span>
            </button>
          </div>
        </div>

        {/* Active Sessions */}
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-6">
            Active Sessions
            {activeSessions.length > 0 && (
              <span className="ml-2 px-2 py-1 bg-green-500/20 text-green-400 text-sm rounded-full">
                {activeSessions.length}
              </span>
            )}
          </h2>

          {activeSessions.length === 0 ? (
            <div className="text-center py-8">
              <Timer className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-400">No active sessions</p>
              <p className="text-gray-500 text-sm mt-1">Start tracking time to see sessions here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeSessions.map(session => {
                const project = projects.find(p => p.id === session.project_id);
                return (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-gray-800/50 rounded-lg border border-green-500/20"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 pr-4">
                        <h3 className="font-medium text-white">{project?.name}</h3>
                        <p className="text-gray-400 text-sm">{session.task_description}</p>
                        <div className="flex items-center space-x-2 mt-2">
                          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                          <span className="text-green-400 text-sm font-mono">
                            {getSessionDuration(session)}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleStopTimer(session.id)}
                        className="flex items-center space-x-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                      >
                        <Square className="w-4 h-4" />
                        <span>Stop</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Time Entries */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <h2 className="text-xl font-bold text-white">Time Entries</h2>

          {/* Search and Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search entries..."
                className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 w-48"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Status</option>
              <option value="draft">Draft</option>
              <option value="submitted">Submitted</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">All Categories</option>
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>

            {/* Export */}
            <button className="flex items-center space-x-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors">
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-gray-700 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : filteredEntries.length > 0 ? (
          <div className="space-y-3">
            {filteredEntries.slice(0, 20).map(entry => {
              const statusConfig = STATUS_CONFIG[entry.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
              const categoryColor = getCategoryColor(entry.category || 'other');

              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col lg:flex-row lg:items-center justify-between p-4 bg-gray-800/30 rounded-lg hover:bg-gray-800/50 transition-colors gap-4"
                >
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h3 className="font-medium text-white">{entry.project?.name || 'Unknown Project'}</h3>
                      <span className="text-gray-500">•</span>
                      <span className="text-gray-400 text-sm">{entry.project?.client?.name || ''}</span>

                      {/* Status Badge */}
                      <span className={`px-2 py-0.5 text-xs rounded-full ${statusConfig.bgColor} ${statusConfig.textColor}`}>
                        {statusConfig.label}
                      </span>

                      {/* Category Badge */}
                      {entry.category && (
                        <span className={`px-2 py-0.5 text-xs rounded-full bg-${categoryColor}-500/20 text-${categoryColor}-400`}>
                          {CATEGORIES.find(c => c.value === entry.category)?.label || entry.category}
                        </span>
                      )}

                      {/* Billable indicator */}
                      {entry.billable ? (
                        <CheckCircle className="w-4 h-4 text-green-400" title="Billable" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-yellow-400" title="Non-billable" />
                      )}
                    </div>
                    <p className="text-gray-300 text-sm mb-1">{entry.task_description}</p>
                    <div className="flex items-center space-x-4 text-xs text-gray-500">
                      <span>{format(parseISO(entry.entry_date), 'MMM dd, yyyy')}</span>
                      {entry.start_time && entry.end_time && (
                        <span>{entry.start_time} - {entry.end_time}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Hours & Earnings */}
                    <div className="text-right">
                      <div className="text-lg font-semibold text-white">
                        {formatDuration(entry.hours)}
                      </div>
                      {entry.billable && entry.billable_rate && (
                        <div className="text-sm text-green-400">
                          {currencySymbol}{(entry.hours * entry.billable_rate).toLocaleString(locale)}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      {/* Submit for approval (only for draft) */}
                      {entry.status === 'draft' && (
                        <button
                          onClick={() => submitEntry(entry.id)}
                          disabled={actionLoading === `submit-${entry.id}`}
                          className="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors"
                          title="Submit for approval"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}

                      {/* Approve/Reject (only for submitted) */}
                      {entry.status === 'submitted' && (
                        <>
                          <button
                            onClick={() => approveEntry(entry.id)}
                            disabled={actionLoading === `approve-${entry.id}`}
                            className="p-2 text-green-400 hover:bg-green-500/20 rounded-lg transition-colors"
                            title="Approve"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => rejectEntry(entry.id)}
                            disabled={actionLoading === `reject-${entry.id}`}
                            className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                            title="Reject"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}

                      {/* Edit (only for draft) */}
                      {entry.status === 'draft' && (
                        <button
                          onClick={() => openEditModal(entry)}
                          className="p-2 text-gray-400 hover:bg-gray-700 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}

                      {/* Delete (only for draft) */}
                      {entry.status === 'draft' && (
                        <button
                          onClick={() => handleDeleteEntry(entry.id || entry._id)}
                          disabled={actionLoading === `delete-${entry.id}`}
                          className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <Clock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-white mb-2">No time entries found</h3>
            <p className="text-gray-400 mb-6">
              {searchQuery || statusFilter !== 'all' || categoryFilter !== 'all'
                ? 'Try adjusting your filters'
                : 'Start tracking time to see your entries here'}
            </p>
            {!searchQuery && statusFilter === 'all' && categoryFilter === 'all' && (
              <button
                onClick={() => setShowManualEntry(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                <Plus className="w-5 h-5" />
                Log Your First Entry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Manual Entry / Edit Modal */}
      <AnimatePresence>
        {showManualEntry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-sm"
              onClick={() => {
                setShowManualEntry(false);
                setEditingEntry(null);
                resetForm();
              }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-gray-900 rounded-2xl shadow-2xl border border-white/20 p-6 w-full max-w-md"
            >
              <h3 className="text-xl font-bold text-white mb-6">
                {editingEntry ? 'Edit Time Entry' : 'Add Manual Time Entry'}
              </h3>

              <div className="space-y-4">
                {/* Project */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Project
                  </label>
                  <select
                    value={manualEntry.project_id}
                    onChange={(e) => setManualEntry(prev => ({ ...prev, project_id: e.target.value }))}
                    disabled={!!editingEntry}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                  >
                    <option value="">Select a project</option>
                    {projects.map(project => (
                      <option key={project.id} value={project.id}>
                        {project.name} {project.client?.name ? `- ${project.client.name}` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Task Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Task Description
                  </label>
                  <input
                    type="text"
                    value={manualEntry.task_description}
                    onChange={(e) => setManualEntry(prev => ({ ...prev, task_description: e.target.value }))}
                    placeholder="What did you work on?"
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Category
                  </label>
                  <select
                    value={manualEntry.category}
                    onChange={(e) => setManualEntry(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                {/* Hours & Date */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Hours
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      value={manualEntry.hours || ''}
                      onChange={(e) => setManualEntry(prev => ({ ...prev, hours: parseFloat(e.target.value) || 0 }))}
                      placeholder="0.00"
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Date
                    </label>
                    <input
                      type="date"
                      value={manualEntry.entry_date}
                      onChange={(e) => setManualEntry(prev => ({ ...prev, entry_date: e.target.value }))}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                {/* Billable Checkbox */}
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="billable"
                    checked={manualEntry.billable}
                    onChange={(e) => setManualEntry(prev => ({ ...prev, billable: e.target.checked }))}
                    className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                  />
                  <label htmlFor="billable" className="ml-2 text-sm text-gray-300">
                    Billable time
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowManualEntry(false);
                    setEditingEntry(null);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={editingEntry ? handleUpdateEntry : addManualEntry}
                  disabled={actionLoading === 'update'}
                  className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {editingEntry ? 'Update Entry' : 'Add Entry'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Generate Invoice Modal */}
      <GenerateInvoiceModal
        isOpen={showGenerateInvoiceModal}
        onClose={() => setShowGenerateInvoiceModal(false)}
        timeEntries={timeEntriesForInvoice}
        onSuccess={(invoiceId, invoiceNumber) => {
          showSuccess(`Invoice ${invoiceNumber} created successfully!`);
          // Refresh time entries to update billing status
          fetchTimeEntries();
        }}
      />
    </div>
  );
};

export default TimeTracking;
