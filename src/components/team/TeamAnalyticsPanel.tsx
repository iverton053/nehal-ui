/**
 * Team Analytics Panel - View team performance metrics and workload
 */

import React, { useEffect, useState } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team } from '../../services/teamService';

interface TeamAnalyticsPanelProps {
  team: Team | null;
}

const TeamAnalyticsPanel: React.FC<TeamAnalyticsPanelProps> = ({ team }) => {
  const { loadTeamMetrics, loadTeamWorkload, calculateTeamMetrics, loading } = useTeamManagementStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (team) {
      const teamId = team._id || team.id;
      if (teamId) {
        loadTeamMetrics(teamId);
        loadTeamWorkload(teamId);
      }
    }
  }, [team, loadTeamMetrics, loadTeamWorkload]);

  const handleRefreshMetrics = async () => {
    if (!team) return;
    const teamId = team._id || team.id;
    if (!teamId) return;
    setRefreshing(true);
    await calculateTeamMetrics(teamId);
    setRefreshing(false);
  };

  if (!team) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
          <i className="fas fa-chart-line text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Select a Team</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Choose a team from the Teams tab to view its analytics and performance metrics.
        </p>
      </div>
    );
  }

  const metrics = team.metrics || {
    total_content_created: 0,
    total_content_approved: 0,
    total_content_rejected: 0,
    total_content_published: 0,
    avg_approval_time_hours: 0,
    avg_content_quality_score: 0,
    current_workload: 0,
    productivity_score: 0,
    collaboration_score: 0,
  };

  const workload = team.workload || {
    current_assignments: 0,
    pending_approvals: 0,
    overdue_items: 0,
    capacity: {
      max_concurrent_assignments: 10,
      max_daily_assignments: 20,
      max_weekly_assignments: 100,
    },
    availability: [],
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getProgressColor = (value: number, max: number) => {
    const ratio = value / max;
    if (ratio >= 0.9) return 'bg-red-500';
    if (ratio >= 0.7) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const availabilityStats = {
    available: workload.availability.filter(a => a.status === 'available').length,
    busy: workload.availability.filter(a => a.status === 'busy').length,
    unavailable: workload.availability.filter(a => a.status === 'unavailable').length,
    vacation: workload.availability.filter(a => a.status === 'vacation').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Team Analytics</h3>
          <p className="text-gray-400 text-sm">
            Performance metrics and workload distribution
          </p>
        </div>
        <button
          onClick={handleRefreshMetrics}
          disabled={refreshing || loading}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition flex items-center gap-2 disabled:opacity-50"
        >
          <i className={`fas fa-sync-alt ${refreshing ? 'animate-spin' : ''}`}></i>
          Refresh
        </button>
      </div>

      {/* Performance Scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-400">Productivity Score</p>
            <i className="fas fa-rocket text-blue-400"></i>
          </div>
          <div className="flex items-end gap-2">
            <span className={`text-4xl font-bold ${getScoreColor(metrics.productivity_score)}`}>
              {metrics.productivity_score}
            </span>
            <span className="text-gray-400 mb-1">/100</span>
          </div>
          <div className="mt-4 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${metrics.productivity_score >= 80 ? 'bg-green-500' : metrics.productivity_score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${metrics.productivity_score}%` }}
            ></div>
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-400">Quality Score</p>
            <i className="fas fa-star text-yellow-400"></i>
          </div>
          <div className="flex items-end gap-2">
            <span className={`text-4xl font-bold ${getScoreColor(metrics.avg_content_quality_score)}`}>
              {metrics.avg_content_quality_score.toFixed(1)}
            </span>
            <span className="text-gray-400 mb-1">/100</span>
          </div>
          <div className="mt-4 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${metrics.avg_content_quality_score >= 80 ? 'bg-green-500' : metrics.avg_content_quality_score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${metrics.avg_content_quality_score}%` }}
            ></div>
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-400">Collaboration Score</p>
            <i className="fas fa-users text-purple-400"></i>
          </div>
          <div className="flex items-end gap-2">
            <span className={`text-4xl font-bold ${getScoreColor(metrics.collaboration_score)}`}>
              {metrics.collaboration_score}
            </span>
            <span className="text-gray-400 mb-1">/100</span>
          </div>
          <div className="mt-4 h-2 bg-gray-700 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${metrics.collaboration_score >= 80 ? 'bg-green-500' : metrics.collaboration_score >= 60 ? 'bg-yellow-500' : 'bg-red-500'}`}
              style={{ width: `${metrics.collaboration_score}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Content Metrics */}
      <div className="glass rounded-xl p-6">
        <h4 className="text-lg font-semibold text-white mb-6">Content Performance</h4>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-blue-500/10 flex items-center justify-center">
              <i className="fas fa-file-alt text-2xl text-blue-400"></i>
            </div>
            <p className="text-2xl font-bold text-white">{metrics.total_content_created}</p>
            <p className="text-gray-400 text-sm">Created</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-green-500/10 flex items-center justify-center">
              <i className="fas fa-check-circle text-2xl text-green-400"></i>
            </div>
            <p className="text-2xl font-bold text-white">{metrics.total_content_approved}</p>
            <p className="text-gray-400 text-sm">Approved</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-red-500/10 flex items-center justify-center">
              <i className="fas fa-times-circle text-2xl text-red-400"></i>
            </div>
            <p className="text-2xl font-bold text-white">{metrics.total_content_rejected}</p>
            <p className="text-gray-400 text-sm">Rejected</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-purple-500/10 flex items-center justify-center">
              <i className="fas fa-globe text-2xl text-purple-400"></i>
            </div>
            <p className="text-2xl font-bold text-white">{metrics.total_content_published}</p>
            <p className="text-gray-400 text-sm">Published</p>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Average Approval Time</p>
              <p className="text-xl font-semibold text-white">
                {metrics.avg_approval_time_hours.toFixed(1)} hours
              </p>
            </div>
            <div className="text-right">
              <p className="text-gray-400 text-sm">Approval Rate</p>
              <p className="text-xl font-semibold text-green-400">
                {metrics.total_content_created > 0
                  ? ((metrics.total_content_approved / metrics.total_content_created) * 100).toFixed(1)
                  : 0}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Workload Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass rounded-xl p-6">
          <h4 className="text-lg font-semibold text-white mb-6">Current Workload</h4>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-gray-400">Active Assignments</span>
                <span className="text-white font-medium">
                  {workload.current_assignments} / {workload.capacity.max_concurrent_assignments}
                </span>
              </div>
              <div className="h-3 bg-gray-700 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(
                    workload.current_assignments,
                    workload.capacity.max_concurrent_assignments
                  )}`}
                  style={{
                    width: `${Math.min(100, (workload.current_assignments / workload.capacity.max_concurrent_assignments) * 100)}%`,
                  }}
                ></div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-4 bg-gray-800/50 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <i className="fas fa-clock text-yellow-400"></i>
                  <span className="text-gray-400 text-sm">Pending Approvals</span>
                </div>
                <p className="text-2xl font-bold text-white">{workload.pending_approvals}</p>
              </div>
              <div className="p-4 bg-gray-800/50 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <i className="fas fa-exclamation-triangle text-red-400"></i>
                  <span className="text-gray-400 text-sm">Overdue Items</span>
                </div>
                <p className="text-2xl font-bold text-white">{workload.overdue_items}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass rounded-xl p-6">
          <h4 className="text-lg font-semibold text-white mb-6">Team Availability</h4>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Available</span>
                </div>
                <p className="text-2xl font-bold text-green-400">{availabilityStats.available}</p>
              </div>
              <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Busy</span>
                </div>
                <p className="text-2xl font-bold text-yellow-400">{availabilityStats.busy}</p>
              </div>
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">Unavailable</span>
                </div>
                <p className="text-2xl font-bold text-red-400">{availabilityStats.unavailable}</p>
              </div>
              <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-300 text-sm">On Vacation</span>
                </div>
                <p className="text-2xl font-bold text-blue-400">{availabilityStats.vacation}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-700">
              <p className="text-gray-400 text-sm">
                {team.members.length} total members &bull;{' '}
                {availabilityStats.available + availabilityStats.busy} currently active
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Capacity Limits */}
      <div className="glass rounded-xl p-6">
        <h4 className="text-lg font-semibold text-white mb-6">Capacity Configuration</h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-gray-400 text-sm mb-2">Max Concurrent Assignments</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{workload.capacity.max_concurrent_assignments}</span>
              <span className="text-gray-400">tasks</span>
            </div>
          </div>
          <div>
            <p className="text-gray-400 text-sm mb-2">Max Daily Assignments</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{workload.capacity.max_daily_assignments}</span>
              <span className="text-gray-400">tasks/day</span>
            </div>
          </div>
          <div>
            <p className="text-gray-400 text-sm mb-2">Max Weekly Assignments</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold text-white">{workload.capacity.max_weekly_assignments}</span>
              <span className="text-gray-400">tasks/week</span>
            </div>
          </div>
        </div>
      </div>

      {/* Last Updated */}
      <div className="text-center text-gray-400 text-sm">
        {metrics.last_calculated_at ? (
          <p>
            Metrics last calculated: {new Date(metrics.last_calculated_at).toLocaleString()}
          </p>
        ) : (
          <p>Metrics have not been calculated yet</p>
        )}
      </div>
    </div>
  );
};

export default TeamAnalyticsPanel;
