import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useSettingsStore } from '../../stores/settingsStore';
import { settingsApiService } from '../../services/settingsApiService';
import Icon from '../Icon';

const FinancialSettings: React.FC = () => {
  const { settings, updateSettings } = useSettingsStore();
  const { financial } = settings;
  const [newReminderDay, setNewReminderDay] = useState('');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const saveTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => { return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); }; }, []);

  const saveToBackend = useCallback(async (data: any) => {
    setSaving(true); setSaveError(null); setSaveSuccess(false);
    try {
      const response = await settingsApiService.updateFinancial(data);
      if (response.success) { setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 2000); }
      else { setSaveError(response.error || 'Failed to save'); }
    } catch { setSaveError('Failed to save'); } finally { setSaving(false); }
  }, []);

  const debouncedSave = useCallback((data: any) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => saveToBackend(data), 500);
  }, [saveToBackend]);

  const handleInputChange = (field: keyof typeof financial, value: any) => {
    updateSettings('financial', { [field]: value });
    debouncedSave({ [field]: value });
  };

  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  ];

  const addReminderDay = () => {
    const day = parseInt(newReminderDay);
    if (day > 0 && day <= 90 && !financial.reminderDays.includes(day)) {
      const updatedDays = [...financial.reminderDays, day].sort((a, b) => b - a);
      handleInputChange('reminderDays', updatedDays);
      setNewReminderDay('');
    }
  };

  const removeReminderDay = (day: number) => {
    handleInputChange('reminderDays', financial.reminderDays.filter(d => d !== day));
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
      {/* Currency & Tax */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="DollarSign" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Currency & Tax</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Default Currency
            </label>
            <select
              value={financial.defaultCurrency}
              onChange={(e) => handleInputChange('defaultCurrency', e.target.value)}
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
              Tax/GST Number
            </label>
            <input
              type="text"
              value={financial.taxNumber}
              onChange={(e) => handleInputChange('taxNumber', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
              placeholder="GST123456789"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <Icon name="Percent" className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <div className="text-white font-medium">Enable Tax</div>
                <div className="text-gray-400 text-sm">Apply tax to invoices by default</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={financial.taxEnabled}
              onChange={(e) => handleInputChange('taxEnabled', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          {financial.taxEnabled && (
            <div className="mt-4 ml-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Default Tax Rate (%)
              </label>
              <input
                type="number"
                value={financial.defaultTaxRate}
                onChange={(e) => handleInputChange('defaultTaxRate', parseFloat(e.target.value) || 0)}
                className="w-full max-w-xs px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                min="0"
                max="100"
                step="0.1"
              />
            </div>
          )}
        </div>
      </motion.div>

      {/* Invoice Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="FileText" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Invoice Settings</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Invoice Prefix
            </label>
            <input
              type="text"
              value={financial.invoicePrefix}
              onChange={(e) => handleInputChange('invoicePrefix', e.target.value)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 font-mono"
              placeholder="INV-"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Starting Number
            </label>
            <input
              type="number"
              value={financial.invoiceStartNumber}
              onChange={(e) => handleInputChange('invoiceStartNumber', parseInt(e.target.value) || 1)}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 font-mono"
              min="1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Payment Terms (Days)
            </label>
            <select
              value={financial.paymentTermsDays}
              onChange={(e) => handleInputChange('paymentTermsDays', parseInt(e.target.value))}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
            >
              <option value={7} className="bg-gray-800">Net 7</option>
              <option value={15} className="bg-gray-800">Net 15</option>
              <option value={30} className="bg-gray-800">Net 30</option>
              <option value={45} className="bg-gray-800">Net 45</option>
              <option value={60} className="bg-gray-800">Net 60</option>
              <option value={90} className="bg-gray-800">Net 90</option>
            </select>
          </div>
        </div>

        <div className="mt-6 p-4 bg-gray-800/30 rounded-xl border border-gray-700/50">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-gray-400 text-sm">Sample Invoice Number:</span>
              <span className="text-white font-mono ml-2">
                {financial.invoicePrefix}{financial.invoiceStartNumber.toString().padStart(4, '0')}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Late Fees */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="Clock" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Late Fees & Reminders</h3>
        </div>

        <div className="space-y-6">
          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-red-500/20 rounded-lg">
                <Icon name="AlertCircle" className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <div className="text-white font-medium">Enable Late Fees</div>
                <div className="text-gray-400 text-sm">Automatically apply late fees to overdue invoices</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={financial.lateFeeEnabled}
              onChange={(e) => handleInputChange('lateFeeEnabled', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          {financial.lateFeeEnabled && (
            <div className="ml-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Late Fee Percentage (%)
              </label>
              <input
                type="number"
                value={financial.lateFeePercentage}
                onChange={(e) => handleInputChange('lateFeePercentage', parseFloat(e.target.value) || 0)}
                className="w-full max-w-xs px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                min="0"
                max="25"
                step="0.1"
              />
              <p className="text-xs text-gray-500 mt-1">Applied per month to overdue amount</p>
            </div>
          )}

          <label className="flex items-center justify-between p-4 rounded-xl border border-gray-700/50 hover:border-gray-600/50 transition-colors cursor-pointer">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Icon name="Bell" className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <div className="text-white font-medium">Auto Reminders</div>
                <div className="text-gray-400 text-sm">Send automatic payment reminders</div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={financial.autoReminders}
              onChange={(e) => handleInputChange('autoReminders', e.target.checked)}
              className="w-5 h-5 text-purple-600 bg-gray-800 border-gray-600 rounded focus:ring-purple-500 focus:ring-2"
            />
          </label>

          {financial.autoReminders && (
            <div className="ml-4">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Send Reminders (days before due)
              </label>
              <div className="flex gap-2 mb-3">
                <input
                  type="number"
                  value={newReminderDay}
                  onChange={(e) => setNewReminderDay(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addReminderDay()}
                  className="w-24 px-4 py-2 bg-gray-800/50 border border-gray-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500"
                  placeholder="Days"
                  min="1"
                  max="90"
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={addReminderDay}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  Add
                </motion.button>
              </div>
              <div className="flex flex-wrap gap-2">
                {financial.reminderDays.map((day) => (
                  <span
                    key={day}
                    className="px-3 py-1 bg-yellow-500/20 text-yellow-300 rounded-full text-sm flex items-center gap-2"
                  >
                    {day} days
                    <button
                      onClick={() => removeReminderDay(day)}
                      className="hover:text-red-400 transition-colors"
                    >
                      <Icon name="X" className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Payment Information */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-effect rounded-2xl p-6 border border-white/10"
      >
        <div className="flex items-center space-x-3 mb-6">
          <Icon name="CreditCard" className="w-5 h-5 text-purple-400" />
          <h3 className="text-lg font-semibold text-white">Payment Information</h3>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Bank Details
            </label>
            <textarea
              value={financial.bankDetails}
              onChange={(e) => handleInputChange('bankDetails', e.target.value)}
              rows={4}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Bank Name: ABC Bank&#10;Account Number: 123456789&#10;Routing Number: 987654321&#10;SWIFT: ABCDEFGH"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Payment Instructions
            </label>
            <textarea
              value={financial.paymentInstructions}
              onChange={(e) => handleInputChange('paymentInstructions', e.target.value)}
              rows={3}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Additional payment instructions for clients..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Invoice Footer
            </label>
            <textarea
              value={financial.invoiceFooter}
              onChange={(e) => handleInputChange('invoiceFooter', e.target.value)}
              rows={2}
              className="w-full px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 resize-none"
              placeholder="Thank you for your business!"
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default FinancialSettings;
