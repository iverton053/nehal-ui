/**
 * ScheduleToSocialModal
 *
 * Modal component for scheduling approved content to social media platforms.
 * Allows users to select platforms, set schedule time, and preview content.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Calendar,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Share2,
  Hash,
  Image as ImageIcon,
  Globe
} from 'lucide-react';
import { useApprovalToSocial } from '../../hooks/useApprovalToSocial';
import { ContentItem } from '../../types/contentApproval';
import { SocialPlatform } from '../../types/socialMedia';

interface ScheduleToSocialModalProps {
  isOpen: boolean;
  onClose: () => void;
  contentItem: ContentItem | null;
  onSuccess?: (postIds: string[]) => void;
}

// Platform configuration with icons and colors
const PLATFORM_CONFIG: Record<SocialPlatform, { name: string; icon: string; color: string }> = {
  facebook: { name: 'Facebook', icon: '📘', color: 'bg-blue-600' },
  instagram: { name: 'Instagram', icon: '📷', color: 'bg-gradient-to-br from-purple-500 to-pink-500' },
  twitter: { name: 'Twitter', icon: '🐦', color: 'bg-blue-400' },
  linkedin: { name: 'LinkedIn', icon: '💼', color: 'bg-blue-700' },
  youtube: { name: 'YouTube', icon: '📹', color: 'bg-red-600' },
  threads: { name: 'Threads', icon: '🧵', color: 'bg-gray-800' },
  pinterest: { name: 'Pinterest', icon: '📌', color: 'bg-red-500' },
  reddit: { name: 'Reddit', icon: '🔶', color: 'bg-orange-500' },
};

// Timezone options
const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST)' },
];

const ScheduleToSocialModal: React.FC<ScheduleToSocialModalProps> = ({
  isOpen,
  onClose,
  contentItem,
  onSuccess,
}) => {
  const {
    scheduleToSocial,
    canScheduleToSocial,
    getEligiblePlatforms,
    getPostPreview,
    selectedClientName,
  } = useApprovalToSocial();

  // Form state
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([]);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [timezone, setTimezone] = useState('UTC');
  const [publishNow, setPublishNow] = useState(false);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Get eligible platforms for this content
  const eligiblePlatforms = useMemo(() => {
    if (!contentItem) return [];
    return getEligiblePlatforms(contentItem);
  }, [contentItem, getEligiblePlatforms]);

  // Get content preview
  const preview = useMemo(() => {
    if (!contentItem) return null;
    return getPostPreview(contentItem);
  }, [contentItem, getPostPreview]);

  // Check if content can be scheduled
  const canSchedule = useMemo(() => {
    if (!contentItem) return { allowed: false, reason: 'No content selected' };
    return canScheduleToSocial(contentItem);
  }, [contentItem, canScheduleToSocial]);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && contentItem) {
      setSelectedPlatforms([]);
      setScheduleDate('');
      setScheduleTime('');
      setTimezone('UTC');
      setPublishNow(false);
      setError(null);
      setSuccess(false);

      // Auto-select the content's platform if eligible
      if (contentItem.platform) {
        const mappedPlatform = contentItem.platform as SocialPlatform;
        if (eligiblePlatforms.includes(mappedPlatform)) {
          setSelectedPlatforms([mappedPlatform]);
        }
      }
    }
  }, [isOpen, contentItem, eligiblePlatforms]);

  const togglePlatform = (platform: SocialPlatform) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    if (!contentItem) {
      setError('No content selected');
      setIsSubmitting(false);
      return;
    }

    if (selectedPlatforms.length === 0) {
      setError('Please select at least one platform');
      setIsSubmitting(false);
      return;
    }

    if (!publishNow && (!scheduleDate || !scheduleTime)) {
      setError('Please set a schedule date and time');
      setIsSubmitting(false);
      return;
    }

    try {
      // Build scheduled time
      let scheduledAt: string | undefined;
      if (!publishNow) {
        const dateTime = new Date(`${scheduleDate}T${scheduleTime}`);
        scheduledAt = dateTime.toISOString();
      }

      const result = await scheduleToSocial({
        contentItem,
        platforms: selectedPlatforms,
        scheduledAt,
        timezone,
        tags: contentItem.tags,
      });

      if (result.success) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess?.(result.postIds || []);
          onClose();
        }, 1500);
      } else {
        setError(result.error || 'Failed to schedule content');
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
                <Share2 className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Schedule to Social Media</h2>
                <p className="text-sm text-gray-400">
                  {selectedClientName ? `Client: ${selectedClientName}` : 'Schedule approved content'}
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
          {!canSchedule.allowed ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-yellow-500/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-8 h-8 text-yellow-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Cannot Schedule</h3>
              <p className="text-gray-400">{canSchedule.reason}</p>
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
              <h3 className="text-xl font-semibold text-white mb-2">Scheduled!</h3>
              <p className="text-gray-400">
                Content has been scheduled to {selectedPlatforms.length} platform{selectedPlatforms.length > 1 ? 's' : ''}.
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

              {/* Content Preview */}
              {preview && (
                <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Content Preview</h4>
                  <p className="text-white text-sm line-clamp-3 mb-2">{preview.content}</p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {preview.hashtags.length > 0 && (
                      <span className="flex items-center gap-1 text-blue-400">
                        <Hash className="w-3 h-3" />
                        {preview.hashtags.length} hashtags
                      </span>
                    )}
                    {preview.mediaUrls.length > 0 && (
                      <span className="flex items-center gap-1 text-purple-400">
                        <ImageIcon className="w-3 h-3" />
                        {preview.mediaUrls.length} media
                      </span>
                    )}
                    <span className="text-gray-500">
                      {preview.characterCount} characters
                    </span>
                  </div>
                </div>
              )}

              {/* Platform Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Select Platforms <span className="text-red-400">*</span>
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {eligiblePlatforms.map(platform => {
                    const config = PLATFORM_CONFIG[platform];
                    const isSelected = selectedPlatforms.includes(platform);
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => togglePlatform(platform)}
                        className={`p-3 rounded-lg border-2 transition-all ${
                          isSelected
                            ? 'border-blue-500 bg-blue-500/20'
                            : 'border-white/10 bg-white/5 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{config.icon}</span>
                          <span className="text-white text-sm font-medium">{config.name}</span>
                        </div>
                        {isSelected && (
                          <CheckCircle className="w-4 h-4 text-blue-400 mt-2" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {eligiblePlatforms.length === 0 && (
                  <p className="text-gray-500 text-sm mt-2">
                    No eligible platforms for this content type
                  </p>
                )}
              </div>

              {/* Publish Now Toggle */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setPublishNow(!publishNow)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    publishNow ? 'bg-blue-500' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                      publishNow ? 'left-7' : 'left-1'
                    }`}
                  />
                </button>
                <span className="text-white text-sm">Publish immediately</span>
              </div>

              {/* Schedule Date/Time */}
              {!publishNow && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Calendar className="w-4 h-4 inline mr-1" />
                      Date <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="date"
                      value={scheduleDate}
                      onChange={(e) => setScheduleDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      <Clock className="w-4 h-4 inline mr-1" />
                      Time <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="time"
                      value={scheduleTime}
                      onChange={(e) => setScheduleTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* Timezone */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Globe className="w-4 h-4 inline mr-1" />
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {TIMEZONES.map(tz => (
                    <option key={tz.value} value={tz.value} className="bg-gray-800">
                      {tz.label}
                    </option>
                  ))}
                </select>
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
                  disabled={isSubmitting || selectedPlatforms.length === 0}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Scheduling...
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      {publishNow ? 'Publish Now' : 'Schedule Post'}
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

export default ScheduleToSocialModal;
