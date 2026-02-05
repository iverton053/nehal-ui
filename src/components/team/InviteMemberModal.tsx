/**
 * Invite Member Modal - Add new members to a team
 * Supports both inviting new users via email and adding existing users
 */

import React, { useState } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team, TeamMember } from '../../services/teamService';
import teamService from '../../services/teamService';

interface InviteMemberModalProps {
  team: Team;
  onClose: () => void;
  onSuccess: () => void;
}

const InviteMemberModal: React.FC<InviteMemberModalProps> = ({ team, onClose, onSuccess }) => {
  const { addTeamMember, loading: storeLoading } = useTeamManagementStore();

  const [formData, setFormData] = useState({
    user_id: '',
    email: '',
    name: '',
    role: 'member' as TeamMember['role'],
    permissions: {
      can_create_content: true,
      can_approve_content: false,
      can_reject_content: false,
      can_edit_content: true,
      can_delete_content: false,
      can_manage_workflows: false,
      can_manage_members: false,
      can_view_analytics: true,
      can_export_data: false,
      can_manage_integrations: false,
    },
    sendInviteEmail: true,
  });

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteMode, setInviteMode] = useState<'email' | 'existing'>('email');

  const rolePresets: Record<TeamMember['role'], Partial<typeof formData.permissions>> = {
    owner: {
      can_create_content: true,
      can_approve_content: true,
      can_reject_content: true,
      can_edit_content: true,
      can_delete_content: true,
      can_manage_workflows: true,
      can_manage_members: true,
      can_view_analytics: true,
      can_export_data: true,
      can_manage_integrations: true,
    },
    admin: {
      can_create_content: true,
      can_approve_content: true,
      can_reject_content: true,
      can_edit_content: true,
      can_delete_content: true,
      can_manage_workflows: true,
      can_manage_members: true,
      can_view_analytics: true,
      can_export_data: true,
      can_manage_integrations: false,
    },
    manager: {
      can_create_content: true,
      can_approve_content: true,
      can_reject_content: true,
      can_edit_content: true,
      can_delete_content: false,
      can_manage_workflows: true,
      can_manage_members: false,
      can_view_analytics: true,
      can_export_data: true,
      can_manage_integrations: false,
    },
    member: {
      can_create_content: true,
      can_approve_content: false,
      can_reject_content: false,
      can_edit_content: true,
      can_delete_content: false,
      can_manage_workflows: false,
      can_manage_members: false,
      can_view_analytics: true,
      can_export_data: false,
      can_manage_integrations: false,
    },
    viewer: {
      can_create_content: false,
      can_approve_content: false,
      can_reject_content: false,
      can_edit_content: false,
      can_delete_content: false,
      can_manage_workflows: false,
      can_manage_members: false,
      can_view_analytics: true,
      can_export_data: false,
      can_manage_integrations: false,
    },
    guest: {
      can_create_content: false,
      can_approve_content: false,
      can_reject_content: false,
      can_edit_content: false,
      can_delete_content: false,
      can_manage_workflows: false,
      can_manage_members: false,
      can_view_analytics: false,
      can_export_data: false,
      can_manage_integrations: false,
    },
  };

  const handleRoleChange = (role: TeamMember['role']) => {
    setFormData({
      ...formData,
      role,
      permissions: { ...formData.permissions, ...rolePresets[role] },
    });
  };

  const validateStep1 = (): boolean => {
    setError(null);

    if (inviteMode === 'email') {
      if (!formData.email.trim()) {
        setError('Email address is required');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        setError('Please enter a valid email address');
        return false;
      }
      if (!formData.name.trim()) {
        setError('Name is required for email invitations');
        return false;
      }
    } else {
      if (!formData.user_id.trim()) {
        setError('User ID is required');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);

    try {
      // Use _id if available, fallback to id
      const teamId = team._id || team.id;

      if (!teamId) {
        setError('Team ID is missing');
        setLoading(false);
        return;
      }

      if (inviteMode === 'email') {
        // Invite new user via email
        const result = await teamService.inviteTeamMember({
          teamId: teamId,
          email: formData.email.toLowerCase().trim(),
          name: formData.name.trim(),
          role: formData.role,
        });

        if (result.success) {
          onSuccess();
        } else {
          setError(result.error || 'Failed to send invitation');
        }
      } else {
        // Add existing user directly
        const success = await addTeamMember(teamId, {
          user_id: formData.user_id.trim(),
          role: formData.role,
          permissions: formData.permissions,
        });

        if (success) {
          onSuccess();
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: TeamMember['role']) => {
    switch (role) {
      case 'owner': return 'border-purple-500 bg-purple-500/10 text-purple-400';
      case 'admin': return 'border-blue-500 bg-blue-500/10 text-blue-400';
      case 'manager': return 'border-green-500 bg-green-500/10 text-green-400';
      case 'member': return 'border-yellow-500 bg-yellow-500/10 text-yellow-400';
      case 'viewer': return 'border-gray-500 bg-gray-500/10 text-gray-400';
      case 'guest': return 'border-orange-500 bg-orange-500/10 text-orange-400';
      default: return 'border-gray-500 bg-gray-500/10 text-gray-400';
    }
  };

  const isLoading = loading || storeLoading;
  const canProceedToStep2 = inviteMode === 'email'
    ? (formData.email.trim() && formData.name.trim())
    : formData.user_id.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h2 className="text-xl font-bold text-white">Add Team Member</h2>
            <p className="text-gray-400 text-sm mt-1">Add a new member to {team.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Progress */}
        <div className="h-1 bg-gray-800">
          <div
            className="h-full bg-violet-500 transition-all duration-300"
            style={{ width: `${(step / 2) * 100}%` }}
          ></div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
              <i className="fas fa-exclamation-circle"></i>
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              {/* Invite Mode Toggle */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  How would you like to add a member?
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setInviteMode('email');
                      setFormData({ ...formData, user_id: '' });
                      setError(null);
                    }}
                    className={`p-4 rounded-lg border-2 text-left transition ${
                      inviteMode === 'email'
                        ? 'border-violet-500 bg-violet-500/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <i className={`fas fa-envelope ${inviteMode === 'email' ? 'text-violet-400' : 'text-gray-400'}`}></i>
                      <div>
                        <div className="font-medium text-white">Invite via Email</div>
                        <div className="text-gray-400 text-xs mt-0.5">Send an invitation to a new user</div>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInviteMode('existing');
                      setFormData({ ...formData, email: '', name: '' });
                      setError(null);
                    }}
                    className={`p-4 rounded-lg border-2 text-left transition ${
                      inviteMode === 'existing'
                        ? 'border-violet-500 bg-violet-500/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <i className={`fas fa-user-plus ${inviteMode === 'existing' ? 'text-violet-400' : 'text-gray-400'}`}></i>
                      <div>
                        <div className="font-medium text-white">Add Existing User</div>
                        <div className="text-gray-400 text-xs mt-0.5">Add someone already in the system</div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Email Invitation Fields */}
              {inviteMode === 'email' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="colleague@company.com"
                      className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Full Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="John Doe"
                      className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none"
                    />
                    <p className="text-gray-400 text-xs mt-2">
                      An invitation email will be sent to this address
                    </p>
                  </div>
                </>
              )}

              {/* Existing User Fields */}
              {inviteMode === 'existing' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    User ID or Email <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.user_id}
                    onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                    placeholder="Enter existing user's ID or email"
                    className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none"
                  />
                  <p className="text-gray-400 text-xs mt-2">
                    The user must already have an account in the system
                  </p>
                </div>
              )}

              {/* Role Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Role <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {(['admin', 'manager', 'member', 'viewer', 'guest'] as TeamMember['role'][]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleRoleChange(role)}
                      className={`p-4 rounded-lg border-2 text-left transition ${
                        formData.role === role
                          ? getRoleColor(role)
                          : 'border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <div className="font-medium text-white capitalize">{role}</div>
                      <div className="text-gray-400 text-xs mt-1">
                        {role === 'admin' && 'Full team management access'}
                        {role === 'manager' && 'Manage content and workflows'}
                        {role === 'member' && 'Create and edit content'}
                        {role === 'viewer' && 'View-only access'}
                        {role === 'guest' && 'Limited temporary access'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Customize Permissions</h3>
                <p className="text-gray-400 text-sm mb-6">
                  Fine-tune what this member can do within the team
                </p>

                <div className="space-y-3">
                  {Object.entries(formData.permissions).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <i className={`fas ${getPermissionIcon(key)} text-gray-400 w-5`}></i>
                        <span className="text-white text-sm">
                          {key.replace('can_', '').replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase())}
                        </span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={value}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              permissions: { ...formData.permissions, [key]: e.target.checked },
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-10 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-violet-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="p-4 bg-violet-500/10 border border-violet-500/30 rounded-xl">
                <h4 className="font-semibold text-white mb-2">Summary</h4>
                <div className="space-y-1 text-sm">
                  {inviteMode === 'email' ? (
                    <>
                      <p className="text-gray-300">
                        <span className="text-gray-400">Email:</span>{' '}
                        {formData.email}
                      </p>
                      <p className="text-gray-300">
                        <span className="text-gray-400">Name:</span>{' '}
                        {formData.name}
                      </p>
                    </>
                  ) : (
                    <p className="text-gray-300">
                      <span className="text-gray-400">User:</span>{' '}
                      {formData.user_id}
                    </p>
                  )}
                  <p className="text-gray-300">
                    <span className="text-gray-400">Role:</span>{' '}
                    <span className="capitalize">{formData.role}</span>
                  </p>
                  <p className="text-gray-300">
                    <span className="text-gray-400">Permissions:</span>{' '}
                    {Object.values(formData.permissions).filter(Boolean).length}/10 enabled
                  </p>
                </div>
              </div>

              {inviteMode === 'email' && (
                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-xl">
                  <div className="flex items-start gap-3">
                    <i className="fas fa-info-circle text-blue-400 mt-0.5"></i>
                    <div className="text-sm">
                      <p className="text-blue-400 font-medium">Email Invitation</p>
                      <p className="text-gray-300 mt-1">
                        An invitation email will be sent to {formData.email}. They will need to create a password to join the team.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-700 bg-gray-900/50">
          <button
            onClick={step === 1 ? onClose : () => setStep(1)}
            className="px-4 py-2.5 text-gray-400 hover:text-white transition"
          >
            {step === 1 ? 'Cancel' : (
              <>
                <i className="fas fa-arrow-left mr-2"></i>
                Back
              </>
            )}
          </button>
          <button
            onClick={() => {
              if (step === 1) {
                if (validateStep1()) {
                  setStep(2);
                }
              } else {
                handleSubmit();
              }
            }}
            disabled={isLoading || !canProceedToStep2}
            className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
          >
            {isLoading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                {inviteMode === 'email' ? 'Sending...' : 'Adding...'}
              </>
            ) : step === 1 ? (
              <>
                Next
                <i className="fas fa-arrow-right"></i>
              </>
            ) : (
              <>
                <i className={`fas ${inviteMode === 'email' ? 'fa-paper-plane' : 'fa-user-plus'}`}></i>
                {inviteMode === 'email' ? 'Send Invitation' : 'Add Member'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

function getPermissionIcon(key: string): string {
  switch (key) {
    case 'can_create_content': return 'fa-plus-circle';
    case 'can_approve_content': return 'fa-check-circle';
    case 'can_reject_content': return 'fa-times-circle';
    case 'can_edit_content': return 'fa-edit';
    case 'can_delete_content': return 'fa-trash';
    case 'can_manage_workflows': return 'fa-stream';
    case 'can_manage_members': return 'fa-users-cog';
    case 'can_view_analytics': return 'fa-chart-line';
    case 'can_export_data': return 'fa-download';
    case 'can_manage_integrations': return 'fa-plug';
    default: return 'fa-cog';
  }
}

export default InviteMemberModal;
