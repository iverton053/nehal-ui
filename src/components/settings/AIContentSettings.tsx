import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';

const AIContentSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { aiContent } = settings;
  const [newKeyword, setNewKeyword] = useState('');
  const [newAvoidKeyword, setNewAvoidKeyword] = useState('');

  // Save status state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateAIContent(data);
      if (response.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      } else {
        setSaveError(response.error || 'Failed to save');
      }
    } catch {
      setSaveError('Failed to save');
    } finally {
      setSaving(false);
    }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof aiContent, value: any) => {
    updateSettings('aiContent', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const toneOptions = [
    { value: 'professional', label: 'Professional', icon: 'Briefcase', description: 'Formal and business-like' },
    { value: 'casual', label: 'Casual', icon: 'Coffee', description: 'Relaxed and conversational' },
    { value: 'formal', label: 'Formal', icon: 'GraduationCap', description: 'Highly formal and proper' },
    { value: 'friendly', label: 'Friendly', icon: 'Heart', description: 'Warm and approachable' },
    { value: 'persuasive', label: 'Persuasive', icon: 'Target', description: 'Compelling and action-oriented' },
  ];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ja', name: 'Japanese' },
    { code: 'zh', name: 'Chinese' },
    { code: 'hi', name: 'Hindi' },
    { code: 'ar', name: 'Arabic' },
  ];

  const addKeyword = (type: 'include' | 'avoid') => {
    const keyword = type === 'include' ? newKeyword : newAvoidKeyword;
    const field = type === 'include' ? 'keywordsToInclude' : 'keywordsToAvoid';
    const currentList = type === 'include' ? aiContent.keywordsToInclude : aiContent.keywordsToAvoid;

    if (keyword.trim() && !currentList.includes(keyword.trim())) {
      handleInputChange(field, [...currentList, keyword.trim()]);
      type === 'include' ? setNewKeyword('') : setNewAvoidKeyword('');
    }
  };

  const removeKeyword = (keyword: string, type: 'include' | 'avoid') => {
    const field = type === 'include' ? 'keywordsToInclude' : 'keywordsToAvoid';
    const currentList = type === 'include' ? aiContent.keywordsToInclude : aiContent.keywordsToAvoid;
    handleInputChange(field, currentList.filter(k => k !== keyword));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {(saving || saveError || saveSuccess) && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className={`p-3 rounded-lg flex items-center space-x-2 ${saveError ? 'bg-red-500/20 border border-red-500/30' : saveSuccess ? 'bg-green-500/20 border border-green-500/30' : 'bg-blue-500/20 border border-blue-500/30'}`}>
          {saving && <Icon name="Loader" className="w-4 h-4 text-blue-400 animate-spin" />}
          {saveSuccess && <Icon name="CheckCircle" className="w-4 h-4 text-green-400" />}
          {saveError && <Icon name="AlertCircle" className="w-4 h-4 text-red-400" />}
          <span className={`text-sm ${saveError ? 'text-red-300' : saveSuccess ? 'text-green-300' : 'text-blue-300'}`}>
            {saving ? 'Saving...' : saveSuccess ? 'Settings saved' : saveError}
          </span>
        </motion.div>
      )}
      {/* Tone & Voice */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Sparkles" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Tone & Voice</h3>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-3">
            Default Tone
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {toneOptions.map((tone) => (
              <motion.div
                key={tone.value}
                whileHover={{ scale: 1.02 }}
                onClick={() => handleInputChange('defaultTone', tone.value)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  aiContent.defaultTone === tone.value
                    ? 'border-purple-500 bg-purple-500/10'
                    : 'border-gray-700 hover:border-gray-600'
                }`}
              >
                <div className="text-center">
                  <Icon name={tone.icon} className={`w-6 h-6 mx-auto mb-2 ${
                    aiContent.defaultTone === tone.value ? 'text-purple-400' : 'text-gray-400'
                  }`} />
                  <div className="font-medium text-white text-sm">{tone.label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Brand Voice Description
            </label>
            <textarea
              value={aiContent.brandVoice}
              onChange={(e) => handleInputChange('brandVoice', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Describe your brand voice (e.g., 'We're innovative, approachable, and expert...')"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Target Audience
            </label>
            <textarea
              value={aiContent.targetAudience}
              onChange={(e) => handleInputChange('targetAudience', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Describe your target audience (e.g., 'Small business owners aged 30-50...')"
            />
          </div>
        </div>
      </motion.div>

      {/* Generation Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Settings2" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Generation Settings</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Language
            </label>
            <select
              value={aiContent.defaultLanguage}
              onChange={(e) => handleInputChange('defaultLanguage', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              {languages.map((lang) => (
                <option key={lang.code} value={lang.code} className="bg-gray-800">
                  {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Max Tokens (Length)
            </label>
            <input
              type="number"
              value={aiContent.maxTokens}
              onChange={(e) => {
                const value = parseInt(e.target.value);
                // Clamp value between 100 and 4000
                const clampedValue = isNaN(value) ? 500 : Math.min(4000, Math.max(100, value));
                handleInputChange('maxTokens', clampedValue);
              }}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="100"
              max="4000"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Creativity Level
          </label>
          <div className="flex items-center space-x-4">
            <span className="text-gray-400 text-sm">Conservative</span>
            <input
              type="range"
              min="0"
              max="100"
              value={aiContent.creativityLevel}
              onChange={(e) => handleInputChange('creativityLevel', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="text-gray-400 text-sm">Creative</span>
            <span className="text-white font-mono w-12 text-center">{aiContent.creativityLevel}%</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Higher values produce more creative but less predictable content
          </p>
        </div>
      </motion.div>

      {/* Content Options */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="ToggleLeft" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Content Options</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="Smile" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Include Emoji</div>
                <div className="text-gray-400 text-sm">Add emojis to content</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContent.includeEmoji}
              onChange={(e) => handleInputChange('includeEmoji', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="MousePointerClick" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Include CTA</div>
                <div className="text-gray-400 text-sm">Add call-to-action</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContent.includeCTA}
              onChange={(e) => handleInputChange('includeCTA', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Icon name="Hash" className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-white font-medium">Auto Hashtags</div>
                <div className="text-gray-400 text-sm">Suggest relevant hashtags</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContent.autoSuggestHashtags}
              onChange={(e) => handleInputChange('autoSuggestHashtags', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Search" className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">SEO Optimization</div>
                <div className="text-gray-400 text-sm">Optimize for search engines</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContent.seoOptimization}
              onChange={(e) => handleInputChange('seoOptimization', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Icon name="Shield" className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <div className="text-white font-medium">Plagiarism Check</div>
                <div className="text-gray-400 text-sm">Check for duplicate content</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={aiContent.plagiarismCheck}
              onChange={(e) => handleInputChange('plagiarismCheck', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>

        {aiContent.includeCTA && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default CTA Text
            </label>
            <input
              type="text"
              value={aiContent.defaultCTA}
              onChange={(e) => handleInputChange('defaultCTA', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              placeholder="Learn More"
            />
          </div>
        )}
      </motion.div>

      {/* Keywords */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Key" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Keyword Management</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Keywords to Include */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Keywords to Include
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addKeyword('include')}
                className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                placeholder="Add keyword..."
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => addKeyword('include')}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                Add
              </motion.button>
            </div>
            <div className="flex flex-wrap gap-2 min-h-[40px]">
              {aiContent.keywordsToInclude.map((keyword) => (
                <span
                  key={keyword}
                  className="px-3 py-1 bg-green-500/20 text-green-300 rounded-full text-sm flex items-center gap-2"
                >
                  {keyword}
                  <button
                    onClick={() => removeKeyword(keyword, 'include')}
                    className="hover:text-red-400 transition-colors"
                  >
                    <Icon name="X" className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Keywords to Avoid */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Keywords to Avoid
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newAvoidKeyword}
                onChange={(e) => setNewAvoidKeyword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addKeyword('avoid')}
                className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                placeholder="Add keyword..."
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => addKeyword('avoid')}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Add
              </motion.button>
            </div>
            <div className="flex flex-wrap gap-2 min-h-[40px]">
              {aiContent.keywordsToAvoid.map((keyword) => (
                <span
                  key={keyword}
                  className="px-3 py-1 bg-red-500/20 text-red-300 rounded-full text-sm flex items-center gap-2"
                >
                  {keyword}
                  <button
                    onClick={() => removeKeyword(keyword, 'avoid')}
                    className="hover:text-red-400 transition-colors"
                  >
                    <Icon name="X" className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default AIContentSettings;
