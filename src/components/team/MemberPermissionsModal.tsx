/**
 * Member Permissions Modal - Edit individual member permissions
 */

import React, { useState, useEffect } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team, TeamMember } from '../../services/teamService';

interface MemberPermissionsModalProps {
  team: Team;
  member: TeamMember;
  onClose: () => void;
  onSuccess: () => void;
}

const MemberPermissionsModal: React.FC<MemberPermissionsModalProps> = ({
  team,
  member,
  onClose,
  onSuccess,
}) => {
  const { updateMemberPermissions, updateMemberRole, loading, error } = useTeamManagementStore();

  const [formData, setFormData] = useState({
    role: member.role,
    permissions: { ...member.permissions },
  });

  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    setFormData({
      role: member.role,
      permissions: { ...member.permissions },
    });
    setHasChanges(false);
  }, [member]);

  const rolePresets: Record<TeamMember['role'], typeof member.permissions> = {
    owner: {
      canCreateContent: true,
      canApproveContent: true,
      canRejectContent: true,
      canEditContent: true,
      canDeleteContent: true,
      canManageWorkflows: true,
      canManageMembers: true,
      canViewAnalytics: true,
      canExportData: true,
      canManageIntegrations: true,
    },
    admin: {
      canCreateContent: true,
      canApproveContent: true,
      canRejectContent: true,
      canEditContent: true,
      canDeleteContent: true,
      canManageWorkflows: true,
      canManageMembers: true,
      canViewAnalytics: true,
      canExportData: true,
      canManageIntegrations: false,
    },
    manager: {
      canCreateContent: true,
      canApproveContent: true,
      canRejectContent: true,
      canEditContent: true,
      canDeleteContent: false,
      canManageWorkflows: true,
      canManageMembers: false,
      canViewAnalytics: true,
      canExportData: true,
      canManageIntegrations: false,
    },
    member: {
      canCreateContent: true,
      canApproveContent: false,
      canRejectContent: false,
      canEditContent: true,
      canDeleteContent: false,
      canManageWorkflows: false,
      canManageMembers: false,
      canViewAnalytics: true,
      canExportData: false,
      canManageIntegrations: false,
    },
    viewer: {
      canCreateContent: false,
      canApproveContent: false,
      canRejectContent: false,
      canEditContent: false,
      canDeleteContent: false,
      canManageWorkflows: false,
      canManageMembers: false,
      canViewAnalytics: true,
      canExportData: false,
      canManageIntegrations: false,
    },
    guest: {
      canCreateContent: false,
      canApproveContent: false,
      canRejectContent: false,
      canEditContent: false,
      canDeleteContent: false,
      canManageWorkflows: false,
      canManageMembers: false,
      canViewAnalytics: false,
      canExportData: false,
      canManageIntegrations: false,
    },
  };

  const handleRoleChange = (role: TeamMember['role']) => {
    setFormData({
      role,
      permissions: { ...rolePresets[role] },
    });
    setHasChanges(true);
  };

  const handlePermissionChange = (key: string, value: boolean) => {
    setFormData({
      ...formData,
      permissions: { ...formData.permissions, [key]: value },
    });
    setHasChanges(true);
  };

  const handleApplyPreset = () => {
    setFormData({
      ...formData,
      permissions: { ...rolePresets[formData.role] },
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    const teamId = team._id || team.id;
    if (!teamId) return;

    let success = true;

    // Update role if changed
    if (formData.role !== member.role) {
      success = await updateMemberRole(teamId, member.userId, formData.role);
    }

    // Update permissions if changed
    if (success && JSON.stringify(formData.permissions) !== JSON.stringify(member.permissions)) {
      success = await updateMemberPermissions(teamId, member.userId, {
        permissions: formData.permissions,
      });
    }

    if (success) {
      onSuccess();
    }
  };

  const getRoleColor = (role: TeamMember['role']) => {
    switch (role) {
      case 'owner': return 'text-purple-400 bg-purple-500/10 border-purple-500';
      case 'admin': return 'text-blue-400 bg-blue-500/10 border-blue-500';
      case 'manager': return 'text-green-400 bg-green-500/10 border-green-500';
      case 'member': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500';
      case 'viewer': return 'text-gray-400 bg-gray-500/10 border-gray-500';
      case 'guest': return 'text-orange-400 bg-orange-500/10 border-orange-500';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500';
    }
  };

  const permissionGroups = [
    {
      title: 'Content',
      icon: 'fa-file-alt',
      permissions: [
        { key: 'canCreateContent', label: 'Create Content', description: 'Create new content items' },
        { key: 'canEditContent', label: 'Edit Content', description: 'Modify existing content' },
        { key: 'canDeleteContent', label: 'Delete Content', description: 'Remove content permanently' },
      ],
    },
    {
      title: 'Approval',
      icon: 'fa-check-double',
      permissions: [
        { key: 'canApproveContent', label: 'Approve Content', description: 'Approve content for publishing' },
        { key: 'canRejectContent', label: 'Reject Content', description: 'Reject and send back for revision' },
      ],
    },
    {
      title: 'Management',
      icon: 'fa-cogs',
      permissions: [
        { key: 'canManageWorkflows', label: 'Manage Workflows', description: 'Create and edit workflows' },
        { key: 'canManageMembers', label: 'Manage Members', description: 'Add, remove, and edit team members' },
        { key: 'canManageIntegrations', label: 'Manage Integrations', description: 'Configure third-party integrations' },
      ],
    },
    {
      title: 'Data',
      icon: 'fa-database',
      permissions: [
        { key: 'canViewAnalytics', label: 'View Analytics', description: 'Access analytics and reports' },
        { key: 'canExportData', label: 'Export Data', description: 'Download data and reports' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white font-medium">
              {member.role.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{member.userId}</h2>
              <p className="text-gray-400 text-sm">Manage role and permissions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Role Selection */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-gray-300">Role</label>
              {member.role === 'owner' && (
                <span className="text-xs text-yellow-400">
                  <i className="fas fa-lock mr-1"></i>Owner role cannot be changed
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['admin', 'manager', 'member', 'viewer', 'guest'] as TeamMember['role'][]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleChange(role)}
                  disabled={member.role === 'owner'}
                  className={`p-3 rounded-lg border-2 text-center transition ${
                    formData.role === role
                      ? getRoleColor(role)
                      : 'border-gray-700 hover:border-gray-600'
                  } ${member.role === 'owner' ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="font-medium text-white capitalize">{role}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Apply Preset Button */}
          <div className="mb-6 flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
            <div>
              <p className="font-medium text-white">Reset to Role Defaults</p>
              <p className="text-gray-400 text-sm">Apply the standard permissions for the selected role</p>
            </div>
            <button
              onClick={handleApplyPreset}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition text-sm"
            >
              Apply Preset
            </button>
          </div>

          {/* Permission Groups */}
          <div className="space-y-6">
            {permissionGroups.map((group) => (
              <div key={group.title} className="glass rounded-xl p-4">
                <div className="flex items-center gap-2 mb-4">
                  <i className={`fas ${group.icon} text-violet-400`}></i>
                  <h3 className="font-semibold text-white">{group.title}</h3>
                </div>
                <div className="space-y-2">
                  {group.permissions.map((perm) => (
                    <div
                      key={perm.key}
                      className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                    >
                      <div>
                        <p className="text-white text-sm">{perm.label}</p>
                        <p className="text-gray-400 text-xs">{perm.description}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.permissions[perm.key as keyof typeof formData.permissions]}
                          onChange={(e) => handlePermissionChange(perm.key, e.target.checked)}
                          disabled={member.role === 'owner'}
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-violet-600 peer-disabled:opacity-50"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Changes Summary */}
          {hasChanges && (
            <div className="mt-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
              <div className="flex items-center gap-2 text-yellow-400">
                <i className="fas fa-exclamation-triangle"></i>
                <span className="font-medium">Unsaved Changes</span>
              </div>
              <p className="text-yellow-400/80 text-sm mt-1">
                You have unsaved changes. Click "Save Changes" to apply them.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-700 bg-gray-900/50">
          <button
            onClick={onClose}
            className="px-4 py-2.5 text-gray-400 hover:text-white transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading || !hasChanges || member.role === 'owner'}
            className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Saving...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MemberPermissionsModal;
