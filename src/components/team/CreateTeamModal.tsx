/**
 * Create Team Modal - Full-featured team creation with settings
 */

import React, { useState } from 'react';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Team } from '../../services/teamService';

interface CreateTeamModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

type TeamType = Team['type'];

interface TeamTypeOption {
  value: TeamType;
  label: string;
  description: string;
  icon: string;
  color: string;
}

const teamTypes: TeamTypeOption[] = [
  {
    value: 'content_team',
    label: 'Content Team',
    description: 'Create and manage content, blog posts, and copywriting',
    icon: 'fa-pen-fancy',
    color: 'blue',
  },
  {
    value: 'marketing_team',
    label: 'Marketing Team',
    description: 'Handle marketing campaigns, ads, and promotions',
    icon: 'fa-bullhorn',
    color: 'purple',
  },
  {
    value: 'design_team',
    label: 'Design Team',
    description: 'Create visual assets, graphics, and brand materials',
    icon: 'fa-palette',
    color: 'pink',
  },
  {
    value: 'client_team',
    label: 'Client Team',
    description: 'Manage client relationships and communications',
    icon: 'fa-handshake',
    color: 'green',
  },
  {
    value: 'review_team',
    label: 'Review Team',
    description: 'Review and approve content before publishing',
    icon: 'fa-check-double',
    color: 'yellow',
  },
  {
    value: 'custom',
    label: 'Custom Team',
    description: 'Create a team with custom settings and permissions',
    icon: 'fa-cog',
    color: 'gray',
  },
];

const CreateTeamModal: React.FC<CreateTeamModalProps> = ({ onClose, onSuccess }) => {
  const { createTeam, loading } = useTeamManagementStore();

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'content_team' as TeamType,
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
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Team name is required';
    } else if (formData.name.length < 3) {
      newErrors.name = 'Team name must be at least 3 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    setErrors({});

    const success = await createTeam({
      name: formData.name,
      description: formData.description,
      type: formData.type,
      settings: formData.settings,
    });

    if (success) {
      onSuccess();
    } else {
      // Show error on step 1 where name is
      setErrors({ submit: 'Failed to create team. Please try again.' });
      setStep(1);
    }
  };

  const getColorClasses = (color: string, isSelected: boolean) => {
    const baseColors: Record<string, string> = {
      blue: isSelected ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700 hover:border-blue-500/50',
      purple: isSelected ? 'border-purple-500 bg-purple-500/10' : 'border-gray-700 hover:border-purple-500/50',
      pink: isSelected ? 'border-pink-500 bg-pink-500/10' : 'border-gray-700 hover:border-pink-500/50',
      green: isSelected ? 'border-green-500 bg-green-500/10' : 'border-gray-700 hover:border-green-500/50',
      yellow: isSelected ? 'border-yellow-500 bg-yellow-500/10' : 'border-gray-700 hover:border-yellow-500/50',
      gray: isSelected ? 'border-gray-500 bg-gray-500/10' : 'border-gray-700 hover:border-gray-500/50',
    };
    return baseColors[color] || baseColors.gray;
  };

  const getIconColor = (color: string) => {
    const iconColors: Record<string, string> = {
      blue: 'text-blue-400',
      purple: 'text-purple-400',
      pink: 'text-pink-400',
      green: 'text-green-400',
      yellow: 'text-yellow-400',
      gray: 'text-gray-400',
    };
    return iconColors[color] || iconColors.gray;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div>
            <h2 className="text-xl font-bold text-white">Create New Team</h2>
            <p className="text-gray-400 text-sm mt-1">Step {step} of 3</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-gray-800">
          <div
            className="h-full bg-violet-500 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          ></div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-200px)]">
          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              {/* Show submit error if present */}
              {errors.submit && (
                <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-red-400">
                    <i className="fas fa-exclamation-circle"></i>
                    <span>{errors.submit}</span>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Team Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Content Writers, Social Media Team"
                  className={`w-full bg-gray-800/50 border ${
                    errors.name ? 'border-red-500' : 'border-gray-700'
                  } rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none`}
                />
                {errors.name && (
                  <p className="text-red-400 text-sm mt-1">{errors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe what this team does..."
                  rows={3}
                  className="w-full bg-gray-800/50 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:border-violet-500 focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Team Type <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {teamTypes.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: type.value })}
                      className={`p-4 rounded-xl border-2 text-left transition-all ${getColorClasses(
                        type.color,
                        formData.type === type.value
                      )}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`text-xl ${getIconColor(type.color)}`}>
                          <i className={`fas ${type.icon}`}></i>
                        </div>
                        <div>
                          <h4 className="font-medium text-white">{type.label}</h4>
                          <p className="text-gray-400 text-xs mt-0.5">{type.description}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Workflow Settings */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Workflow Settings</h3>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                    <div>
                      <p className="font-medium text-white">Auto-assign Content</p>
                      <p className="text-gray-400 text-sm">Automatically assign new content to team members</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.settings.auto_assign_content}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: { ...formData.settings, auto_assign_content: e.target.checked },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                    </label>
                  </div>

                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <p className="font-medium text-white mb-3">Assignment Strategy</p>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: 'round_robin', label: 'Round Robin', icon: 'fa-sync' },
                        { value: 'workload_based', label: 'Workload Based', icon: 'fa-balance-scale' },
                        { value: 'skill_based', label: 'Skill Based', icon: 'fa-star' },
                        { value: 'manual', label: 'Manual', icon: 'fa-hand-pointer' },
                      ].map((strategy) => (
                        <button
                          key={strategy.value}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              settings: {
                                ...formData.settings,
                                assignment_strategy: strategy.value as any,
                              },
                            })
                          }
                          className={`p-3 rounded-lg border text-left flex items-center gap-3 transition ${
                            formData.settings.assignment_strategy === strategy.value
                              ? 'border-violet-500 bg-violet-500/10'
                              : 'border-gray-700 hover:border-gray-600'
                          }`}
                        >
                          <i className={`fas ${strategy.icon} ${
                            formData.settings.assignment_strategy === strategy.value
                              ? 'text-violet-400'
                              : 'text-gray-400'
                          }`}></i>
                          <span className="text-sm text-white">{strategy.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Approval Requirements</h3>

                <div className="space-y-4">
                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Minimum Approvals Required
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min="1"
                        max="5"
                        value={formData.settings.approval_requirements.min_approvals}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              approval_requirements: {
                                ...formData.settings.approval_requirements,
                                min_approvals: parseInt(e.target.value) || 1,
                              },
                            },
                          })
                        }
                        className="w-20 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-center"
                      />
                      <span className="text-gray-400">approval(s) before publishing</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg">
                    <div>
                      <p className="font-medium text-white">Require Manager Approval</p>
                      <p className="text-gray-400 text-sm">Content must be approved by a manager</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.settings.approval_requirements.require_manager_approval}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              approval_requirements: {
                                ...formData.settings.approval_requirements,
                                require_manager_approval: e.target.checked,
                              },
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                    </label>
                  </div>

                  <div className="p-4 bg-gray-800/50 rounded-lg">
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Escalation Time (hours)
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min="1"
                        max="168"
                        value={formData.settings.approval_requirements.escalation_hours}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            settings: {
                              ...formData.settings,
                              approval_requirements: {
                                ...formData.settings.approval_requirements,
                                escalation_hours: parseInt(e.target.value) || 24,
                              },
                            },
                          })
                        }
                        className="w-20 bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white text-center"
                      />
                      <span className="text-gray-400">hours before escalation</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Notifications */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Notification Preferences</h3>
                <p className="text-gray-400 text-sm mb-6">
                  Configure what notifications team members will receive
                </p>

                <div className="space-y-3">
                  {[
                    { key: 'new_content', label: 'New Content', description: 'When new content is created or assigned', icon: 'fa-file-alt' },
                    { key: 'approval_requests', label: 'Approval Requests', description: 'When content needs approval', icon: 'fa-check-circle' },
                    { key: 'deadline_reminders', label: 'Deadline Reminders', description: 'Reminders for upcoming deadlines', icon: 'fa-clock' },
                    { key: 'workflow_updates', label: 'Workflow Updates', description: 'When workflow status changes', icon: 'fa-stream' },
                    { key: 'member_activities', label: 'Member Activities', description: 'When team members join or leave', icon: 'fa-user-plus' },
                  ].map((pref) => (
                    <div
                      key={pref.key}
                      className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-gray-700 flex items-center justify-center">
                          <i className={`fas ${pref.icon} text-violet-400`}></i>
                        </div>
                        <div>
                          <p className="font-medium text-white">{pref.label}</p>
                          <p className="text-gray-400 text-sm">{pref.description}</p>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.settings.notification_preferences[pref.key as keyof typeof formData.settings.notification_preferences]}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              settings: {
                                ...formData.settings,
                                notification_preferences: {
                                  ...formData.settings.notification_preferences,
                                  [pref.key]: e.target.checked,
                                },
                              },
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="mt-8 p-4 bg-violet-500/10 border border-violet-500/30 rounded-xl">
                <h4 className="font-semibold text-white mb-3">Team Summary</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400">Name</p>
                    <p className="text-white font-medium">{formData.name || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Type</p>
                    <p className="text-white font-medium capitalize">{formData.type.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Assignment</p>
                    <p className="text-white font-medium capitalize">{formData.settings.assignment_strategy.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Min Approvals</p>
                    <p className="text-white font-medium">{formData.settings.approval_requirements.min_approvals}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-gray-700 bg-gray-900/50">
          <button
            onClick={step > 1 ? handleBack : onClose}
            className="px-4 py-2.5 text-gray-400 hover:text-white transition"
          >
            {step > 1 ? (
              <>
                <i className="fas fa-arrow-left mr-2"></i>
                Back
              </>
            ) : (
              'Cancel'
            )}
          </button>
          <button
            onClick={step < 3 ? handleNext : handleSubmit}
            disabled={loading}
            className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed px-6 py-2.5 rounded-lg font-medium transition flex items-center gap-2"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Creating...
              </>
            ) : step < 3 ? (
              <>
                Next
                <i className="fas fa-arrow-right"></i>
              </>
            ) : (
              <>
                <i className="fas fa-check"></i>
                Create Team
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateTeamModal;
