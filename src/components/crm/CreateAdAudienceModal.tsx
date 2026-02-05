/**
 * CreateAdAudienceModal
 *
 * Modal component for creating ad campaign audience segments from CRM contacts.
 * Creates internal audience segments that can be used for campaign targeting reference.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Users,
  CheckCircle,
  AlertCircle,
  Loader2,
  Target,
  Filter,
  ChevronDown,
  ChevronUp,
  Mail,
} from 'lucide-react';
import { useCrmToAudience, CrmSegmentFilters } from '../../hooks/useCrmToAudience';
import { Contact } from '../../types/crm';

interface CreateAdAudienceModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: Contact[];
  initialFilters?: CrmSegmentFilters;
  onSuccess?: (audienceId: string, audienceName: string) => void;
}

const LIFECYCLE_STAGES = [
  { value: 'prospect', label: 'Prospect' },
  { value: 'active', label: 'Active' },
  { value: 'customer', label: 'Customer' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'churned', label: 'Churned' },
];

const SOURCES = [
  { value: 'website', label: 'Website' },
  { value: 'referral', label: 'Referral' },
  { value: 'cold_outreach', label: 'Cold Outreach' },
  { value: 'social_media', label: 'Social Media' },
  { value: 'advertising', label: 'Advertising' },
  { value: 'event', label: 'Event' },
  { value: 'other', label: 'Other' },
];

const CreateAdAudienceModal: React.FC<CreateAdAudienceModalProps> = ({
  isOpen,
  onClose,
  contacts,
  initialFilters,
  onSuccess,
}) => {
  const {
    canCreateAudience,
    previewAudience,
    createAudienceFromSegment,
    loading,
    selectedClientName,
  } = useCrmToAudience();

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [filters, setFilters] = useState<CrmSegmentFilters>({
    lifecycleStages: [],
    tags: [],
    sources: [],
    leadScoreMin: 0,
    leadScoreMax: 100,
    hasEmail: true,
  });
  const [showFilters, setShowFilters] = useState(true);

  // UI state
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [createdAudience, setCreatedAudience] = useState<{ id: string; name: string; count: number; emailCount: number } | null>(null);

  // Initialize with provided filters
  useEffect(() => {
    if (isOpen) {
      if (initialFilters) {
        setFilters({ ...filters, ...initialFilters });
      }
      setName('');
      setDescription('');
      setError(null);
      setSuccess(false);
      setCreatedAudience(null);
    }
  }, [isOpen, initialFilters]);

  // Get unique tags from contacts
  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    contacts.forEach((c) => c.tags?.forEach((t) => tags.add(t)));
    return Array.from(tags).sort();
  }, [contacts]);

  // Preview count
  const preview = useMemo(() => {
    return previewAudience(contacts, filters);
  }, [contacts, filters, previewAudience]);

  // Check eligibility
  const eligibility = useMemo(() => {
    const filtered = contacts.filter((c) => {
      if (filters.hasEmail && !c.email) return false;
      if (filters.lifecycleStages?.length && !filters.lifecycleStages.includes(c.status)) return false;
      if (filters.sources?.length && !filters.sources.includes(c.source)) return false;
      if (filters.leadScoreMin !== undefined && (c.lead_score || 0) < filters.leadScoreMin) return false;
      if (filters.leadScoreMax !== undefined && (c.lead_score || 0) > filters.leadScoreMax) return false;
      return true;
    });
    return canCreateAudience(filtered);
  }, [contacts, filters, canCreateAudience]);

  // Toggle array filter value
  const toggleFilterValue = (
    key: 'lifecycleStages' | 'tags' | 'sources',
    value: string
  ) => {
    setFilters((prev) => {
      const current = prev[key] || [];
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      return { ...prev, [key]: updated };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter an audience name');
      return;
    }

    const result = await createAudienceFromSegment({
      name: name.trim(),
      description: description.trim(),
      contacts,
      filters,
    });

    if (result.success) {
      setSuccess(true);
      setCreatedAudience({
        id: result.audienceId || '',
        name: result.audienceName || name,
        count: result.contactCount || 0,
        emailCount: result.emailCount || 0,
      });
      setTimeout(() => {
        onSuccess?.(result.audienceId || '', result.audienceName || name);
        onClose();
      }, 1500);
    } else {
      setError(result.error || 'Failed to create audience');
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
          className="bg-gray-900 rounded-2xl w-full max-w-2xl shadow-2xl border border-white/10 overflow-hidden max-h-[90vh] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Target className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Create Ad Audience</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Build audience segment from CRM contacts'}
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
          <div className="flex-1 overflow-y-auto">
            {success ? (
              <div className="p-8 text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="w-16 h-16 mx-auto mb-4 bg-purple-500/20 rounded-full flex items-center justify-center"
                >
                  <CheckCircle className="w-8 h-8 text-purple-400" />
                </motion.div>
                <h3 className="text-xl font-semibold text-white mb-2">Audience Created!</h3>
                <p className="text-gray-400">
                  "{createdAudience?.name}" with {createdAudience?.count?.toLocaleString()} contacts is now available.
                </p>
                {createdAudience?.emailCount && createdAudience.emailCount > 0 && (
                  <p className="text-gray-500 text-sm mt-1">
                    {createdAudience.emailCount.toLocaleString()} contacts have email addresses.
                  </p>
                )}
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

                {/* Audience Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Audience Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., High-Value Prospects Q1"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                {/* Audience Size Preview */}
                <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-5 h-5 text-purple-400" />
                      <span className="text-white font-medium">Audience Size</span>
                    </div>
                    <div className="text-right">
                      <span className="text-2xl font-bold text-purple-400">
                        {preview.total.toLocaleString()}
                      </span>
                      <span className="text-gray-400 ml-1">contacts</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-400">
                    <Mail className="w-4 h-4" />
                    <span>{preview.withEmail.toLocaleString()} with email addresses</span>
                  </div>
                  {preview.total < 100 && (
                    <p className="text-yellow-400 text-sm mt-2">
                      Small audience size. For best ad targeting results, aim for 1,000+ contacts.
                    </p>
                  )}
                </div>

                {/* Filters Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    <Filter className="w-4 h-4" />
                    {showFilters ? 'Hide Filters' : 'Show Filters'}
                    {showFilters ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>

                  {showFilters && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-4 space-y-4"
                    >
                      {/* Lifecycle Stages */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">
                          Lifecycle Stages
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {LIFECYCLE_STAGES.map((stage) => (
                            <button
                              key={stage.value}
                              type="button"
                              onClick={() => toggleFilterValue('lifecycleStages', stage.value)}
                              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                filters.lifecycleStages?.includes(stage.value)
                                  ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50'
                                  : 'bg-white/5 text-gray-400 border border-white/10 hover:border-white/30'
                              }`}
                            >
                              {stage.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Lead Score Range */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">
                          Lead Score Range: {filters.leadScoreMin} - {filters.leadScoreMax}
                        </label>
                        <div className="flex items-center gap-4">
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={filters.leadScoreMin}
                            onChange={(e) =>
                              setFilters((prev) => ({
                                ...prev,
                                leadScoreMin: parseInt(e.target.value),
                              }))
                            }
                            className="flex-1"
                          />
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={filters.leadScoreMax}
                            onChange={(e) =>
                              setFilters((prev) => ({
                                ...prev,
                                leadScoreMax: parseInt(e.target.value),
                              }))
                            }
                            className="flex-1"
                          />
                        </div>
                      </div>

                      {/* Sources */}
                      <div>
                        <label className="block text-sm text-gray-400 mb-2">
                          Contact Sources
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {SOURCES.map((source) => (
                            <button
                              key={source.value}
                              type="button"
                              onClick={() => toggleFilterValue('sources', source.value)}
                              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                filters.sources?.includes(source.value)
                                  ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50'
                                  : 'bg-white/5 text-gray-400 border border-white/10 hover:border-white/30'
                              }`}
                            >
                              {source.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Tags */}
                      {availableTags.length > 0 && (
                        <div>
                          <label className="block text-sm text-gray-400 mb-2">
                            Tags
                          </label>
                          <div className="flex flex-wrap gap-2">
                            {availableTags.slice(0, 10).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => toggleFilterValue('tags', tag)}
                                className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                                  filters.tags?.includes(tag)
                                    ? 'bg-purple-500/30 text-purple-300 border border-purple-500/50'
                                    : 'bg-white/5 text-gray-400 border border-white/10 hover:border-white/30'
                                }`}
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Has Email */}
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={filters.hasEmail}
                          onChange={(e) =>
                            setFilters((prev) => ({ ...prev, hasEmail: e.target.checked }))
                          }
                          className="rounded border-white/20 bg-white/5 text-purple-500 focus:ring-purple-500"
                        />
                        <span className="text-sm text-gray-400">
                          Only contacts with email addresses
                        </span>
                      </label>
                    </motion.div>
                  )}
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description (Optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    placeholder="Add notes about this audience..."
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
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
                    disabled={loading || preview.total === 0}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Target className="w-4 h-4" />
                        Create Audience
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default CreateAdAudienceModal;
