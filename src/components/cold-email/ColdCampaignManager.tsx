// ============================================
// COLD CAMPAIGN MANAGER COMPONENT
// Create, manage, and monitor cold email campaigns
// ============================================

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Plus,
  Play,
  Pause,
  Trash2,
  Edit,
  Eye,
  Users,
  Clock,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
  Upload,
  X,
  ChevronDown,
  ChevronUp,
  Send,
  RefreshCw,
  Search,
  Filter,
  Settings,
  Activity
} from 'lucide-react';
import { useColdEmailStore } from '../../stores/coldEmailStore';
import { ColdEmailCampaign, CreateColdCampaignForm, ColdEmailRecipient } from '../../types/coldEmail';

// ============================================
// CREATE CAMPAIGN MODAL
// ============================================

interface CreateCampaignModalProps {
  onClose: () => void;
  onSubmit: (data: CreateColdCampaignForm) => Promise<void>;
  inboxes: Array<{ id: string; email: string }>;
}

const CreateCampaignModal: React.FC<CreateCampaignModalProps> = ({ onClose, onSubmit, inboxes }) => {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState<CreateColdCampaignForm>({
    name: '',
    subject: '',
    htmlContent: '',
    fromName: '',
    inboxIds: [],
    rotationStrategy: 'round_robin',
    delayBetweenEmails: { minSeconds: 120, maxSeconds: 240 },
    recipients: [],
    safetyConfig: {
      maxBounceRate: 5,
      autoPauseOnBounceRate: true,
      autoPauseOnComplaint: true,
      stopWordsReply: ['stop', 'unsubscribe', 'remove', 'opt out', 'optout'],
      autoPauseOnStopWord: true
    }
  });

  const [recipientText, setRecipientText] = useState('');

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSafetyChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      safetyConfig: { ...prev.safetyConfig, [field]: value }
    }));
  };

  const parseRecipients = (text: string): ColdEmailRecipient[] => {
    const lines = text.trim().split('\n').filter(Boolean);
    return lines.map(line => {
      const parts = line.split(',').map(p => p.trim());
      return {
        email: parts[0],
        firstName: parts[1] || undefined,
        lastName: parts[2] || undefined,
        company: parts[3] || undefined,
        status: 'pending' as const
      };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setRecipientText(text);
      const recipients = parseRecipients(text);
      setFormData(prev => ({ ...prev, recipients }));
    };
    reader.readAsText(file);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const recipients = parseRecipients(recipientText);
    const finalData = { ...formData, recipients };
    await onSubmit(finalData);
    setIsSubmitting(false);
    onClose();
  };

  const isStepValid = () => {
    switch (step) {
      case 1:
        return formData.name && formData.subject && formData.htmlContent && formData.fromName;
      case 2:
        return formData.inboxIds.length > 0;
      case 3:
        return recipientText.trim().length > 0;
      default:
        return true;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-800 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-hidden border border-gray-700"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div>
            <h3 className="text-lg font-semibold text-white">Create Cold Email Campaign</h3>
            <p className="text-sm text-gray-400">Step {step} of 4</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="flex gap-1 px-4 pt-4">
          {[1, 2, 3, 4].map(s => (
            <div
              key={s}
              className={`flex-1 h-1 rounded ${s <= step ? 'bg-purple-500' : 'bg-gray-700'}`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          <AnimatePresence mode="wait">
            {/* Step 1: Campaign Details */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h4 className="text-white font-medium">Campaign Details</h4>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Campaign Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="e.g., Q1 Outreach Campaign"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">From Name</label>
                  <input
                    type="text"
                    value={formData.fromName}
                    onChange={(e) => handleInputChange('fromName', e.target.value)}
                    placeholder="e.g., John Smith"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Subject Line</label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => handleInputChange('subject', e.target.value)}
                    placeholder="Use {{firstName}} for personalization"
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-1">Variables: {`{{firstName}}, {{lastName}}, {{company}}`}</p>
                </div>

                <div>
                  <label className="block text-sm text-gray-400 mb-1">Email Content (HTML)</label>
                  <textarea
                    value={formData.htmlContent}
                    onChange={(e) => handleInputChange('htmlContent', e.target.value)}
                    placeholder="<p>Hi {{firstName}},</p><p>Your message here...</p>"
                    rows={8}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none font-mono text-sm"
                  />
                </div>
              </motion.div>
            )}

            {/* Step 2: Inbox Selection */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h4 className="text-white font-medium">Select Sending Inboxes</h4>
                <p className="text-sm text-gray-400">Choose which inboxes to use for sending. Emails will be distributed across selected inboxes.</p>

                {inboxes.length === 0 ? (
                  <div className="text-center py-8 bg-gray-700/30 rounded-lg">
                    <AlertTriangle className="w-10 h-10 text-yellow-400 mx-auto mb-2" />
                    <p className="text-gray-400">No inboxes connected</p>
                    <p className="text-sm text-gray-500">Connect an inbox first to create campaigns</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {inboxes.map(inbox => (
                      <label
                        key={inbox.id}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                          formData.inboxIds.includes(inbox.id)
                            ? 'bg-purple-500/20 border border-purple-500/50'
                            : 'bg-gray-700/30 border border-gray-600/50 hover:border-gray-500'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={formData.inboxIds.includes(inbox.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              handleInputChange('inboxIds', [...formData.inboxIds, inbox.id]);
                            } else {
                              handleInputChange('inboxIds', formData.inboxIds.filter(id => id !== inbox.id));
                            }
                          }}
                          className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500"
                        />
                        <span className="text-white">{inbox.email}</span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-gray-700">
                  <label className="block text-sm text-gray-400 mb-2">Rotation Strategy</label>
                  <select
                    value={formData.rotationStrategy}
                    onChange={(e) => handleInputChange('rotationStrategy', e.target.value)}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                  >
                    <option value="round_robin">Round Robin</option>
                    <option value="random">Random</option>
                    <option value="capacity_based">Capacity Based</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Min Delay (seconds)</label>
                    <input
                      type="number"
                      value={formData.delayBetweenEmails?.minSeconds}
                      onChange={(e) => handleInputChange('delayBetweenEmails', {
                        ...formData.delayBetweenEmails,
                        minSeconds: parseInt(e.target.value) || 120
                      })}
                      min={60}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Max Delay (seconds)</label>
                    <input
                      type="number"
                      value={formData.delayBetweenEmails?.maxSeconds}
                      onChange={(e) => handleInputChange('delayBetweenEmails', {
                        ...formData.delayBetweenEmails,
                        maxSeconds: parseInt(e.target.value) || 240
                      })}
                      min={60}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Recipients */}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h4 className="text-white font-medium">Add Recipients</h4>
                <p className="text-sm text-gray-400">
                  Enter recipients in CSV format: email,firstName,lastName,company (one per line)
                </p>

                <div className="flex gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".csv,.txt"
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    Upload CSV
                  </button>
                </div>

                <textarea
                  value={recipientText}
                  onChange={(e) => {
                    setRecipientText(e.target.value);
                    const recipients = parseRecipients(e.target.value);
                    setFormData(prev => ({ ...prev, recipients }));
                  }}
                  placeholder="john@example.com,John,Doe,Acme Inc&#10;jane@example.com,Jane,Smith,Tech Corp"
                  rows={10}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none font-mono text-sm"
                />

                <div className="flex items-center gap-2 text-sm">
                  <Users className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-400">
                    {recipientText.trim().split('\n').filter(Boolean).length} recipients
                  </span>
                </div>
              </motion.div>
            )}

            {/* Step 4: Safety Settings */}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <h4 className="text-white font-medium">Safety Settings</h4>
                <p className="text-sm text-gray-400">Configure auto-pause triggers to protect your sender reputation.</p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Max Bounce Rate (%)</label>
                    <input
                      type="number"
                      value={formData.safetyConfig?.maxBounceRate}
                      onChange={(e) => handleSafetyChange('maxBounceRate', parseInt(e.target.value) || 5)}
                      min={1}
                      max={20}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>

                  <label className="flex items-center gap-3 p-3 bg-gray-700/30 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.safetyConfig?.autoPauseOnBounceRate}
                      onChange={(e) => handleSafetyChange('autoPauseOnBounceRate', e.target.checked)}
                      className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500"
                    />
                    <div>
                      <p className="text-white text-sm">Auto-pause on high bounce rate</p>
                      <p className="text-xs text-gray-400">Pause campaign when bounce rate exceeds limit</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-gray-700/30 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.safetyConfig?.autoPauseOnComplaint}
                      onChange={(e) => handleSafetyChange('autoPauseOnComplaint', e.target.checked)}
                      className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500"
                    />
                    <div>
                      <p className="text-white text-sm">Auto-pause on spam complaint</p>
                      <p className="text-xs text-gray-400">Immediately pause if someone marks as spam</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 bg-gray-700/30 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.safetyConfig?.autoPauseOnStopWord}
                      onChange={(e) => handleSafetyChange('autoPauseOnStopWord', e.target.checked)}
                      className="w-4 h-4 rounded border-gray-500 text-purple-500 focus:ring-purple-500"
                    />
                    <div>
                      <p className="text-white text-sm">Auto-pause on stop word reply</p>
                      <p className="text-xs text-gray-400">Pause if reply contains "stop", "unsubscribe", etc.</p>
                    </div>
                  </label>

                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Stop Words (comma-separated)</label>
                    <input
                      type="text"
                      value={formData.safetyConfig?.stopWordsReply?.join(', ')}
                      onChange={(e) => handleSafetyChange('stopWordsReply', e.target.value.split(',').map(w => w.trim().toLowerCase()))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-700">
          <button
            onClick={() => step > 1 ? setStep(step - 1) : onClose()}
            className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </button>

          {step < 4 ? (
            <button
              onClick={() => setStep(step + 1)}
              disabled={!isStepValid()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Create Campaign
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// ============================================
// CAMPAIGN CARD COMPONENT
// ============================================

interface CampaignCardProps {
  campaign: ColdEmailCampaign;
  onStart: () => void;
  onPause: () => void;
  onDelete: () => void;
  onView: () => void;
  isLoading: boolean;
}

const CampaignCard: React.FC<CampaignCardProps> = ({
  campaign,
  onStart,
  onPause,
  onDelete,
  onView,
  isLoading
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'running': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'paused': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'completed': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'draft': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const progress = campaign.progress;
  const progressPercent = progress.total > 0 ? Math.round((progress.sent / progress.total) * 100) : 0;
  const bounceRate = progress.sent > 0 ? ((progress.bounced / progress.sent) * 100).toFixed(1) : '0';

  return (
    <motion.div
      layout
      className="bg-gray-700/30 rounded-xl p-4 border border-gray-600/50 hover:border-gray-500/50 transition-colors"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="text-white font-medium">{campaign.name}</h4>
          <p className="text-sm text-gray-400 truncate max-w-sm">{campaign.subject}</p>
        </div>
        <span className={`px-2 py-1 rounded text-xs border ${getStatusColor(campaign.status)}`}>
          {campaign.status.charAt(0).toUpperCase() + campaign.status.slice(1)}
        </span>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-1">
          <span className="text-gray-400">Progress</span>
          <span className="text-white">{progressPercent}%</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2">
          <div
            className="bg-purple-500 h-2 rounded-full transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-2 mb-4 text-center text-sm">
        <div className="bg-gray-700/50 rounded-lg p-2">
          <p className="text-white font-medium">{progress.sent}</p>
          <p className="text-xs text-gray-400">Sent</p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-2">
          <p className="text-white font-medium">{progress.delivered}</p>
          <p className="text-xs text-gray-400">Delivered</p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-2">
          <p className="text-red-400 font-medium">{progress.bounced}</p>
          <p className="text-xs text-gray-400">Bounced</p>
        </div>
        <div className="bg-gray-700/50 rounded-lg p-2">
          <p className="text-green-400 font-medium">{progress.replied}</p>
          <p className="text-xs text-gray-400">Replied</p>
        </div>
      </div>

      {/* Bounce Rate Warning */}
      {parseFloat(bounceRate) > 3 && (
        <div className="mb-4 px-3 py-2 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
          <div className="flex items-center gap-2 text-yellow-400 text-sm">
            <AlertTriangle className="w-4 h-4" />
            Bounce rate: {bounceRate}%
          </div>
        </div>
      )}

      {/* Pause Reason */}
      {campaign.pauseReason && (
        <div className="mb-4 px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg">
          <div className="flex items-center gap-2 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4" />
            {campaign.pauseReason}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        {campaign.status === 'draft' || campaign.status === 'paused' ? (
          <button
            onClick={onStart}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-500/20 text-green-400 rounded-lg hover:bg-green-500/30 transition-colors disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            Start
          </button>
        ) : campaign.status === 'running' ? (
          <button
            onClick={onPause}
            disabled={isLoading}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-yellow-500/20 text-yellow-400 rounded-lg hover:bg-yellow-500/30 transition-colors disabled:opacity-50"
          >
            <Pause className="w-4 h-4" />
            Pause
          </button>
        ) : null}

        <button
          onClick={onView}
          className="p-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition-colors"
        >
          <Eye className="w-4 h-4" />
        </button>

        <button
          onClick={onDelete}
          disabled={isLoading || campaign.status === 'running'}
          className="p-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
};

// ============================================
// MAIN COMPONENT
// ============================================

const ColdCampaignManager: React.FC = () => {
  const {
    campaigns,
    inboxes,
    loadCampaigns,
    createCampaign,
    startCampaign,
    pauseCampaign,
    deleteCampaign,
    getCampaignLogs,
    campaignsPagination
  } = useColdEmailStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<ColdEmailCampaign | null>(null);
  const [campaignLogs, setCampaignLogs] = useState<any[]>([]);
  const [showLogsModal, setShowLogsModal] = useState(false);

  const activeInboxes = inboxes.filter(i => i.isActive && i.isConnected);

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          campaign.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreate = async (data: CreateColdCampaignForm) => {
    await createCampaign(data);
  };

  const handleStart = async (campaignId: string) => {
    setActionLoading(campaignId);
    await startCampaign(campaignId);
    setActionLoading(null);
  };

  const handlePause = async (campaignId: string) => {
    setActionLoading(campaignId);
    await pauseCampaign(campaignId, 'Manually paused');
    setActionLoading(null);
  };

  const handleDelete = async (campaignId: string) => {
    if (confirm('Are you sure you want to delete this campaign?')) {
      setActionLoading(campaignId);
      await deleteCampaign(campaignId);
      setActionLoading(null);
    }
  };

  const handleViewLogs = async (campaign: ColdEmailCampaign) => {
    setSelectedCampaign(campaign);
    const logs = await getCampaignLogs(campaign.id);
    setCampaignLogs(logs);
    setShowLogsModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold text-white">Campaigns</h3>
          <p className="text-sm text-gray-400">
            {campaigns.length} total, {campaigns.filter(c => c.status === 'running').length} running
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          disabled={activeInboxes.length === 0}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          New Campaign
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search campaigns..."
            className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:border-purple-500 focus:outline-none"
        >
          <option value="all">All Status</option>
          <option value="draft">Draft</option>
          <option value="running">Running</option>
          <option value="paused">Paused</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {/* No Inboxes Warning */}
      {activeInboxes.length === 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-yellow-400 font-medium">No active inboxes</p>
              <p className="text-sm text-yellow-300/80">Connect and activate at least one inbox to create campaigns.</p>
            </div>
          </div>
        </div>
      )}

      {/* Campaign Grid */}
      {filteredCampaigns.length === 0 ? (
        <div className="text-center py-12 bg-gray-800/50 rounded-xl">
          <Mail className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h4 className="text-xl font-medium text-white mb-2">No Campaigns Found</h4>
          <p className="text-gray-400 max-w-md mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'Create your first cold email campaign to start outreach'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCampaigns.map(campaign => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              onStart={() => handleStart(campaign.id)}
              onPause={() => handlePause(campaign.id)}
              onDelete={() => handleDelete(campaign.id)}
              onView={() => handleViewLogs(campaign)}
              isLoading={actionLoading === campaign.id}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {campaignsPagination.pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: campaignsPagination.pages }, (_, i) => i + 1).map(page => (
            <button
              key={page}
              onClick={() => loadCampaigns({ page })}
              className={`px-3 py-1 rounded ${
                page === campaignsPagination.page
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}

      {/* Create Campaign Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <CreateCampaignModal
            onClose={() => setShowCreateModal(false)}
            onSubmit={handleCreate}
            inboxes={activeInboxes.map(i => ({ id: i.id, email: i.email }))}
          />
        )}
      </AnimatePresence>

      {/* Campaign Logs Modal */}
      <AnimatePresence>
        {showLogsModal && selectedCampaign && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-gray-800 rounded-xl w-full max-w-4xl max-h-[80vh] overflow-hidden border border-gray-700"
            >
              <div className="flex items-center justify-between p-4 border-b border-gray-700">
                <div>
                  <h3 className="text-lg font-semibold text-white">{selectedCampaign.name}</h3>
                  <p className="text-sm text-gray-400">Send Logs</p>
                </div>
                <button
                  onClick={() => {
                    setShowLogsModal(false);
                    setSelectedCampaign(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[60vh]">
                {campaignLogs.length === 0 ? (
                  <p className="text-gray-400 text-center py-8">No send logs yet</p>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-gray-400 text-sm border-b border-gray-700">
                        <th className="pb-3 font-medium">Recipient</th>
                        <th className="pb-3 font-medium">Status</th>
                        <th className="pb-3 font-medium">Sent At</th>
                        <th className="pb-3 font-medium">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {campaignLogs.map((log, index) => (
                        <tr key={index} className="border-b border-gray-700/50">
                          <td className="py-3 text-white">{log.recipientEmail}</td>
                          <td className="py-3">
                            <span className={`px-2 py-1 rounded text-xs ${
                              log.status === 'sent' || log.status === 'delivered' ? 'bg-green-500/20 text-green-400' :
                              log.status === 'bounced' ? 'bg-red-500/20 text-red-400' :
                              log.status === 'replied' ? 'bg-blue-500/20 text-blue-400' :
                              'bg-gray-500/20 text-gray-400'
                            }`}>
                              {log.status}
                            </span>
                          </td>
                          <td className="py-3 text-gray-400 text-sm">
                            {log.sentAt ? new Date(log.sentAt).toLocaleString() : '-'}
                          </td>
                          <td className="py-3 text-gray-400 text-sm">
                            {log.errorMessage || log.bounceReason || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ColdCampaignManager;
