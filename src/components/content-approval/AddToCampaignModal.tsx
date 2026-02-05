/**
 * AddToCampaignModal
 *
 * Modal component for adding approved content to email marketing campaigns.
 * Allows users to select existing campaigns or create new ones.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Plus,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  ChevronDown,
  Eye
} from 'lucide-react';
import { useApprovalToEmail } from '../../hooks/useApprovalToEmail';
import { ContentItem } from '../../types/contentApproval';
import { CampaignType } from '../../types/emailMarketing';

interface AddToCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentItem: ContentItem | null;
  onSuccess?: (campaignId: string) => void;
}

const CAMPAIGN_TYPES: { value: CampaignType; label: string; description: string }[] = [
  { value: 'newsletter', label: 'Newsletter', description: 'Regular updates and content' },
  { value: 'promotional', label: 'Promotional', description: 'Sales and offers' },
  { value: 'welcome', label: 'Welcome', description: 'New subscriber welcome series' },
  { value: 're_engagement', label: 'Re-engagement', description: 'Win back inactive users' },
];

const AddToCampaignModal: React.FC<AddToCampaignModalProps> = ({
  isOpen,
  onClose,
  contentItem,
  onSuccess,
}) => {
  const {
    addToCampaign,
    canAddToEmail,
    getAvailableCampaigns,
    getSuggestedCampaignType,
    getEmailPreview,
    selectedClientName,
  } = useApprovalToEmail();

  // Form state
  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [insertAs, setInsertAs] = useState<'body' | 'section'>('body');
  const [newCampaignName, setNewCampaignName] = useState('');
  const [campaignType, setCampaignType] = useState<CampaignType>('newsletter');
  const [showPreview, setShowPreview] = useState(false);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Get available campaigns
  const availableCampaigns = useMemo(() => {
    return getAvailableCampaigns();
  }, [getAvailableCampaigns]);

  // Check eligibility
  const canAdd = useMemo(() => {
    if (!contentItem) return { allowed: false, reason: 'No content selected' };
    return canAddToEmail(contentItem);
  }, [contentItem, canAddToEmail]);

  // Get email preview
  const emailPreview = useMemo(() => {
    if (!contentItem) return '';
    return getEmailPreview(contentItem, insertAs);
  }, [contentItem, insertAs, getEmailPreview]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && contentItem) {
      setMode(availableCampaigns.length > 0 ? 'existing' : 'new');
      setSelectedCampaignId('');
      setInsertAs('body');
      setNewCampaignName(`${contentItem.title} Campaign`);
      setCampaignType(getSuggestedCampaignType(contentItem));
      setShowPreview(false);
      setError(null);
      setSuccess(false);
    }
  }, [isOpen, contentItem, availableCampaigns.length, getSuggestedCampaignType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (!contentItem) {
      setError('No content selected');
      setIsSubmitting(false);
      return;
    }

    if (mode === 'existing' && !selectedCampaignId) {
      setError('Please select a campaign');
      setIsSubmitting(false);
      return;
    }

    if (mode === 'new' && !newCampaignName.trim()) {
      setError('Please enter a campaign name');
      setIsSubmitting(false);
      return;
    }

    try {
      const result = await addToCampaign({
        contentItem,
        campaignId: mode === 'existing' ? selectedCampaignId : undefined,
        insertAs,
        newCampaignName: mode === 'new' ? newCampaignName.trim() : undefined,
        campaignType: mode === 'new' ? campaignType : undefined,
      });

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.(result.campaignId || '');
          onClose();
        }, 1500);
      } else {
        setError(result.error || 'Failed to add content to campaign');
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
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Mail className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Add to Email Campaign</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Add content to campaign'}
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
          {!canAdd.allowed ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Cannot Add to Campaign</h3>
              <p className="text-gray-400">{canAdd.reason}</p>
            </div>
          ) : success ? (
            <div className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 mx-auto mb-4 bg-green-500/20 rounded-full flex items-center justify-center"
              >
                <CheckCircle className="w-8 h-8 text-green-400" />
              </motion.div>
              <h3 className="text-xl font-semibold text-white mb-2">Added to Campaign!</h3>
              <p className="text-gray-400">
                Content has been added to the email campaign.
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

              {/* Mode Selection */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setMode('existing')}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                    mode === 'existing'
                      ? 'border-green-500 bg-green-500/20'
                      : 'border-white/10 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <FileText className="w-6 h-6 mx-auto mb-2 text-green-400" />
                  <div className="text-white font-medium text-sm">Existing Campaign</div>
                  <div className="text-gray-400 text-xs mt-1">Add to a draft campaign</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('new')}
                  className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                    mode === 'new'
                      ? 'border-green-500 bg-green-500/20'
                      : 'border-white/10 bg-white/5 hover:border-white/30'
                  }`}
                >
                  <Plus className="w-6 h-6 mx-auto mb-2 text-green-400" />
                  <div className="text-white font-medium text-sm">New Campaign</div>
                  <div className="text-gray-400 text-xs mt-1">Create a new campaign</div>
                </button>
              </div>

              {/* Existing Campaign Selection */}
              {mode === 'existing' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Select Campaign <span className="text-red-400">*</span>
                  </label>
                  {availableCampaigns.length > 0 ? (
                    <select
                      value={selectedCampaignId}
                      onChange={(e) => setSelectedCampaignId(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      <option value="" className="bg-gray-800">Select a campaign...</option>
                      {availableCampaigns.map(campaign => (
                        <option key={campaign.id} value={campaign.id} className="bg-gray-800">
                          {campaign.name} ({campaign.status})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-yellow-400 text-sm">
                      No draft campaigns available. Create a new campaign instead.
                    </div>
                  )}
                </div>
              )}

              {/* New Campaign Form */}
              {mode === 'new' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Campaign Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={newCampaignName}
                      onChange={(e) => setNewCampaignName(e.target.value)}
                      placeholder="Enter campaign name"
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Campaign Type
                    </label>
                    <select
                      value={campaignType}
                      onChange={(e) => setCampaignType(e.target.value as CampaignType)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      {CAMPAIGN_TYPES.map(type => (
                        <option key={type.value} value={type.value} className="bg-gray-800">
                          {type.label} - {type.description}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Insert As Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Insert Content As
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setInsertAs('body')}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      insertAs === 'body'
                        ? 'border-green-500 bg-green-500/20'
                        : 'border-white/10 bg-white/5 hover:border-white/30'
                    }`}
                  >
                    <div className="text-white font-medium text-sm">Full Email Body</div>
                    <div className="text-gray-400 text-xs mt-1">Replace entire content</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInsertAs('section')}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      insertAs === 'section'
                        ? 'border-green-500 bg-green-500/20'
                        : 'border-white/10 bg-white/5 hover:border-white/30'
                    }`}
                  >
                    <div className="text-white font-medium text-sm">Section Block</div>
                    <div className="text-gray-400 text-xs mt-1">Add as a section</div>
                  </button>
                </div>
              </div>

              {/* Preview Toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  {showPreview ? 'Hide Preview' : 'Show Email Preview'}
                  <ChevronDown className={`w-4 h-4 transition-transform ${showPreview ? 'rotate-180' : ''}`} />
                </button>

                {showPreview && (
                  <div className="mt-3 p-4 bg-white rounded-lg max-h-64 overflow-y-auto">
                    <div dangerouslySetInnerHTML={{ __html: emailPreview }} />
                  </div>
                )}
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
                  disabled={isSubmitting || (mode === 'existing' && !selectedCampaignId) || (mode === 'new' && !newCampaignName.trim())}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      {mode === 'new' ? 'Create Campaign' : 'Add to Campaign'}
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

export default AddToCampaignModal;
