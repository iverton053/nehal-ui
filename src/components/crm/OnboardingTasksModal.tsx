/**
 * OnboardingTasksModal
 *
 * Modal component for creating onboarding tasks when a deal is won.
 * Allows users to select templates and preview tasks before creation.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ClipboardList,
  CheckCircle,
  AlertCircle,
  Loader2,
  Calendar,
  Users,
  Clock,
  ChevronDown,
  ChevronUp,
  Zap,
  Briefcase,
  Rocket
} from 'lucide-react';
import { useClientOnboarding } from '../../hooks/useClientOnboarding';
import { useTeamManagementStore } from '../../stores/teamManagementStore';
import { Deal, Contact } from '../../types/crm';

interface OnboardingTasksModalProps {
  isOpen: boolean;
  onClose: () => void;
  deal: Deal | null;
  contact?: Contact | null;
  onSuccess?: (taskCount: number) => void;
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
  quick: <Zap className="w-5 h-5" />,
  standard: <Briefcase className="w-5 h-5" />,
  enterprise: <Rocket className="w-5 h-5" />,
};

const OnboardingTasksModal: React.FC<OnboardingTasksModalProps> = ({
  isOpen,
  onClose,
  deal,
  contact,
  onSuccess,
}) => {
  const {
    getTemplates,
    getTemplate,
    canCreateOnboarding,
    getSuggestedTemplate,
    previewTasks,
    createOnboardingTasks,
    selectedClientName,
  } = useClientOnboarding();

  const teams = useTeamManagementStore((state) => state.teams);

  // Flatten team members from all teams
  const teamMembers = teams.flatMap(team =>
    team.members.map(member => ({
      id: member.user_id,
      name: member.user_id.split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '),
      role: member.role,
    }))
  );

  // Form state
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [assigneeId, setAssigneeId] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Get templates
  const templates = useMemo(() => getTemplates(), [getTemplates]);

  // Check eligibility
  const canCreate = useMemo(() => {
    if (!deal) return { allowed: false, reason: 'No deal selected' };
    return canCreateOnboarding(deal);
  }, [deal, canCreateOnboarding]);

  // Get task preview
  const taskPreview = useMemo(() => {
    if (!deal || !selectedTemplateId) return [];
    return previewTasks(deal, selectedTemplateId, contact || undefined, new Date(startDate));
  }, [deal, selectedTemplateId, contact, startDate, previewTasks]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && deal) {
      const suggested = getSuggestedTemplate(deal);
      setSelectedTemplateId(suggested);
      setStartDate(new Date().toISOString().split('T')[0]);
      setAssigneeId('');
      setShowPreview(false);
      setError(null);
      setSuccess(false);
    }
  }, [isOpen, deal, getSuggestedTemplate]);

  const selectedTemplate = useMemo(() => {
    return getTemplate(selectedTemplateId);
  }, [selectedTemplateId, getTemplate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (!deal) {
      setError('No deal selected');
      setIsSubmitting(false);
      return;
    }

    if (!selectedTemplateId) {
      setError('Please select an onboarding template');
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await createOnboardingTasks({
        deal,
        contact: contact || undefined,
        templateId: selectedTemplateId,
        startDate: new Date(startDate),
        assigneeId: assigneeId || undefined,
      });

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.(result.taskCount || 0);
          onClose();
        }, 1500);
      } else {
        setError(result.error || 'Failed to create onboarding tasks');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-gray-900 rounded-2xl w-full max-w-2xl shadow-2xl border border-white/10 overflow-hidden max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10 sticky top-0 bg-gray-900 z-10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <ClipboardList className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Create Onboarding Tasks</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Set up onboarding for new client'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          {!canCreate.allowed ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Cannot Create Onboarding</h3>
              <p className="text-gray-400">{canCreate.reason}</p>
            </div>
          ) : success ? (
            <div className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 mx-auto mb-4 bg-blue-500/20 rounded-full flex items-center justify-center"
              >
                <CheckCircle className="w-8 h-8 text-blue-400" />
              </motion.div>
              <h3 className="text-xl font-semibold text-white mb-2">Onboarding Tasks Created!</h3>
              <p className="text-gray-400">
                Tasks have been added to the task board.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                </motion.div>
              )}

              {/* Deal Info */}
              {deal && (
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Deal Information</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-white font-medium">{deal.title}</p>
                      <p className="text-sm text-gray-400">
                        {contact?.company || contact?.name || 'No contact'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-medium">
                        {deal.value.toLocaleString()} {deal.currency || 'USD'}
                      </p>
                      <p className="text-sm text-gray-400 capitalize">{deal.stage.replace('_', ' ')}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Template Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Select Onboarding Template <span className="text-red-400">*</span>
                </label>
                <div className="space-y-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => setSelectedTemplateId(template.id)}
                      className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                        selectedTemplateId === template.id
                          ? 'border-blue-500 bg-blue-500/20'
                          : 'border-white/10 bg-white/5 hover:border-white/30'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded-lg ${
                          selectedTemplateId === template.id
                            ? 'bg-blue-500/30 text-blue-400'
                            : 'bg-white/10 text-gray-400'
                        }`}>
                          {TEMPLATE_ICONS[template.id] || <ClipboardList className="w-5 h-5" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <p className="text-white font-medium">{template.name}</p>
                            <span className="text-xs text-gray-400">
                              {template.tasks.length} tasks • {template.estimatedDays} days
                            </span>
                          </div>
                          <p className="text-sm text-gray-400 mt-1">{template.description}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Users className="w-4 h-4 inline mr-1" />
                    Assign To
                  </label>
                  <select
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="" className="bg-gray-800">Auto (current user)</option>
                    {teamMembers.map((member) => (
                      <option key={member.id} value={member.id} className="bg-gray-800">
                        {member.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Task Preview Toggle */}
              {selectedTemplate && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowPreview(!showPreview)}
                    className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    <Clock className="w-4 h-4" />
                    {showPreview ? 'Hide Task Preview' : 'Show Task Preview'}
                    {showPreview ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showPreview && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 space-y-2 max-h-64 overflow-y-auto"
                    >
                      {taskPreview.map((task, index) => (
                        <div
                          key={task.id}
                          className="p-3 bg-white/5 rounded-lg border border-white/10"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-6 h-6 flex items-center justify-center bg-blue-500/20 text-blue-400 text-xs font-medium rounded">
                                {index + 1}
                              </span>
                              <span className="text-white text-sm font-medium">{task.name}</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className={`px-2 py-0.5 rounded-full ${
                                task.priority === 'high' ? 'bg-red-500/20 text-red-400' :
                                task.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-gray-500/20 text-gray-400'
                              }`}>
                                {task.priority}
                              </span>
                              <span className="text-gray-400">
                                Due: {task.dueDate.toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </motion.div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-3 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedTemplateId}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <ClipboardList className="w-4 h-4" />
                      Create {selectedTemplate?.tasks.length || 0} Tasks
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default OnboardingTasksModal;
