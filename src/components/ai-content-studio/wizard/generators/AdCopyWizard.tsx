import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  Sparkles,
  Copy,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import axios from 'axios';
import GeneratorWizard from '../GeneratorWizard';
import ClientSelectionStep from '../steps/ClientSelectionStep';
import PremiumLoadingExperience from '../../loading/PremiumLoadingExperience';
import QualityAnalysisPanel from '../../results/QualityAnalysisPanel';
import AppliedIntelligencePanel from '../../results/AppliedIntelligencePanel';
import { analyzeContentQuality } from '../../hooks/useQualityAnalysis';
import { API_BASE_URL, getAuthHeaders } from '../../../../config/api';
import { useComprehensiveClientStore } from '../../../../stores/comprehensiveClientStore';
import { useBrandAssetsForContent } from '../../../../hooks/useBrandAssetsForContent';

interface AdCopyWizardProps {
  onBack: () => void;
  onComplete: () => void;
}

interface AdCopyFormData {
  product_name: string;
  product_description: string;
  pain_points: string;
  region: string;
  tone: string;
  language: string;
  platforms: string[];
  ab_testing: 'yes' | 'no';
  ad_goal: string;
  profession?: string;
  call_to_action?: string;
}

const wizardSteps = [
  { id: 'client', label: 'Select Client', description: 'Apply brand guidelines' },
  { id: 'details', label: 'Content Details', description: 'Describe your product' },
  { id: 'review', label: 'Review & Generate', description: 'Confirm and create' },
];

const availablePlatforms = [
  { id: 'google', name: 'Google Ads', icon: '🔍' },
  { id: 'facebook', name: 'Facebook Ads', icon: '📘' },
  { id: 'instagram', name: 'Instagram Ads', icon: '📸' },
  { id: 'linkedin', name: 'LinkedIn Ads', icon: '💼' },
];

const tones = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'professional', label: 'Professional' },
  { value: 'humorous', label: 'Humorous' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'inspirational', label: 'Inspirational' },
];

const adGoals = [
  { value: 'awareness', label: 'Brand Awareness' },
  { value: 'lead generation', label: 'Lead Generation' },
  { value: 'conversions', label: 'Conversions' },
  { value: 'engagement', label: 'Engagement' },
  { value: 'event promotion', label: 'Event Promotion' },
];

const languages = [
  'English', 'Spanish', 'French', 'German', 'Italian',
  'Portuguese', 'Hindi', 'Hinglish', 'Chinese', 'Japanese',
];

const AdCopyWizard: React.FC<AdCopyWizardProps> = ({ onBack, onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState<AdCopyFormData>({
    product_name: '',
    product_description: '',
    pain_points: '',
    region: '',
    tone: 'professional',
    language: 'English',
    platforms: ['google'],
    ab_testing: 'no',
    ad_goal: 'conversions',
    profession: '',
    call_to_action: '',
  });

  // Get client and brand data
  const { clients } = useComprehensiveClientStore();
  const { guidelines } = useBrandAssetsForContent();

  const selectedClient = useMemo(() => {
    return clients.find(c => c.id === selectedClientId);
  }, [clients, selectedClientId]);

  // Brand context for display
  const brandContext = useMemo(() => {
    return {
      clientName: selectedClient?.name || selectedClient?.company,
      brandVoice: guidelines?.description,
      industry: selectedClient?.industry,
      targetAudience: selectedClient?.business?.target_audience || (selectedClient?.business as any)?.targetAudience,
      targetKeywords: selectedClient?.business?.target_keywords || (selectedClient?.business as any)?.targetKeywords || [],
      phrasesAvoided: guidelines?.doNotUse?.length || 0,
      platforms: formData.platforms,
    };
  }, [selectedClient, guidelines, formData.platforms]);

  const handleInputChange = (field: keyof AdCopyFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const togglePlatform = (platformId: string) => {
    setFormData(prev => {
      const current = prev.platforms;
      if (current.includes(platformId)) {
        return { ...prev, platforms: current.filter(p => p !== platformId) };
      }
      return { ...prev, platforms: [...current, platformId] };
    });
  };

  // Validation
  const isStep1Valid = true; // Client selection is optional
  const isStep2Valid =
    formData.product_name.length >= 2 &&
    formData.product_description.length >= 10 &&
    formData.pain_points.length >= 10 &&
    formData.region.length >= 2 &&
    formData.platforms.length >= 1;
  const isStep3Valid = isStep2Valid;

  const canProceed = useMemo(() => {
    if (currentStep === 0) return isStep1Valid;
    if (currentStep === 1) return isStep2Valid;
    if (currentStep === 2) return isStep3Valid;
    return false;
  }, [currentStep, isStep1Valid, isStep2Valid, isStep3Valid]);

  // Generate content
  const handleGenerate = async () => {
    setError('');
    setIsGenerating(true);

    try {
      const requestData = {
        product_name: formData.product_name,
        product_description: formData.product_description,
        pain_points: formData.pain_points,
        region: formData.region,
        tone: formData.tone,
        language: formData.language,
        platforms: formData.platforms,
        ab_testing: formData.ab_testing,
        ad_goal: formData.ad_goal,
        ...(formData.profession && { profession: formData.profession }),
        ...(formData.call_to_action && { call_to_action: formData.call_to_action }),
      };

      const response = await axios.post(
        `${API_BASE_URL}/content/generate-ad-copy`,
        requestData,
        {
          headers: getAuthHeaders() as any,
          withCredentials: true,
          timeout: 600000,
        }
      );

      setGeneratedContent(response.data.data || response.data);
      setShowResults(true);
    } catch (err: any) {
      console.error('Generation error:', err);
      setError(err.response?.data?.error || 'Failed to generate content. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // Calculate quality scores for results
  const qualityScores = useMemo(() => {
    if (!generatedContent?.platforms) return null;

    // Get first platform content for analysis
    const firstPlatform = Object.values(generatedContent.platforms)[0] as any;
    const content = firstPlatform?.main_copy?.content || '';

    return analyzeContentQuality({
      content,
      platform: formData.platforms[0],
      doNotUsePhrases: guidelines?.doNotUse || [],
      targetKeywords: brandContext.targetKeywords,
    });
  }, [generatedContent, formData.platforms, guidelines, brandContext.targetKeywords]);

  // Show loading experience
  if (isGenerating) {
    return (
      <div className="min-h-screen p-6 lg:p-8 flex items-center justify-center">
        <PremiumLoadingExperience
          generatorType="ad-copy"
          title="Generating Ad Copy"
          clientName={brandContext.clientName}
          platformCount={formData.platforms.length}
        />
      </div>
    );
  }

  // Show results
  if (showResults && generatedContent) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen p-6 lg:p-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Ad Copy Generated!</h1>
              <p className="text-gray-400">{formData.product_name}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setShowResults(false);
                setGeneratedContent(null);
                setCurrentStep(1);
              }}
              className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-gray-300 hover:bg-white/10 transition-all flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Generate Again
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onComplete}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all flex items-center gap-2"
            >
              <CheckCircle className="w-4 h-4" />
              Done
            </motion.button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content - Generated Copy */}
          <div className="lg:col-span-2 space-y-6">
            {Object.entries(generatedContent.platforms || {}).map(([platform, data]: [string, any]) => (
              <motion.div
                key={platform}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">
                      {availablePlatforms.find(p => p.id === platform)?.icon || '📢'}
                    </span>
                    <h3 className="text-lg font-semibold text-white capitalize">
                      {availablePlatforms.find(p => p.id === platform)?.name || platform}
                    </h3>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => navigator.clipboard.writeText(data.main_copy?.content || '')}
                    className="p-2 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    <Copy className="w-4 h-4 text-gray-400" />
                  </motion.button>
                </div>

                {/* Main Copy */}
                <div className="bg-white/5 rounded-xl p-4 mb-4">
                  <p className="text-sm text-gray-400 mb-2">Main Copy</p>
                  <p className="text-white whitespace-pre-wrap">{data.main_copy?.content}</p>
                </div>

                {/* A/B Variations */}
                {data.ab_variations && data.ab_variations.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium text-gray-400">A/B Test Variations</p>
                    {data.ab_variations.map((variant: any, idx: number) => (
                      <div key={idx} className="bg-white/5 rounded-xl p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-purple-400 font-medium">
                            Variant {String.fromCharCode(65 + idx)}
                          </span>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => navigator.clipboard.writeText(variant.content || '')}
                            className="p-1 hover:bg-white/10 rounded transition-colors"
                          >
                            <Copy className="w-3 h-3 text-gray-500" />
                          </motion.button>
                        </div>
                        <p className="text-gray-300 text-sm whitespace-pre-wrap">{variant.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Sidebar - Analysis */}
          <div className="space-y-6">
            {qualityScores && <QualityAnalysisPanel scores={qualityScores} />}
            <AppliedIntelligencePanel
              context={brandContext}
              generatorType="ad-copy"
            />
          </div>
        </div>
      </motion.div>
    );
  }

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <ClientSelectionStep
            selectedClientId={selectedClientId}
            onClientSelect={setSelectedClientId}
            generatorType="ad-copy"
          />
        );

      case 1:
        return (
          <div className="space-y-6">
            {/* Product Info */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Product Information</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Product/Service Name *
                  </label>
                  <input
                    type="text"
                    value={formData.product_name}
                    onChange={(e) => handleInputChange('product_name', e.target.value)}
                    placeholder="e.g., AI Content Generator"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Product Description *
                  </label>
                  <textarea
                    value={formData.product_description}
                    onChange={(e) => handleInputChange('product_description', e.target.value)}
                    placeholder="Describe your product or service in detail..."
                    rows={3}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Pain Points / Problems Solved *
                  </label>
                  <textarea
                    value={formData.pain_points}
                    onChange={(e) => handleInputChange('pain_points', e.target.value)}
                    placeholder="What problems does your product solve for customers?"
                    rows={3}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Target & Platforms */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Target & Platforms</h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Target Region *
                    </label>
                    <input
                      type="text"
                      value={formData.region}
                      onChange={(e) => handleInputChange('region', e.target.value)}
                      placeholder="e.g., United States"
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      Target Audience
                    </label>
                    <input
                      type="text"
                      value={formData.profession}
                      onChange={(e) => handleInputChange('profession', e.target.value)}
                      placeholder="e.g., Marketing managers"
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Platforms *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {availablePlatforms.map((platform) => (
                      <button
                        key={platform.id}
                        onClick={() => togglePlatform(platform.id)}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                          formData.platforms.includes(platform.id)
                            ? 'bg-purple-500/20 border-purple-500/50 text-white'
                            : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/20'
                        }`}
                      >
                        <span className="text-xl">{platform.icon}</span>
                        <span className="text-sm font-medium">{platform.name}</span>
                        {formData.platforms.includes(platform.id) && (
                          <CheckCircle className="w-4 h-4 text-purple-400 ml-auto" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Style & Settings */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Style & Settings</h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Tone</label>
                    <select
                      value={formData.tone}
                      onChange={(e) => handleInputChange('tone', e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                    >
                      {tones.map((tone) => (
                        <option key={tone.value} value={tone.value} className="bg-gray-900">
                          {tone.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Ad Goal</label>
                    <select
                      value={formData.ad_goal}
                      onChange={(e) => handleInputChange('ad_goal', e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                    >
                      {adGoals.map((goal) => (
                        <option key={goal.value} value={goal.value} className="bg-gray-900">
                          {goal.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">Language</label>
                    <select
                      value={formData.language}
                      onChange={(e) => handleInputChange('language', e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                    >
                      {languages.map((lang) => (
                        <option key={lang} value={lang} className="bg-gray-900">
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">A/B Testing</label>
                    <select
                      value={formData.ab_testing}
                      onChange={(e) => handleInputChange('ab_testing', e.target.value)}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-purple-500 transition-colors"
                    >
                      <option value="no" className="bg-gray-900">No</option>
                      <option value="yes" className="bg-gray-900">Yes - Generate variations</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Call to Action (optional)
                  </label>
                  <input
                    type="text"
                    value={formData.call_to_action}
                    onChange={(e) => handleInputChange('call_to_action', e.target.value)}
                    placeholder="e.g., Sign up free, Learn more"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            {/* Review Summary */}
            <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Review Your Request</h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-gray-500 mb-1">Product</p>
                    <p className="text-white font-medium">{formData.product_name}</p>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-gray-500 mb-1">Region</p>
                    <p className="text-white font-medium">{formData.region}</p>
                  </div>
                </div>

                <div className="bg-white/5 rounded-xl p-4">
                  <p className="text-xs text-gray-500 mb-1">Platforms</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.platforms.map((p) => (
                      <span
                        key={p}
                        className="px-3 py-1 bg-purple-500/20 border border-purple-500/30 rounded-full text-sm text-purple-300"
                      >
                        {availablePlatforms.find((pl) => pl.id === p)?.name || p}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-gray-500 mb-1">Tone</p>
                    <p className="text-white font-medium capitalize">{formData.tone}</p>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-gray-500 mb-1">Goal</p>
                    <p className="text-white font-medium capitalize">{formData.ad_goal}</p>
                  </div>
                  <div className="bg-white/5 rounded-xl p-4">
                    <p className="text-xs text-gray-500 mb-1">A/B Testing</p>
                    <p className="text-white font-medium">{formData.ab_testing === 'yes' ? 'Enabled' : 'Disabled'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* What Will Be Applied */}
            {selectedClientId && (
              <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                  <h3 className="text-lg font-semibold text-white">AI Intelligence Applied</h3>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {brandContext.brandVoice && (
                    <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-300">Brand voice guidelines</span>
                    </div>
                  )}
                  {brandContext.industry && (
                    <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-300">Industry optimization</span>
                    </div>
                  )}
                  {brandContext.targetKeywords.length > 0 && (
                    <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-300">{brandContext.targetKeywords.length} keywords targeted</span>
                    </div>
                  )}
                  {brandContext.phrasesAvoided > 0 && (
                    <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-sm text-gray-300">{brandContext.phrasesAvoided} phrases avoided</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-gray-300">Platform-specific formatting</span>
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-white/5 rounded-lg">
                    <CheckCircle className="w-4 h-4 text-green-400" />
                    <span className="text-sm text-gray-300">Character limits optimized</span>
                  </div>
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <GeneratorWizard
      title="Ad Copy Generator"
      subtitle="Create high-converting ad copy for multiple platforms"
      icon={
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
          <Target className="w-6 h-6 text-white" />
        </div>
      }
      steps={wizardSteps}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      onBack={onBack}
      onGenerate={handleGenerate}
      isGenerating={isGenerating}
      canProceed={canProceed}
    >
      {renderStepContent()}
    </GeneratorWizard>
  );
};

export default AdCopyWizard;
