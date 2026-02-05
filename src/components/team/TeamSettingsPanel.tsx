/**
 * Team Settings Panel - Configure team settings and preferences
 */

import React, { useState, useEffect } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team } from '../../services/teamService';

interface TeamSettingsPanelProps {
  team: Team | null;
}

const TeamSettingsPanel: React.FC<TeamSettingsPanelProps> = ({ team }) => {
  const { updateTeam, deleteTeam, loading } = useTeamManagementStore();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'content_team' as Team['type'],
    status: 'active' as Team['status'],
    settings: {
      auto_assign_content: true,
      assignment_strategy: 'round_robin' as const,
      approval_requirements: {
        min_approvals: 1,
        require_manager_approval: false,
        allow_self_approval: false,
        escalation_hours: 24,
      },
      notification_preferences: {
        new_content: true,
        approval_requests: true,
        deadline_reminders: true,
        workflow_updates: true,
        member_activities: true,
      },
    },
    permissions: {
      content_access: 'team_only' as const,
      workflow_access: 'team_only' as const,
      analytics_access: 'team_only' as const,
      integration_access: 'team_only' as const,
      client_portal_access: false,
    },
  });

  const [hasChanges, setHasChanges] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    if (team) {
      setFormData({
        name: team.name,
        description: team.description || '',
        type: team.type,
        status: team.status,
        settings: team.settings,
        permissions: team.permissions,
      });
      setHasChanges(false);
    }
  }, [team]);

  const handleChange = (path: string, value: any) => {
    setFormData((prev) => {
      const newData = { ...prev };
      const keys = path.split('.');
      let current: any = newData;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;

      return newData;
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!team) return;

    const teamId = team._id || team.id;
    if (!teamId) return;

    const success = await updateTeam(teamId, formData);
    if (success) {
      setHasChanges(false);
    }
  };

  const handleDelete = async () => {
    if (!team) return;

    const teamId = team._id || team.id;
    if (!teamId) return;

    const success = await deleteTeam(teamId, false);
    if (success) {
      setShowDeleteConfirm(false);
    }
  };

  if (!team) {
    return (
      <div className="text-center py-16">
        <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-800/50 flex items-center justify-center">
          <i className="fas fa-cog text-4xl text-gray-500"></i>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Select a Team</h3>
        <p className="text-gray-400 max-w-md mx-auto">
          Choose a team from the Teams tab to configure its settings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Unsaved Changes Banner */}
      {hasChanges && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="fas fa-exclamation-triangle text-yellow-400"></i>
            <p className="text-yellow-400">You have unsaved changes</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (team) {
                  setFormData({
                    name: team.name,
                    description: team.description || '',
                    type: team.type,
                    status: team.status,
                    settings: team.settings,
                    permissions: team.permissions,
                  });
                  setHasChanges(false);
                }
              }}
              className="px-3 py-1.5 text-gray-400 hover:text-white transition"
            >
              Discard
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="px-4 py-1.5 bg-violet-600 hover:bg-violet-700 rounded-lg transition disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* General Settings */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">General Settings</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Team Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              rows={3}
              className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Team Type</label>
              <select
                value={formData.type}
                onChange={(e) => handleChange('type', e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="content_team">Content Team</option>
                <option value="marketing_team">Marketing Team</option>
                <option value="design_team">Design Team</option>
                <option value="client_team">Client Team</option>
                <option value="review_team">Review Team</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Settings */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Workflow Settings</h3>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium text-white">Auto-assign Content</p>
              <p className="text-gray-400 text-sm">Automatically assign new content to team members</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.settings.auto_assign_content}
                onChange={(e) => handleChange('settings.auto_assign_content', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">Assignment Strategy</label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { value: 'round_robin', label: 'Round Robin', icon: 'fa-sync' },
                { value: 'workload_based', label: 'Workload Based', icon: 'fa-balance-scale' },
                { value: 'skill_based', label: 'Skill Based', icon: 'fa-star' },
                { value: 'manual', label: 'Manual', icon: 'fa-hand-pointer' },
              ].map((strategy) => (
                <button
                  key={strategy.value}
                  type="button"
                  onClick={() => handleChange('settings.assignment_strategy', strategy.value)}
                  className={`p-4 rounded-lg border text-center transition ${
                    formData.settings.assignment_strategy === strategy.value
                      ? 'border-violet-500 bg-violet-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <i className={`fas ${strategy.icon} text-xl mb-2 ${
                    formData.settings.assignment_strategy === strategy.value
                      ? 'text-violet-400'
                      : 'text-gray-400'
                  }`}></i>
                  <p className="text-sm text-white">{strategy.label}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Approval Requirements */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Approval Requirements</h3>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Minimum Approvals</label>
              <input
                type="number"
                min="1"
                max="5"
                value={formData.settings.approval_requirements.min_approvals}
                onChange={(e) => handleChange('settings.approval_requirements.min_approvals', parseInt(e.target.value) || 1)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Escalation Time (hours)</label>
              <input
                type="number"
                min="1"
                max="168"
                value={formData.settings.approval_requirements.escalation_hours}
                onChange={(e) => handleChange('settings.approval_requirements.escalation_hours', parseInt(e.target.value) || 24)}
                className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium text-white">Require Manager Approval</p>
              <p className="text-gray-400 text-sm">Content must be approved by a manager before publishing</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.settings.approval_requirements.require_manager_approval}
                onChange={(e) => handleChange('settings.approval_requirements.require_manager_approval', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium text-white">Allow Self Approval</p>
              <p className="text-gray-400 text-sm">Content creators can approve their own content</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.settings.approval_requirements.allow_self_approval}
                onChange={(e) => handleChange('settings.approval_requirements.allow_self_approval', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Access Permissions */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Access Permissions</h3>

        <div className="space-y-4">
          {[
            { key: 'content_access', label: 'Content Access', description: 'Access to content library' },
            { key: 'workflow_access', label: 'Workflow Access', description: 'Access to workflows' },
            { key: 'analytics_access', label: 'Analytics Access', description: 'Access to analytics data' },
            { key: 'integration_access', label: 'Integration Access', description: 'Access to integrations' },
          ].map((perm) => (
            <div key={perm.key} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div>
                <p className="font-medium text-white">{perm.label}</p>
                <p className="text-gray-400 text-sm">{perm.description}</p>
              </div>
              <select
                value={formData.permissions[perm.key as keyof typeof formData.permissions] as string}
                onChange={(e) => handleChange(`permissions.${perm.key}`, e.target.value)}
                className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white"
              >
                <option value="all">All</option>
                <option value="team_only">Team Only</option>
                <option value="assigned_only">Assigned Only</option>
                {perm.key === 'analytics_access' && <option value="limited">Limited</option>}
                {perm.key === 'integration_access' && <option value="none">None</option>}
              </select>
            </div>
          ))}

          <div className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
            <div>
              <p className="font-medium text-white">Client Portal Access</p>
              <p className="text-gray-400 text-sm">Allow team to access client portal</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={formData.permissions.client_portal_access}
                onChange={(e) => handleChange('permissions.client_portal_access', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Notification Preferences */}
      <div className="glass rounded-xl p-6">
        <h3 className="text-lg font-semibold text-white mb-6">Notification Preferences</h3>

        <div className="space-y-3">
          {[
            { key: 'new_content', label: 'New Content', icon: 'fa-file-alt' },
            { key: 'approval_requests', label: 'Approval Requests', icon: 'fa-check-circle' },
            { key: 'deadline_reminders', label: 'Deadline Reminders', icon: 'fa-clock' },
            { key: 'workflow_updates', label: 'Workflow Updates', icon: 'fa-stream' },
            { key: 'member_activities', label: 'Member Activities', icon: 'fa-user-plus' },
          ].map((pref) => (
            <div key={pref.key} className="flex items-center justify-between p-4 bg-gray-800/30 rounded-lg">
              <div className="flex items-center gap-3">
                <i className={`fas ${pref.icon} text-gray-400`}></i>
                <p className="font-medium text-white">{pref.label}</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.settings.notification_preferences[pref.key as keyof typeof formData.settings.notification_preferences]}
                  onChange={(e) => handleChange(`settings.notification_preferences.${pref.key}`, e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass rounded-xl p-6 border border-red-500/30">
        <h3 className="text-lg font-semibold text-red-400 mb-4">Danger Zone</h3>

        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-white">Archive Team</p>
            <p className="text-gray-400 text-sm">Archive this team. This can be undone later.</p>
          </div>
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg transition"
          >
            Archive Team
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(false)}></div>
          <div className="relative bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-white mb-2">Archive Team?</h3>
            <p className="text-gray-400 mb-6">
              Are you sure you want to archive "{team.name}"? Team members will no longer have access, but the team can be restored later.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-400 hover:text-white transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={loading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition disabled:opacity-50"
              >
                {loading ? 'Archiving...' : 'Archive Team'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeamSettingsPanel;
