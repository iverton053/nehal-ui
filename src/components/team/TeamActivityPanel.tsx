/**
 * Team Activity Panel - View team activity log with filtering
 */

import React, { useEffect, useState, useCallback } from 'react';
import { Team } from '../../services/teamService';
import teamService from '../../services/teamService';

interface TeamActivityPanelProps {
  team: Team | null;
}

interface ActivityEntry {
  timestamp: string;
  userId: string;
  action: string;
  details: any;
  ipAddress?: string;
  user?: {
    _id: string;
    username: string;
    fullName?: string;
    email?: string;
  };
}

interface ActivityResponse {
  activity: ActivityEntry[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

const TeamActivityPanel: React.FC<TeamActivityPanelProps> = ({ team }) => {
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });
  const [filters, setFilters] = useState({
    action: 'all',
    startDate: '',
    endDate: '',
  });

  const fetchActivity = useCallback(async (page: number = 1) => {
    if (!team) return;

    setLoading(true);
    setError(null);

    try {
      const teamId = team._id || team.id;
      if (!teamId) return;

      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', String(pagination.limit));
      if (filters.action !== 'all') params.append('action', filters.action);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const response = await teamService.getTeamActivity(teamId, params.toString());

      if (response.success) {
        setActivity(response.activity || []);
        setPagination(response.pagination || { page: 1, limit: 20, total: 0, pages: 0 });
      }
    } catch (err: any) {
      console.error('Error fetching activity:', err);
      setError(err.message || 'Failed to fetch activity');
    } finally {
      setLoading(false);
    }
  }, [team, filters, pagination.limit]);

  useEffect(() => {
    if (team) {
      fetchActivity(1);
    }
  }, [team, filters, fetchActivity]);

  const getActionIcon = (action: string): string => {
    const iconMap: Record<string, string> = {
      member_added: 'fa-user-plus',
      member_removed: 'fa-user-minus',
      role_changed: 'fa-user-shield',
      settings_updated: 'fa-cog',
      workflow_assigned: 'fa-tasks',
      content_created: 'fa-file-alt',
      content_approved: 'fa-check-circle',
    };
    return iconMap[action] || 'fa-history';
  };

  const getActionColor = (action: string): string => {
    const colorMap: Record<string, string> = {
      member_added: 'text-green-400 bg-green-500/10',
      member_removed: 'text-red-400 bg-red-500/10',
      role_changed: 'text-blue-400 bg-blue-500/10',
      settings_updated: 'text-yellow-400 bg-yellow-500/10',
      workflow_assigned: 'text-purple-400 bg-purple-500/10',
      content_created: 'text-cyan-400 bg-cyan-500/10',
      content_approved: 'text-green-400 bg-green-500/10',
    };
    return colorMap[action] || 'text-gray-400 bg-gray-500/10';
  };

  const getActionLabel = (action: string): string => {
    const labelMap: Record<string, string> = {
      member_added: 'Member Added',
      member_removed: 'Member Removed',
      role_changed: 'Role Changed',
      settings_updated: 'Settings Updated',
      workflow_assigned: 'Workflow Assigned',
      content_created: 'Content Created',
      content_approved: 'Content Approved',
    };
    return labelMap[action] || action.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const formatDetails = (action: string, details: any): string => {
    if (!details) return '';

    switch (action) {
      case 'member_added':
        return `Added user with role: ${details.role || 'member'}`;
      case 'member_removed':
        return `Removed user (was ${details.role || 'member'})`;
      case 'role_changed':
        return `Changed role from ${details.oldRole || details.old_role} to ${details.newRole || details.new_role}`;
      case 'settings_updated':
        if (details.action === 'team_restored') {
          return 'Team restored from archived status';
        }
        return 'Team settings were updated';
      case 'workflow_assigned':
        return `Workflow ${details.workflowName || details.workflow_name || details.workflowId || details.workflow_id} assigned`;
      case 'content_created':
        return `Created: ${details.title || 'New content'}`;
      case 'content_approved':
        return `Approved: ${details.title || 'Content'}`;
      default:
        return JSON.stringify(details);
    }
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  if (!team) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
          <i className="fas fa-history text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Select a Team</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Choose a team from the Teams tab to view its activity log.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Activity Log</h3>
          <p className="text-gray-400 text-sm">
            Recent activity and changes in {team.name}
          </p>
        </div>
        <button
          onClick={() => fetchActivity(1)}
          disabled={loading}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition flex items-center gap-2 disabled:opacity-50"
        >
          <i className={`fas fa-sync-alt ${loading ? 'animate-spin' : ''}`}></i>
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="glass rounded-xl p-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-gray-400 text-sm mb-1">Action Type</label>
            <select
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Actions</option>
              <option value="member_added">Member Added</option>
              <option value="member_removed">Member Removed</option>
              <option value="role_changed">Role Changed</option>
              <option value="settings_updated">Settings Updated</option>
              <option value="workflow_assigned">Workflow Assigned</option>
              <option value="content_created">Content Created</option>
              <option value="content_approved">Content Approved</option>
            </select>
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-gray-400 text-sm mb-1">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-gray-400 text-sm mb-1">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {(filters.action !== 'all' || filters.startDate || filters.endDate) && (
            <div className="flex items-end">
              <button
                onClick={() => setFilters({ action: 'all', startDate: '', endDate: '' })}
                className="px-4 py-2 text-gray-400 hover:text-white transition"
              >
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400">
          <i className="fas fa-exclamation-triangle mr-2"></i>
          {error}
        </div>
      )}

      {/* Activity List */}
      <div className="glass rounded-xl overflow-hidden">
        {loading && activity.length === 0 ? (
          <div className="p-8 text-center">
            <i className="fas fa-spinner animate-spin text-4xl text-gray-500 mb-4"></i>
            <p className="text-gray-400">Loading activity...</p>
          </div>
        ) : activity.length === 0 ? (
          <div className="p-8 text-center">
            <i className="fas fa-history text-4xl text-gray-500 mb-4"></i>
            <p className="text-gray-400">No activity found</p>
            <p className="text-gray-500 text-sm mt-2">
              Activity will appear here when team members perform actions.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-700">
            {activity.map((entry, index) => (
              <div key={index} className="p-4 hover:bg-gray-800/50 transition">
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getActionColor(entry.action)}`}>
                    <i className={`fas ${getActionIcon(entry.action)}`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-white">
                          {entry.user?.fullName || entry.user?.username || 'Unknown User'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${getActionColor(entry.action)}`}>
                          {getActionLabel(entry.action)}
                        </span>
                      </div>
                      <span className="text-gray-500 text-sm whitespace-nowrap" title={new Date(entry.timestamp).toLocaleString()}>
                        {formatTimestamp(entry.timestamp)}
                      </span>
                    </div>
                    <p className="text-gray-400 mt-1">
                      {formatDetails(entry.action, entry.details)}
                    </p>
                    {entry.user?.email && (
                      <p className="text-gray-500 text-sm mt-1">
                        {entry.user.email}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-gray-700 flex items-center justify-between">
            <p className="text-gray-400 text-sm">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchActivity(pagination.page - 1)}
                disabled={pagination.page <= 1 || loading}
                className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="fas fa-chevron-left"></i>
              </button>
              <span className="text-gray-400 px-2">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                onClick={() => fetchActivity(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages || loading}
                className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <i className="fas fa-chevron-right"></i>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Summary Stats */}
      {activity.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['member_added', 'member_removed', 'role_changed', 'settings_updated'].map((actionType) => {
            const count = team.activityLog?.filter((a: any) => a.action === actionType).length || 0;
            return (
              <div key={actionType} className="glass rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getActionColor(actionType)}`}>
                    <i className={`fas ${getActionIcon(actionType)}`}></i>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-white">{count}</p>
                    <p className="text-gray-400 text-xs">{getActionLabel(actionType)}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TeamActivityPanel;
