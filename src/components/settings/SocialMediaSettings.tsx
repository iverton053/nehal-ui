import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';

const SocialMediaSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { socialMedia } = settings;
  const [newHashtag, setNewHashtag] = useState('');
  const [newCategory, setNewCategory] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }; }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true); setSaveError(null); setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateSocialMedia(data);
      if (response.success) { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 2000); }
      else { setSaveError(response.error || 'Failed to save'); }
    } catch { setSaveError('Failed to save'); } finally { setSaving(false); }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof socialMedia, value: any) => {
    updateSettings('socialMedia', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const addHashtag = () => {
    if (newHashtag.trim() && !socialMedia.defaultHashtags.includes(newHashtag.trim())) {
      const tag = newHashtag.trim().startsWith('#') ? newHashtag.trim() : `#${newHashtag.trim()}`;
      handleInputChange('defaultHashtags', [...socialMedia.defaultHashtags, tag]);
      setNewHashtag('');
    }
  };

  const removeHashtag = (tag: string) => {
    handleInputChange('defaultHashtags', socialMedia.defaultHashtags.filter(t => t !== tag));
  };

  const addCategory = () => {
    if (newCategory.trim() && !socialMedia.contentCategories.includes(newCategory.trim())) {
      handleInputChange('contentCategories', [...socialMedia.contentCategories, newCategory.trim()]);
      setNewCategory('');
    }
  };

  const removeCategory = (category: string) => {
    handleInputChange('contentCategories', socialMedia.contentCategories.filter(c => c !== category));
  };

  const watermarkPositions = [
    { value: 'top-left', label: 'Top Left' },
    { value: 'top-right', label: 'Top Right' },
    { value: 'bottom-left', label: 'Bottom Left' },
    { value: 'bottom-right', label: 'Bottom Right' },
  ];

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
      {/* Posting Preferences */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Share2" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Posting Preferences</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Icon name="Calendar" className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-white font-medium">Auto Schedule</div>
                <div className="text-gray-400 text-sm">Automatically schedule posts</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={socialMedia.autoSchedule}
              onChange={(e) => handleInputChange('autoSchedule', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="Clock" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Best Time to Post</div>
                <div className="text-gray-400 text-sm">AI-optimized posting times</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={socialMedia.bestTimeToPost}
              onChange={(e) => handleInputChange('bestTimeToPost', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Copy" className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">Cross-Post</div>
                <div className="text-gray-400 text-sm">Post to multiple platforms</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={socialMedia.crossPost}
              onChange={(e) => handleInputChange('crossPost', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="Link2" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Shorten URLs</div>
                <div className="text-gray-400 text-sm">Auto-shorten links in posts</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={socialMedia.shortenUrls}
              onChange={(e) => handleInputChange('shortenUrls', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-pink-500/20 rounded-lg">
                <Icon name="CheckCircle" className="w-5 h-5 text-pink-400" />
              </div>
              <div>
                <div className="text-white font-medium">Auto Approve</div>
                <div className="text-gray-400 text-sm">Skip approval workflow</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={socialMedia.autoApprove}
              onChange={(e) => handleInputChange('autoApprove', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Default Caption Length
          </label>
          <div className="flex items-center space-x-4">
            <input
              type="range"
              min="50"
              max="500"
              value={socialMedia.defaultCaptionLength}
              onChange={(e) => handleInputChange('defaultCaptionLength', parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="text-white font-mono w-16 text-center">{socialMedia.defaultCaptionLength}</span>
          </div>
        </div>
      </motion.div>

      {/* Image Watermark */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Image" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Image Watermark</h3>
        </div>

        <label className="flex items-center space-x-3 mb-6 cursor-pointer">
          <input
            type="checkbox"
            checked={socialMedia.watermarkImages}
            onChange={(e) => handleInputChange('watermarkImages', e.target.checked)}
            className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
          />
          <span className="text-white">Add watermark to uploaded images</span>
        </label>

        {socialMedia.watermarkImages && (
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Watermark Position
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {watermarkPositions.map((pos) => (
                <motion.div
                  key={pos.value}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleInputChange('watermarkPosition', pos.value)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all text-center ${
                    socialMedia.watermarkPosition === pos.value
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <span className="text-white text-sm">{pos.label}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Default Hashtags */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Hash" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Default Hashtags</h3>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newHashtag}
            onChange={(e) => setNewHashtag(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addHashtag()}
            className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            placeholder="Add hashtag..."
          />
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={addHashtag}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Add
          </motion.button>
        </div>

        <div className="flex flex-wrap gap-2">
          {socialMedia.defaultHashtags.map((tag) => (
            <span
              key={tag}
              className="px-3 py-1 bg-purple-500/20 text-purple-300 rounded-full text-sm flex items-center gap-2"
            >
              {tag}
              <button
                onClick={() => removeHashtag(tag)}
                className="hover:text-red-400 transition-colors"
              >
                <Icon name="X" className="w-3 h-3" />
              </button>
            </span>
          ))}
          {socialMedia.defaultHashtags.length === 0 && (
            <span className="text-gray-500 text-sm">No default hashtags configured</span>
          )}
        </div>
      </motion.div>

      {/* Content Categories */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="FolderOpen" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Content Categories</h3>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addCategory()}
            className="flex-1 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            placeholder="Add category..."
          />
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={addCategory}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            Add
          </motion.button>
        </div>

        <div className="flex flex-wrap gap-2">
          {socialMedia.contentCategories.map((category) => (
            <span
              key={category}
              className="px-3 py-1 bg-blue-500/20 text-blue-300 rounded-full text-sm flex items-center gap-2"
            >
              {category}
              <button
                onClick={() => removeCategory(category)}
                className="hover:text-red-400 transition-colors"
              >
                <Icon name="X" className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default SocialMediaSettings;
