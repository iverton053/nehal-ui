/**
 * SendForApprovalModal
 *
 * Modal component for sending AI-generated content to the Content Approval system.
 * Allows users to configure title, assignees, due date, priority, and tags.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Send,
  Users,
  Calendar,
  Tag,
  AlertCircle,
  CheckCircle,
  Loader2,
  FileCheck,
  ChevronDown,
  Plus
} from 'lucide-react';
import { useContentToApproval, GeneratorType } from '../../../hooks/useContentToApproval';
import { useTeamManagementStore } from '../../../stores/teamManagementStore';
import { Priority } from '../../../types/contentApproval';

interface SendForApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  generatorType: GeneratorType;
  generatedData: any;
  defaultTitle?: string;
  defaultPlatform?: string;
  onSuccess?: (contentId: string) => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'bg-gray-500' },
  { value: 'medium', label: 'Medium', color: 'bg-blue-500' },
  { value: 'high', label: 'High', color: 'bg-orange-500' },
  { value: 'urgent', label: 'Urgent', color: 'bg-red-500' },
];

const SendForApprovalModal: React.FC<SendForApprovalModalProps> = ({
  isOpen,
  onClose,
  generatorType,
  generatedData,
  defaultTitle = '',
  defaultPlatform,
  onSuccess,
}) => {
  const { sendForApproval, canSendForApproval, selectedClientName } = useContentToApproval();
  const teams = useTeamManagementStore(state => state.teams);

  // Flatten team members from all teams
  const teamMembers = teams.flatMap(team =>
    team.members.map(member => ({
      id: member.user_id,
      name: member.user_id.split('.').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' '),
      role: member.role,
    }))
  );

  // Form state
  const [title, setTitle] = useState(defaultTitle);
  const [platform, setPlatform] = useState(defaultPlatform || '');
  const [selectedAssignees, setSelectedAssignees] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [tags, setTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState('');
  const [description, setDescription] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setTitle(defaultTitle);
      setPlatform(defaultPlatform || '');
      setSelectedAssignees([]);
      setDueDate('');
      setPriority('medium');
      setTags([]);
      setNewTag('');
      setDescription('');
      setError(null);
      setSuccess(false);
    }
  }, [isOpen, defaultTitle, defaultPlatform]);

  // Get available platforms based on generator type
  const getAvailablePlatforms = () => {
    switch (generatorType) {
      case 'ad-copy':
        if (generatedData?.platforms) {
          return Object.keys(generatedData.platforms);
        }
        return ['google', 'facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'pinterest', 'snapchat'];
      case 'blog':
        return ['website'];
      case 'script':
        return ['youtube', 'instagram'];
      case 'landing-page':
        return ['website'];
      case 'repurposed':
        return ['facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'email', 'website'];
      default:
        return ['other'];
    }
  };

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const toggleAssignee = (memberId: string) => {
    setSelectedAssignees(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    // Validate
    const { allowed, reason } = canSendForApproval();
    if (!allowed) {
      setError(reason || 'Cannot send for approval');
      setIsSubmitting(false);
      return;
    }

    if (!title.trim()) {
      setError('Please enter a title for the content');
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await sendForApproval({
        generatorType,
        generatedData,
        title: title.trim(),
        platform: platform || undefined,
        assignees: selectedAssignees,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        priority,
        tags,
        description: description.trim() || undefined,
      });

      if (result.success && result.contentId) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.(result.contentId!);
          onClose();
        }, 1500);
      } else {
        setError(result.error || 'Failed to send content for approval');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const availablePlatforms = getAvailablePlatforms();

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
          className="bg-gray-900 rounded-2xl w-full max-w-lg shadow-2xl border border-white/10 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <FileCheck className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Send for Approval</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Configure approval settings'}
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

          {/* Success State */}
          {success ? (
            <div className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 mx-auto mb-4 bg-green-500/20 rounded-full flex items-center justify-center"
              >
                <CheckCircle className="w-8 h-8 text-green-400" />
              </motion.div>
              <h3 className="text-xl font-semibold text-white mb-2">Content Sent!</h3>
              <p className="text-gray-400">Your content has been sent to the approval queue.</p>
            </div>
          ) : (
            /* Form */
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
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

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Content Title <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a descriptive title"
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  autoFocus
                />
              </div>

              {/* Platform Selection */}
              {availablePlatforms.length > 1 && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Platform
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="" className="bg-gray-800">All Platforms</option>
                    {availablePlatforms.map(p => (
                      <option key={p} value={p} className="bg-gray-800 capitalize">
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Priority & Due Date Row */}
              <div className="grid grid-cols-2 gap-4">
                {/* Priority */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    {PRIORITY_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value} className="bg-gray-800">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Due Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    <Calendar className="w-4 h-4 inline mr-1" />
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Assignees */}
              <div className="relative">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Users className="w-4 h-4 inline mr-1" />
                  Assign to Team Members
                </label>
                <div
                  onClick={() => setShowAssigneeDropdown(!showAssigneeDropdown)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white cursor-pointer flex items-center justify-between"
                >
                  <span className={selectedAssignees.length > 0 ? 'text-white' : 'text-gray-500'}>
                    {selectedAssignees.length > 0
                      ? `${selectedAssignees.length} member${selectedAssignees.length > 1 ? 's' : ''} selected`
                      : 'Select assignees (optional)'}
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${showAssigneeDropdown ? 'rotate-180' : ''}`} />
                </div>

                {/* Dropdown */}
                <AnimatePresence>
                  {showAssigneeDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="absolute z-10 mt-2 w-full bg-gray-800 border border-white/10 rounded-lg shadow-xl max-h-48 overflow-y-auto"
                    >
                      {teamMembers.length > 0 ? (
                        teamMembers.map(member => (
                          <div
                            key={member.id}
                            onClick={() => toggleAssignee(member.id)}
                            className={`px-4 py-2 cursor-pointer flex items-center gap-3 hover:bg-white/5 ${
                              selectedAssignees.includes(member.id) ? 'bg-purple-500/20' : ''
                            }`}
                          >
                            <div className={`w-5 h-5 border rounded flex items-center justify-center ${
                              selectedAssignees.includes(member.id)
                                ? 'bg-purple-500 border-purple-500'
                                : 'border-gray-500'
                            }`}>
                              {selectedAssignees.includes(member.id) && (
                                <CheckCircle className="w-3 h-3 text-white" />
                              )}
                            </div>
                            <div>
                              <div className="text-white text-sm">{member.name}</div>
                              <div className="text-gray-500 text-xs">{member.role}</div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-gray-400 text-sm text-center">
                          No team members found
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Tags */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Tag className="w-4 h-4 inline mr-1" />
                  Tags
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map(tag => (
                    <span
                      key={tag}
                      className="px-2 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm flex items-center gap-1"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-white"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                    placeholder="Add a tag"
                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Add any notes or context for reviewers..."
                  rows={2}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
              </div>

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
                  disabled={isSubmitting || !title.trim()}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send for Approval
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

export default SendForApprovalModal;
