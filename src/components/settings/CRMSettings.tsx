import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';

const CRMSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { crm } = settings;

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }; }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true); setSaveError(null); setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateCRM(data);
      if (response.success) { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 2000); }
      else { setSaveError(response.error || 'Failed to save'); }
    } catch { setSaveError('Failed to save'); } finally { setSaving(false); }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof crm, value: any) => {
    updateSettings('crm', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  ];

  const assignmentRules = [
    { value: 'round-robin', label: 'Round Robin', description: 'Distribute leads evenly across team' },
    { value: 'load-balanced', label: 'Load Balanced', description: 'Assign based on current workload' },
    { value: 'manual', label: 'Manual', description: 'Manually assign each lead' },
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
      {/* Lead Management */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Users" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Lead Management</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Icon name="Target" className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <div className="text-white font-medium">Lead Scoring</div>
                <div className="text-gray-400 text-sm">Enable AI-powered lead scoring</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={crm.leadScoring}
              onChange={(e) => handleInputChange('leadScoring', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="UserPlus" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Auto Assignment</div>
                <div className="text-gray-400 text-sm">Automatically assign new leads</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={crm.autoAssignment}
              onChange={(e) => handleInputChange('autoAssignment', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="Copy" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Duplicate Detection</div>
                <div className="text-gray-400 text-sm">Find and merge duplicates</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={crm.duplicateDetection}
              onChange={(e) => handleInputChange('duplicateDetection', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Icon name="Bell" className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <div className="text-white font-medium">Activity Reminders</div>
                <div className="text-gray-400 text-sm">Get follow-up reminders</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={crm.activityReminders}
              onChange={(e) => handleInputChange('activityReminders', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>
        </div>

        {crm.autoAssignment && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Assignment Rules
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {assignmentRules.map((rule) => (
                <motion.div
                  key={rule.value}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleInputChange('assignmentRules', rule.value)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    crm.assignmentRules === rule.value
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <div className="font-medium text-white mb-1">{rule.label}</div>
                  <div className="text-xs text-gray-400">{rule.description}</div>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        {crm.activityReminders && (
          <div className="mt-6">
            <label className="block text-sm font-medium text-gray-300 mb-3">
              Reminder Frequency
            </label>
            <div className="grid grid-cols-2 gap-3">
              {['daily', 'weekly'].map((freq) => (
                <motion.div
                  key={freq}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleInputChange('reminderFrequency', freq)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all text-center ${
                    crm.reminderFrequency === freq
                      ? 'border-purple-500 bg-purple-500/10'
                      : 'border-gray-700 hover:border-gray-600'
                  }`}
                >
                  <span className="text-white capitalize">{freq}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>

      {/* Deal Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="DollarSign" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Deal Settings</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Currency
            </label>
            <select
              value={crm.defaultDealCurrency}
              onChange={(e) => handleInputChange('defaultDealCurrency', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              {currencies.map((currency) => (
                <option key={currency.code} value={currency.code} className="bg-gray-800">
                  {currency.symbol} {currency.name} ({currency.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Tax Rate (%)
            </label>
            <input
              type="number"
              value={crm.defaultTaxRate}
              onChange={(e) => handleInputChange('defaultTaxRate', parseFloat(e.target.value) || 0)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              min="0"
              max="100"
              step="0.1"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Icon name="AlertTriangle" className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <div className="text-white font-medium">Deal Rotting</div>
                <div className="text-gray-400 text-sm">Alert when deals become stale</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={crm.dealRotting}
              onChange={(e) => handleInputChange('dealRotting', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          {crm.dealRotting && (
            <div className="mt-4 ml-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Days Until Deal Rots
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="7"
                  max="90"
                  value={crm.dealRottingDays}
                  onChange={(e) => handleInputChange('dealRottingDays', parseInt(e.target.value))}
                  className="flex-1"
                />
                <span className="text-white font-mono w-12 text-center">{crm.dealRottingDays}d</span>
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Quote Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="FileText" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Quote & Proposal Settings</h3>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Quote Validity (Days)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="range"
                min="7"
                max="90"
                value={crm.quoteValidityDays}
                onChange={(e) => handleInputChange('quoteValidityDays', parseInt(e.target.value))}
                className="flex-1"
              />
              <span className="text-white font-mono w-12 text-center">{crm.quoteValidityDays}d</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Terms & Conditions
            </label>
            <textarea
              value={crm.quoteTerms}
              onChange={(e) => handleInputChange('quoteTerms', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Enter default terms and conditions for quotes..."
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default CRMSettings;
