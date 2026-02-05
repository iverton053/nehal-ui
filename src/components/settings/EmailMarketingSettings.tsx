import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';
import { sanitizeEmailHTML } from '../../utils/sanitize';

const EmailMarketingSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { emailMarketing } = settings;
  const [showSignatureEditor, setShowSignatureEditor] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }; }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true); setSaveError(null); setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateEmailMarketing(data);
      if (response.success) { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 2000); }
      else { setSaveError(response.error || 'Failed to save'); }
    } catch { setSaveError('Failed to save'); } finally { setSaving(false); }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof emailMarketing, value: any) => {
    updateSettings('emailMarketing', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const timezones = [
    'UTC',
    'America/New_York',
    'America/Los_Angeles',
    'America/Chicago',
    'Europe/London',
    'Europe/Paris',
    'Asia/Tokyo',
    'Asia/Kolkata',
    'Australia/Sydney',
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
      {/* Sender Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Mail" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Sender Information</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default From Name
            </label>
            <input
              type="text"
              value={emailMarketing.defaultFromName}
              onChange={(e) => handleInputChange('defaultFromName', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              placeholder="Your Company Name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default From Email
            </label>
            <input
              type="email"
              value={emailMarketing.defaultFromEmail}
              onChange={(e) => handleInputChange('defaultFromEmail', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              placeholder="noreply@yourcompany.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Reply-To Email
            </label>
            <input
              type="email"
              value={emailMarketing.defaultReplyTo}
              onChange={(e) => handleInputChange('defaultReplyTo', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              placeholder="support@yourcompany.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Send Time
            </label>
            <input
              type="time"
              value={emailMarketing.defaultSendTime}
              onChange={(e) => handleInputChange('defaultSendTime', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            />
          </div>
        </div>
      </motion.div>

      {/* Email Signature */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Icon name="FileSignature" className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Email Signature</h3>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowSignatureEditor(!showSignatureEditor)}
            className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm hover:bg-gray-600 transition-colors"
          >
            {showSignatureEditor ? 'Preview' : 'Edit'}
          </motion.button>
        </div>

        {showSignatureEditor ? (
          <textarea
            value={emailMarketing.emailSignature}
            onChange={(e) => handleInputChange('emailSignature', e.target.value)}
            rows={6}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 font-mono text-sm"
            placeholder="Enter your email signature (HTML supported)..."
          />
        ) : (
          <div
            className="p-4 bg-gray-800/30 rounded-lg border border-gray-700/50 min-h-[100px]"
            dangerouslySetInnerHTML={{
              __html: sanitizeEmailHTML(emailMarketing.emailSignature || '<span class="text-gray-500">No signature configured</span>')
            }}
          />
        )}

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Unsubscribe Message
          </label>
          <input
            type="text"
            value={emailMarketing.unsubscribeMessage}
            onChange={(e) => handleInputChange('unsubscribeMessage', e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            placeholder="Unsubscribe message text"
          />
        </div>
      </motion.div>

      {/* Tracking & Analytics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="BarChart3" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Tracking & Analytics</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Icon name="Eye" className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-white font-medium">Track Opens</div>
                <div className="text-gray-400 text-sm">Track when emails are opened</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailMarketing.trackOpens}
              onChange={(e) => handleInputChange('trackOpens', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="MousePointerClick" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Track Clicks</div>
                <div className="text-gray-400 text-sm">Track link clicks in emails</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailMarketing.trackClicks}
              onChange={(e) => handleInputChange('trackClicks', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="CheckCheck" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Double Opt-In</div>
                <div className="text-gray-400 text-sm">Require email confirmation</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={emailMarketing.doubleOptIn}
              onChange={(e) => handleInputChange('doubleOptIn', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>
      </motion.div>

      {/* Sending Limits */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Gauge" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Sending Limits & Thresholds</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Daily Send Limit
            </label>
            <input
              type="number"
              value={emailMarketing.dailySendLimit}
              onChange={(e) => handleInputChange('dailySendLimit', parseInt(e.target.value) || 0)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="0"
            />
            <p className="text-xs text-gray-500 mt-1">Maximum emails per day</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Bounce Threshold (%)
            </label>
            <input
              type="number"
              value={emailMarketing.bounceThreshold}
              onChange={(e) => handleInputChange('bounceThreshold', parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="0"
              max="100"
              step="0.1"
            />
            <p className="text-xs text-gray-500 mt-1">Alert when bounce rate exceeds</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Spam Complaint Threshold (%)
            </label>
            <input
              type="number"
              value={emailMarketing.spamComplaintThreshold}
              onChange={(e) => handleInputChange('spamComplaintThreshold', parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="0"
              max="1"
              step="0.01"
            />
            <p className="text-xs text-gray-500 mt-1">Alert when spam rate exceeds</p>
          </div>
        </div>

        <div className="mt-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Timezone
          </label>
          <select
            value={emailMarketing.timezone}
            onChange={(e) => handleInputChange('timezone', e.target.value)}
            className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz} className="bg-gray-800">
                {tz}
              </option>
            ))}
          </select>
        </div>
      </motion.div>

      {/* Info Box */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="p-4 bg-blue-900/20 border border-blue-700/50 rounded-xl"
      >
        <div className="flex items-start space-x-3">
          <Icon name="Info" className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-200">
            <p className="font-medium mb-1">Email Deliverability Tips</p>
            <ul className="list-disc list-inside space-y-1 text-blue-300">
              <li>Keep bounce rates below 2% to maintain good sender reputation</li>
              <li>Monitor spam complaint rates - aim for less than 0.1%</li>
              <li>Use double opt-in for better list quality</li>
              <li>Set up SPF, DKIM, and DMARC records for your domain</li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default EmailMarketingSettings;
