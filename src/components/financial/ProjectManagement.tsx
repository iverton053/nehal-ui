import React, { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Search,
  MoreVertical,
  Calendar,
  DollarSign,
  Users,
  AlertTriangle,
  CheckCircle,
  Pause,
  Play,
  Eye,
  BarChart3,
  Loader2
} from 'lucide-react';
import { useFinancialStore } from '../../stores/financialStoreNew';
import { useFinancialToast, useFinancialSuccess } from '../../hooks/useFinancialToast';
import { Project, ProjectAnalytics } from '../../types/financial';
import { projectAutomationService } from '../../services/projectAutomationService';
import { format, parseISO, differenceInDays } from 'date-fns';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';

const ProjectManagement: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();

  // Financial store
  const {
    projects,
    loading,
    fetchProjects,
    getProjectAnalytics,
    updateProjectStatus,
  } = useFinancialStore();

  // Toast notifications
  useFinancialToast();
  const { showSuccess } = useFinancialSuccess();

  // Get currency settings from client
  const currency = selectedClient?.business?.currency || 'INR';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  // Local state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null);
  const [projectAnalytics, setProjectAnalytics] = useState<Record<string, ProjectAnalytics>>({});
  const [showStatusModal, setShowStatusModal] = useState<{show: boolean; projectId: string | null}>({ show: false, projectId: null});
  const [statusChangeLoading, setStatusChangeLoading] = useState(false);
  const [automationHistory, setAutomationHistory] = useState<any[]>([]);

  // Get client ID for filtering
  const clientId = selectedClient?.id || selectedClient?._id;

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      await fetchProjects();
    };
    loadData();
  }, [fetchProjects]);

  // Load analytics when projects change
  useEffect(() => {
    const loadAnalytics = async () => {
      const analytics: Record<string, ProjectAnalytics> = {};
      for (const project of projects) {
        const projectId = project.id || project._id;
        try {
          analytics[projectId] = await getProjectAnalytics(projectId);
        } catch (error) {
          console.error(`Error loading analytics for project ${projectId}:`, error);
        }
      }
      setProjectAnalytics(analytics);
    };

    if (projects.length > 0) {
      loadAnalytics();
    }
  }, [projects, getProjectAnalytics]);

  // Filter projects
  const filteredProjects = useMemo(() => {
    let filtered = [...projects];

    // Filter by selected client
    if (clientId) {
      filtered = filtered.filter(project =>
        project.client?.id === clientId ||
        project.client?._id === clientId ||
        project.client_id === clientId
      );
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(project =>
        project.name?.toLowerCase().includes(query) ||
        project.client?.name?.toLowerCase().includes(query) ||
        project.description?.toLowerCase().includes(query)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(project => project.status === statusFilter);
    }

    if (priorityFilter !== 'all') {
      filtered = filtered.filter(project => project.priority === priorityFilter);
    }

    return filtered;
  }, [projects, searchQuery, statusFilter, priorityFilter, clientId]);

  const getStatusIcon = (status: Project['status']) => {
    switch (status) {
      case 'active':
        return <Play className="w-4 h-4 text-green-400" />;
      case 'completed':
        return <CheckCircle className="w-4 h-4 text-blue-400" />;
      case 'on_hold':
        return <Pause className="w-4 h-4 text-yellow-400" />;
      case 'cancelled':
        return <AlertTriangle className="w-4 h-4 text-red-400" />;
      default:
        return <Calendar className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: Project['status']) => {
    switch (status) {
      case 'active':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'completed':
        return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'on_hold':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'cancelled':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const getPriorityColor = (priority: Project['priority']) => {
    switch (priority) {
      case 'urgent':
        return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'high':
        return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      case 'medium':
        return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'low':
        return 'text-green-400 bg-green-500/10 border-green-500/20';
      default:
        return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  const calculateProgress = (project: Project): number => {
    const projectId = project.id || project._id;
    const analytics = projectAnalytics[projectId];
    if (!analytics || !project.estimated_hours) return 0;
    return Math.min(100, (analytics.total_hours / project.estimated_hours) * 100);
  };

  const calculateDaysRemaining = (project: Project): number | null => {
    if (!project.end_date) return null;
    try {
      return differenceInDays(parseISO(project.end_date), new Date());
    } catch {
      return null;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency
    }).format(amount || 0);
  };

  // Handle project status change with automation
  const handleStatusChange = async (projectId: string, newStatus: Project['status'], reason?: string) => {
    try {
      setStatusChangeLoading(true);

      // Try automation service first, fall back to store
      try {
        await projectAutomationService.updateProjectStatus(projectId, {
          new_status: newStatus,
          reason
        });
      } catch (automationError) {
        // Fall back to direct store update
        await updateProjectStatus(projectId, newStatus, reason);
      }

      showSuccess('Status Updated', `Project status changed to ${newStatus.replace('_', ' ')}`);

      // Close modal
      setShowStatusModal({ show: false, projectId: null });

      // Refresh projects
      await fetchProjects();

      // Reload automation history if viewing
      if (showAnalytics === projectId) {
        loadAutomationHistory(projectId);
      }
    } catch (error) {
      console.error('Error updating status:', error);
    } finally {
      setStatusChangeLoading(false);
    }
  };

  // Load automation history for a project
  const loadAutomationHistory = async (projectId: string) => {
    try {
      const { history } = await projectAutomationService.getAutomationHistory(projectId);
      setAutomationHistory(history);
    } catch (error) {
      console.error('Error loading automation history:', error);
    }
  };

  // Loading state
  const isLoading = loading.projects;

  // Summary stats calculation - use filtered projects for selected client
  const totalProjects = filteredProjects.length;
  const activeProjects = filteredProjects.filter(p => p.status === 'active').length;
  const completedProjects = filteredProjects.filter(p => p.status === 'completed').length;
  const totalBudget = filteredProjects.reduce((sum, p) => sum + (p.budget || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Project Management</h1>
          <p className="text-gray-400 mt-1">
            {selectedClient ? `Projects for ${selectedClient?.company || selectedClient?.name}` : 'Manage all projects'}
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
        >
          <Plus className="w-5 h-5" />
          <span>New Project</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Total Projects</p>
              <p className="text-3xl font-bold text-white">{totalProjects}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Active Projects</p>
              <p className="text-3xl font-bold text-white">{activeProjects}</p>
            </div>
            <Play className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Completed</p>
              <p className="text-3xl font-bold text-white">{completedProjects}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="bg-dark-card border border-dark-border rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400">Total Budget</p>
              <p className="text-3xl font-bold text-white">{formatCurrency(totalBudget)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-dark-card border border-dark-border rounded-xl p-6">
        <div className="flex flex-col lg:flex-row space-y-4 lg:space-y-0 lg:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Status</option>
            <option value="planning">Planning</option>
            <option value="active">Active</option>
            <option value="on_hold">On Hold</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Priority</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
          <span className="ml-3 text-gray-400">Loading projects...</span>
        </div>
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProjects.map((project, index) => {
            const projectId = project.id || project._id;
            const analytics = projectAnalytics[projectId];
            const progress = calculateProgress(project);
            const daysRemaining = calculateDaysRemaining(project);

            return (
              <motion.div
                key={projectId}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-dark-card border border-dark-border rounded-xl p-6 hover:bg-gray-800/50 transition-all cursor-pointer group"
              >
                {/* Project Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white mb-1">
                      {project.name}
                    </h3>
                    <p className="text-gray-400 text-sm">{project.client?.name || 'Unknown Client'}</p>
                  </div>
                  <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setShowAnalytics(projectId)}
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Status and Priority */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <span className={`flex items-center space-x-1 px-2 py-1 text-xs rounded-full border ${getStatusColor(project.status)}`}>
                      {getStatusIcon(project.status)}
                      <span>{project.status?.replace('_', ' ')}</span>
                    </span>
                    {project.priority && (
                      <span className={`px-2 py-1 text-xs rounded-full border ${getPriorityColor(project.priority)}`}>
                        {project.priority}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowStatusModal({ show: true, projectId })}
                    className="text-xs text-purple-400 hover:text-purple-300 font-medium"
                    title="Change Status"
                  >
                    Change Status
                  </button>
                </div>

                {/* Project Stats */}
                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Budget</span>
                    <span className="text-sm font-medium text-white">
                      {formatCurrency(project.budget)}
                    </span>
                  </div>

                  {analytics && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Hours Logged</span>
                      <span className="text-sm font-medium text-white">
                        {analytics.total_hours}h
                        {project.estimated_hours && (
                          <span className="text-gray-400">
                            /{project.estimated_hours}h
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {daysRemaining !== null && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-400">Days Remaining</span>
                      <span className={`text-sm font-medium ${
                        daysRemaining < 0 ? 'text-red-400' :
                        daysRemaining < 7 ? 'text-yellow-400' : 'text-white'
                      }`}>
                        {daysRemaining < 0 ? 'Overdue' : `${daysRemaining} days`}
                      </span>
                    </div>
                  )}
                </div>

                {/* Progress Bar */}
                {project.estimated_hours && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-400">Progress</span>
                      <span className="text-sm font-medium text-white">{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          progress >= 100 ? 'bg-green-500' :
                          progress >= 75 ? 'bg-blue-500' :
                          progress >= 50 ? 'bg-yellow-500' : 'bg-purple-500'
                        }`}
                        style={{ width: `${Math.min(100, progress)}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Team Members */}
                {project.team_members && project.team_members.length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-400">Team</span>
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-white">{project.team_members.length}</span>
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="bg-dark-card border border-dark-border rounded-xl p-12 text-center">
          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">No projects found</h3>
          <p className="text-gray-400 mb-6">
            {searchQuery || statusFilter !== 'all' || priorityFilter !== 'all'
              ? 'Try adjusting your search or filters'
              : 'Create your first project to get started'
            }
          </p>
          {!searchQuery && statusFilter === 'all' && priorityFilter === 'all' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors mx-auto"
            >
              <Plus className="w-5 h-5" />
              <span>Create Your First Project</span>
            </button>
          )}
        </div>
      )}

      {/* Status Change Modal */}
      <AnimatePresence>
        {showStatusModal.show && showStatusModal.projectId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowStatusModal({ show: false, projectId: null })}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-dark-card border border-dark-border rounded-xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-bold text-white mb-4">Change Project Status</h3>
              <p className="text-gray-400 mb-6">
                Changing the project status will automatically trigger relevant actions like time tracking, billing, and notifications.
              </p>

              <div className="space-y-3 mb-6">
                {(['planning', 'active', 'on_hold', 'completed', 'cancelled'] as const).map((status) => {
                  const project = filteredProjects.find(p => (p.id || p._id) === showStatusModal.projectId);
                  const isCurrentStatus = project?.status === status;

                  return (
                    <button
                      key={status}
                      onClick={() => {
                        if (!isCurrentStatus && showStatusModal.projectId) {
                          handleStatusChange(showStatusModal.projectId, status);
                        }
                      }}
                      disabled={isCurrentStatus || statusChangeLoading}
                      className={`w-full flex items-center space-x-3 p-4 rounded-lg border-2 transition-all ${
                        isCurrentStatus
                          ? 'bg-gray-800/50 border-gray-600 cursor-not-allowed'
                          : statusChangeLoading
                          ? 'bg-gray-800/30 border-gray-700 cursor-not-allowed opacity-50'
                          : 'bg-gray-800/30 border-gray-700 hover:border-purple-500 hover:bg-gray-800/50 cursor-pointer'
                      }`}
                    >
                      <span className={`flex items-center justify-center w-10 h-10 rounded-full ${getStatusColor(status)}`}>
                        {getStatusIcon(status)}
                      </span>
                      <div className="flex-1 text-left">
                        <p className="font-semibold text-white capitalize">{status.replace('_', ' ')}</p>
                        <p className="text-xs text-gray-400">
                          {status === 'planning' && 'Initial planning phase'}
                          {status === 'active' && 'Project is actively being worked on'}
                          {status === 'on_hold' && 'Temporarily paused'}
                          {status === 'completed' && 'Successfully finished'}
                          {status === 'cancelled' && 'Project cancelled'}
                        </p>
                      </div>
                      {isCurrentStatus && (
                        <span className="text-xs text-gray-500 font-medium">Current</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowStatusModal({ show: false, projectId: null })}
                  disabled={statusChangeLoading}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>

              {statusChangeLoading && (
                <div className="mt-4 flex items-center justify-center space-x-2 text-purple-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Processing automation...</span>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProjectManagement;
