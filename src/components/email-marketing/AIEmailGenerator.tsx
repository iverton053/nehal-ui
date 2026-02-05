import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import { useFormPersistence, useResultPersistence } from '../../hooks/useFormPersistence';
import {
  Sparkles, Send, RefreshCw, Eye, Mail, Globe, Building2,
  Users, Megaphone, MessageSquare, Check, X, AlertCircle,
  ChevronDown, ChevronUp, Copy, Edit3, Loader2, CheckCircle,
  XCircle, FileText, Target, Zap, Settings
} from 'lucide-react';
import { emailMarketingService } from '../../services/emailMarketingService';
import { sanitizeEmailHTML } from '../../utils/sanitize';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';

interface Subscriber {
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
}

interface PreviewData {
  status: string;
  preview_id: string;
  campaign_id: string;
  subject_line: string;
  email_content: string;
  generated: {
    subject: boolean;
    content: boolean;
  };
  personalize_subject_with_name: boolean;
  company_name: string;
  brand_voice: string;
  target_audience: string;
}

interface SendResults {
  sent: number;
  failed: number;
  errors: Array<{ email: string; error: string }>;
}

const AIEmailGenerator: React.FC = () => {
  // Gmail account state from store
  const { gmailAccounts, loadGmailAccounts } = useEmailMarketingStore();

  // Form state - persisted across section switches
  const { formData, setFormData, resetForm } = useFormPersistence(
    'ai-email-generator-form',
    {
      company_name: '',
      url: '',
      action_type: 'promotional' as 'promotional' | 'newsletter' | 'announcement' | 'welcome' | 'follow_up',
      brand_voice: 'professional' as 'professional' | 'friendly' | 'casual' | 'formal' | 'persuasive',
      target_audience: '',
      sender_name: '',
      generate_subject: true,
      generate_content: true,
      personalize_subject_with_name: false,
      subject_line: '',
      email_content: '',
      regeneration_hint: ''
    }
  );

  // Preview state - persisted across section switches
  const { result: preview, setResult: setPreview, clearResult: clearPreview } = useResultPersistence<PreviewData>(
    'ai-email-generator-preview'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sendResults, setSendResults] = useState<SendResults | null>(null);

  // Subscriber selection state
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [selectedSubscribers, setSelectedSubscribers] = useState<Subscriber[]>([]);
  const [showSubscriberSelector, setShowSubscriberSelector] = useState(false);
  const [manualEmails, setManualEmails] = useState('');
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(false);

  // UI state
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [activeTab, setActiveTab] = useTabState<'form' | 'preview' | 'send'>('ai-email-generator-tab', 'form');

  // Load Gmail accounts on mount
  useEffect(() => {
    loadGmailAccounts();
  }, [loadGmailAccounts]);

  // Get the connected Gmail account for sending
  const connectedGmailAccount = gmailAccounts.find(acc => acc.isConnected);

  // Load subscribers
  useEffect(() => {
    const loadSubscribers = async () => {
      setIsLoadingSubscribers(true);
      try {
        const response = await emailMarketingService.getSubscribers('', undefined, undefined, 1, 100);
        if (response.success && response.data?.subscribers) {
          setSubscribers(response.data.subscribers.map((s: any) => ({
            email: s.email,
            name: s.firstName ? `${s.firstName} ${s.lastName || ''}`.trim() : undefined,
            firstName: s.firstName,
            lastName: s.lastName
          })));
        }
      } catch (err) {
        console.error('Failed to load subscribers:', err);
      } finally {
        setIsLoadingSubscribers(false);
      }
    };

    loadSubscribers();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleGeneratePreview = async () => {
    if (!formData.company_name || !formData.url) {
      setError('Company name and URL are required');
      return;
    }

    setIsGenerating(true);
    setError(null);
    setPreview(null);
    setSendResults(null);

    try {
      const response = await emailMarketingService.generateAIEmailPreview({
        company_name: formData.company_name,
        url: formData.url,
        action_type: formData.action_type,
        brand_voice: formData.brand_voice,
        target_audience: formData.target_audience || undefined,
        sender_name: formData.sender_name || undefined,
        generate_subject: formData.generate_subject,
        generate_content: formData.generate_content,
        personalize_subject_with_name: formData.personalize_subject_with_name,
        subject_line: formData.subject_line || undefined,
        email_content: formData.email_content || undefined
      });

      if (response.success && response.data) {
        setPreview(response.data);
        setActiveTab('preview');
      } else {
        setError(response.error || 'Failed to generate email preview');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate email preview');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = async (type: 'regenerate_subject' | 'regenerate_content' | 'regenerate_both') => {
    if (!preview) return;

    setIsRegenerating(true);
    setError(null);

    try {
      const response = await emailMarketingService.sendOrRegenerateEmails({
        action: type,
        campaign_id: preview.campaign_id,
        preview_id: preview.preview_id,
        company_name: formData.company_name,
        url: formData.url,
        action_type: formData.action_type,
        brand_voice: formData.brand_voice,
        target_audience: formData.target_audience,
        sender_name: formData.sender_name,
        subject_line: preview.subject_line,
        email_content: preview.email_content,
        regeneration_hint: formData.regeneration_hint
      });

      if (response.success && response.data) {
        setPreview(prev => prev ? {
          ...prev,
          subject_line: response.data.subject_line || prev.subject_line,
          email_content: response.data.email_content || prev.email_content,
          preview_id: response.data.preview_id || prev.preview_id
        } : null);
        setFormData(prev => ({ ...prev, regeneration_hint: '' }));
      } else {
        setError(response.error || 'Failed to regenerate content');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate content');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleApproveAndSend = async () => {
    if (!preview) return;

    // Get email list from selected subscribers or manual input
    const emailList: Array<{ email: string; name?: string }> = [];

    if (selectedSubscribers.length > 0) {
      emailList.push(...selectedSubscribers.map(s => ({ email: s.email, name: s.name })));
    }

    if (manualEmails.trim()) {
      const emails = manualEmails.split(/[,\n]/).map(e => e.trim()).filter(e => e);
      emailList.push(...emails.map(email => ({ email })));
    }

    if (emailList.length === 0) {
      setError('Please select subscribers or enter email addresses');
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const response = await emailMarketingService.sendOrRegenerateEmails({
        action: 'approve',
        campaign_id: preview.campaign_id,
        preview_id: preview.preview_id,
        company_name: formData.company_name,
        url: formData.url,
        action_type: formData.action_type,
        brand_voice: formData.brand_voice,
        target_audience: formData.target_audience,
        sender_name: formData.sender_name,
        subject_line: preview.subject_line,
        email_content: preview.email_content,
        subscriber_email_list: emailList,
        personalize_subject_with_name: formData.personalize_subject_with_name
      });

      if (response.success && response.data) {
        if (response.data.sendResults) {
          setSendResults(response.data.sendResults);
        }
        setActiveTab('send');
      } else {
        setError(response.error || 'Failed to send emails');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to send emails');
    } finally {
      setIsSending(false);
    }
  };

  const toggleSubscriber = (subscriber: Subscriber) => {
    setSelectedSubscribers(prev => {
      const exists = prev.find(s => s.email === subscriber.email);
      if (exists) {
        return prev.filter(s => s.email !== subscriber.email);
      }
      return [...prev, subscriber];
    });
  };

  const selectAllSubscribers = () => {
    setSelectedSubscribers(subscribers);
  };

  const clearSelectedSubscribers = () => {
    setSelectedSubscribers([]);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const resetAll = () => {
    resetForm(); // Reset form data via persistence hook
    clearPreview(); // Clear preview via persistence hook
    setSendResults(null);
    setSelectedSubscribers([]);
    setManualEmails('');
    setActiveTab('form');
  };

  return (
    <div className="glass-effect rounded-2xl overflow-hidden border border-gray-700/50 shadow-2xl">
      {/* Enhanced Header */}
      <div className="relative bg-gradient-to-br from-purple-600 via-violet-600 to-indigo-700 px-6 py-6 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-300/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
        </div>
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg border border-white/20">
              <Sparkles className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">AI Email Generator</h2>
              <p className="text-purple-100 text-sm mt-0.5">Create personalized marketing emails with AI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 bg-white/15 backdrop-blur-sm rounded-full border border-white/20">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                Quick Send
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Tabs */}
      <div className="flex bg-gray-800/50 border-b border-gray-700/50">
        <button
          onClick={() => setActiveTab('form')}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            activeTab === 'form'
              ? 'text-purple-400 border-b-2 border-purple-500 bg-purple-500/10'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/30'
          }`}
        >
          <Settings className="w-4 h-4" />
          Configure
        </button>
        <button
          onClick={() => setActiveTab('preview')}
          disabled={!preview}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            activeTab === 'preview'
              ? 'text-purple-400 border-b-2 border-purple-500 bg-purple-500/10'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/30 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          <Eye className="w-4 h-4" />
          Preview
          {preview && <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />}
        </button>
        <button
          onClick={() => setActiveTab('send')}
          disabled={!preview}
          className={`flex-1 px-4 py-3.5 text-sm font-medium transition-all flex items-center justify-center gap-2 ${
            activeTab === 'send'
              ? 'text-purple-400 border-b-2 border-purple-500 bg-purple-500/10'
              : 'text-gray-400 hover:text-gray-200 hover:bg-gray-700/30 disabled:opacity-40 disabled:cursor-not-allowed'
          }`}
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-6 mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-300 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-6">
        {/* Form Tab */}
        {activeTab === 'form' && (
          <div className="space-y-6">
            {/* Section Title */}
            <div className="mb-2">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Mail className="w-3.5 h-3.5 text-purple-400" />
                </div>
                Email Configuration
              </h3>
              <p className="text-gray-400 text-sm mt-1">Configure your email details to generate AI-powered content</p>
            </div>

            {/* Required Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Building2 className="w-4 h-4 text-purple-400" />
                  Company Name
                  <span className="text-purple-400">*</span>
                </label>
                <input
                  type="text"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleInputChange}
                  placeholder="e.g., TechCorp Solutions"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Globe className="w-4 h-4 text-purple-400" />
                  Website URL
                  <span className="text-purple-400">*</span>
                </label>
                <input
                  type="url"
                  name="url"
                  value={formData.url}
                  onChange={handleInputChange}
                  placeholder="https://yourcompany.com"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
            </div>

            {/* Email Type & Voice */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Megaphone className="w-4 h-4 text-cyan-400" />
                  Email Type
                </label>
                <select
                  name="action_type"
                  value={formData.action_type}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white transition-all cursor-pointer"
                >
                  <option value="promotional">Promotional</option>
                  <option value="newsletter">Newsletter</option>
                  <option value="announcement">Announcement</option>
                  <option value="welcome">Welcome</option>
                  <option value="follow_up">Follow-up</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  Brand Voice
                </label>
                <select
                  name="brand_voice"
                  value={formData.brand_voice}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white transition-all cursor-pointer"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                  <option value="formal">Formal</option>
                  <option value="persuasive">Persuasive</option>
                </select>
              </div>
            </div>

            {/* Target Audience */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Target className="w-4 h-4 text-emerald-400" />
                Target Audience
              </label>
              <input
                type="text"
                name="target_audience"
                value={formData.target_audience}
                onChange={handleInputChange}
                placeholder="e.g., B2B tech executives, small business owners"
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
              />
            </div>

            {/* Advanced Options */}
            <div className="border border-gray-700/50 rounded-xl overflow-hidden bg-gray-800/30">
              <button
                onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-gray-700/30 transition-colors"
              >
                <span className="text-sm font-medium text-gray-300 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-gray-400" />
                  Advanced Options
                </span>
                <div className={`transition-transform duration-200 ${showAdvancedOptions ? 'rotate-180' : ''}`}>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </div>
              </button>

              <AnimatePresence>
                {showAdvancedOptions && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="px-4 py-4 space-y-4 border-t border-gray-700/50"
                  >
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                        <Users className="w-4 h-4 text-amber-400" />
                        Sender Name
                      </label>
                      <input
                        type="text"
                        name="sender_name"
                        value={formData.sender_name}
                        onChange={handleInputChange}
                        placeholder="e.g., Sarah from TechCorp"
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>

                    <div className="flex flex-wrap gap-4">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          name="generate_subject"
                          checked={formData.generate_subject}
                          onChange={handleInputChange}
                          className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Generate Subject Line</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          name="generate_content"
                          checked={formData.generate_content}
                          onChange={handleInputChange}
                          className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Generate Email Content</span>
                      </label>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          name="personalize_subject_with_name"
                          checked={formData.personalize_subject_with_name}
                          onChange={handleInputChange}
                          className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                        />
                        <span className="text-sm text-gray-700 dark:text-gray-300">Personalize Subject</span>
                      </label>
                    </div>

                    {!formData.generate_subject && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Custom Subject Line
                        </label>
                        <input
                          type="text"
                          name="subject_line"
                          value={formData.subject_line}
                          onChange={handleInputChange}
                          placeholder="Enter your subject line..."
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    )}

                    {!formData.generate_content && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                          Custom Email Content (HTML)
                        </label>
                        <textarea
                          name="email_content"
                          value={formData.email_content}
                          onChange={handleInputChange}
                          rows={6}
                          placeholder="Enter your HTML email content..."
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                        />
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGeneratePreview}
              disabled={isGenerating || !formData.company_name || !formData.url}
              className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating Email...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Generate AI Email
                </>
              )}
            </button>
          </div>
        )}

        {/* Preview Tab */}
        {activeTab === 'preview' && preview && (
          <div className="space-y-6">
            {/* Subject Line */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Subject Line
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyToClipboard(preview.subject_line)}
                    className="p-1.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                    title="Copy"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRegenerate('regenerate_subject')}
                    disabled={isRegenerating}
                    className="p-1.5 text-purple-500 hover:text-purple-700 disabled:opacity-50"
                    title="Regenerate Subject"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              <p className="text-lg font-medium text-gray-900 dark:text-white">{preview.subject_line}</p>
            </div>

            {/* Email Content Preview */}
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2 border-b border-gray-200 dark:border-gray-600">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email Preview
                </label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyToClipboard(preview.email_content)}
                    className="p-1.5 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                    title="Copy HTML"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleRegenerate('regenerate_content')}
                    disabled={isRegenerating}
                    className="p-1.5 text-purple-500 hover:text-purple-700 disabled:opacity-50"
                    title="Regenerate Content"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
              <div className="p-4 bg-white dark:bg-gray-800 max-h-96 overflow-y-auto">
                <div
                  className="email-preview"
                  dangerouslySetInnerHTML={{ __html: sanitizeEmailHTML(preview.email_content) }}
                />
              </div>
            </div>

            {/* Regeneration Hint */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                <Edit3 className="w-4 h-4 inline-block mr-1" />
                Regeneration Instructions (optional)
              </label>
              <textarea
                name="regeneration_hint"
                value={formData.regeneration_hint}
                onChange={handleInputChange}
                rows={2}
                placeholder="e.g., Make it more urgent, add a discount mention, focus on benefits..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => handleRegenerate('regenerate_both')}
                disabled={isRegenerating}
                className="flex-1 min-w-[150px] px-4 py-2 border border-purple-300 text-purple-700 dark:text-purple-400 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                Regenerate All
              </button>
              <button
                onClick={() => setActiveTab('send')}
                className="flex-1 min-w-[150px] px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Continue to Send
              </button>
            </div>
          </div>
        )}

        {/* Send Tab */}
        {activeTab === 'send' && preview && (
          <div className="space-y-6">
            {/* Send Results */}
            {sendResults && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-4 rounded-lg ${
                  sendResults.failed === 0
                    ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                    : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  {sendResults.failed === 0 ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-yellow-500" />
                  )}
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {sendResults.failed === 0 ? 'All Emails Sent Successfully!' : 'Sending Complete with Some Errors'}
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-gray-600 dark:text-gray-400">Sent: {sendResults.sent}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span className="text-gray-600 dark:text-gray-400">Failed: {sendResults.failed}</span>
                  </div>
                </div>
                {sendResults.errors.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Errors:</p>
                    <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
                      {sendResults.errors.slice(0, 5).map((err, i) => (
                        <li key={i}>{err.email}: {err.error}</li>
                      ))}
                      {sendResults.errors.length > 5 && (
                        <li>...and {sendResults.errors.length - 5} more</li>
                      )}
                    </ul>
                  </div>
                )}
                <button
                  onClick={resetAll}
                  className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  Create New Email
                </button>
              </motion.div>
            )}

            {/* Subscriber Selection */}
            {!sendResults && (
              <>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                    <Users className="w-5 h-5" />
                    Select Recipients
                  </h3>

                  {/* Subscriber List */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {selectedSubscribers.length} subscriber(s) selected
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={selectAllSubscribers}
                          className="text-xs text-purple-600 hover:text-purple-700"
                        >
                          Select All
                        </button>
                        <button
                          onClick={clearSelectedSubscribers}
                          className="text-xs text-gray-500 hover:text-gray-700"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    {isLoadingSubscribers ? (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="w-5 h-5 animate-spin text-purple-500" />
                      </div>
                    ) : subscribers.length > 0 ? (
                      <div className="max-h-48 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded-lg">
                        {subscribers.map((subscriber) => (
                          <label
                            key={subscriber.email}
                            className="flex items-center gap-3 p-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                          >
                            <input
                              type="checkbox"
                              checked={selectedSubscribers.some(s => s.email === subscriber.email)}
                              onChange={() => toggleSubscriber(subscriber)}
                              className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500"
                            />
                            <div>
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {subscriber.name || subscriber.email}
                              </p>
                              {subscriber.name && (
                                <p className="text-xs text-gray-500">{subscriber.email}</p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400 py-2">
                        No subscribers found. Add email addresses manually below.
                      </p>
                    )}
                  </div>

                  {/* Manual Email Input */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Or Enter Email Addresses Manually
                    </label>
                    <textarea
                      value={manualEmails}
                      onChange={(e) => setManualEmails(e.target.value)}
                      rows={3}
                      placeholder="Enter email addresses separated by commas or new lines..."
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 dark:bg-gray-700 dark:text-white text-sm"
                    />
                  </div>
                </div>

                {/* Gmail Account Info */}
                {!connectedGmailAccount ? (
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-medium text-amber-800 dark:text-amber-200">No Gmail Account Connected</h3>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                          You need to connect a Gmail account before you can send emails.
                          Go to Settings → Gmail Settings to connect your account.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <div>
                        <p className="text-sm text-green-800 dark:text-green-200">
                          <strong>Sending from:</strong> {connectedGmailAccount.email}
                        </p>
                        <p className="text-xs text-green-600 dark:text-green-300 mt-0.5">
                          {connectedGmailAccount.remainingCapacity} / {connectedGmailAccount.dailyLimit} emails remaining today
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Email Summary */}
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-4">
                  <h3 className="font-medium text-purple-900 dark:text-purple-100 mb-2">Email Summary</h3>
                  <div className="text-sm text-purple-700 dark:text-purple-300 space-y-1">
                    <p><strong>Subject:</strong> {preview.subject_line}</p>
                    <p><strong>Company:</strong> {preview.company_name}</p>
                    <p><strong>Voice:</strong> {preview.brand_voice}</p>
                    <p><strong>Recipients:</strong> {selectedSubscribers.length + (manualEmails.trim() ? manualEmails.split(/[,\n]/).filter(e => e.trim()).length : 0)}</p>
                  </div>
                </div>

                {/* Send Button */}
                <button
                  onClick={handleApproveAndSend}
                  disabled={isSending || !connectedGmailAccount || (selectedSubscribers.length === 0 && !manualEmails.trim())}
                  className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-medium rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
                >
                  {isSending ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sending Emails...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Approve & Send Emails
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AIEmailGenerator;
