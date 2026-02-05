import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import {
  X, Save, AlertTriangle, Target, DollarSign, Users, Calendar,
  Settings, MapPin, Clock, Globe, Loader2
} from 'lucide-react';
import axios from 'axios';
import { getAuthToken } from '../../utils/authStorage';
import DaypartingCalendar from './DaypartingCalendar';

interface Campaign {
  id: string;
  name: string;
  status: 'active' | 'paused' | 'draft' | 'completed' | 'ended';
  platform: string;
  objective: string;
  budget: {
    daily?: number;
    lifetime?: number;
    currency?: string;
  };
  targeting?: {
    locations?: string[];
    demographics?: {
      age_min?: number;
      age_max?: number;
      genders?: string[];
    };
    interests?: string[];
    behaviors?: string[];
  };
  schedule?: {
    start_date?: string;
    end_date?: string;
    time_zone?: string;
    ad_scheduling?: {
      enabled?: boolean;
      days_of_week?: number[];
      hours_of_day?: number[];
      selectedSlots?: string[];
    };
  };
  bidding?: {
    strategy?: string;
    target_cpa?: number;
    target_roas?: number;
  };
}

interface EditCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaignId: string | null;
  onSave?: (campaign: Campaign) => void;
}

const EditCampaignModal: React.FC<EditCampaignModalProps> = ({
  isOpen,
  onClose,
  campaignId,
  onSave
}) => {
  const [formData, setFormData] = useState<Partial<Campaign> | null>(null);
  const [originalData, setOriginalData] = useState<Partial<Campaign> | null>(null);
  const [activeTab, setActiveTab] = useTabState('edit-campaign-modal-tab', 'basic');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Fetch campaign data when modal opens
  useEffect(() => {
    if (isOpen && campaignId) {
      fetchCampaign();
    }
  }, [isOpen, campaignId]);

  const fetchCampaign = async () => {
    if (!campaignId) return;

    setLoading(true);
    try {
      const token = getAuthToken();
      const response = await axios.get(`/api/campaigns/${campaignId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const campaign = response.data.data || response.data;
      setFormData(campaign);
      setOriginalData(JSON.parse(JSON.stringify(campaign)));
      setErrors({});
      setUnsavedChanges(false);
    } catch (error: any) {
      console.error('Failed to fetch campaign:', error);
      setErrors({ fetch: error.response?.data?.error || 'Failed to load campaign data' });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (path: string, value: any) => {
    if (!formData) return;

    const keys = path.split('.');
    const updatedData = { ...formData };
    let current: any = updatedData;

    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) {
        current[keys[i]] = {};
      }
      current = current[keys[i]];
    }

    current[keys[keys.length - 1]] = value;
    setFormData(updatedData);
    setUnsavedChanges(true);

    // Clear error for this field
    if (errors[path]) {
      setErrors(prev => ({ ...prev, [path]: '' }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData?.name?.trim()) {
      newErrors['name'] = 'Campaign name is required';
    }

    if (!formData?.objective) {
      newErrors['objective'] = 'Campaign objective is required';
    }

    if (formData?.budget?.daily && formData.budget.daily <= 0) {
      newErrors['budget.daily'] = 'Daily budget must be greater than 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!formData || !campaignId) return;

    if (!validateForm()) return;

    setSaving(true);
    try {
      const token = getAuthToken();
      const response = await axios.put(`/api/campaigns/${campaignId}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        setUnsavedChanges(false);
        if (onSave) {
          onSave(response.data.data || response.data);
        }
        onClose();
      }
    } catch (error: any) {
      console.error('Failed to save campaign:', error);
      setErrors({ save: error.response?.data?.error || 'Failed to save campaign' });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (unsavedChanges) {
      if (window.confirm('You have unsaved changes. Are you sure you want to close?')) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  const tabs = [
    { id: 'basic', label: 'Basic Info', icon: Target },
    { id: 'targeting', label: 'Targeting', icon: Users },
    { id: 'budget', label: 'Budget & Bidding', icon: DollarSign },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const objectives = [
    { value: 'awareness', label: 'Brand Awareness' },
    { value: 'traffic', label: 'Traffic' },
    { value: 'engagement', label: 'Engagement' },
    { value: 'leads', label: 'Lead Generation' },
    { value: 'conversions', label: 'Conversions' },
    { value: 'sales', label: 'Sales' }
  ];

  const biddingStrategies = [
    { value: 'maximize_conversions', label: 'Maximize Conversions' },
    { value: 'maximize_clicks', label: 'Maximize Clicks' },
    { value: 'target_cpa', label: 'Target CPA' },
    { value: 'target_roas', label: 'Target ROAS' },
    { value: 'manual_cpc', label: 'Manual CPC' }
  ];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          onClick={handleCancel}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-4xl max-h-[90vh] bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <div className="flex items-center space-x-3">
              <Target className="w-6 h-6 text-purple-400" />
              <div>
                <h2 className="text-xl font-bold text-white">Edit Campaign</h2>
                <p className="text-gray-400 text-sm">{formData?.name || 'Loading...'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {unsavedChanges && (
                <div className="flex items-center space-x-2 text-yellow-400">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm">Unsaved changes</span>
                </div>
              )}
              <button
                onClick={handleCancel}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400 hover:text-white" />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center h-96">
              <Loader2 className="w-8 h-8 animate-spin text-purple-400" />
            </div>
          ) : errors.fetch ? (
            <div className="flex items-center justify-center h-96">
              <div className="text-center">
                <AlertTriangle className="w-12 h-12 text-red-400 mx-auto mb-4" />
                <p className="text-red-400">{errors.fetch}</p>
                <button
                  onClick={fetchCampaign}
                  className="mt-4 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : formData ? (
            <div className="flex h-[calc(90vh-180px)]">
              {/* Sidebar Tabs */}
              <div className="w-56 bg-gray-800/50 border-r border-gray-700 p-4">
                <nav className="space-y-2">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                          activeTab === tab.id
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Content */}
              <div className="flex-1 p-6 overflow-y-auto">
                {/* Basic Info Tab */}
                {activeTab === 'basic' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Basic Information</h3>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Campaign Name *
                        </label>
                        <input
                          type="text"
                          value={formData.name || ''}
                          onChange={(e) => handleInputChange('name', e.target.value)}
                          className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                            errors.name ? 'border-red-500' : 'border-gray-600'
                          }`}
                          placeholder="Enter campaign name"
                        />
                        {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Status
                        </label>
                        <select
                          value={formData.status || 'draft'}
                          onChange={(e) => handleInputChange('status', e.target.value)}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="draft">Draft</option>
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Objective *
                        </label>
                        <select
                          value={formData.objective || ''}
                          onChange={(e) => handleInputChange('objective', e.target.value)}
                          className={`w-full px-4 py-3 bg-gray-800 border rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                            errors.objective ? 'border-red-500' : 'border-gray-600'
                          }`}
                        >
                          <option value="">Select Objective</option>
                          {objectives.map(obj => (
                            <option key={obj.value} value={obj.value}>{obj.label}</option>
                          ))}
                        </select>
                        {errors.objective && <p className="text-red-400 text-sm mt-1">{errors.objective}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Platform
                        </label>
                        <input
                          type="text"
                          value={formData.platform || ''}
                          disabled
                          className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-gray-400 cursor-not-allowed"
                        />
                        <p className="text-gray-500 text-xs mt-1">Platform cannot be changed after creation</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Targeting Tab */}
                {activeTab === 'targeting' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Audience Targeting</h3>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Min Age
                        </label>
                        <input
                          type="number"
                          min="13"
                          max="65"
                          value={formData.targeting?.demographics?.age_min || 18}
                          onChange={(e) => handleInputChange('targeting.demographics.age_min', parseInt(e.target.value))}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Max Age
                        </label>
                        <input
                          type="number"
                          min="13"
                          max="65"
                          value={formData.targeting?.demographics?.age_max || 65}
                          onChange={(e) => handleInputChange('targeting.demographics.age_max', parseInt(e.target.value))}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Gender
                        </label>
                        <div className="flex gap-4">
                          {['all', 'male', 'female'].map(gender => (
                            <label key={gender} className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                name="gender"
                                checked={
                                  (formData.targeting?.demographics?.genders?.includes(gender)) ||
                                  (gender === 'all' && (!formData.targeting?.demographics?.genders || formData.targeting.demographics.genders.length === 0 || (formData.targeting.demographics.genders.includes('male') && formData.targeting.demographics.genders.includes('female'))))
                                }
                                onChange={() => {
                                  if (gender === 'all') {
                                    handleInputChange('targeting.demographics.genders', ['male', 'female']);
                                  } else {
                                    handleInputChange('targeting.demographics.genders', [gender]);
                                  }
                                }}
                                className="text-purple-500 focus:ring-purple-500"
                              />
                              <span className="text-gray-300 capitalize">{gender}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          <MapPin className="w-4 h-4 inline mr-1" />
                          Locations
                        </label>
                        <div className="flex flex-wrap gap-2 mb-2">
                          {(formData.targeting?.locations || []).map((location, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 bg-purple-600/20 text-purple-300 rounded-full text-sm"
                            >
                              {location}
                              <button
                                onClick={() => {
                                  const updated = formData.targeting?.locations?.filter((_, i) => i !== index) || [];
                                  handleInputChange('targeting.locations', updated);
                                }}
                                className="ml-2 text-purple-400 hover:text-purple-300"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            id="newLocation"
                            placeholder="Add location (e.g., Mumbai, India)"
                            className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                const input = e.target as HTMLInputElement;
                                const value = input.value.trim();
                                if (value && !(formData.targeting?.locations || []).includes(value)) {
                                  handleInputChange('targeting.locations', [...(formData.targeting?.locations || []), value]);
                                  input.value = '';
                                }
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              const input = document.getElementById('newLocation') as HTMLInputElement;
                              const value = input.value.trim();
                              if (value && !(formData.targeting?.locations || []).includes(value)) {
                                handleInputChange('targeting.locations', [...(formData.targeting?.locations || []), value]);
                                input.value = '';
                              }
                            }}
                            className="px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                          >
                            Add
                          </button>
                        </div>
                      </div>

                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Interests
                        </label>
                        <div className="flex flex-wrap gap-2 mb-2">
                          {(formData.targeting?.interests || []).map((interest, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 bg-blue-600/20 text-blue-300 rounded-full text-sm"
                            >
                              {interest}
                              <button
                                onClick={() => {
                                  const updated = formData.targeting?.interests?.filter((_, i) => i !== index) || [];
                                  handleInputChange('targeting.interests', updated);
                                }}
                                className="ml-2 text-blue-400 hover:text-blue-300"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            id="newInterest"
                            placeholder="Add interest (e.g., Technology, Sports)"
                            className="flex-1 px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                const input = e.target as HTMLInputElement;
                                const value = input.value.trim();
                                if (value && !(formData.targeting?.interests || []).includes(value)) {
                                  handleInputChange('targeting.interests', [...(formData.targeting?.interests || []), value]);
                                  input.value = '';
                                }
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              const input = document.getElementById('newInterest') as HTMLInputElement;
                              const value = input.value.trim();
                              if (value && !(formData.targeting?.interests || []).includes(value)) {
                                handleInputChange('targeting.interests', [...(formData.targeting?.interests || []), value]);
                                input.value = '';
                              }
                            }}
                            className="px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Budget & Bidding Tab */}
                {activeTab === 'budget' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Budget & Bidding</h3>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Daily Budget (INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">₹</span>
                          <input
                            type="number"
                            min="0"
                            value={formData.budget?.daily || ''}
                            onChange={(e) => handleInputChange('budget.daily', parseFloat(e.target.value) || 0)}
                            className={`w-full pl-8 pr-4 py-3 bg-gray-800 border rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                              errors['budget.daily'] ? 'border-red-500' : 'border-gray-600'
                            }`}
                            placeholder="5000"
                          />
                        </div>
                        {errors['budget.daily'] && <p className="text-red-400 text-sm mt-1">{errors['budget.daily']}</p>}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Lifetime Budget (INR)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">₹</span>
                          <input
                            type="number"
                            min="0"
                            value={formData.budget?.lifetime || ''}
                            onChange={(e) => handleInputChange('budget.lifetime', parseFloat(e.target.value) || 0)}
                            className="w-full pl-8 pr-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Optional"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Bidding Strategy
                        </label>
                        <select
                          value={formData.bidding?.strategy || 'maximize_conversions'}
                          onChange={(e) => handleInputChange('bidding.strategy', e.target.value)}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          {biddingStrategies.map(strat => (
                            <option key={strat.value} value={strat.value}>{strat.label}</option>
                          ))}
                        </select>
                      </div>

                      {formData.bidding?.strategy === 'target_cpa' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            Target CPA (INR)
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={formData.bidding?.target_cpa || ''}
                              onChange={(e) => handleInputChange('bidding.target_cpa', parseFloat(e.target.value) || 0)}
                              className="w-full pl-8 pr-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                              placeholder="50"
                            />
                          </div>
                        </div>
                      )}

                      {formData.bidding?.strategy === 'target_roas' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-300 mb-2">
                            Target ROAS (%)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={formData.bidding?.target_roas || ''}
                            onChange={(e) => handleInputChange('bidding.target_roas', parseFloat(e.target.value) || 0)}
                            className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="300"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Schedule Tab */}
                {activeTab === 'schedule' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Campaign Schedule</h3>

                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          Start Date
                        </label>
                        <input
                          type="datetime-local"
                          value={formData.schedule?.start_date ? new Date(formData.schedule.start_date).toISOString().slice(0, 16) : ''}
                          onChange={(e) => handleInputChange('schedule.start_date', e.target.value)}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          End Date (Optional)
                        </label>
                        <input
                          type="datetime-local"
                          value={formData.schedule?.end_date ? new Date(formData.schedule.end_date).toISOString().slice(0, 16) : ''}
                          onChange={(e) => handleInputChange('schedule.end_date', e.target.value || undefined)}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                      </div>

                      <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-300 mb-2">
                          <Globe className="w-4 h-4 inline mr-1" />
                          Timezone
                        </label>
                        <select
                          value={formData.schedule?.time_zone || 'Asia/Kolkata'}
                          onChange={(e) => handleInputChange('schedule.time_zone', e.target.value)}
                          className="w-full px-4 py-3 bg-gray-800 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        >
                          <option value="Asia/Kolkata">India (IST)</option>
                          <option value="Asia/Dubai">Dubai (GST)</option>
                          <option value="Asia/Singapore">Singapore (SGT)</option>
                          <option value="UTC">UTC</option>
                          <option value="America/New_York">Eastern Time</option>
                          <option value="America/Los_Angeles">Pacific Time</option>
                          <option value="Europe/London">London (GMT/BST)</option>
                        </select>
                      </div>
                    </div>

                    {/* Dayparting */}
                    <div className="pt-4 border-t border-gray-700">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="font-medium text-white flex items-center">
                            <Clock className="w-4 h-4 mr-2" />
                            Ad Scheduling (Dayparting)
                          </h4>
                          <p className="text-gray-400 text-sm">Choose specific days and times to run your ads</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.schedule?.ad_scheduling?.enabled || false}
                            onChange={(e) => handleInputChange('schedule.ad_scheduling.enabled', e.target.checked)}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                        </label>
                      </div>

                      {formData.schedule?.ad_scheduling?.enabled && (
                        <DaypartingCalendar
                          value={{
                            enabled: formData.schedule.ad_scheduling.enabled,
                            days_of_week: formData.schedule.ad_scheduling.days_of_week || [],
                            hours_of_day: formData.schedule.ad_scheduling.hours_of_day || [],
                            selectedSlots: formData.schedule.ad_scheduling.selectedSlots
                          }}
                          onChange={(value) => {
                            handleInputChange('schedule.ad_scheduling', value);
                          }}
                          timezone={formData.schedule?.time_zone}
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Settings Tab */}
                {activeTab === 'settings' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-white mb-4">Campaign Settings</h3>

                    <div className="space-y-4">
                      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white mb-2">Campaign ID</h4>
                        <p className="text-gray-400 font-mono text-sm">{formData.id}</p>
                      </div>

                      <div className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white mb-2">Platform</h4>
                        <p className="text-gray-400 capitalize">{formData.platform?.replace('_', ' ')}</p>
                      </div>

                      <div className="p-4 bg-yellow-900/20 rounded-lg border border-yellow-500/30">
                        <h4 className="font-medium text-yellow-400 mb-2 flex items-center">
                          <AlertTriangle className="w-4 h-4 mr-2" />
                          Danger Zone
                        </h4>
                        <p className="text-gray-400 text-sm mb-3">
                          Pausing or ending a campaign will stop all ad delivery immediately.
                        </p>
                        <div className="flex gap-2">
                          {formData.status === 'active' ? (
                            <button
                              onClick={() => handleInputChange('status', 'paused')}
                              className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition-colors text-sm"
                            >
                              Pause Campaign
                            </button>
                          ) : formData.status === 'paused' ? (
                            <button
                              onClick={() => handleInputChange('status', 'active')}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm"
                            >
                              Resume Campaign
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-gray-700 bg-gray-800/30">
            <div className="text-sm text-gray-400">
              {errors.save && <span className="text-red-400">{errors.save}</span>}
              {Object.keys(errors).filter(k => k !== 'save' && k !== 'fetch').length > 0 && (
                <span className="text-red-400">Please fix the errors above</span>
              )}
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={handleCancel}
                className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || loading || Object.keys(errors).filter(k => k !== 'save' && k !== 'fetch').length > 0}
                className="flex items-center space-x-2 px-6 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default EditCampaignModal;
