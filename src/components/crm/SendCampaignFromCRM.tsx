import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Send,
  X,
  Users,
  Filter,
  Tag,
  TrendingUp,
  CheckCircle,
  Calendar,
  Target,
  Zap,
  Eye,
  ChevronRight
} from 'lucide-react';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';
import { EmailCampaignTarget } from '../../services/crmEmailIntegrationService';
import { useAuthContext } from '../../hooks/useAuthContext';

interface SendCampaignFromCRMProps {
  onClose: () => void;
  preselectedContactIds?: string[];
}

const SendCampaignFromCRM: React.FC<SendCampaignFromCRMProps> = ({
  onClose,
  preselectedContactIds = []
}) => {
  const { templates, campaigns, createCampaign } = useEmailMarketingStore();
  const { teamId, userId } = useAuthContext();

  const [step, setStep] = useState<'audience' | 'campaign' | 'review'>('audience');
  const [target, setTarget] = useState<EmailCampaignTarget>({
    type: preselectedContactIds.length > 0 ? 'custom' : 'all',
    contactIds: preselectedContactIds
  });

  const [campaignData, setCampaignData] = useState({
    name: '',
    subject: '',
    previewText: '',
    fromName: 'Your Agency Name',
    fromEmail: 'hello@agency.com',
    templateId: '',
    sendImmediately: false,
    sendTime: ''
  });

  const [crmSegment, setCrmSegment] = useState({
    leadScoreMin: 0,
    leadScoreMax: 100,
    lifecycleStages: [] as string[],
    leadStatuses: [] as string[],
    tags: [] as string[],
    hasEmailActivity: false,
    emailEngagementMin: 0
  });

  const lifecycleStageOptions = [
    { value: 'subscriber', label: 'Subscriber', count: 245 },
    { value: 'lead', label: 'Lead', count: 189 },
    { value: 'marketing_qualified_lead', label: 'Marketing Qualified Lead', count: 67 },
    { value: 'sales_qualified_lead', label: 'Sales Qualified Lead', count: 34 },
    { value: 'opportunity', label: 'Opportunity', count: 12 },
    { value: 'customer', label: 'Customer', count: 56 }
  ];

  const leadStatusOptions = [
    { value: 'new', label: 'New', count: 98 },
    { value: 'open', label: 'Open', count: 156 },
    { value: 'in_progress', label: 'In Progress', count: 78 },
    { value: 'open_deal', label: 'Open Deal', count: 23 },
    { value: 'unqualified', label: 'Unqualified', count: 45 }
  ];

  const estimateAudience = () => {
    if (target.type === 'all') return 542;
    if (target.type === 'custom') return target.contactIds?.length || 0;
    if (target.type === 'crm_segment') {
      // Simplified calculation
      let estimate = 542;
      if (crmSegment.leadScoreMin > 50) estimate = Math.floor(estimate * 0.6);
      if (crmSegment.lifecycleStages.length > 0) {
        const total = lifecycleStageOptions
          .filter(opt => crmSegment.lifecycleStages.includes(opt.value))
          .reduce((sum, opt) => sum + opt.count, 0);
        estimate = Math.min(estimate, total);
      }
      return estimate;
    }
    return 0;
  };

  const handleCreateCampaign = async () => {
    const effectiveAgencyId = teamId || userId || 'default';

    const success = await createCampaign({
      name: campaignData.name,
      subject: campaignData.subject,
      previewText: campaignData.previewText,
      fromName: campaignData.fromName,
      fromEmail: campaignData.fromEmail,
      replyTo: campaignData.fromEmail,
      templateId: campaignData.templateId,
      listIds: [], // Empty for CRM-based campaigns
      campaignType: 'newsletter',
      sendImmediately: campaignData.sendImmediately,
      sendTime: campaignData.sendTime,
      timezone: 'UTC',
      tags: ['crm_campaign', target.type],
      notes: `Created from CRM. Target: ${target.type}${
        target.type === 'crm_segment' ? ` (${estimateAudience()} contacts)` : ''
      }`
    }, teamId);

    if (success) {
      console.log('✅ Campaign created successfully from CRM');
      onClose();
    }
  };

  const toggleLifecycleStage = (stage: string) => {
    setCrmSegment(prev => ({
      ...prev,
      lifecycleStages: prev.lifecycleStages.includes(stage)
        ? prev.lifecycleStages.filter(s => s !== stage)
        : [...prev.lifecycleStages, stage]
    }));
  };

  const toggleLeadStatus = (status: string) => {
    setCrmSegment(prev => ({
      ...prev,
      leadStatuses: prev.leadStatuses.includes(status)
        ? prev.leadStatuses.filter(s => s !== status)
        : [...prev.leadStatuses, status]
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col m-4"
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                <Mail className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">Send Email Campaign</h2>
                <p className="text-sm text-gray-400">Target CRM contacts with email marketing</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center justify-center space-x-4 mt-6">
            {[
              { id: 'audience', label: 'Select Audience', icon: Users },
              { id: 'campaign', label: 'Campaign Details', icon: Mail },
              { id: 'review', label: 'Review & Send', icon: Send }
            ].map((stepInfo, index) => (
              <React.Fragment key={stepInfo.id}>
                <div className="flex items-center space-x-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      step === stepInfo.id
                        ? 'bg-purple-600 text-white'
                        : step > stepInfo.id || (index < 2 && step === 'review')
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-400'
                    }`}
                  >
                    {stepInfo.id === 'audience' && step !== 'audience' ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : stepInfo.id === 'campaign' && step === 'review' ? (
                      <CheckCircle className="w-5 h-5" />
                    ) : (
                      <stepInfo.icon className="w-5 h-5" />
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      step === stepInfo.id ? 'text-white' : 'text-gray-400'
                    }`}
                  >
                    {stepInfo.label}
                  </span>
                </div>
                {index < 2 && (
                  <ChevronRight
                    className={`w-4 h-4 ${
                      step > stepInfo.id ? 'text-green-400' : 'text-gray-600'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            {/* Step 1: Audience Selection */}
            {step === 'audience' && (
              <motion.div
                key="audience"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4">Who should receive this campaign?</h3>

                  {/* Target Type Selection */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <button
                      onClick={() => setTarget({ type: 'all' })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        target.type === 'all'
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                      }`}
                    >
                      <Users className="w-6 h-6 text-purple-400 mb-2" />
                      <div className="text-white font-medium">All Contacts</div>
                      <div className="text-sm text-gray-400 mt-1">542 contacts</div>
                    </button>

                    <button
                      onClick={() => setTarget({ type: 'crm_segment', crmSegment })}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        target.type === 'crm_segment'
                          ? 'border-purple-500 bg-purple-500/10'
                          : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                      }`}
                    >
                      <Filter className="w-6 h-6 text-blue-400 mb-2" />
                      <div className="text-white font-medium">CRM Segment</div>
                      <div className="text-sm text-gray-400 mt-1">Filter by criteria</div>
                    </button>

                    {preselectedContactIds.length > 0 && (
                      <button
                        onClick={() => setTarget({ type: 'custom', contactIds: preselectedContactIds })}
                        className={`p-4 rounded-xl border-2 transition-all ${
                          target.type === 'custom'
                            ? 'border-purple-500 bg-purple-500/10'
                            : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                        }`}
                      >
                        <Target className="w-6 h-6 text-green-400 mb-2" />
                        <div className="text-white font-medium">Selected Contacts</div>
                        <div className="text-sm text-gray-400 mt-1">
                          {preselectedContactIds.length} contacts
                        </div>
                      </button>
                    )}
                  </div>

                  {/* CRM Segment Filters */}
                  {target.type === 'crm_segment' && (
                    <div className="space-y-6 glass-effect rounded-xl p-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-3">
                          Lead Score Range
                        </label>
                        <div className="flex items-center space-x-4">
                          <div className="flex-1">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={crmSegment.leadScoreMin}
                              onChange={(e) =>
                                setCrmSegment({ ...crmSegment, leadScoreMin: parseInt(e.target.value) })
                              }
                              className="w-full"
                            />
                            <div className="text-sm text-gray-400 mt-1">Min: {crmSegment.leadScoreMin}</div>
                          </div>
                          <div className="flex-1">
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={crmSegment.leadScoreMax}
                              onChange={(e) =>
                                setCrmSegment({ ...crmSegment, leadScoreMax: parseInt(e.target.value) })
                              }
                              className="w-full"
                            />
                            <div className="text-sm text-gray-400 mt-1">Max: {crmSegment.leadScoreMax}</div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-3">
                          Lifecycle Stages
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {lifecycleStageOptions.map((stage) => (
                            <button
                              key={stage.value}
                              onClick={() => toggleLifecycleStage(stage.value)}
                              className={`p-3 rounded-lg border text-left transition-all ${
                                crmSegment.lifecycleStages.includes(stage.value)
                                  ? 'border-purple-500 bg-purple-500/10 text-white'
                                  : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:border-gray-600'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{stage.label}</span>
                                <span className="text-xs">{stage.count}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-3">Lead Status</label>
                        <div className="grid grid-cols-2 gap-2">
                          {leadStatusOptions.map((status) => (
                            <button
                              key={status.value}
                              onClick={() => toggleLeadStatus(status.value)}
                              className={`p-3 rounded-lg border text-left transition-all ${
                                crmSegment.leadStatuses.includes(status.value)
                                  ? 'border-blue-500 bg-blue-500/10 text-white'
                                  : 'border-gray-700 bg-gray-800/50 text-gray-400 hover:border-gray-600'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium">{status.label}</span>
                                <span className="text-xs">{status.count}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={crmSegment.hasEmailActivity}
                            onChange={(e) =>
                              setCrmSegment({ ...crmSegment, hasEmailActivity: e.target.checked })
                            }
                            className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                          />
                          <span className="text-sm text-gray-300">
                            Only contacts with email activity in last 90 days
                          </span>
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Audience Estimate */}
                  <div className="mt-6 glass-effect rounded-xl p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg flex items-center justify-center">
                        <Users className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <div className="text-2xl font-bold text-white">{estimateAudience()}</div>
                        <div className="text-sm text-gray-400">Estimated Recipients</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-gray-400">Deliverability</div>
                      <div className="text-lg font-semibold text-green-400">~95%</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 2: Campaign Details */}
            {step === 'campaign' && (
              <motion.div
                key="campaign"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Campaign Name</label>
                    <input
                      type="text"
                      value={campaignData.name}
                      onChange={(e) => setCampaignData({ ...campaignData, name: e.target.value })}
                      placeholder="Monthly Newsletter - June 2024"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Subject Line</label>
                    <input
                      type="text"
                      value={campaignData.subject}
                      onChange={(e) => setCampaignData({ ...campaignData, subject: e.target.value })}
                      placeholder="Your monthly update is here!"
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Preview Text</label>
                    <input
                      type="text"
                      value={campaignData.previewText}
                      onChange={(e) => setCampaignData({ ...campaignData, previewText: e.target.value })}
                      placeholder="Check out what's new this month..."
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">From Name</label>
                      <input
                        type="text"
                        value={campaignData.fromName}
                        onChange={(e) => setCampaignData({ ...campaignData, fromName: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">From Email</label>
                      <input
                        type="email"
                        value={campaignData.fromEmail}
                        onChange={(e) => setCampaignData({ ...campaignData, fromEmail: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-3">Email Template</label>
                    <div className="grid grid-cols-2 gap-3 max-h-64 overflow-y-auto">
                      {templates.length === 0 ? (
                        <div className="col-span-2 text-center py-8 text-gray-400">
                          No templates available. You can create one in Email Marketing section.
                        </div>
                      ) : (
                        templates.map((template) => (
                          <button
                            key={template.id}
                            onClick={() => setCampaignData({ ...campaignData, templateId: template.id })}
                            className={`p-3 rounded-lg border text-left transition-all ${
                              campaignData.templateId === template.id
                                ? 'border-purple-500 bg-purple-500/10'
                                : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                            }`}
                          >
                            <div className="text-sm font-medium text-white">{template.name}</div>
                            <div className="text-xs text-gray-400 mt-1">{template.category}</div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={campaignData.sendImmediately}
                        onChange={(e) =>
                          setCampaignData({ ...campaignData, sendImmediately: e.target.checked })
                        }
                        className="w-4 h-4 text-purple-600 bg-gray-700 border-gray-600 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm text-gray-300">Send immediately</span>
                    </label>
                  </div>

                  {!campaignData.sendImmediately && (
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-2">Schedule Send Time</label>
                      <input
                        type="datetime-local"
                        value={campaignData.sendTime}
                        onChange={(e) => setCampaignData({ ...campaignData, sendTime: e.target.value })}
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Step 3: Review */}
            {step === 'review' && (
              <motion.div
                key="review"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <div className="glass-effect rounded-xl p-6">
                  <h3 className="text-lg font-semibold text-white mb-4">Campaign Summary</h3>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Campaign Name:</span>
                      <span className="text-white font-medium">{campaignData.name || 'Untitled Campaign'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Subject:</span>
                      <span className="text-white font-medium">{campaignData.subject || 'No subject'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">From:</span>
                      <span className="text-white font-medium">
                        {campaignData.fromName} &lt;{campaignData.fromEmail}&gt;
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Recipients:</span>
                      <span className="text-white font-medium">{estimateAudience()} contacts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Send:</span>
                      <span className="text-white font-medium">
                        {campaignData.sendImmediately ? 'Immediately' : `Scheduled for ${campaignData.sendTime}`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
                  <div className="flex items-start space-x-3">
                    <Zap className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-medium text-blue-300">Integration Active</div>
                      <div className="text-xs text-blue-200/70 mt-1">
                        Email engagement will automatically update CRM lead scores and activity timelines
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-700/50 flex items-center justify-between">
          <button
            onClick={() => {
              if (step === 'audience') {
                onClose();
              } else if (step === 'campaign') {
                setStep('audience');
              } else if (step === 'review') {
                setStep('campaign');
              }
            }}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {step === 'audience' ? 'Cancel' : 'Back'}
          </button>

          <button
            onClick={() => {
              if (step === 'audience') {
                setStep('campaign');
              } else if (step === 'campaign') {
                setStep('review');
              } else if (step === 'review') {
                handleCreateCampaign();
              }
            }}
            disabled={
              step === 'campaign' &&
              (!campaignData.name || !campaignData.subject || !campaignData.templateId)
            }
            className="px-6 py-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {step === 'review' ? (
              <>
                <Send className="w-4 h-4" />
                <span>{campaignData.sendImmediately ? 'Send Now' : 'Schedule Campaign'}</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default SendCampaignFromCRM;
