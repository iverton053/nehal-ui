import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import {
  Users,
  Plus,
  Minus,
  Trash2,
  Save,
  Copy,
  Target,
  Filter,
  MapPin,
  Calendar,
  Briefcase,
  ShoppingBag,
  Smartphone,
  Globe,
  Heart,
  Star,
  TrendingUp,
  Loader2,
  ChevronDown,
  ChevronRight,
  X,
  Search,
  Info,
  Database,
  UserCheck,
  Tag
} from 'lucide-react';
import { API_BASE_URL, getAuthHeaders } from '../../config/api';

interface AudienceRule {
  id: string;
  type: 'include' | 'exclude';
  category: string;
  field: string;
  operator: string;
  value: string | string[] | number | { min: number; max: number };
}

interface AudienceSegment {
  id?: string;
  name: string;
  description?: string;
  rules: AudienceRule[];
  estimatedSize?: number;
  createdAt?: Date;
}

interface AudienceSegmentBuilderProps {
  onSave?: (segment: AudienceSegment) => void;
  onApply?: (segment: AudienceSegment) => void;
  initialSegment?: AudienceSegment;
  compact?: boolean;
}

const AudienceSegmentBuilder: React.FC<AudienceSegmentBuilderProps> = ({
  onSave,
  onApply,
  initialSegment,
  compact = false
}) => {
  const [segment, setSegment] = useState<AudienceSegment>(
    initialSegment || {
      name: '',
      description: '',
      rules: []
    }
  );
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['demographics']);
  const [estimating, setEstimating] = useState(false);
  const [savedSegments, setSavedSegments] = useState<AudienceSegment[]>([]);
  const [showSavedSegments, setShowSavedSegments] = useState(false);

  // CRM Contact Import State
  const [showCrmImport, setShowCrmImport] = useState(false);
  const [crmContacts, setCrmContacts] = useState<any[]>([]);
  const [crmContactsLoading, setCrmContactsLoading] = useState(false);
  const [crmFilters, setCrmFilters] = useState({
    lifecycleStage: '',
    leadScoreMin: 0,
    leadScoreMax: 100,
    tags: [] as string[],
    hasEmail: true
  });
  const [selectedCrmContacts, setSelectedCrmContacts] = useState<Set<string>>(new Set());
  const [availableTags, setAvailableTags] = useState<string[]>([]);

  // Fetch CRM contacts for audience targeting
  const fetchCrmContacts = async () => {
    setCrmContactsLoading(true);
    try {
      const params = new URLSearchParams();
      if (crmFilters.lifecycleStage) params.append('lifecycleStage', crmFilters.lifecycleStage);
      if (crmFilters.leadScoreMin > 0) params.append('leadScoreMin', String(crmFilters.leadScoreMin));
      if (crmFilters.leadScoreMax < 100) params.append('leadScoreMax', String(crmFilters.leadScoreMax));
      if (crmFilters.tags.length > 0) params.append('tags', crmFilters.tags.join(','));
      params.append('hasEmail', String(crmFilters.hasEmail));
      params.append('limit', '100');

      const response = await fetch(`${API_BASE_URL}/crm/contacts?${params}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        const contacts = data.data?.contacts || data.contacts || [];
        setCrmContacts(contacts);

        // Extract unique tags
        const allTags = new Set<string>();
        contacts.forEach((c: any) => {
          (c.tags || []).forEach((tag: string) => allTags.add(tag));
        });
        setAvailableTags(Array.from(allTags));
      }
    } catch (error) {
      console.error('Error fetching CRM contacts:', error);
    } finally {
      setCrmContactsLoading(false);
    }
  };

  // Load CRM contacts when modal opens
  useEffect(() => {
    if (showCrmImport) {
      fetchCrmContacts();
    }
  }, [showCrmImport]);

  // Add CRM contacts as custom audience rule
  const addCrmContactsRule = () => {
    if (selectedCrmContacts.size === 0) return;

    const selectedContactsList = crmContacts
      .filter(c => selectedCrmContacts.has(c._id || c.id))
      .map(c => c.email)
      .filter(Boolean);

    const newRule: AudienceRule = {
      id: generateId(),
      type: 'include',
      category: 'custom',
      field: 'crm_contacts',
      operator: 'in',
      value: selectedContactsList
    };

    setSegment(prev => ({
      ...prev,
      rules: [...prev.rules, newRule]
    }));

    setShowCrmImport(false);
    setSelectedCrmContacts(new Set());
  };

  const categories = [
    {
      id: 'demographics',
      name: 'Demographics',
      icon: Users,
      fields: [
        {
          id: 'age',
          name: 'Age Range',
          operators: ['between', 'equals', 'greater_than', 'less_than'],
          valueType: 'range',
          options: { min: 18, max: 65 }
        },
        {
          id: 'gender',
          name: 'Gender',
          operators: ['is', 'is_not'],
          valueType: 'select',
          options: ['Male', 'Female', 'All']
        },
        {
          id: 'language',
          name: 'Language',
          operators: ['is', 'is_not', 'contains'],
          valueType: 'multiselect',
          options: ['English', 'Hindi', 'Tamil', 'Telugu', 'Bengali', 'Marathi', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi']
        },
        {
          id: 'education',
          name: 'Education Level',
          operators: ['is', 'is_not'],
          valueType: 'multiselect',
          options: ['High School', 'Some College', 'College Graduate', 'Post Graduate', 'Doctorate']
        }
      ]
    },
    {
      id: 'location',
      name: 'Location',
      icon: MapPin,
      fields: [
        {
          id: 'country',
          name: 'Country',
          operators: ['is', 'is_not'],
          valueType: 'multiselect',
          options: ['India', 'United States', 'United Kingdom', 'UAE', 'Singapore', 'Australia', 'Canada', 'Germany']
        },
        {
          id: 'city',
          name: 'City',
          operators: ['is', 'is_not', 'contains'],
          valueType: 'multiselect',
          options: ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow']
        },
        {
          id: 'radius',
          name: 'Radius from Point',
          operators: ['within'],
          valueType: 'text',
          placeholder: 'e.g., 25km from Mumbai'
        }
      ]
    },
    {
      id: 'interests',
      name: 'Interests',
      icon: Heart,
      fields: [
        {
          id: 'interests',
          name: 'Interest Categories',
          operators: ['includes', 'excludes'],
          valueType: 'multiselect',
          options: [
            'Technology', 'Business', 'Finance', 'Marketing', 'Entrepreneurship',
            'Health & Fitness', 'Travel', 'Food & Dining', 'Fashion', 'Sports',
            'Music', 'Movies & TV', 'Gaming', 'Art & Design', 'Photography',
            'Education', 'Real Estate', 'Automotive', 'Parenting', 'Pets'
          ]
        }
      ]
    },
    {
      id: 'behaviors',
      name: 'Behaviors',
      icon: TrendingUp,
      fields: [
        {
          id: 'purchase_behavior',
          name: 'Purchase Behavior',
          operators: ['has', 'has_not'],
          valueType: 'multiselect',
          options: [
            'Online Shoppers', 'Luxury Buyers', 'Bargain Hunters', 'Impulse Buyers',
            'Research-Heavy Buyers', 'Brand Loyal', 'Deal Seekers', 'Premium Subscribers'
          ]
        },
        {
          id: 'device_usage',
          name: 'Device Usage',
          operators: ['uses', 'does_not_use'],
          valueType: 'multiselect',
          options: ['iPhone', 'Android', 'Desktop', 'Tablet', 'Smart TV', 'Gaming Console']
        },
        {
          id: 'engagement',
          name: 'Engagement Level',
          operators: ['is'],
          valueType: 'select',
          options: ['High', 'Medium', 'Low']
        }
      ]
    },
    {
      id: 'professional',
      name: 'Professional',
      icon: Briefcase,
      fields: [
        {
          id: 'job_title',
          name: 'Job Title',
          operators: ['is', 'contains'],
          valueType: 'multiselect',
          options: [
            'CEO', 'CTO', 'CFO', 'Manager', 'Director', 'Engineer', 'Designer',
            'Developer', 'Marketing Manager', 'Sales Manager', 'HR Manager',
            'Business Owner', 'Freelancer', 'Consultant', 'Student'
          ]
        },
        {
          id: 'industry',
          name: 'Industry',
          operators: ['is', 'is_not'],
          valueType: 'multiselect',
          options: [
            'Technology', 'Finance', 'Healthcare', 'Education', 'Retail',
            'Manufacturing', 'Real Estate', 'Media', 'Hospitality', 'Government'
          ]
        },
        {
          id: 'company_size',
          name: 'Company Size',
          operators: ['is'],
          valueType: 'multiselect',
          options: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']
        }
      ]
    },
    {
      id: 'custom',
      name: 'Custom Audiences',
      icon: Star,
      fields: [
        {
          id: 'crm_contacts',
          name: 'CRM Contacts',
          operators: ['in', 'not_in'],
          valueType: 'crm_import',
          description: 'Import contacts from your CRM by lead score, lifecycle stage, or tags'
        },
        {
          id: 'website_visitors',
          name: 'Website Visitors',
          operators: ['visited', 'not_visited'],
          valueType: 'text',
          placeholder: 'Page URL or pattern'
        },
        {
          id: 'past_customers',
          name: 'Customer Status',
          operators: ['is'],
          valueType: 'select',
          options: ['Existing Customer', 'Past Customer', 'Never Purchased']
        },
        {
          id: 'email_list',
          name: 'Email List',
          operators: ['in', 'not_in'],
          valueType: 'text',
          placeholder: 'List name'
        }
      ]
    }
  ];

  const operatorLabels: Record<string, string> = {
    'is': 'is',
    'is_not': 'is not',
    'contains': 'contains',
    'between': 'between',
    'greater_than': 'greater than',
    'less_than': 'less than',
    'includes': 'includes any of',
    'excludes': 'excludes all of',
    'has': 'has exhibited',
    'has_not': 'has not exhibited',
    'uses': 'uses',
    'does_not_use': 'does not use',
    'visited': 'visited',
    'not_visited': 'has not visited',
    'in': 'is in list',
    'not_in': 'is not in list',
    'within': 'within',
    'equals': 'equals'
  };

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const addRule = (category: string, field: any) => {
    // For CRM import, open the modal instead of adding a rule directly
    if (field.valueType === 'crm_import') {
      setShowCrmImport(true);
      return;
    }

    const newRule: AudienceRule = {
      id: generateId(),
      type: 'include',
      category,
      field: field.id,
      operator: field.operators[0],
      value: field.valueType === 'range' ? { min: 18, max: 65 } :
             field.valueType === 'multiselect' ? [] : ''
    };

    setSegment(prev => ({
      ...prev,
      rules: [...prev.rules, newRule]
    }));
  };

  const updateRule = (ruleId: string, updates: Partial<AudienceRule>) => {
    setSegment(prev => ({
      ...prev,
      rules: prev.rules.map(rule =>
        rule.id === ruleId ? { ...rule, ...updates } : rule
      )
    }));
  };

  const removeRule = (ruleId: string) => {
    setSegment(prev => ({
      ...prev,
      rules: prev.rules.filter(rule => rule.id !== ruleId)
    }));
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(c => c !== categoryId)
        : [...prev, categoryId]
    );
  };

  const estimateAudienceSize = async () => {
    setEstimating(true);
    // Brief delay for UX feedback
    await new Promise(resolve => setTimeout(resolve, 500));

    // Client-side audience estimation based on targeting rules
    // Actual reach depends on platform data once campaign is created
    let baseSize = 50000000; // 50M base (India market)
    segment.rules.forEach(rule => {
      if (rule.type === 'include') {
        baseSize = baseSize * 0.7; // Each include narrows
      } else {
        baseSize = baseSize * 0.9; // Each exclude slightly reduces
      }
    });

    setSegment(prev => ({
      ...prev,
      estimatedSize: Math.round(baseSize)
    }));
    setEstimating(false);
  };

  const getFieldConfig = (categoryId: string, fieldId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category?.fields.find(f => f.id === fieldId);
  };

  const renderRuleValue = (rule: AudienceRule) => {
    const fieldConfig = getFieldConfig(rule.category, rule.field);
    if (!fieldConfig) return null;

    switch (fieldConfig.valueType) {
      case 'range':
        const rangeValue = rule.value as { min: number; max: number };
        return (
          <div className="flex items-center space-x-2">
            <input
              type="number"
              value={rangeValue.min}
              onChange={(e) => updateRule(rule.id, {
                value: { ...rangeValue, min: parseInt(e.target.value) || 18 }
              })}
              min={fieldConfig.options?.min || 0}
              max={fieldConfig.options?.max || 100}
              className="w-16 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
            />
            <span className="text-gray-400">to</span>
            <input
              type="number"
              value={rangeValue.max}
              onChange={(e) => updateRule(rule.id, {
                value: { ...rangeValue, max: parseInt(e.target.value) || 65 }
              })}
              min={fieldConfig.options?.min || 0}
              max={fieldConfig.options?.max || 100}
              className="w-16 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
            />
          </div>
        );

      case 'select':
        return (
          <select
            value={rule.value as string}
            onChange={(e) => updateRule(rule.id, { value: e.target.value })}
            className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
          >
            <option value="">Select...</option>
            {(fieldConfig.options as string[]).map(opt => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );

      case 'multiselect':
        const selectedValues = (rule.value as string[]) || [];
        return (
          <div className="flex flex-wrap gap-1 max-w-xs">
            {selectedValues.map(val => (
              <span
                key={val}
                className="px-2 py-0.5 bg-purple-600 text-white text-xs rounded-full flex items-center"
              >
                {val}
                <button
                  onClick={() => updateRule(rule.id, {
                    value: selectedValues.filter(v => v !== val)
                  })}
                  className="ml-1 hover:text-red-300"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <select
              value=""
              onChange={(e) => {
                if (e.target.value && !selectedValues.includes(e.target.value)) {
                  updateRule(rule.id, { value: [...selectedValues, e.target.value] });
                }
              }}
              className="px-2 py-0.5 bg-gray-700 border border-gray-600 rounded text-white text-xs"
            >
              <option value="">Add...</option>
              {(fieldConfig.options as string[])
                .filter(opt => !selectedValues.includes(opt))
                .map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
            </select>
          </div>
        );

      case 'crm_import':
        // Display CRM contacts as badges
        const crmEmails = (rule.value as string[]) || [];
        return (
          <div className="flex items-center gap-2">
            <span className="px-2 py-1 bg-purple-600/30 text-purple-300 text-xs rounded-lg flex items-center gap-1">
              <Database className="w-3 h-3" />
              {crmEmails.length} CRM contacts
            </span>
            <button
              onClick={() => setShowCrmImport(true)}
              className="text-xs text-purple-400 hover:text-purple-300"
            >
              Edit
            </button>
          </div>
        );

      case 'text':
      default:
        return (
          <input
            type="text"
            value={rule.value as string}
            onChange={(e) => updateRule(rule.id, { value: e.target.value })}
            placeholder={fieldConfig.placeholder || 'Enter value...'}
            className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm w-40"
          />
        );
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className={`space-y-4 ${compact ? '' : 'p-4 bg-gray-800/50 rounded-lg'}`}>
      {/* Header */}
      {!compact && (
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Target className="w-5 h-5 text-purple-400" />
            <h3 className="text-lg font-semibold text-white">Audience Segment Builder</h3>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowSavedSegments(!showSavedSegments)}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white text-sm rounded-lg transition-colors"
            >
              Saved Segments
            </button>
          </div>
        </div>
      )}

      {/* Segment Name */}
      <div className="space-y-2">
        <input
          type="text"
          value={segment.name}
          onChange={(e) => setSegment(prev => ({ ...prev, name: e.target.value }))}
          placeholder="Segment Name"
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
        <input
          type="text"
          value={segment.description || ''}
          onChange={(e) => setSegment(prev => ({ ...prev, description: e.target.value }))}
          placeholder="Description (optional)"
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      {/* Current Rules */}
      {segment.rules.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-300">Active Rules</h4>
          <div className="space-y-2">
            {segment.rules.map((rule, index) => {
              const category = categories.find(c => c.id === rule.category);
              const field = category?.fields.find(f => f.id === rule.field);
              const CategoryIcon = category?.icon || Filter;

              return (
                <motion.div
                  key={rule.id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`p-3 rounded-lg border ${
                    rule.type === 'include'
                      ? 'bg-green-900/20 border-green-500/30'
                      : 'bg-red-900/20 border-red-500/30'
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center space-x-2 flex-wrap">
                      {index > 0 && (
                        <span className="px-2 py-0.5 bg-gray-700 text-gray-300 text-xs rounded">AND</span>
                      )}
                      <select
                        value={rule.type}
                        onChange={(e) => updateRule(rule.id, { type: e.target.value as 'include' | 'exclude' })}
                        className={`px-2 py-1 rounded text-sm ${
                          rule.type === 'include'
                            ? 'bg-green-600 text-white'
                            : 'bg-red-600 text-white'
                        }`}
                      >
                        <option value="include">Include</option>
                        <option value="exclude">Exclude</option>
                      </select>
                      <span className="flex items-center space-x-1 text-gray-300 text-sm">
                        <CategoryIcon className="w-4 h-4" />
                        <span>{field?.name}</span>
                      </span>
                      <select
                        value={rule.operator}
                        onChange={(e) => updateRule(rule.id, { operator: e.target.value })}
                        className="px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-sm"
                      >
                        {field?.operators.map(op => (
                          <option key={op} value={op}>{operatorLabels[op]}</option>
                        ))}
                      </select>
                      {renderRuleValue(rule)}
                    </div>
                    <button
                      onClick={() => removeRule(rule.id)}
                      className="p-1 text-red-400 hover:text-red-300 hover:bg-red-900/30 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Rules */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Add Targeting Rules</h4>
        <div className="space-y-1">
          {categories.map(category => {
            const CategoryIcon = category.icon;
            const isExpanded = expandedCategories.includes(category.id);

            return (
              <div key={category.id} className="border border-gray-700 rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleCategory(category.id)}
                  className="w-full flex items-center justify-between p-3 bg-gray-800 hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <CategoryIcon className="w-4 h-4 text-purple-400" />
                    <span className="text-white text-sm font-medium">{category.name}</span>
                    <span className="text-gray-500 text-xs">({category.fields.length} fields)</span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  )}
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-gray-800/50 border-t border-gray-700"
                    >
                      <div className="p-2 grid grid-cols-2 gap-2">
                        {category.fields.map(field => (
                          <button
                            key={field.id}
                            onClick={() => addRule(category.id, field)}
                            className="flex items-center space-x-2 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition-colors"
                          >
                            <Plus className="w-4 h-4 text-green-400" />
                            <span className="text-white text-sm">{field.name}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* Estimated Audience Size */}
      <div className="p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <h5 className="text-sm font-medium text-purple-400">Estimated Audience Size</h5>
            {segment.estimatedSize ? (
              <p className="text-2xl font-bold text-white">{formatNumber(segment.estimatedSize)}</p>
            ) : (
              <p className="text-gray-400 text-sm">Add rules to estimate reach</p>
            )}
          </div>
          <button
            onClick={estimateAudienceSize}
            disabled={segment.rules.length === 0 || estimating}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-colors flex items-center space-x-2"
          >
            {estimating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <TrendingUp className="w-4 h-4" />
            )}
            <span>Estimate</span>
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end space-x-3">
        {onSave && (
          <button
            onClick={() => onSave(segment)}
            disabled={!segment.name || segment.rules.length === 0}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-colors flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Segment</span>
          </button>
        )}
        {onApply && (
          <button
            onClick={() => onApply(segment)}
            disabled={segment.rules.length === 0}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-colors flex items-center space-x-2"
          >
            <Target className="w-4 h-4" />
            <span>Apply to Campaign</span>
          </button>
        )}
      </div>

      {/* CRM Import Modal */}
      <AnimatePresence>
        {showCrmImport && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowCrmImport(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-purple-400" />
                  <div>
                    <h3 className="font-semibold text-white">Import CRM Contacts</h3>
                    <p className="text-xs text-gray-400">Select contacts to target in your ad campaign</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowCrmImport(false)}
                  className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>

              {/* Filters */}
              <div className="p-4 border-b border-gray-700 bg-gray-800/50">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Lifecycle Stage</label>
                    <select
                      value={crmFilters.lifecycleStage}
                      onChange={e => setCrmFilters(prev => ({ ...prev, lifecycleStage: e.target.value }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                    >
                      <option value="">All Stages</option>
                      <option value="subscriber">Subscriber</option>
                      <option value="lead">Lead</option>
                      <option value="mql">MQL</option>
                      <option value="sql">SQL</option>
                      <option value="opportunity">Opportunity</option>
                      <option value="customer">Customer</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Min Lead Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={crmFilters.leadScoreMin}
                      onChange={e => setCrmFilters(prev => ({ ...prev, leadScoreMin: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Max Lead Score</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={crmFilters.leadScoreMax}
                      onChange={e => setCrmFilters(prev => ({ ...prev, leadScoreMax: Number(e.target.value) }))}
                      className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={fetchCrmContacts}
                      disabled={crmContactsLoading}
                      className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm flex items-center justify-center gap-2"
                    >
                      {crmContactsLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Search className="w-4 h-4" />
                      )}
                      Filter
                    </button>
                  </div>
                </div>

                {/* Tags filter */}
                {availableTags.length > 0 && (
                  <div className="mt-3">
                    <label className="text-xs text-gray-400 mb-1 block">Filter by Tags</label>
                    <div className="flex flex-wrap gap-2">
                      {availableTags.slice(0, 10).map(tag => (
                        <button
                          key={tag}
                          onClick={() => {
                            setCrmFilters(prev => ({
                              ...prev,
                              tags: prev.tags.includes(tag)
                                ? prev.tags.filter(t => t !== tag)
                                : [...prev.tags, tag]
                            }));
                          }}
                          className={`px-2 py-1 text-xs rounded-lg transition-colors ${
                            crmFilters.tags.includes(tag)
                              ? 'bg-purple-600 text-white'
                              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          }`}
                        >
                          <Tag className="w-3 h-3 inline mr-1" />
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Contact List */}
              <div className="flex-1 overflow-y-auto p-4">
                {crmContactsLoading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                  </div>
                ) : crmContacts.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400">No contacts found matching your filters</p>
                  </div>
                ) : (
                  <>
                    {/* Select All */}
                    <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-700">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedCrmContacts.size === crmContacts.filter(c => c.email).length}
                          onChange={e => {
                            if (e.target.checked) {
                              setSelectedCrmContacts(new Set(crmContacts.filter(c => c.email).map(c => c._id || c.id)));
                            } else {
                              setSelectedCrmContacts(new Set());
                            }
                          }}
                          className="rounded border-gray-600 text-purple-600"
                        />
                        <span className="text-sm text-gray-300">Select All ({crmContacts.filter(c => c.email).length} with email)</span>
                      </label>
                      <span className="text-sm text-purple-400">{selectedCrmContacts.size} selected</span>
                    </div>

                    {/* Contact Cards */}
                    <div className="space-y-2">
                      {crmContacts.map(contact => {
                        const contactId = contact._id || contact.id;
                        const hasEmail = !!contact.email;

                        return (
                          <div
                            key={contactId}
                            className={`p-3 rounded-lg border transition-colors ${
                              selectedCrmContacts.has(contactId)
                                ? 'bg-purple-900/30 border-purple-500/50'
                                : 'bg-gray-800/50 border-gray-700 hover:border-gray-600'
                            } ${!hasEmail ? 'opacity-50' : 'cursor-pointer'}`}
                            onClick={() => {
                              if (!hasEmail) return;
                              setSelectedCrmContacts(prev => {
                                const newSet = new Set(prev);
                                if (newSet.has(contactId)) {
                                  newSet.delete(contactId);
                                } else {
                                  newSet.add(contactId);
                                }
                                return newSet;
                              });
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={selectedCrmContacts.has(contactId)}
                                disabled={!hasEmail}
                                onChange={() => {}}
                                className="rounded border-gray-600 text-purple-600"
                              />
                              <div className="w-10 h-10 bg-purple-600/20 rounded-full flex items-center justify-center">
                                <span className="text-purple-400 font-medium">
                                  {(contact.firstName || contact.email || 'U').charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  {`${contact.firstName || ''} ${contact.lastName || ''}`.trim() || contact.email || 'Unknown'}
                                </p>
                                <p className="text-xs text-gray-400 truncate">
                                  {contact.email || 'No email'} {contact.company && `• ${contact.company}`}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className={`px-2 py-0.5 text-xs rounded-full ${
                                  contact.lifecycleStage === 'customer' ? 'bg-green-900/30 text-green-400' :
                                  contact.lifecycleStage === 'mql' || contact.lifecycleStage === 'sql' ? 'bg-purple-900/30 text-purple-400' :
                                  'bg-gray-700 text-gray-300'
                                }`}>
                                  {contact.lifecycleStage || 'lead'}
                                </span>
                                <p className="text-xs text-gray-500 mt-1">Score: {contact.leadScore || 0}</p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-700 flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  {selectedCrmContacts.size > 0
                    ? `${selectedCrmContacts.size} contacts will be added as custom audience`
                    : 'Select contacts to add as custom audience'}
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowCrmImport(false)}
                    className="px-4 py-2 text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={addCrmContactsRule}
                    disabled={selectedCrmContacts.size === 0}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg flex items-center gap-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    Add {selectedCrmContacts.size} Contacts
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AudienceSegmentBuilder;
