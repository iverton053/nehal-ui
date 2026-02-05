import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  TestTube, Sparkles, Send, RefreshCw, Eye, Building2, Target,
  MessageSquare, Check, X, AlertCircle, ChevronDown, ChevronUp,
  Copy, Loader2, CheckCircle, XCircle, Users, BarChart3, Award,
  TrendingUp, TrendingDown, Percent, Zap, Link, FileText,
  ArrowRight, Play, RotateCcw, PieChart
} from 'lucide-react';
import { emailMarketingService } from '../../services/emailMarketingService';
import { useAppNotifications } from '../../hooks/useAppNotifications';
import { sanitizeEmailHTML } from '../../utils/sanitize';
import { useEmailMarketingStore } from '../../stores/emailMarketingStore';
import { useFormPersistence, useResultPersistence } from '../../hooks/useFormPersistence';

interface Variant {
  subject: string;
  content: string;
}

interface VariantsData {
  sessionId: string;
  variants: {
    variantA: Variant;
    variantB: Variant;
  };
}

interface CampaignData {
  campaignId: string;
  stats: {
    totalEmails: number;
    variantASent: number;
    variantBSent: number;
  };
  sendResults?: {
    sent: number;
    failed: number;
    errors: Array<{ email: string; error: string }>;
  };
}

interface AnalysisData {
  campaignId: string;
  metrics: {
    overall: {
      totalSent: number;
      totalOpened: number;
      totalClicked: number;
      openRate: number;
      clickRate: number;
    };
    variantA: {
      sent: number;
      opens: number;
      clicks: number;
      openRate: number;
      clickRate: number;
    };
    variantB: {
      sent: number;
      opens: number;
      clicks: number;
      openRate: number;
      clickRate: number;
    };
  };
  performance: {
    grade: string;
    score: number;
  };
  abTestResults: {
    winner: string;
    winnerVariant: 'A' | 'B' | null;
    confidence: number;
    recommendation: string;
  };
  recommendations: Array<{
    category: string;
    priority: string;
    issue: string;
    suggestions: string[];
  }>;
}

interface Subscriber {
  email: string;
  name?: string;
  firstName?: string;
  lastName?: string;
}

const AIABTestingCampaign: React.FC = () => {
  // Gmail account state from store
  const { gmailAccounts, loadGmailAccounts } = useEmailMarketingStore();

  // Form state - persisted across section switches
  const { formData, setFormData, resetForm } = useFormPersistence(
    'ai-ab-testing-form',
    {
      companyName: '',
      fromName: '',
      campaignGoal: '',
      productDetails: '',
      targetAudience: '',
      tone: 'professional' as 'professional' | 'friendly' | 'casual' | 'formal' | 'persuasive' | 'urgent',
      keyMessage: '',
      cta: '',
      destinationUrl: ''
    }
  );

  // Workflow state - persisted across section switches
  const [step, setStep] = useState<'setup' | 'variants' | 'recipients' | 'send' | 'analyze'>('setup');
  const { result: variantsData, setResult: setVariantsData } = useResultPersistence<VariantsData>('ai-ab-variants');
  const { result: campaignData, setResult: setCampaignData } = useResultPersistence<CampaignData>('ai-ab-campaign');
  const { result: analysisData, setResult: setAnalysisData } = useResultPersistence<AnalysisData>('ai-ab-analysis');

  // Loading states
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState<'A' | 'B' | 'both' | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subscriber state
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [selectedSubscribers, setSelectedSubscribers] = useState<Subscriber[]>([]);
  const [manualEmails, setManualEmails] = useState('');
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(false);

  // Preview state
  const [previewVariant, setPreviewVariant] = useState<'A' | 'B'>('A');

  // Load Gmail accounts on mount
  useEffect(() => {
    loadGmailAccounts();
  }, [loadGmailAccounts]);

  // Get the connected Gmail account for sending
  const connectedGmailAccount = gmailAccounts.find(acc => acc.isConnected);

  // Notifications - only for critical actions (emails sent, analysis results, errors)
  const { emailsSent, success, error: notifyError } = useAppNotifications();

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
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGenerateVariants = async () => {
    if (!formData.destinationUrl || !formData.campaignGoal) {
      setError('Destination URL and Campaign Goal are required');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const response = await emailMarketingService.generateABVariants({
        companyInfo: {
          companyName: formData.companyName || 'Your Company',
          fromEmail: connectedGmailAccount?.email || undefined,
          fromName: formData.fromName || connectedGmailAccount?.displayName || undefined
        },
        campaignGoal: formData.campaignGoal,
        productDetails: formData.productDetails || undefined,
        targetAudience: formData.targetAudience || undefined,
        tone: formData.tone,
        keyMessage: formData.keyMessage || undefined,
        cta: formData.cta || undefined,
        destinationUrl: formData.destinationUrl
      });

      if (response.success && response.data) {
        setVariantsData({
          sessionId: response.data.sessionId,
          variants: response.data.variants
        });
        setStep('variants');
      } else {
        setError(response.error || 'Failed to generate variants');
        notifyError('Variant Generation Failed', response.error || 'Failed to generate A/B variants');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to generate variants');
      notifyError('Variant Generation Failed', err.message || 'Failed to generate variants');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerateVariant = async (type: 'A' | 'B' | 'both') => {
    if (!variantsData) return;

    setIsRegenerating(type);
    setError(null);

    try {
      const response = await emailMarketingService.regenerateABVariant({
        sessionId: variantsData.sessionId,
        regenerateType: type
      });

      if (response.success && response.data) {
        setVariantsData({
          sessionId: response.data.sessionId,
          variants: response.data.variants
        });
      } else {
        setError(response.error || 'Failed to regenerate variant');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to regenerate variant');
    } finally {
      setIsRegenerating(null);
    }
  };

  const handleStartCampaign = async () => {
    if (!variantsData) return;

    // Get email list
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
      const response = await emailMarketingService.startABCampaign({
        sessionId: variantsData.sessionId,
        emailList,
        companyInfo: connectedGmailAccount ? {
          fromEmail: connectedGmailAccount.email,
          fromName: formData.fromName || connectedGmailAccount.displayName || formData.companyName
        } : undefined
      });

      if (response.success && response.data) {
        setCampaignData({
          campaignId: response.data.campaignId,
          stats: response.data.stats,
          sendResults: response.data.sendResults
        });
        setStep('send');

        // Notify emails sent
        emailsSent(response.data.stats.totalEmails, 'A/B Test Campaign', {});
      } else {
        setError(response.error || 'Failed to start campaign');
        notifyError('Campaign Failed', response.error || 'Failed to start A/B test campaign');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to start campaign');
      notifyError('Campaign Failed', err.message || 'Failed to start campaign');
    } finally {
      setIsSending(false);
    }
  };

  const handleAnalyzeCampaign = async () => {
    if (!campaignData) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const response = await emailMarketingService.analyzeABCampaign({
        campaignId: campaignData.campaignId,
        campaignName: formData.companyName ? `${formData.companyName} A/B Test` : 'A/B Test Campaign'
      });

      if (response.success && response.data) {
        setAnalysisData({
          campaignId: response.data.campaignId,
          metrics: response.data.metrics,
          performance: response.data.performance,
          abTestResults: response.data.abTestResults,
          recommendations: response.data.recommendations
        });
        setStep('analyze');

        // Notify analysis complete
        const winner = response.data.abTestResults?.winnerVariant;
        success(
          'A/B Test Analysis Complete',
          winner ? `Winner: Variant ${winner} with ${response.data.abTestResults.confidence}% confidence` : 'Analysis results are ready'
        );
      } else {
        setError(response.error || 'Failed to analyze campaign');
        notifyError('Analysis Failed', response.error || 'Failed to analyze campaign');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze campaign');
      notifyError('Analysis Failed', err.message || 'Failed to analyze campaign');
    } finally {
      setIsAnalyzing(false);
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

  const resetCampaign = () => {
    setVariantsData(null);
    setCampaignData(null);
    setAnalysisData(null);
    setSelectedSubscribers([]);
    setManualEmails('');
    setStep('setup');
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A': return 'text-green-500 bg-green-100 dark:bg-green-900/30';
      case 'B': return 'text-blue-500 bg-blue-100 dark:bg-blue-900/30';
      case 'C': return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30';
      case 'D': return 'text-orange-500 bg-orange-100 dark:bg-orange-900/30';
      case 'F': return 'text-red-500 bg-red-100 dark:bg-red-900/30';
      default: return 'text-gray-500 bg-gray-100 dark:bg-gray-900/30';
    }
  };

  return (
    <div className="glass-effect rounded-2xl overflow-hidden border border-gray-700/50 shadow-2xl">
      {/* Enhanced Header with Gradient Mesh */}
      <div className="relative bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 px-6 py-6 overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-purple-300/20 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
        </div>
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg border border-white/20">
              <TestTube className="w-7 h-7 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white tracking-tight">AI A/B Testing</h2>
              <p className="text-purple-100 text-sm mt-0.5">Generate, test, and optimize email variants with AI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="px-3 py-1.5 bg-white/15 backdrop-blur-sm rounded-full border border-white/20">
              <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                AI Powered
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Progress Steps */}
      <div className="px-6 py-5 bg-gradient-to-r from-gray-800/50 to-gray-900/50 border-b border-gray-700/50">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          {['setup', 'variants', 'recipients', 'send', 'analyze'].map((s, i) => {
            const stepLabels: Record<string, string> = {
              setup: 'Setup',
              variants: 'Variants',
              recipients: 'Recipients',
              send: 'Send',
              analyze: 'Analyze'
            };
            const isCurrentStep = step === s;
            const isCompletedStep = ['setup', 'variants', 'recipients', 'send', 'analyze'].indexOf(step) > i;

            return (
              <React.Fragment key={s}>
                <div className={`flex items-center gap-2.5 transition-all duration-300 ${
                  isCurrentStep ? 'scale-105' : ''
                }`}>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-semibold transition-all duration-300 shadow-lg ${
                    isCurrentStep
                      ? 'bg-gradient-to-br from-purple-500 to-indigo-600 text-white ring-2 ring-purple-400/50 ring-offset-2 ring-offset-gray-800'
                      : isCompletedStep
                        ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white'
                        : 'bg-gray-700 text-gray-400 border border-gray-600'
                  }`}>
                    {isCompletedStep ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      i + 1
                    )}
                  </div>
                  <span className={`hidden sm:inline text-sm font-medium transition-colors ${
                    isCurrentStep ? 'text-purple-400' : isCompletedStep ? 'text-green-400' : 'text-gray-500'
                  }`}>
                    {stepLabels[s]}
                  </span>
                </div>
                {i < 4 && (
                  <div className={`flex-1 h-1 mx-3 rounded-full transition-all duration-500 ${
                    isCompletedStep
                      ? 'bg-gradient-to-r from-green-500 to-emerald-500'
                      : 'bg-gray-700'
                  }`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Error Alert */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mx-6 mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-6">
        {/* Step 1: Setup */}
        {step === 'setup' && (
          <div className="space-y-6">
            {/* Section Title */}
            <div className="mb-2">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-purple-400" />
                </div>
                Campaign Configuration
              </h3>
              <p className="text-gray-400 text-sm mt-1">Set up your A/B test parameters to generate optimized email variants</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Building2 className="w-4 h-4 text-purple-400" />
                  Company Name
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  placeholder="e.g., TechCorp Solutions"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Link className="w-4 h-4 text-purple-400" />
                  Destination URL
                  <span className="text-purple-400">*</span>
                </label>
                <input
                  type="url"
                  name="destinationUrl"
                  value={formData.destinationUrl}
                  onChange={handleInputChange}
                  placeholder="https://yourcompany.com/landing"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <Target className="w-4 h-4 text-purple-400" />
                Campaign Goal
                <span className="text-purple-400">*</span>
              </label>
              <textarea
                name="campaignGoal"
                value={formData.campaignGoal}
                onChange={handleInputChange}
                rows={2}
                placeholder="e.g., Promote our new automation service with 10% discount..."
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Users className="w-4 h-4 text-cyan-400" />
                  Target Audience
                </label>
                <input
                  type="text"
                  name="targetAudience"
                  value={formData.targetAudience}
                  onChange={handleInputChange}
                  placeholder="e.g., Startup founders, small business owners"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  Tone
                </label>
                <select
                  name="tone"
                  value={formData.tone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white transition-all cursor-pointer"
                >
                  <option value="professional">Professional</option>
                  <option value="friendly">Friendly</option>
                  <option value="casual">Casual</option>
                  <option value="formal">Formal</option>
                  <option value="persuasive">Persuasive</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                <FileText className="w-4 h-4 text-emerald-400" />
                Product/Service Details
              </label>
              <textarea
                name="productDetails"
                value={formData.productDetails}
                onChange={handleInputChange}
                rows={2}
                placeholder="Describe your product or service..."
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all resize-none"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <Zap className="w-4 h-4 text-amber-400" />
                  Key Message
                </label>
                <input
                  type="text"
                  name="keyMessage"
                  value={formData.keyMessage}
                  onChange={handleInputChange}
                  placeholder="e.g., Save time with automation"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-300">
                  <ArrowRight className="w-4 h-4 text-amber-400" />
                  Call-to-Action Text
                </label>
                <input
                  type="text"
                  name="cta"
                  value={formData.cta}
                  onChange={handleInputChange}
                  placeholder="e.g., Get Started, Learn More"
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-white placeholder-gray-500 transition-all"
                />
              </div>
            </div>

            {/* Generate Button */}
            <div className="pt-4">
              <button
                onClick={handleGenerateVariants}
                disabled={isGenerating || !formData.destinationUrl || !formData.campaignGoal}
                className="w-full px-6 py-4 bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-500 hover:via-violet-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:scale-[1.02] active:scale-[0.98]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Generating A/B Variants...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Generate A/B Variants with AI</span>
                  </>
                )}
              </button>
              <p className="text-center text-gray-500 text-xs mt-3">
                AI will create two optimized email variants for A/B testing
              </p>
            </div>
          </div>
        )}

        {/* Step 2: Variants Preview */}
        {step === 'variants' && variantsData && (
          <div className="space-y-6">
            {/* Variant Tabs */}
            <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
              <button
                onClick={() => setPreviewVariant('A')}
                className={`px-4 py-2 font-medium text-sm rounded-t-lg transition-colors ${
                  previewVariant === 'A'
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-b-2 border-blue-600'
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                }`}
              >
                Variant A
              </button>
              <button
                onClick={() => setPreviewVariant('B')}
                className={`px-4 py-2 font-medium text-sm rounded-t-lg transition-colors ${
                  previewVariant === 'B'
                    ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-b-2 border-purple-600'
                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
                }`}
              >
                Variant B
              </button>
            </div>

            {/* Selected Variant Preview */}
            <div className={`rounded-lg border-2 ${
              previewVariant === 'A'
                ? 'border-blue-200 dark:border-blue-800'
                : 'border-purple-200 dark:border-purple-800'
            }`}>
              {/* Subject */}
              <div className="p-4 bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Subject Line
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyToClipboard(
                        previewVariant === 'A'
                          ? variantsData.variants.variantA.subject
                          : variantsData.variants.variantB.subject
                      )}
                      className="p-1.5 text-gray-500 hover:text-gray-700"
                      title="Copy"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRegenerateVariant(previewVariant)}
                      disabled={isRegenerating !== null}
                      className={`p-1.5 ${
                        previewVariant === 'A' ? 'text-blue-500 hover:text-blue-700' : 'text-purple-500 hover:text-purple-700'
                      } disabled:opacity-50`}
                      title={`Regenerate Variant ${previewVariant}`}
                    >
                      <RefreshCw className={`w-4 h-4 ${isRegenerating === previewVariant ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>
                <p className="text-lg font-medium text-gray-900 dark:text-white">
                  {previewVariant === 'A'
                    ? variantsData.variants.variantA.subject
                    : variantsData.variants.variantB.subject}
                </p>
              </div>

              {/* Content */}
              <div className="p-4 bg-white dark:bg-gray-800 max-h-80 overflow-y-auto">
                <div
                  className="email-preview"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeEmailHTML(previewVariant === 'A'
                      ? variantsData.variants.variantA.content
                      : variantsData.variants.variantB.content)
                  }}
                />
              </div>
            </div>

            {/* Regenerate Both */}
            <div className="flex justify-center">
              <button
                onClick={() => handleRegenerateVariant('both')}
                disabled={isRegenerating !== null}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 flex items-center gap-2"
              >
                <RotateCcw className={`w-4 h-4 ${isRegenerating === 'both' ? 'animate-spin' : ''}`} />
                Regenerate Both Variants
              </button>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => setStep('setup')}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Back to Setup
              </button>
              <button
                onClick={() => setStep('recipients')}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 flex items-center justify-center gap-2"
              >
                Select Recipients
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Recipients */}
        {step === 'recipients' && variantsData && (
          <div className="space-y-6">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Select Recipients
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Recipients will be randomly split between Variant A and Variant B for testing.
              </p>

              {/* Subscriber List */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {selectedSubscribers.length} subscriber(s) selected
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={selectAllSubscribers}
                      className="text-xs text-blue-600 hover:text-blue-700"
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
                    <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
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
                          className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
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
                  <p className="text-sm text-gray-500 py-2">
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
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-sm"
                />
              </div>
            </div>

            {/* Gmail Account Status */}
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
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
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

            {/* Summary */}
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-2">Campaign Summary</h3>
              <div className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                <p><strong>Total Recipients:</strong> {selectedSubscribers.length + (manualEmails.trim() ? manualEmails.split(/[,\n]/).filter(e => e.trim()).length : 0)}</p>
                <p><strong>Variant A Recipients:</strong> ~{Math.ceil((selectedSubscribers.length + (manualEmails.trim() ? manualEmails.split(/[,\n]/).filter(e => e.trim()).length : 0)) / 2)}</p>
                <p><strong>Variant B Recipients:</strong> ~{Math.floor((selectedSubscribers.length + (manualEmails.trim() ? manualEmails.split(/[,\n]/).filter(e => e.trim()).length : 0)) / 2)}</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={() => setStep('variants')}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Back to Variants
              </button>
              <button
                onClick={handleStartCampaign}
                disabled={isSending || !connectedGmailAccount || (selectedSubscribers.length === 0 && !manualEmails.trim())}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Starting Campaign...
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5" />
                    Start A/B Test
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Send Results */}
        {step === 'send' && campaignData && (
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-6 rounded-lg ${
                campaignData.sendResults?.failed === 0
                  ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                  : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                {campaignData.sendResults?.failed === 0 ? (
                  <CheckCircle className="w-8 h-8 text-green-500" />
                ) : (
                  <AlertCircle className="w-8 h-8 text-yellow-500" />
                )}
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                    A/B Test Campaign Started!
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    Campaign ID: {campaignData.campaignId}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="text-center p-3 bg-white dark:bg-gray-800 rounded-lg">
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{campaignData.stats.totalEmails}</p>
                  <p className="text-sm text-gray-500">Total Emails</p>
                </div>
                <div className="text-center p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{campaignData.stats.variantASent}</p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">Variant A</p>
                </div>
                <div className="text-center p-3 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                  <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">{campaignData.stats.variantBSent}</p>
                  <p className="text-sm text-purple-600 dark:text-purple-400">Variant B</p>
                </div>
              </div>

              {campaignData.sendResults && (
                <div className="flex gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>Sent: {campaignData.sendResults.sent}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span>Failed: {campaignData.sendResults.failed}</span>
                  </div>
                </div>
              )}
            </motion.div>

            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Next Steps
              </h4>
              <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">
                Wait for your recipients to interact with the emails (open, click), then analyze the results to see which variant performs better.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={resetCampaign}
                className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                Create New Campaign
              </button>
              <button
                onClick={handleAnalyzeCampaign}
                disabled={isAnalyzing}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <PieChart className="w-5 h-5" />
                    Analyze Results
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Analysis */}
        {step === 'analyze' && analysisData && (
          <div className="space-y-6">
            {/* Performance Grade */}
            <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white">Campaign Performance</h3>
                <p className="text-sm text-gray-500">Score: {analysisData.performance.score}/100</p>
              </div>
              <div className={`w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold ${getGradeColor(analysisData.performance.grade)}`}>
                {analysisData.performance.grade}
              </div>
            </div>

            {/* Winner */}
            <div className={`p-4 rounded-lg border-2 ${
              analysisData.abTestResults.winnerVariant === 'A'
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : analysisData.abTestResults.winnerVariant === 'B'
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                  : 'border-gray-300 bg-gray-50 dark:bg-gray-700/50'
            }`}>
              <div className="flex items-center gap-3 mb-2">
                <Award className={`w-6 h-6 ${
                  analysisData.abTestResults.winnerVariant === 'A'
                    ? 'text-blue-500'
                    : analysisData.abTestResults.winnerVariant === 'B'
                      ? 'text-purple-500'
                      : 'text-gray-400'
                }`} />
                <h4 className="font-bold text-gray-900 dark:text-white">
                  {analysisData.abTestResults.winner}
                </h4>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {analysisData.abTestResults.recommendation}
              </p>
              {analysisData.abTestResults.confidence > 0 && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-gray-500">Confidence:</span>
                  <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-600 rounded-full">
                    <div
                      className="h-full bg-green-500 rounded-full"
                      style={{ width: `${analysisData.abTestResults.confidence}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium">{analysisData.abTestResults.confidence}%</span>
                </div>
              )}
            </div>

            {/* Metrics Comparison */}
            <div className="grid grid-cols-2 gap-4">
              {/* Variant A */}
              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-3">Variant A</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Sent</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantA.sent}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Opens</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantA.opens}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Open Rate</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantA.openRate}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Clicks</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantA.clicks}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Click Rate</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantA.clickRate}%</span>
                  </div>
                </div>
              </div>

              {/* Variant B */}
              <div className="p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
                <h4 className="font-medium text-purple-800 dark:text-purple-200 mb-3">Variant B</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Sent</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantB.sent}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Opens</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantB.opens}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Open Rate</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantB.openRate}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Clicks</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantB.clicks}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Click Rate</span>
                    <span className="font-medium text-gray-900 dark:text-white">{analysisData.metrics.variantB.clickRate}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recommendations */}
            {analysisData.recommendations.length > 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4 border border-yellow-200 dark:border-yellow-800">
                <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-3 flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Recommendations
                </h4>
                <div className="space-y-3">
                  {analysisData.recommendations.slice(0, 3).map((rec, i) => (
                    <div key={i} className="text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          rec.priority === 'high' ? 'bg-red-100 text-red-700' :
                          rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {rec.priority}
                        </span>
                        <span className="font-medium text-gray-900 dark:text-white">{rec.category}</span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-400">{rec.issue}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={resetCampaign}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700"
              >
                Create New A/B Test
              </button>
              <button
                onClick={handleAnalyzeCampaign}
                disabled={isAnalyzing}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AIABTestingCampaign;
