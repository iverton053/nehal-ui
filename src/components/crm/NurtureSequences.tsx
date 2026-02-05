import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Clock,
  Users,
  Plus,
  Play,
  Pause,
  Edit,
  Trash2,
  Copy,
  Eye,
  BarChart3,
  Filter,
  Search,
  ArrowRight,
  MessageSquare,
  Phone,
  Calendar,
  Target,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Settings,
  Zap,
  Send,
  Inbox,
  X,
  Save,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { crmService } from '../../services/crmService';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { useToast } from '../../contexts/ToastContext';

interface NurtureSequence {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused' | 'draft';
  createdDate: Date;
  lastModified: Date;
  enrolledContacts: number;
  totalSteps: number;
  avgConversionRate: number;
  totalRevenue: number;
  targetAudience: {
    leadScore: { min: number; max: number };
    lifecycleStage: string[];
    source: string[];
    industry: string[];
    behavior: string[];
  };
  steps: NurtureStep[];
  triggers: SequenceTrigger[];
  performance: {
    enrolled: number;
    active: number;
    completed: number;
    converted: number;
    unsubscribed: number;
    avgEngagement: number;
  };
}

interface NurtureStep {
  id: string;
  type: 'email' | 'sms' | 'call' | 'social' | 'wait' | 'condition';
  title: string;
  content?: string;
  subject?: string;
  delay: {
    value: number;
    unit: 'minutes' | 'hours' | 'days' | 'weeks';
  };
  conditions?: {
    type: 'engagement' | 'score_change' | 'page_visit' | 'form_submit' | 'time_based';
    value: string;
    action: 'continue' | 'skip' | 'end' | 'branch';
  };
  performance: {
    sent: number;
    delivered: number;
    opened: number;
    clicked: number;
    replied: number;
    converted: number;
  };
  isActive: boolean;
}

interface SequenceTrigger {
  id: string;
  name: string;
  type: 'lead_created' | 'score_threshold' | 'form_submit' | 'page_visit' | 'lifecycle_change' | 'manual';
  conditions: any;
  isActive: boolean;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  company: string;
  currentStep: number;
  enrolledDate: Date;
  lastEngagement: Date;
  status: 'active' | 'paused' | 'completed' | 'unsubscribed';
  score: number;
}

const NurtureSequences: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();
  const toast = useToast();

  const [sequences, setSequences] = useState<NurtureSequence[]>([]);
  const [selectedSequence, setSelectedSequence] = useState<NurtureSequence | null>(null);
  const [activeView, setActiveView] = useState<'overview' | 'builder' | 'analytics' | 'contacts'>('overview');
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingSequence, setEditingSequence] = useState<NurtureSequence | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'draft'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // New sequence form state
  const [newSequence, setNewSequence] = useState({
    name: '',
    description: '',
    status: 'draft' as const,
    targetAudience: {
      leadScore: { min: 0, max: 100 },
      lifecycleStage: [] as string[],
      source: [] as string[],
      industry: [] as string[],
      behavior: [] as string[]
    },
    steps: [] as NurtureStep[],
    triggers: [] as SequenceTrigger[]
  });

  const fetchSequences = useCallback(async () => {
    if (!selectedClient?.id) {
      setError('Please select a client to view nurture sequences');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await crmService.getNurtureSequences({
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: searchTerm || undefined,
        clientId: selectedClient.id
      });
      // Transform API data to match our interface
      const transformedData = data.map((seq: any) => ({
        ...seq,
        createdDate: new Date(seq.createdDate || seq.createdAt || Date.now()),
        lastModified: new Date(seq.lastModified || seq.updatedAt || Date.now()),
        enrolledContacts: seq.enrolledContacts || 0,
        totalSteps: seq.steps?.length || seq.totalSteps || 0,
        avgConversionRate: seq.avgConversionRate || 0,
        totalRevenue: seq.totalRevenue || 0,
        targetAudience: seq.targetAudience || {
          leadScore: { min: 0, max: 100 },
          lifecycleStage: [],
          source: [],
          industry: [],
          behavior: []
        },
        steps: seq.steps || [],
        triggers: seq.triggers || [],
        performance: seq.performance || {
          enrolled: 0,
          active: 0,
          completed: 0,
          converted: 0,
          unsubscribed: 0,
          avgEngagement: 0
        }
      }));
      setSequences(transformedData);
      if (transformedData.length > 0 && !selectedSequence) {
        setSelectedSequence(transformedData[0]);
      }
    } catch (err: any) {
      console.error('Error fetching nurture sequences:', err);
      setError(err.message || 'Failed to load nurture sequences');
      setSequences([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, selectedSequence, selectedClient?.id]);

  useEffect(() => {
    fetchSequences();
  }, [fetchSequences]);

  const filteredSequences = sequences.filter(seq => {
    const matchesSearch = seq.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         seq.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || seq.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalStats = {
    totalSequences: sequences.length,
    activeSequences: sequences.filter(s => s.status === 'active').length,
    totalEnrolled: sequences.reduce((sum, s) => sum + s.enrolledContacts, 0),
    avgConversionRate: sequences.reduce((sum, s) => sum + s.avgConversionRate, 0) / sequences.length,
    totalRevenue: sequences.reduce((sum, s) => sum + s.totalRevenue, 0)
  };

  const handleSequenceAction = async (sequenceId: string, action: 'pause' | 'activate' | 'duplicate' | 'delete') => {
    if (!selectedClient?.id) {
      toast.error('Please select a client first');
      return;
    }

    setActionLoading(sequenceId);
    try {
      switch (action) {
        case 'pause':
          await crmService.toggleNurtureSequenceStatus(sequenceId, 'paused');
          setSequences(prev => prev.map(seq =>
            seq.id === sequenceId ? { ...seq, status: 'paused' as const } : seq
          ));
          toast.success('Sequence paused');
          break;
        case 'activate':
          await crmService.toggleNurtureSequenceStatus(sequenceId, 'active');
          setSequences(prev => prev.map(seq =>
            seq.id === sequenceId ? { ...seq, status: 'active' as const } : seq
          ));
          toast.success('Sequence activated');
          break;
        case 'duplicate':
          // Create a copy of the sequence
          const seqToDuplicate = sequences.find(s => s.id === sequenceId);
          if (seqToDuplicate) {
            const newSeq = await crmService.createNurtureSequence({
              ...seqToDuplicate,
              id: undefined,
              name: `${seqToDuplicate.name} (Copy)`,
              status: 'draft',
              clientId: selectedClient.id
            });
            if (newSeq) {
              toast.success('Sequence duplicated');
              fetchSequences();
            }
          }
          break;
        case 'delete':
          if (!confirm('Are you sure you want to delete this sequence?')) return;
          await crmService.deleteNurtureSequence(sequenceId);
          setSequences(prev => prev.filter(seq => seq.id !== sequenceId));
          if (selectedSequence?.id === sequenceId) {
            setSelectedSequence(null);
          }
          toast.success('Sequence deleted');
          break;
      }
    } catch (err: any) {
      console.error(`Error ${action} sequence:`, err);
      toast.error(err.message || `Failed to ${action} sequence`);
    } finally {
      setActionLoading(null);
    }
  };

  // Create new sequence handler
  const handleCreateSequence = async () => {
    if (!selectedClient?.id) {
      toast.error('Please select a client first');
      return;
    }
    if (!newSequence.name.trim()) {
      toast.error('Sequence name is required');
      return;
    }

    setActionLoading('create');
    try {
      await crmService.createNurtureSequence({
        ...newSequence,
        clientId: selectedClient.id
      });
      toast.success('Sequence created successfully');
      setIsCreating(false);
      setNewSequence({
        name: '',
        description: '',
        status: 'draft',
        targetAudience: { leadScore: { min: 0, max: 100 }, lifecycleStage: [], source: [], industry: [], behavior: [] },
        steps: [],
        triggers: []
      });
      fetchSequences();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create sequence');
    } finally {
      setActionLoading(null);
    }
  };

  // Edit sequence handler
  const handleEditSequence = (sequence: NurtureSequence) => {
    setEditingSequence(sequence);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editingSequence) return;

    setActionLoading(editingSequence.id);
    try {
      await crmService.updateNurtureSequence(editingSequence.id, editingSequence);
      toast.success('Sequence updated successfully');
      setIsEditing(false);
      setEditingSequence(null);
      fetchSequences();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update sequence');
    } finally {
      setActionLoading(null);
    }
  };

  const SequenceCard: React.FC<{ sequence: NurtureSequence }> = ({ sequence }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-lg p-6 shadow-sm border hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-semibold text-white">{sequence.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              sequence.status === 'active' ? 'bg-green-100 text-green-800' :
              sequence.status === 'paused' ? 'bg-yellow-100 text-yellow-800' :
              'bg-gray-700 text-gray-200'
            }`}>
              {sequence.status}
            </span>
          </div>
          <p className="text-sm text-gray-300 mb-3">{sequence.description}</p>

          <div className="flex items-center gap-4 text-sm text-gray-200">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{sequence.enrolledContacts} enrolled</span>
            </div>
            <div className="flex items-center gap-1">
              <Mail className="w-4 h-4" />
              <span>{sequence.totalSteps} steps</span>
            </div>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>{sequence.avgConversionRate}% conversion</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedSequence(sequence)}
            className="text-blue-600 hover:text-blue-700 p-1 rounded"
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleEditSequence(sequence)}
            className="text-gray-300 hover:text-white p-1 rounded"
            title="Edit sequence"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleSequenceAction(sequence.id, sequence.status === 'active' ? 'pause' : 'activate')}
            disabled={actionLoading === sequence.id}
            className={`p-1 rounded ${
              sequence.status === 'active'
                ? 'text-yellow-600 hover:text-yellow-700'
                : 'text-green-600 hover:text-green-700'
            } disabled:opacity-50`}
            title={sequence.status === 'active' ? 'Pause sequence' : 'Activate sequence'}
          >
            {actionLoading === sequence.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : sequence.status === 'active' ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => handleSequenceAction(sequence.id, 'duplicate')}
            disabled={actionLoading === sequence.id}
            className="text-gray-300 hover:text-white p-1 rounded disabled:opacity-50"
            title="Duplicate sequence"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleSequenceAction(sequence.id, 'delete')}
            disabled={actionLoading === sequence.id}
            className="text-red-500 hover:text-red-600 p-1 rounded disabled:opacity-50"
            title="Delete sequence"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-4">
        <div>
          <div className="text-xs text-gray-200">Active</div>
          <div className="text-lg font-semibold text-blue-400">{sequence.performance.active}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Completed</div>
          <div className="text-lg font-semibold text-green-400">{sequence.performance.completed}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Converted</div>
          <div className="text-lg font-semibold text-purple-400">{sequence.performance.converted}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Revenue</div>
          <div className="text-lg font-semibold text-white">${sequence.totalRevenue.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex justify-between items-center pt-4 border-t">
        <div className="text-xs text-gray-300">
          Modified {sequence.lastModified.toLocaleDateString()}
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => handleSequenceAction(sequence.id, 'duplicate')}
            className="text-gray-600 hover:text-gray-700 p-1 rounded"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            View Details
          </button>
        </div>
      </div>
    </motion.div>
  );

  const SequenceBuilder: React.FC<{ sequence: NurtureSequence }> = ({ sequence }) => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-semibold text-white">{sequence.name}</h3>
          <p className="text-gray-300">{sequence.description}</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Step
          </button>
          <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2">
            <Send className="w-4 h-4" />
            Test Sequence
          </button>
        </div>
      </div>

      <div className="glass-effect rounded-lg p-6 shadow-sm border">
        <h4 className="text-lg font-semibold mb-4">Sequence Flow</h4>
        <div className="space-y-4">
          {sequence.steps.map((step, index) => (
            <div key={step.id} className="flex items-center space-x-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                step.type === 'email' ? 'bg-blue-100 text-blue-600' :
                step.type === 'wait' ? 'bg-yellow-100 text-yellow-600' :
                step.type === 'call' ? 'bg-green-100 text-green-600' :
                'bg-gray-700 text-gray-200'
              }`}>
                {index + 1}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  {step.type === 'email' && <Mail className="w-4 h-4 text-blue-600" />}
                  {step.type === 'wait' && <Clock className="w-4 h-4 text-yellow-600" />}
                  {step.type === 'call' && <Phone className="w-4 h-4 text-green-600" />}
                  <span className="font-medium">{step.title}</span>
                  {step.subject && <span className="text-sm text-gray-500">- {step.subject}</span>}
                </div>
                
                {step.delay.value > 0 && (
                  <div className="text-sm text-gray-500 mt-1">
                    Delay: {step.delay.value} {step.delay.unit}
                  </div>
                )}
                
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span>Sent: {step.performance.sent}</span>
                  <span>Opened: {step.performance.opened}</span>
                  <span>Clicked: {step.performance.clicked}</span>
                  <span>Converted: {step.performance.converted}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button className="text-blue-600 hover:text-blue-700 p-1 rounded">
                  <Edit className="w-4 h-4" />
                </button>
                <button className="text-red-600 hover:text-red-700 p-1 rounded">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              
              {index < sequence.steps.length - 1 && (
                <div className="absolute left-4 mt-8 w-0.5 h-6 bg-gray-200" />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <h4 className="text-lg font-semibold mb-4">Target Audience</h4>
          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-gray-700">Lead Score Range:</span>
              <span className="ml-2 text-sm text-gray-600">
                {sequence.targetAudience.leadScore.min} - {sequence.targetAudience.leadScore.max}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Lifecycle Stages:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {sequence.targetAudience.lifecycleStage.map((stage) => (
                  <span key={stage} className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                    {stage.replace('_', ' ')}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="text-sm font-medium text-gray-700">Sources:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {sequence.targetAudience.source.map((source) => (
                  <span key={source} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                    {source}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <h4 className="text-lg font-semibold mb-4">Triggers</h4>
          <div className="space-y-3">
            {sequence.triggers.map((trigger) => (
              <div key={trigger.id} className="flex items-center justify-between p-3 border rounded">
                <div>
                  <div className="font-medium text-white">{trigger.name}</div>
                  <div className="text-sm text-gray-500">{trigger.type.replace('_', ' ')}</div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  trigger.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-700 text-gray-200'
                }`}>
                  {trigger.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // Show client selection prompt if no client selected
  if (!selectedClient?.id) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Nurture Sequences</h2>
          <p className="text-gray-300">Automated email sequences for lead nurturing</p>
        </div>
        <div className="glass-effect rounded-lg p-12 text-center">
          <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Select a Client</h3>
          <p className="text-gray-400">
            Please select a client from the sidebar to view and manage nurture sequences
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Nurture Sequences</h2>
          <p className="text-gray-300">
            Sequences for {selectedClient?.company || selectedClient?.name}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchSequences}
            disabled={loading}
            className="text-gray-300 hover:text-white p-2 rounded-lg hover:bg-gray-700 disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsCreating(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Create Sequence
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-200">Total Sequences</p>
              <p className="text-2xl font-bold text-white">{totalStats.totalSequences}</p>
            </div>
            <Mail className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-200">Active</p>
              <p className="text-2xl font-bold text-green-400">{totalStats.activeSequences}</p>
            </div>
            <Play className="w-8 h-8 text-green-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-200">Enrolled Contacts</p>
              <p className="text-2xl font-bold text-purple-400">{totalStats.totalEnrolled}</p>
            </div>
            <Users className="w-8 h-8 text-purple-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-200">Avg Conversion</p>
              <p className="text-2xl font-bold text-orange-400">{totalStats.avgConversionRate.toFixed(1)}%</p>
            </div>
            <Target className="w-8 h-8 text-orange-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-200">Total Revenue</p>
              <p className="text-2xl font-bold text-green-400">${totalStats.totalRevenue.toLocaleString()}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500" />
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {[
            { key: 'overview', label: 'Overview', icon: BarChart3 },
            { key: 'builder', label: 'Builder', icon: Settings },
            { key: 'analytics', label: 'Analytics', icon: TrendingUp },
            { key: 'contacts', label: 'Contacts', icon: Users }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveView(key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                activeView === key
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-600 hover:text-white hover:bg-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-200" />
            <input
              type="text"
              placeholder="Search sequences..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {activeView === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {loading ? (
              <div className="flex items-center justify-center h-64">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : filteredSequences.length === 0 ? (
              <div className="glass-effect rounded-lg p-12 text-center">
                <Inbox className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Nurture Sequences</h3>
                <p className="text-gray-400 mb-6">
                  Create your first nurture sequence to start automating your lead engagement
                </p>
                <button
                  onClick={() => setIsCreating(true)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  Create Sequence
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredSequences.map((sequence) => (
                  <SequenceCard key={sequence.id} sequence={sequence} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'builder' && (
          <motion.div
            key="builder"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {selectedSequence ? (
              <>
                {/* Sequence Selector */}
                <div className="mb-6 glass-effect rounded-lg p-4 border">
                  <label className="block text-sm font-medium text-gray-400 mb-2">
                    Select Sequence to Edit
                  </label>
                  <select
                    value={selectedSequence.id}
                    onChange={(e) => {
                      const seq = sequences.find(s => s.id === e.target.value);
                      if (seq) setSelectedSequence(seq);
                    }}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {sequences.map((seq) => (
                      <option key={seq.id} value={seq.id}>
                        {seq.name} - {seq.status}
                      </option>
                    ))}
                  </select>
                </div>
                <SequenceBuilder sequence={selectedSequence} />
              </>
            ) : (
              <div className="glass-effect rounded-lg p-12 text-center">
                <Mail className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Sequence Selected</h3>
                <p className="text-gray-400 mb-6">
                  Select a sequence from the overview or create a new one to start building
                </p>
                <button
                  onClick={() => setActiveView('overview')}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Go to Overview
                </button>
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <div className="glass-effect rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Sequence Performance</h3>
              <div className="space-y-4">
                {sequences.map((seq) => (
                  <div key={seq.id} className="flex justify-between items-center p-3 border rounded">
                    <div>
                      <div className="font-medium">{seq.name}</div>
                      <div className="text-sm text-gray-500">{seq.enrolledContacts} enrolled</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-green-600">{seq.avgConversionRate}%</div>
                      <div className="text-sm text-gray-500">${seq.totalRevenue.toLocaleString()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-effect rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Engagement Metrics</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Open Rate</span>
                  <span className="font-semibold">73.2%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Click Rate</span>
                  <span className="font-semibold">28.5%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Average Response Rate</span>
                  <span className="font-semibold">12.8%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Unsubscribe Rate</span>
                  <span className="font-semibold text-red-600">2.1%</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'contacts' && (
          <motion.div
            key="contacts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-effect rounded-lg shadow-sm border overflow-hidden"
          >
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Enrolled Contacts</h3>
              <p className="text-gray-600">Contacts currently in nurture sequences</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Sequence
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Current Step
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="glass-effect divide-y divide-gray-200">
                  {/* Mock contact data would be mapped here */}
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      No contacts enrolled yet
                    </td>
                    <td colSpan={5}></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Sequence Modal */}
      <AnimatePresence>
        {isCreating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setIsCreating(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-gray-700">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-semibold text-white">Create Nurture Sequence</h3>
                  <button onClick={() => setIsCreating(false)} className="text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Sequence Name *</label>
                  <input
                    type="text"
                    value={newSequence.name}
                    onChange={(e) => setNewSequence({ ...newSequence, name: e.target.value })}
                    placeholder="e.g., Welcome Series"
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                  <textarea
                    value={newSequence.description}
                    onChange={(e) => setNewSequence({ ...newSequence, description: e.target.value })}
                    placeholder="Describe the sequence objectives..."
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Target Audience - Lead Score Range</label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Min Score</label>
                      <input
                        type="number"
                        value={newSequence.targetAudience.leadScore.min}
                        onChange={(e) => setNewSequence({
                          ...newSequence,
                          targetAudience: {
                            ...newSequence.targetAudience,
                            leadScore: { ...newSequence.targetAudience.leadScore, min: parseInt(e.target.value) || 0 }
                          }
                        })}
                        min={0}
                        max={100}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Max Score</label>
                      <input
                        type="number"
                        value={newSequence.targetAudience.leadScore.max}
                        onChange={(e) => setNewSequence({
                          ...newSequence,
                          targetAudience: {
                            ...newSequence.targetAudience,
                            leadScore: { ...newSequence.targetAudience.leadScore, max: parseInt(e.target.value) || 100 }
                          }
                        })}
                        min={0}
                        max={100}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
                <button
                  onClick={() => setIsCreating(false)}
                  className="px-4 py-2 text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateSequence}
                  disabled={actionLoading === 'create' || !newSequence.name.trim()}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {actionLoading === 'create' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Create Sequence
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Sequence Modal */}
      <AnimatePresence>
        {isEditing && editingSequence && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => { setIsEditing(false); setEditingSequence(null); }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-gray-700">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-semibold text-white">Edit Sequence</h3>
                  <button onClick={() => { setIsEditing(false); setEditingSequence(null); }} className="text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Sequence Name *</label>
                  <input
                    type="text"
                    value={editingSequence.name}
                    onChange={(e) => setEditingSequence({ ...editingSequence, name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                  <textarea
                    value={editingSequence.description}
                    onChange={(e) => setEditingSequence({ ...editingSequence, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                  <select
                    value={editingSequence.status}
                    onChange={(e) => setEditingSequence({ ...editingSequence, status: e.target.value as any })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                  </select>
                </div>
              </div>

              <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
                <button
                  onClick={() => { setIsEditing(false); setEditingSequence(null); }}
                  className="px-4 py-2 text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={actionLoading === editingSequence.id}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {actionLoading === editingSequence.id ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NurtureSequences;