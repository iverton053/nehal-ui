import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { useFormPersistence } from '../../hooks/useFormPersistence';
import { useToast } from '../../contexts/ToastContext';
import {
  UserPlus,
  Building,
  Mail,
  Phone,
  Globe,
  DollarSign,
  Calendar,
  Target,
  Users,
  ChevronRight,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
  Clock,
  CheckCircle2,
  Circle,
  Send,
  FileText,
  TrendingUp,
  ArrowRight,
  X,
  RefreshCw,
  Play,
  Pause,
  MessageSquare,
  MoreHorizontal
} from 'lucide-react';

// Types
interface OnboardingFormData {
  name: string;
  email: string;
  company: string;
  phone: string;
  website: string;
  serviceType: 'ppc' | 'seo' | 'social' | 'email' | 'full_service' | 'custom';
  monthlyRetainer: number;
  billingCycle: 'monthly' | 'annual';
  timezone: string;
  industry: string;
  companySize: string;
  goals: string[];
  referralSource: string;
  notes: string;
}

interface OnboardingTask {
  id: string;
  name: string;
  description: string;
  category: 'setup' | 'communication' | 'integration' | 'training' | 'delivery';
  order: number;
  status: 'pending' | 'in_progress' | 'completed' | 'skipped';
  dueDate?: string;
  completedAt?: string;
  completedBy?: string;
  autoExecutable: boolean;
}

interface OnboardingMilestone {
  id: string;
  name: string;
  description: string;
  phase: number;
  isCompleted: boolean;
  completedAt?: string;
  requiredTasks: string[];
}

interface OnboardingRecord {
  id: string;
  contactId: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'stalled';
  startedAt: string;
  completedAt?: string;
  currentPhase: number;
  totalPhases: number;
  tasks: OnboardingTask[];
  milestones: OnboardingMilestone[];
  healthScore: number;
  lastActivityAt: string;
  clientData: OnboardingFormData;
  notes: string[];
}

interface OnboardingStats {
  total: number;
  inProgress: number;
  completed: number;
  stalled: number;
  avgCompletionTime: number;
  avgHealthScore: number;
}

const SERVICE_TYPES = [
  { value: 'ppc', label: 'PPC / Paid Ads', icon: TrendingUp },
  { value: 'seo', label: 'SEO', icon: Globe },
  { value: 'social', label: 'Social Media', icon: Users },
  { value: 'email', label: 'Email Marketing', icon: Mail },
  { value: 'full_service', label: 'Full Service', icon: Sparkles },
  { value: 'custom', label: 'Custom Package', icon: Target },
];

const COMPANY_SIZES = [
  '1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'
];

const TIMEZONES = [
  'Asia/Kolkata',
  'America/New_York',
  'America/Los_Angeles',
  'America/Chicago',
  'Europe/London',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
];

interface ClientOnboardingProps {
  onClose?: () => void;
  onSuccess?: (data: any) => void;
  initialView?: 'new' | 'list' | 'detail';
}

const ClientOnboarding: React.FC<ClientOnboardingProps> = ({ onClose, onSuccess, initialView = 'list' }) => {
  // Get loadClients to refresh sidebar after onboarding
  const { loadClients } = useComprehensiveClientStore();
  const toast = useToast();

  const [activeView, setActiveView] = useState<'new' | 'list' | 'detail'>(initialView);
  const [loading, setLoading] = useState(false);
  const [skipLoading, setSkipLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state - persisted across section switches
  const { formData, setFormData, resetForm } = useFormPersistence<OnboardingFormData>(
    'client-onboarding-form',
    {
      name: '',
      email: '',
      company: '',
      phone: '',
      website: '',
      serviceType: 'custom',
      monthlyRetainer: 25000,
      billingCycle: 'monthly',
      timezone: 'Asia/Kolkata',
      industry: '',
      companySize: '11-50',
      goals: [],
      referralSource: '',
      notes: ''
    }
  );
  const [currentGoal, setCurrentGoal] = useState('');

  // List state
  const [onboardings, setOnboardings] = useState<OnboardingRecord[]>([]);
  const [stats, setStats] = useState<OnboardingStats | null>(null);
  const [selectedOnboarding, setSelectedOnboarding] = useState<OnboardingRecord | null>(null);
  const [taskNote, setTaskNote] = useState('');

  // Skip task modal state
  const [showSkipModal, setShowSkipModal] = useState(false);
  const [skipTaskData, setSkipTaskData] = useState<{ onboardingId: string; taskId: string } | null>(null);
  const [skipReason, setSkipReason] = useState('');

  // Fetch onboardings on mount
  useEffect(() => {
    const loadInitialData = async () => {
      setInitialLoading(true);
      await Promise.all([fetchOnboardings(), fetchStats()]);
      setInitialLoading(false);
    };
    loadInitialData();
  }, []);

  const fetchOnboardings = async () => {
    try {
      const response = await fetch('/api/crm/onboarding', {
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setOnboardings(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch onboardings:', err);
      setOnboardings([]);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/crm/onboarding/stats', {
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      // Set default stats on error to prevent UI issues
      setStats({
        total: 0,
        inProgress: 0,
        completed: 0,
        stalled: 0,
        avgCompletionTime: 0,
        avgHealthScore: 0
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Client-side validation
    if (!formData.name.trim()) {
      setError('Client name is required');
      setLoading(false);
      return;
    }

    if (!formData.email.trim()) {
      setError('Email address is required');
      setLoading(false);
      return;
    }

    // Validate email format
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(formData.email.trim())) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (!formData.company.trim()) {
      setError('Company name is required');
      setLoading(false);
      return;
    }

    // Validate phone if provided
    if (formData.phone && !/^[\+]?[0-9\s\-\(\)]{7,20}$/.test(formData.phone.trim())) {
      setError('Please enter a valid phone number');
      setLoading(false);
      return;
    }

    // Validate website if provided
    if (formData.website) {
      try {
        const url = formData.website.startsWith('http') ? formData.website : `https://${formData.website}`;
        new URL(url);
      } catch {
        setError('Please enter a valid website URL');
        setLoading(false);
        return;
      }
    }

    // Validate monthly retainer
    if (formData.monthlyRetainer < 0) {
      setError('Monthly retainer cannot be negative');
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/crm/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        setSuccess(`Successfully onboarded ${formData.name} from ${formData.company}`);
        toast.success(`Successfully onboarded ${formData.name}`);
        onSuccess?.(data.data);
        fetchOnboardings();
        fetchStats();
        // Refresh the client list in sidebar so the new client appears
        loadClients();
        // Reset form
        setFormData({
          name: '',
          email: '',
          company: '',
          phone: '',
          website: '',
          serviceType: 'custom',
          monthlyRetainer: 25000,
          billingCycle: 'monthly',
          timezone: 'Asia/Kolkata',
          industry: '',
          companySize: '11-50',
          goals: [],
          referralSource: '',
          notes: ''
        });
        setTimeout(() => {
          setActiveView('list');
          setSuccess(null);
        }, 2000);
      } else {
        setError(data.error || 'Failed to onboard client');
        toast.error(data.error || 'Failed to onboard client');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      toast.error('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTask = async (onboardingId: string, taskId: string) => {
    try {
      const response = await fetch(`/api/crm/onboarding/${onboardingId}/tasks/${taskId}/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ notes: taskNote })
      });

      const data = await response.json();

      if (data.success) {
        setTaskNote('');
        toast.success('Task completed successfully');
        // Refresh the selected onboarding
        const updatedResponse = await fetch(`/api/crm/onboarding/${onboardingId}`, {
          credentials: 'include'
        });
        const updatedData = await updatedResponse.json();
        if (updatedData.success) {
          setSelectedOnboarding(updatedData.data);
        }
        fetchOnboardings();
        fetchStats();
      } else {
        toast.error(data.error || 'Failed to complete task');
      }
    } catch (err) {
      console.error('Failed to complete task:', err);
      toast.error('Failed to complete task');
    }
  };

  const handleSkipTask = async (onboardingId: string, taskId: string, reason: string): Promise<boolean> => {
    try {
      const response = await fetch(`/api/crm/onboarding/${onboardingId}/tasks/${taskId}/skip`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ reason })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Task skipped successfully');
        // Refresh
        const updatedResponse = await fetch(`/api/crm/onboarding/${onboardingId}`, {
          credentials: 'include'
        });
        const updatedData = await updatedResponse.json();
        if (updatedData.success) {
          setSelectedOnboarding(updatedData.data);
        }
        fetchOnboardings();
        return true;
      } else {
        toast.error(data.error || 'Failed to skip task');
        return false;
      }
    } catch (err) {
      console.error('Failed to skip task:', err);
      toast.error('Failed to skip task');
      return false;
    }
  };

  const addGoal = () => {
    if (currentGoal.trim() && formData.goals.length < 5) {
      setFormData(prev => ({
        ...prev,
        goals: [...prev.goals, currentGoal.trim()]
      }));
      setCurrentGoal('');
    }
  };

  const removeGoal = (index: number) => {
    setFormData(prev => ({
      ...prev,
      goals: prev.goals.filter((_, i) => i !== index)
    }));
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-400 bg-green-500/20';
      case 'in_progress': return 'text-blue-400 bg-blue-500/20';
      case 'stalled': return 'text-orange-400 bg-orange-500/20';
      default: return 'text-gray-400 bg-gray-500/20';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'setup': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'communication': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'integration': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'training': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'delivery': return 'bg-green-500/20 text-green-400 border-green-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  // Render new client form
  const renderNewClientForm = () => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <UserPlus className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">New Client Onboarding</h3>
            <p className="text-sm text-gray-400">Fill in the details to start onboarding</p>
          </div>
        </div>
        <button
          onClick={() => onClose ? onClose() : setActiveView('list')}
          className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/30 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-400" />
          <span className="text-red-400 text-sm">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 rounded-lg bg-green-500/20 border border-green-500/30 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-400" />
          <span className="text-green-400 text-sm">{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Client Name *</label>
            <div className="relative">
              <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="John Smith"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="john@company.com"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Company *</label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                required
                value={formData.company}
                onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                placeholder="Acme Corp"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                placeholder="+1 555 123 4567"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Website</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="url"
                value={formData.website}
                onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                placeholder="https://company.com"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Industry</label>
            <input
              type="text"
              value={formData.industry}
              onChange={(e) => setFormData(prev => ({ ...prev, industry: e.target.value }))}
              placeholder="e.g., Technology, Healthcare"
              className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
            />
          </div>
        </div>

        {/* Service Type */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-3">Service Type *</label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {SERVICE_TYPES.map((service) => {
              const Icon = service.icon;
              return (
                <button
                  key={service.value}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, serviceType: service.value as any }))}
                  className={`p-3 rounded-lg border transition-all flex items-center gap-2 ${
                    formData.serviceType === service.value
                      ? 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                      : 'bg-gray-700/30 border-gray-600/50 text-gray-400 hover:bg-gray-700/50'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm">{service.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Billing */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Monthly Retainer (INR) *</label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="number"
                required
                min={1000}
                max={10000000}
                value={formData.monthlyRetainer}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyRetainer: Number(e.target.value) }))}
                className="w-full pl-10 pr-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Billing Cycle *</label>
            <div className="flex gap-2">
              {['monthly', 'annual'].map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, billingCycle: cycle as any }))}
                  className={`flex-1 py-2.5 rounded-lg border transition-all capitalize ${
                    formData.billingCycle === cycle
                      ? 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                      : 'bg-gray-700/30 border-gray-600/50 text-gray-400 hover:bg-gray-700/50'
                  }`}
                >
                  {cycle}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Timezone</label>
            <select
              value={formData.timezone}
              onChange={(e) => setFormData(prev => ({ ...prev, timezone: e.target.value }))}
              className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
            >
              {TIMEZONES.map(tz => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Company Size */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-3">Company Size</label>
          <div className="flex flex-wrap gap-2">
            {COMPANY_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, companySize: size }))}
                className={`px-4 py-2 rounded-lg border transition-all text-sm ${
                  formData.companySize === size
                    ? 'bg-purple-500/20 border-purple-500/50 text-purple-400'
                    : 'bg-gray-700/30 border-gray-600/50 text-gray-400 hover:bg-gray-700/50'
                }`}
              >
                {size} employees
              </button>
            ))}
          </div>
        </div>

        {/* Goals */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">Goals (up to 5)</label>
          <div className="flex gap-2 mb-2">
            <input
              type="text"
              value={currentGoal}
              onChange={(e) => setCurrentGoal(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addGoal())}
              placeholder="e.g., Increase leads by 50%"
              className="flex-1 px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
            />
            <button
              type="button"
              onClick={addGoal}
              disabled={formData.goals.length >= 5}
              className="px-4 py-2.5 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 rounded-lg text-purple-400 transition-colors disabled:opacity-50"
            >
              Add
            </button>
          </div>
          {formData.goals.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {formData.goals.map((goal, index) => (
                <span
                  key={index}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/20 border border-purple-500/30 rounded-full text-sm text-purple-400"
                >
                  {goal}
                  <button
                    type="button"
                    onClick={() => removeGoal(index)}
                    className="ml-1 hover:text-red-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Referral & Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Referral Source</label>
            <input
              type="text"
              value={formData.referralSource}
              onChange={(e) => setFormData(prev => ({ ...prev, referralSource: e.target.value }))}
              placeholder="e.g., Google, LinkedIn, Referral"
              className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Notes</label>
            <input
              type="text"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Any additional notes..."
              className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:ring-1 focus:ring-purple-500/30"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3 pt-4 border-t border-gray-700/50">
          <button
            type="button"
            onClick={() => onClose ? onClose() : setActiveView('list')}
            className="px-6 py-2.5 bg-gray-700/50 hover:bg-gray-700 border border-gray-600/50 rounded-lg text-gray-300 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg text-white font-medium transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Start Onboarding
              </>
            )}
          </button>
        </div>
      </form>
    </motion.div>
  );

  // Render onboarding list
  const renderOnboardingList = () => (
    <div className="space-y-6">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Total</span>
              <Users className="w-4 h-4 text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">In Progress</span>
              <Play className="w-4 h-4 text-blue-400" />
            </div>
            <p className="text-2xl font-bold text-blue-400 mt-1">{stats.inProgress}</p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Completed</span>
              <CheckCircle2 className="w-4 h-4 text-green-400" />
            </div>
            <p className="text-2xl font-bold text-green-400 mt-1">{stats.completed}</p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">Avg Health</span>
              <TrendingUp className="w-4 h-4 text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-1">{stats.avgHealthScore}%</p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Active Onboardings</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchOnboardings}
            className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
          <button
            onClick={() => setActiveView('new')}
            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg text-white text-sm font-medium transition-all flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            New Client
          </button>
        </div>
      </div>

      {/* List */}
      {onboardings.length === 0 ? (
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-12 text-center">
          <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h4 className="text-lg font-medium text-white mb-2">No onboardings yet</h4>
          <p className="text-gray-400 mb-4">Start by adding your first client</p>
          <button
            onClick={() => setActiveView('new')}
            className="px-4 py-2 bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/50 rounded-lg text-purple-400 transition-colors"
          >
            Add New Client
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {onboardings.map((onboarding) => (
            <motion.div
              key={onboarding.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-4 hover:border-purple-500/30 transition-all cursor-pointer"
              onClick={() => {
                setSelectedOnboarding(onboarding);
                setActiveView('detail');
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-medium">
                    {onboarding.clientData?.name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <h4 className="font-medium text-white">{onboarding.clientData?.name || 'Unknown'}</h4>
                    <p className="text-sm text-gray-400">{onboarding.clientData?.company || 'No company'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden md:block">
                    <p className="text-sm text-gray-400">Phase {onboarding.currentPhase}/{onboarding.totalPhases}</p>
                    <div className="flex items-center gap-1 mt-1">
                      {[1, 2, 3, 4].map((phase) => (
                        <div
                          key={phase}
                          className={`w-6 h-1.5 rounded-full ${
                            phase <= onboarding.currentPhase ? 'bg-purple-500' : 'bg-gray-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(onboarding.status)}`}>
                    {onboarding.status.replace('_', ' ')}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-medium ${
                      onboarding.healthScore >= 70 ? 'text-green-400' :
                      onboarding.healthScore >= 40 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {onboarding.healthScore}%
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );

  // Render detail view
  const renderDetailView = () => {
    if (!selectedOnboarding) return null;

    return (
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setSelectedOnboarding(null);
              setActiveView('list');
            }}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            Back to list
          </button>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedOnboarding.status)}`}>
            {selectedOnboarding.status.replace('_', ' ')}
          </span>
        </div>

        {/* Client Info */}
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xl font-bold">
                {selectedOnboarding.clientData?.name?.charAt(0) || '?'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{selectedOnboarding.clientData?.name}</h2>
                <p className="text-gray-400">{selectedOnboarding.clientData?.company}</p>
                <p className="text-sm text-gray-500">{selectedOnboarding.clientData?.email}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{selectedOnboarding.healthScore}%</p>
              <p className="text-sm text-gray-400">Health Score</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-700/50">
            <div>
              <p className="text-sm text-gray-400">Service</p>
              <p className="text-white capitalize">{selectedOnboarding.clientData?.serviceType?.replace('_', ' ')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Monthly Retainer</p>
              <p className="text-white">₹{selectedOnboarding.clientData?.monthlyRetainer?.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Billing</p>
              <p className="text-white capitalize">{selectedOnboarding.clientData?.billingCycle}</p>
            </div>
            <div>
              <p className="text-sm text-gray-400">Started</p>
              <p className="text-white">{new Date(selectedOnboarding.startedAt).toLocaleDateString()}</p>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Milestones</h3>
          <div className="flex items-center justify-between gap-2">
            {selectedOnboarding.milestones.map((milestone, index) => (
              <div key={milestone.id} className="flex-1">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    milestone.isCompleted ? 'bg-green-500' :
                    index + 1 === selectedOnboarding.currentPhase ? 'bg-purple-500' : 'bg-gray-600'
                  }`}>
                    {milestone.isCompleted ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : (
                      <span className="text-white text-sm font-medium">{index + 1}</span>
                    )}
                  </div>
                  {index < selectedOnboarding.milestones.length - 1 && (
                    <div className={`flex-1 h-1 rounded ${
                      milestone.isCompleted ? 'bg-green-500' : 'bg-gray-600'
                    }`} />
                  )}
                </div>
                <p className={`text-xs mt-2 ${
                  milestone.isCompleted ? 'text-green-400' :
                  index + 1 === selectedOnboarding.currentPhase ? 'text-purple-400' : 'text-gray-500'
                }`}>
                  {milestone.name}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Tasks */}
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Tasks</h3>
          <div className="space-y-3">
            {selectedOnboarding.tasks.map((task) => (
              <div
                key={task.id}
                className={`p-4 rounded-lg border ${
                  task.status === 'completed' ? 'bg-green-500/10 border-green-500/30' :
                  task.status === 'skipped' ? 'bg-gray-700/30 border-gray-600/30' :
                  'bg-gray-700/30 border-gray-600/50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                      task.status === 'completed' ? 'bg-green-500' :
                      task.status === 'skipped' ? 'bg-gray-600' : 'bg-gray-600'
                    }`}>
                      {task.status === 'completed' ? (
                        <Check className="w-3 h-3 text-white" />
                      ) : task.status === 'skipped' ? (
                        <X className="w-3 h-3 text-gray-400" />
                      ) : (
                        <Circle className="w-3 h-3 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <h4 className={`font-medium ${
                        task.status === 'completed' ? 'text-green-400 line-through' :
                        task.status === 'skipped' ? 'text-gray-500 line-through' : 'text-white'
                      }`}>
                        {task.name}
                      </h4>
                      <p className="text-sm text-gray-400 mt-0.5">{task.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`px-2 py-0.5 rounded text-xs border ${getCategoryColor(task.category)}`}>
                          {task.category}
                        </span>
                        {task.dueDate && (
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {task.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleCompleteTask(selectedOnboarding.id, task.id)}
                        className="px-3 py-1.5 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 rounded-lg text-green-400 text-sm transition-colors"
                      >
                        Complete
                      </button>
                      <button
                        onClick={() => {
                          setSkipTaskData({ onboardingId: selectedOnboarding.id, taskId: task.id });
                          setSkipReason('');
                          setShowSkipModal(true);
                        }}
                        className="px-3 py-1.5 bg-gray-600/50 hover:bg-gray-600 border border-gray-500/30 rounded-lg text-gray-400 text-sm transition-colors"
                      >
                        Skip
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    );
  };

  // Show loading state during initial data fetch
  if (initialLoading && activeView === 'list') {
    return (
      <div className="space-y-6">
        <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl border border-gray-700/50 p-12 text-center">
          <Loader2 className="w-8 h-8 text-purple-400 mx-auto mb-4 animate-spin" />
          <p className="text-gray-400">Loading onboarding data...</p>
        </div>
      </div>
    );
  }

  // Handle skip task submission from modal
  const handleSkipSubmit = async () => {
    if (!skipTaskData || !skipReason.trim()) return;

    setSkipLoading(true);
    try {
      const success = await handleSkipTask(skipTaskData.onboardingId, skipTaskData.taskId, skipReason.trim());
      if (success) {
        setShowSkipModal(false);
        setSkipTaskData(null);
        setSkipReason('');
      }
    } finally {
      setSkipLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <AnimatePresence mode="wait">
        {activeView === 'new' && renderNewClientForm()}
        {activeView === 'list' && renderOnboardingList()}
        {activeView === 'detail' && renderDetailView()}
      </AnimatePresence>

      {/* Skip Task Modal */}
      <AnimatePresence>
        {showSkipModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowSkipModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 border border-gray-700 rounded-xl shadow-2xl w-full max-w-md p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-4">Skip Task</h3>
              <p className="text-gray-400 text-sm mb-4">
                Please provide a reason for skipping this task. This will be recorded for future reference.
              </p>
              <textarea
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
                placeholder="Enter reason for skipping..."
                maxLength={500}
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                rows={3}
                autoFocus
              />
              <div className="flex justify-between items-center mt-2 mb-4">
                <span className="text-xs text-gray-500">{skipReason.length}/500 characters</span>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setShowSkipModal(false);
                    setSkipTaskData(null);
                    setSkipReason('');
                  }}
                  disabled={skipLoading}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSkipSubmit}
                  disabled={!skipReason.trim() || skipLoading}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {skipLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {skipLoading ? 'Skipping...' : 'Skip Task'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClientOnboarding;
