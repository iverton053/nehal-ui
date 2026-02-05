import React, { useState, useEffect, useCallback } from 'react';
import {
  Target,
  Zap,
  Users,
  TrendingUp,
  Settings,
  Play,
  Pause,
  Eye,
  Edit,
  Copy,
  Trash2,
  Plus,
  Search,
  Filter,
  AlertCircle,
  CheckCircle,
  Clock,
  DollarSign,
  BarChart3,
  Globe,
  Mail,
  Phone,
  MessageSquare,
  Calendar,
  RefreshCw,
  ExternalLink,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Database,
  Share2,
  Inbox,
  X,
  Save,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { crmService } from '../../services/crmService';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { useToast } from '../../contexts/ToastContext';

interface RetargetingCampaign {
  id: string;
  name: string;
  description: string;
  status: 'active' | 'paused' | 'completed' | 'draft';
  createdDate: Date;
  lastModified: Date;
  triggerConditions: {
    leadScoreThreshold: number;
    inactivityDays: number;
    lifecycleStages: string[];
    excludeStages: string[];
    behaviorTriggers: string[];
  };
  platforms: {
    facebook: PlatformConfig;
    google: PlatformConfig;
    linkedin: PlatformConfig;
    email: PlatformConfig;
  };
  audienceSize: number;
  budget: {
    total: number;
    daily: number;
    allocation: {
      facebook: number;
      google: number;
      linkedin: number;
      email: number;
    };
  };
  performance: {
    impressions: number;
    clicks: number;
    conversions: number;
    spend: number;
    ctr: number;
    conversionRate: number;
    roas: number;
    reactivatedLeads: number;
  };
  schedule: {
    startDate: Date;
    endDate?: Date;
    timezone: string;
    dayParting: {
      enabled: boolean;
      hours: number[];
    };
  };
}

interface PlatformConfig {
  enabled: boolean;
  audienceId?: string;
  campaignType: string;
  creative: {
    headline: string;
    description: string;
    imageUrl?: string;
    videoUrl?: string;
    ctaText: string;
    landingPageUrl: string;
  };
  targeting: {
    demographics: any;
    interests: string[];
    behaviors: string[];
    customAudiences: string[];
  };
  bidding: {
    strategy: 'cpc' | 'cpm' | 'cpa' | 'roas';
    amount: number;
    optimization: string;
  };
  performance: {
    impressions: number;
    clicks: number;
    spend: number;
    conversions: number;
  };
}

interface ColdLead {
  id: string;
  name: string;
  email: string;
  company: string;
  lastActivity: Date;
  leadScore: number;
  lifecycleStage: string;
  inactivityDays: number;
  originalSource: string;
  estimatedValue: number;
  retargetingStatus: 'eligible' | 'active' | 'reactivated' | 'excluded';
  platforms: string[];
  lastTouchpoint: string;
}

const CrossPlatformRetargeting: React.FC = () => {
  // Get selected client from store
  const { selectedClient } = useComprehensiveClientStore();
  const toast = useToast();

  const [campaigns, setCampaigns] = useState<RetargetingCampaign[]>([]);
  const [coldLeads, setColdLeads] = useState<ColdLead[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<RetargetingCampaign | null>(null);
  const [activeView, setActiveView] = useState<'overview' | 'campaigns' | 'audiences' | 'analytics' | 'leads'>('overview');
  const [isCreating, setIsCreating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<RetargetingCampaign | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'paused' | 'completed'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // New campaign form state
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    triggerConditions: {
      leadScoreThreshold: 40,
      inactivityDays: 30,
      lifecycleStages: [] as string[],
      excludeStages: [] as string[],
      behaviorTriggers: [] as string[]
    },
    platforms: {
      facebook: { enabled: false, campaignType: 'retargeting', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc' as const, amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
      google: { enabled: false, campaignType: 'remarketing', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc' as const, amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
      linkedin: { enabled: false, campaignType: 'sponsored_content', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc' as const, amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
      email: { enabled: false, campaignType: 'drip', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc' as const, amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } }
    },
    budget: { total: 1000, daily: 50, allocation: { facebook: 25, google: 25, linkedin: 25, email: 25 } },
    schedule: { startDate: new Date(), timezone: 'EST', dayParting: { enabled: false, hours: [] as number[] } }
  });

  const fetchData = useCallback(async () => {
    if (!selectedClient?.id) {
      setError('Please select a client to view retargeting campaigns');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [campaignsData, leadsData] = await Promise.all([
        crmService.getRetargetingCampaigns({
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: searchTerm || undefined,
          clientId: selectedClient.id
        }),
        crmService.getColdLeads(selectedClient.id)
      ]);

      // Transform campaigns data
      const transformedCampaigns = campaignsData.map((campaign: any) => ({
        ...campaign,
        createdDate: new Date(campaign.createdDate || campaign.createdAt || Date.now()),
        lastModified: new Date(campaign.lastModified || campaign.updatedAt || Date.now()),
        audienceSize: campaign.audienceSize || 0,
        budget: campaign.budget || { total: 0, daily: 0, allocation: { facebook: 0, google: 0, linkedin: 0, email: 0 } },
        performance: campaign.performance || {
          impressions: 0, clicks: 0, conversions: 0, spend: 0,
          ctr: 0, conversionRate: 0, roas: 0, reactivatedLeads: 0
        },
        platforms: campaign.platforms || {
          facebook: { enabled: false, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          google: { enabled: false, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          linkedin: { enabled: false, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          email: { enabled: false, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } }
        },
        schedule: campaign.schedule || { startDate: new Date(), timezone: 'EST', dayParting: { enabled: false, hours: [] } }
      }));

      // Transform cold leads data
      const transformedLeads = leadsData.map((lead: any) => ({
        ...lead,
        lastActivity: new Date(lead.lastActivity || lead.lastActivityDate || Date.now()),
        inactivityDays: lead.inactivityDays || Math.floor((Date.now() - new Date(lead.lastActivity || Date.now()).getTime()) / (1000 * 60 * 60 * 24)),
        retargetingStatus: lead.retargetingStatus || 'eligible',
        platforms: lead.platforms || []
      }));

      setCampaigns(transformedCampaigns);
      setColdLeads(transformedLeads);

      if (transformedCampaigns.length > 0 && !selectedCampaign) {
        setSelectedCampaign(transformedCampaigns[0]);
      }
    } catch (err: any) {
      console.error('Error fetching retargeting data:', err);
      setError(err.response?.data?.error || err.message || 'Failed to load retargeting data');
      setCampaigns([]);
      setColdLeads([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm, selectedCampaign, selectedClient?.id]);

  // Action handlers
  const handleCreateCampaign = async () => {
    if (!selectedClient?.id) {
      toast.error('Please select a client first');
      return;
    }
    if (!newCampaign.name.trim()) {
      toast.error('Campaign name is required');
      return;
    }

    setActionLoading('create');
    try {
      await crmService.createRetargetingCampaign({
        ...newCampaign,
        clientId: selectedClient.id,
        status: 'draft'
      });
      toast.success('Campaign created successfully');
      setIsCreating(false);
      setNewCampaign({
        name: '',
        description: '',
        triggerConditions: { leadScoreThreshold: 40, inactivityDays: 30, lifecycleStages: [], excludeStages: [], behaviorTriggers: [] },
        platforms: {
          facebook: { enabled: false, campaignType: 'retargeting', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc', amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          google: { enabled: false, campaignType: 'remarketing', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc', amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          linkedin: { enabled: false, campaignType: 'sponsored_content', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc', amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } },
          email: { enabled: false, campaignType: 'drip', creative: { headline: '', description: '', ctaText: 'Learn More', landingPageUrl: '' }, targeting: { demographics: {}, interests: [], behaviors: [], customAudiences: [] }, bidding: { strategy: 'cpc', amount: 0, optimization: '' }, performance: { impressions: 0, clicks: 0, spend: 0, conversions: 0 } }
        },
        budget: { total: 1000, daily: 50, allocation: { facebook: 25, google: 25, linkedin: 25, email: 25 } },
        schedule: { startDate: new Date(), timezone: 'EST', dayParting: { enabled: false, hours: [] } }
      });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create campaign');
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleStatus = async (campaign: RetargetingCampaign) => {
    const newStatus = campaign.status === 'active' ? 'paused' : 'active';
    setActionLoading(campaign.id);
    try {
      await crmService.toggleRetargetingCampaignStatus(campaign.id, newStatus);
      toast.success(`Campaign ${newStatus === 'active' ? 'activated' : 'paused'}`);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update campaign status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    if (!confirm('Are you sure you want to delete this campaign?')) return;

    setActionLoading(campaignId);
    try {
      await crmService.deleteRetargetingCampaign(campaignId);
      toast.success('Campaign deleted successfully');
      if (selectedCampaign?.id === campaignId) {
        setSelectedCampaign(null);
      }
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete campaign');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDuplicateCampaign = async (campaign: RetargetingCampaign) => {
    if (!selectedClient?.id) return;

    setActionLoading(campaign.id);
    try {
      await crmService.createRetargetingCampaign({
        ...campaign,
        id: undefined,
        name: `${campaign.name} (Copy)`,
        clientId: selectedClient.id,
        status: 'draft',
        performance: { impressions: 0, clicks: 0, conversions: 0, spend: 0, ctr: 0, conversionRate: 0, roas: 0, reactivatedLeads: 0 }
      });
      toast.success('Campaign duplicated successfully');
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to duplicate campaign');
    } finally {
      setActionLoading(null);
    }
  };

  const handleEditCampaign = (campaign: RetargetingCampaign) => {
    setEditingCampaign(campaign);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editingCampaign) return;

    setActionLoading(editingCampaign.id);
    try {
      await crmService.updateRetargetingCampaign(editingCampaign.id, editingCampaign);
      toast.success('Campaign updated successfully');
      setIsEditing(false);
      setEditingCampaign(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update campaign');
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset selected campaign when client changes
  useEffect(() => {
    setSelectedCampaign(null);
  }, [selectedClient?.id]);

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         campaign.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalStats = {
    activeCampaigns: campaigns.filter(c => c.status === 'active').length,
    totalAudience: campaigns.reduce((sum, c) => sum + c.audienceSize, 0),
    totalSpend: campaigns.reduce((sum, c) => sum + c.performance.spend, 0),
    totalReactivated: campaigns.reduce((sum, c) => sum + c.performance.reactivatedLeads, 0),
    avgROAS: campaigns.reduce((sum, c) => sum + c.performance.roas, 0) / campaigns.length,
    coldLeadsEligible: coldLeads.filter(l => l.retargetingStatus === 'eligible').length
  };

  const CampaignCard: React.FC<{ campaign: RetargetingCampaign }> = ({ campaign }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-effect rounded-lg p-6 shadow-sm border hover:shadow-md transition-shadow"
    >
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-semibold text-white">{campaign.name}</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              campaign.status === 'active' ? 'bg-green-100 text-green-800' :
              campaign.status === 'paused' ? 'bg-yellow-100 text-yellow-800' :
              campaign.status === 'completed' ? 'bg-blue-100 text-blue-800' :
              'bg-gray-700 text-gray-200'
            }`}>
              {campaign.status}
            </span>
          </div>
          <p className="text-sm text-gray-300 mb-3">{campaign.description}</p>
          
          <div className="flex items-center gap-4 text-sm text-gray-200">
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{campaign.audienceSize.toLocaleString()} audience</span>
            </div>
            <div className="flex items-center gap-1">
              <DollarSign className="w-4 h-4" />
              <span>${campaign.budget.daily}/day</span>
            </div>
            <div className="flex items-center gap-1">
              <TrendingUp className="w-4 h-4" />
              <span>{campaign.performance.roas.toFixed(1)}x ROAS</span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedCampaign(campaign)}
            className="text-blue-600 hover:text-blue-700 p-1 rounded"
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleEditCampaign(campaign)}
            className="text-gray-300 hover:text-white p-1 rounded"
            title="Edit campaign"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleToggleStatus(campaign)}
            disabled={actionLoading === campaign.id}
            className={`p-1 rounded ${
              campaign.status === 'active'
                ? 'text-yellow-600 hover:text-yellow-700'
                : 'text-green-600 hover:text-green-700'
            } disabled:opacity-50`}
            title={campaign.status === 'active' ? 'Pause campaign' : 'Activate campaign'}
          >
            {actionLoading === campaign.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : campaign.status === 'active' ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => handleDuplicateCampaign(campaign)}
            disabled={actionLoading === campaign.id}
            className="text-gray-300 hover:text-white p-1 rounded disabled:opacity-50"
            title="Duplicate campaign"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDeleteCampaign(campaign.id)}
            disabled={actionLoading === campaign.id}
            className="text-red-500 hover:text-red-600 p-1 rounded disabled:opacity-50"
            title="Delete campaign"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-4">
        <div>
          <div className="text-xs text-gray-200">Impressions</div>
          <div className="text-lg font-semibold text-blue-600">{campaign.performance.impressions.toLocaleString()}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Clicks</div>
          <div className="text-lg font-semibold text-green-600">{campaign.performance.clicks.toLocaleString()}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Conversions</div>
          <div className="text-lg font-semibold text-purple-600">{campaign.performance.conversions}</div>
        </div>
        <div>
          <div className="text-xs text-gray-200">Spend</div>
          <div className="text-lg font-semibold text-white">${campaign.performance.spend.toLocaleString()}</div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t">
        <div className="flex items-center gap-2">
          {campaign.platforms.facebook.enabled && (
            <div className="w-6 h-6 bg-blue-600 rounded text-white text-xs flex items-center justify-center">f</div>
          )}
          {campaign.platforms.google.enabled && (
            <div className="w-6 h-6 bg-red-500 rounded text-white text-xs flex items-center justify-center">G</div>
          )}
          {campaign.platforms.linkedin.enabled && (
            <div className="w-6 h-6 bg-blue-700 rounded text-white text-xs flex items-center justify-center">in</div>
          )}
          {campaign.platforms.email.enabled && (
            <div className="w-6 h-6 bg-gray-600 rounded text-white text-xs flex items-center justify-center">@</div>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-200">
            {campaign.performance.reactivatedLeads} reactivated
          </span>
          <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
            View Details
          </button>
        </div>
      </div>
    </motion.div>
  );

  const PlatformPerformance: React.FC<{ campaign: RetargetingCampaign }> = ({ campaign }) => (
    <div className="space-y-4">
      {Object.entries(campaign.platforms).map(([platform, config]) => {
        if (!config.enabled) return null;
        
        const platformNames = {
          facebook: 'Facebook',
          google: 'Google Ads',
          linkedin: 'LinkedIn',
          email: 'Email'
        };

        const platformColors = {
          facebook: 'bg-blue-600',
          google: 'bg-red-500',
          linkedin: 'bg-blue-700',
          email: 'bg-gray-600'
        };

        return (
          <div key={platform} className="glass-effect rounded-lg p-6 shadow-sm border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 ${platformColors[platform as keyof typeof platformColors]} rounded text-white text-sm flex items-center justify-center font-bold`}>
                  {platform === 'facebook' ? 'f' : 
                   platform === 'google' ? 'G' : 
                   platform === 'linkedin' ? 'in' : '@'}
                </div>
                <div>
                  <h4 className="text-lg font-semibold">{platformNames[platform as keyof typeof platformNames]}</h4>
                  <p className="text-sm text-gray-300">{config.campaignType}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-200">Budget Allocation</div>
                <div className="text-lg font-semibold">{campaign.budget.allocation[platform as keyof typeof campaign.budget.allocation]}%</div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-4">
              <div>
                <div className="text-xs text-gray-200">Impressions</div>
                <div className="text-lg font-semibold">{config.performance.impressions.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-gray-200">Clicks</div>
                <div className="text-lg font-semibold">{config.performance.clicks.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-gray-200">Spend</div>
                <div className="text-lg font-semibold">${config.performance.spend.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-xs text-gray-200">Conversions</div>
                <div className="text-lg font-semibold">{config.performance.conversions}</div>
              </div>
            </div>

            <div className="bg-gray-800 rounded p-4">
              <h5 className="font-medium mb-2">Creative</h5>
              <div className="text-sm text-gray-300">
                <div><strong>Headline:</strong> {config.creative.headline}</div>
                <div><strong>Description:</strong> {config.creative.description}</div>
                <div><strong>CTA:</strong> {config.creative.ctaText}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  // Show client selection prompt if no client selected
  if (!selectedClient?.id) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Cross-Platform Retargeting</h2>
          <p className="text-gray-300">Re-engage cold leads across platforms</p>
        </div>
        <div className="glass-effect rounded-lg p-12 text-center">
          <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-white mb-2">Select a Client</h3>
          <p className="text-gray-400">
            Please select a client from the sidebar to view and manage retargeting campaigns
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
          <h2 className="text-2xl font-bold text-white">Cross-Platform Retargeting</h2>
          <p className="text-gray-300">
            Re-engage cold leads for {selectedClient?.company || selectedClient?.name}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={fetchData}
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
            Create Campaign
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Active Campaigns</p>
              <p className="text-2xl font-bold text-blue-600">{totalStats.activeCampaigns}</p>
            </div>
            <Play className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Total Audience</p>
              <p className="text-2xl font-bold text-purple-600">{totalStats.totalAudience.toLocaleString()}</p>
            </div>
            <Users className="w-8 h-8 text-purple-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Total Spend</p>
              <p className="text-2xl font-bold text-red-600">${totalStats.totalSpend.toLocaleString()}</p>
            </div>
            <DollarSign className="w-8 h-8 text-red-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Reactivated</p>
              <p className="text-2xl font-bold text-green-600">{totalStats.totalReactivated}</p>
            </div>
            <RefreshCw className="w-8 h-8 text-green-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Avg ROAS</p>
              <p className="text-2xl font-bold text-orange-600">{totalStats.avgROAS.toFixed(1)}x</p>
            </div>
            <TrendingUp className="w-8 h-8 text-orange-500" />
          </div>
        </div>
        
        <div className="glass-effect rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-300">Cold Leads</p>
              <p className="text-2xl font-bold text-gray-300">{totalStats.coldLeadsEligible}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-gray-200" />
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          {[
            { key: 'overview', label: 'Overview', icon: BarChart3 },
            { key: 'campaigns', label: 'Campaigns', icon: Target },
            { key: 'audiences', label: 'Audiences', icon: Users },
            { key: 'analytics', label: 'Analytics', icon: TrendingUp },
            { key: 'leads', label: 'Cold Leads', icon: AlertCircle }
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveView(key as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium ${
                activeView === key
                  ? 'bg-blue-100 text-blue-700'
                  : 'text-gray-300 hover:text-white hover:bg-gray-700'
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
              placeholder="Search campaigns..."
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
            <option value="completed">Completed</option>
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
            ) : filteredCampaigns.length === 0 ? (
              <div className="glass-effect rounded-lg p-12 text-center">
                <Inbox className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Retargeting Campaigns</h3>
                <p className="text-gray-400 mb-6">
                  Create your first retargeting campaign to re-engage cold leads across platforms
                </p>
                <button
                  onClick={() => setIsCreating(true)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  Create Campaign
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredCampaigns.map((campaign) => (
                  <CampaignCard key={campaign.id} campaign={campaign} />
                ))}
              </div>
            )}
          </motion.div>
        )}

        {activeView === 'campaigns' && (
          <motion.div
            key="campaigns"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {selectedCampaign ? (
              <>
                {/* Campaign Selector */}
                <div className="glass-effect rounded-lg p-4 border">
                  <label className="block text-sm font-medium text-gray-200 mb-2">
                    Select Campaign to View
                  </label>
                  <select
                    value={selectedCampaign.id}
                    onChange={(e) => {
                      const campaign = campaigns.find(c => c.id === e.target.value);
                      if (campaign) setSelectedCampaign(campaign);
                    }}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {campaigns.map((campaign) => (
                      <option key={campaign.id} value={campaign.id}>
                        {campaign.name} - {campaign.status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-semibold text-white">{selectedCampaign.name}</h3>
                    <p className="text-gray-300">{selectedCampaign.description}</p>
                  </div>
                  <div className="flex gap-3">
                    <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
                      Edit Campaign
                    </button>
                    <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                      Duplicate
                    </button>
                  </div>
                </div>

                <PlatformPerformance campaign={selectedCampaign} />
              </>
            ) : (
              <div className="glass-effect rounded-lg p-12 text-center">
                <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Campaign Selected</h3>
                <p className="text-gray-200 mb-6">
                  Select a campaign from the overview to view detailed performance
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

        {activeView === 'audiences' && (
          <motion.div
            key="audiences"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <div className="glass-effect rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Audience Breakdown</h3>
              <div className="space-y-4">
                {campaigns.map((campaign) => (
                  <div key={campaign.id} className="flex justify-between items-center p-3 border rounded">
                    <div>
                      <div className="font-medium">{campaign.name}</div>
                      <div className="text-sm text-gray-200">{campaign.audienceSize.toLocaleString()} leads</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {Object.entries(campaign.platforms).map(([platform, config]) => 
                        config.enabled && (
                          <div key={platform} className="text-xs bg-gray-700 px-2 py-1 rounded">
                            {platform}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-effect rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold mb-4">Sync Status</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                    <span>Facebook Custom Audiences</span>
                  </div>
                  <span className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Synced
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span>Google Remarketing Lists</span>
                  </div>
                  <span className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Synced
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-700 rounded-full"></div>
                    <span>LinkedIn Matched Audiences</span>
                  </div>
                  <span className="text-yellow-600 flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Pending
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-gray-600 rounded-full"></div>
                    <span>Email Segments</span>
                  </div>
                  <span className="text-green-600 flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" />
                    Synced
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-6"
          >
            {/* Overall Performance */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-effect rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold mb-4 text-white">Campaign Performance Comparison</h3>
                <div className="space-y-4">
                  {campaigns.map((campaign) => (
                    <div key={campaign.id} className="flex justify-between items-center p-4 bg-gray-700/30 rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium text-white">{campaign.name}</div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-200">
                          <span>{campaign.performance.impressions.toLocaleString()} impressions</span>
                          <span>{campaign.performance.clicks.toLocaleString()} clicks</span>
                          <span>{campaign.performance.conversions} conversions</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600">{campaign.performance.roas.toFixed(1)}x</div>
                        <div className="text-xs text-gray-200">ROAS</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-effect rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold mb-4 text-white">Platform Performance</h3>
                <div className="space-y-4">
                  {campaigns.map((campaign) => (
                    <div key={campaign.id}>
                      <div className="text-sm font-medium text-gray-200 mb-2">{campaign.name}</div>
                      <div className="grid grid-cols-4 gap-2">
                        {Object.entries(campaign.platforms).map(([platform, config]) => {
                          if (!config.enabled) return null;
                          return (
                            <div key={platform} className="bg-gray-700/30 rounded p-2 text-center">
                              <div className="text-xs text-gray-200 capitalize">{platform}</div>
                              <div className="text-sm font-semibold text-white">{config.performance.conversions}</div>
                              <div className="text-xs text-gray-200">conv</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Detailed Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="glass-effect rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold mb-4 text-white">Engagement Rates</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Average CTR</span>
                    <span className="font-semibold text-white">
                      {(campaigns.reduce((sum, c) => sum + c.performance.ctr, 0) / campaigns.length).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Average Conversion Rate</span>
                    <span className="font-semibold text-white">
                      {(campaigns.reduce((sum, c) => sum + c.performance.conversionRate, 0) / campaigns.length).toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Total Reactivated</span>
                    <span className="font-semibold text-green-600">
                      {campaigns.reduce((sum, c) => sum + c.performance.reactivatedLeads, 0)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-effect rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold mb-4 text-white">Budget Efficiency</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Total Spend</span>
                    <span className="font-semibold text-white">
                      ${campaigns.reduce((sum, c) => sum + c.performance.spend, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Cost per Conversion</span>
                    <span className="font-semibold text-white">
                      ${(campaigns.reduce((sum, c) => sum + c.performance.spend, 0) /
                        campaigns.reduce((sum, c) => sum + c.performance.conversions, 0)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Average ROAS</span>
                    <span className="font-semibold text-green-600">
                      {(campaigns.reduce((sum, c) => sum + c.performance.roas, 0) / campaigns.length).toFixed(1)}x
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-effect rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold mb-4 text-white">Campaign Status</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Active Campaigns</span>
                    <span className="font-semibold text-green-600">
                      {campaigns.filter(c => c.status === 'active').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Paused Campaigns</span>
                    <span className="font-semibold text-yellow-600">
                      {campaigns.filter(c => c.status === 'paused').length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-200">Total Audience</span>
                    <span className="font-semibold text-white">
                      {campaigns.reduce((sum, c) => sum + c.audienceSize, 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeView === 'leads' && (
          <motion.div
            key="leads"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="glass-effect rounded-lg shadow-sm border overflow-hidden"
          >
            <div className="p-6 border-b">
              <h3 className="text-lg font-semibold">Cold Leads for Retargeting</h3>
              <p className="text-gray-300">Leads eligible for cross-platform retargeting campaigns</p>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-800">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Lead
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Last Activity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Stage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Platforms
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-200 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="glass-effect divide-y divide-gray-200">
                  {coldLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-gray-800">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-white">{lead.name}</div>
                          <div className="text-sm text-gray-200">{lead.email}</div>
                          <div className="text-sm text-gray-200">{lead.company}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        <div>{lead.lastActivity.toLocaleDateString()}</div>
                        <div className="text-xs text-gray-200">{lead.inactivityDays} days ago</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          lead.leadScore >= 80 ? 'bg-green-100 text-green-800' :
                          lead.leadScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {lead.leadScore}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                        {lead.lifecycleStage.replace('_', ' ')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex gap-1">
                          {lead.platforms.map((platform) => (
                            <span key={platform} className="px-2 py-1 bg-gray-700 text-gray-200 rounded text-xs">
                              {platform}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                          lead.retargetingStatus === 'active' ? 'bg-blue-100 text-blue-800' :
                          lead.retargetingStatus === 'eligible' ? 'bg-green-100 text-green-800' :
                          lead.retargetingStatus === 'reactivated' ? 'bg-purple-100 text-purple-800' :
                          'bg-gray-700 text-gray-200'
                        }`}>
                          {lead.retargetingStatus}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button className="text-blue-600 hover:text-blue-900 mr-3">
                          Add to Campaign
                        </button>
                        <button className="text-gray-300 hover:text-white">
                          View Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Display */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
          <button onClick={() => setError(null)} className="ml-2 hover:text-red-200">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Create Campaign Modal */}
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
                  <h3 className="text-xl font-semibold text-white">Create Retargeting Campaign</h3>
                  <button onClick={() => setIsCreating(false)} className="text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Campaign Name *</label>
                    <input
                      type="text"
                      value={newCampaign.name}
                      onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                      placeholder="e.g., Cold Lead Reactivation Q1"
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                    <textarea
                      value={newCampaign.description}
                      onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
                      placeholder="Describe the campaign objectives..."
                      rows={3}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Trigger Conditions */}
                <div>
                  <h4 className="text-lg font-medium text-white mb-3">Trigger Conditions</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Lead Score Threshold</label>
                      <input
                        type="number"
                        value={newCampaign.triggerConditions.leadScoreThreshold}
                        onChange={(e) => setNewCampaign({
                          ...newCampaign,
                          triggerConditions: { ...newCampaign.triggerConditions, leadScoreThreshold: parseInt(e.target.value) || 0 }
                        })}
                        min={0}
                        max={100}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Inactivity Days</label>
                      <input
                        type="number"
                        value={newCampaign.triggerConditions.inactivityDays}
                        onChange={(e) => setNewCampaign({
                          ...newCampaign,
                          triggerConditions: { ...newCampaign.triggerConditions, inactivityDays: parseInt(e.target.value) || 0 }
                        })}
                        min={1}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Platforms */}
                <div>
                  <h4 className="text-lg font-medium text-white mb-3">Platforms</h4>
                  <div className="grid grid-cols-2 gap-4">
                    {(['facebook', 'google', 'linkedin', 'email'] as const).map((platform) => (
                      <label key={platform} className="flex items-center gap-3 p-3 bg-gray-700/50 rounded-lg cursor-pointer hover:bg-gray-700">
                        <input
                          type="checkbox"
                          checked={newCampaign.platforms[platform].enabled}
                          onChange={(e) => setNewCampaign({
                            ...newCampaign,
                            platforms: {
                              ...newCampaign.platforms,
                              [platform]: { ...newCampaign.platforms[platform], enabled: e.target.checked }
                            }
                          })}
                          className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-white capitalize">{platform === 'email' ? 'Email' : `${platform.charAt(0).toUpperCase() + platform.slice(1)} Ads`}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Budget */}
                <div>
                  <h4 className="text-lg font-medium text-white mb-3">Budget</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Total Budget ($)</label>
                      <input
                        type="number"
                        value={newCampaign.budget.total}
                        onChange={(e) => setNewCampaign({
                          ...newCampaign,
                          budget: { ...newCampaign.budget, total: parseInt(e.target.value) || 0 }
                        })}
                        min={0}
                        className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-300 mb-1">Daily Budget ($)</label>
                      <input
                        type="number"
                        value={newCampaign.budget.daily}
                        onChange={(e) => setNewCampaign({
                          ...newCampaign,
                          budget: { ...newCampaign.budget, daily: parseInt(e.target.value) || 0 }
                        })}
                        min={0}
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
                  onClick={handleCreateCampaign}
                  disabled={actionLoading === 'create' || !newCampaign.name.trim()}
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
                      Create Campaign
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Campaign Modal */}
      <AnimatePresence>
        {isEditing && editingCampaign && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => { setIsEditing(false); setEditingCampaign(null); }}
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
                  <h3 className="text-xl font-semibold text-white">Edit Campaign</h3>
                  <button onClick={() => { setIsEditing(false); setEditingCampaign(null); }} className="text-gray-400 hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Campaign Name *</label>
                  <input
                    type="text"
                    value={editingCampaign.name}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, name: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                  <textarea
                    value={editingCampaign.description}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Status</label>
                  <select
                    value={editingCampaign.status}
                    onChange={(e) => setEditingCampaign({ ...editingCampaign, status: e.target.value as any })}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="draft">Draft</option>
                    <option value="active">Active</option>
                    <option value="paused">Paused</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Total Budget ($)</label>
                    <input
                      type="number"
                      value={editingCampaign.budget.total}
                      onChange={(e) => setEditingCampaign({
                        ...editingCampaign,
                        budget: { ...editingCampaign.budget, total: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Daily Budget ($)</label>
                    <input
                      type="number"
                      value={editingCampaign.budget.daily}
                      onChange={(e) => setEditingCampaign({
                        ...editingCampaign,
                        budget: { ...editingCampaign.budget, daily: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-700 flex justify-end gap-3">
                <button
                  onClick={() => { setIsEditing(false); setEditingCampaign(null); }}
                  className="px-4 py-2 text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={actionLoading === editingCampaign.id}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {actionLoading === editingCampaign.id ? (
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

export default CrossPlatformRetargeting;