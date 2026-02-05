import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, MessageCircle, Heart, Share2, UserPlus, AlertTriangle,
  CheckCircle, Clock, Filter, Search, Download, Settings,
  Linkedin, Instagram, Facebook, Twitter, Youtube, MessageSquare,
  Eye, Edit, Trash2, UserCheck, MapPin, Briefcase, Star,
  TrendingUp, Activity, Target, Zap, Bell, RefreshCw, Database,
  Loader2, CheckCheck, Mail, X
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useSocialLeadStore } from '../../stores/socialLeadStore';
import { useUserId } from '../../hooks/useAuth';
import { useAuthContext } from '../../hooks/useAuthContext';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { WS_URL, API_BASE_URL, getAuthHeaders } from '../../config/api';

interface SocialLead {
  id: string;
  platform: 'linkedin' | 'facebook' | 'instagram' | 'twitter';
  socialId: string;
  name: string;
  username: string;
  profileUrl: string;
  avatar: string;
  email?: string;
  phone?: string;
  company?: string;
  jobTitle?: string;
  location?: string;
  followers: number;
  connectionType: 'connection' | 'message' | 'comment' | 'mention' | 'follow' | 'like' | 'share';
  interactionType: string;
  message?: string;
  timestamp: string;
  leadScore: number;
  status: 'new' | 'contacted' | 'qualified' | 'converted' | 'unqualified';
  assignedTo?: string;
  territory?: string;
  tags: string[];
  socialData: {
    bio?: string;
    website?: string;
    verified: boolean;
    mutualConnections?: number;
    recentPosts?: Array<{
      content: string;
      engagement: number;
      timestamp: string;
    }>;
    interests?: string[];
  };
  crmStatus: 'pending' | 'synced' | 'error';
  lastSync?: string;
}

interface SocialPlatform {
  id: string;
  name: string;
  icon: React.ElementType;
  color: string;
  connected: boolean;
  leadsToday: number;
  totalLeads: number;
  engagementRate: number;
  webhookUrl?: string;
  lastSync?: string;
}

const SocialLeadCapture: React.FC = () => {
  const userId = useUserId();
  // Use the real store
  const { leads, stats, isLoading, error, fetchLeads, fetchLeadStats, updateLead, updateLeadStatus, syncToCRM } = useSocialLeadStore();

  const [platforms, setPlatforms] = useState<SocialPlatform[]>([]);
  const [selectedLead, setSelectedLead] = useState<SocialLead | null>(null);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlatformConfig, setShowPlatformConfig] = useState(false);
  const [realTimeMode, setRealTimeMode] = useState(true);

  // CRM Auto-Sync states
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(() => {
    return localStorage.getItem('socialLeadAutoSync') === 'true';
  });
  const [bulkSyncing, setBulkSyncing] = useState(false);
  const [syncingLeadIds, setSyncingLeadIds] = useState<Set<string>>(new Set());
  const [lastBulkSyncResult, setLastBulkSyncResult] = useState<{
    synced: number;
    failed: number;
    timestamp: Date;
  } | null>(null);

  // Email Marketing Import states
  const [showEmailImportModal, setShowEmailImportModal] = useState(false);
  const [emailLists, setEmailLists] = useState<Array<{ _id: string; name: string; subscriberCount?: number }>>([]);
  const [selectedEmailLists, setSelectedEmailLists] = useState<string[]>([]);
  const [emailImporting, setEmailImporting] = useState(false);
  const [emailImportResult, setEmailImportResult] = useState<{
    imported: number;
    skipped: number;
    timestamp: Date;
  } | null>(null);
  const [loadingEmailLists, setLoadingEmailLists] = useState(false);

  // Get agency and client IDs from context
  const { teamId: authTeamId } = useAuthContext();
  const { selectedClient } = useComprehensiveClientStore();

  const teamId = authTeamId || userId;
  const clientId = selectedClient?.id;

  // Fetch real data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        await Promise.all([
          fetchLeads(teamId, {}),
          fetchLeadStats(teamId, clientId)
        ]);
      } catch (error) {
        console.error('Error loading lead data:', error);
      }
    };

    loadData();

    // WebSocket connection for real-time lead updates
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('WebSocket connected for lead updates');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'new-social-lead') {
          // Refresh leads when new lead is captured
          fetchLeads(teamId, {});
          fetchLeadStats(teamId, clientId);

          // Could show a toast notification here
          console.log('New lead captured:', data.payload);
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    return () => {
      ws.close();
    };
  }, [teamId, clientId, fetchLeads, fetchLeadStats]);

  // Fetch connected platforms from API
  useEffect(() => {
    const fetchPlatforms = async () => {
      try {
        const response = await fetch('/api/social-media/platforms', {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        if (response.ok) {
          const data = await response.json();
          const platformsData = (data.platforms || data || []).map((p: any) => ({
            id: p.id || p.platform,
            name: p.name || p.platform?.charAt(0).toUpperCase() + p.platform?.slice(1),
            icon: getPlatformIconComponent(p.id || p.platform),
            color: getPlatformColorClass(p.id || p.platform),
            connected: p.connected || p.isConnected || false,
            leadsToday: stats?.byPlatform?.[p.id || p.platform] || p.leadsToday || 0,
            totalLeads: p.totalLeads || 0,
            engagementRate: p.engagementRate || 0,
            webhookUrl: p.webhookUrl,
            lastSync: p.lastSync
          }));
          setPlatforms(platformsData);
        } else {
          // Fallback to default platforms structure
          setDefaultPlatforms();
        }
      } catch (error) {
        console.error('Error fetching platforms:', error);
        setDefaultPlatforms();
      }
    };

    const getPlatformIconComponent = (platform: string) => {
      const icons: Record<string, any> = {
        linkedin: Linkedin, facebook: Facebook, instagram: Instagram, twitter: Twitter
      };
      return icons[platform] || MessageSquare;
    };

    const getPlatformColorClass = (platform: string) => {
      const colors: Record<string, string> = {
        linkedin: 'text-purple-400', facebook: 'text-blue-700',
        instagram: 'text-pink-600', twitter: 'text-blue-400'
      };
      return colors[platform] || 'text-gray-400';
    };

    const setDefaultPlatforms = () => {
      setPlatforms([
        { id: 'linkedin', name: 'LinkedIn', icon: Linkedin, color: 'text-purple-400', connected: false, leadsToday: stats?.byPlatform?.linkedin || 0, totalLeads: 0, engagementRate: 0 },
        { id: 'facebook', name: 'Facebook', icon: Facebook, color: 'text-blue-700', connected: false, leadsToday: stats?.byPlatform?.facebook || 0, totalLeads: 0, engagementRate: 0 },
        { id: 'instagram', name: 'Instagram', icon: Instagram, color: 'text-pink-600', connected: false, leadsToday: stats?.byPlatform?.instagram || 0, totalLeads: 0, engagementRate: 0 },
        { id: 'twitter', name: 'Twitter', icon: Twitter, color: 'text-blue-400', connected: false, leadsToday: 0, totalLeads: 0, engagementRate: 0 }
      ]);
    };

    fetchPlatforms();
  }, [stats]);

  // Real-time lead refresh
  useEffect(() => {
    if (!realTimeMode) return;

    const interval = setInterval(async () => {
      try {
        await fetchLeads(teamId, { platform: selectedPlatform !== 'all' ? selectedPlatform as any : undefined });
      } catch (error) {
        console.error('Error refreshing leads:', error);
      }
    }, 30000); // Refresh every 30 seconds

    return () => clearInterval(interval);
  }, [realTimeMode, teamId, selectedPlatform]);

  const handleLeadAction = async (leadId: string, action: 'contact' | 'qualify' | 'convert' | 'unqualify') => {
    try {
      const status = action === 'contact' ? 'contacted' :
                     action === 'qualify' ? 'qualified' :
                     action === 'convert' ? 'converted' : 'lost';

      await updateLeadStatus(leadId, status as any);
    } catch (error) {
      console.error(`Error updating lead status:`, error);
    }
  };

  const handleSyncToCRM = async (leadId: string) => {
    try {
      setSyncingLeadIds(prev => new Set(prev).add(leadId));
      await syncToCRM(leadId);
    } catch (error) {
      console.error('Error syncing to CRM:', error);
    } finally {
      setSyncingLeadIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(leadId);
        return newSet;
      });
    }
  };

  // Toggle auto-sync and persist setting
  const toggleAutoSync = useCallback(() => {
    const newValue = !autoSyncEnabled;
    setAutoSyncEnabled(newValue);
    localStorage.setItem('socialLeadAutoSync', String(newValue));
  }, [autoSyncEnabled]);

  // Auto-sync new leads when they arrive (if enabled)
  useEffect(() => {
    if (!autoSyncEnabled) return;

    // Find leads that are new and not yet synced
    const unSyncedLeads = leads.filter(
      lead => lead.crmStatus === 'pending' && lead.status === 'new' && lead.email
    );

    // Auto-sync them
    unSyncedLeads.forEach(lead => {
      if (!syncingLeadIds.has(lead.id)) {
        handleSyncToCRM(lead.id);
      }
    });
  }, [leads, autoSyncEnabled, syncingLeadIds]);

  // Bulk sync all pending leads
  const handleBulkSyncToCRM = async () => {
    const pendingLeads = leads.filter(
      lead => lead.crmStatus === 'pending' && lead.email
    );

    if (pendingLeads.length === 0) return;

    setBulkSyncing(true);
    let synced = 0;
    let failed = 0;

    for (const lead of pendingLeads) {
      try {
        setSyncingLeadIds(prev => new Set(prev).add(lead.id));
        await syncToCRM(lead.id);
        synced++;
      } catch (error) {
        console.error(`Failed to sync lead ${lead.id}:`, error);
        failed++;
      } finally {
        setSyncingLeadIds(prev => {
          const newSet = new Set(prev);
          newSet.delete(lead.id);
          return newSet;
        });
      }
    }

    setLastBulkSyncResult({ synced, failed, timestamp: new Date() });
    setBulkSyncing(false);

    // Refresh leads to get updated CRM statuses
    await fetchLeads(teamId, {});
  };

  // Count pending leads for bulk sync button
  const pendingCrmSyncCount = leads.filter(
    lead => lead.crmStatus === 'pending' && lead.email
  ).length;

  // Count leads with email for email import
  const leadsWithEmailCount = leads.filter(lead => lead.email).length;

  // Fetch email lists when modal opens
  const fetchEmailLists = async () => {
    setLoadingEmailLists(true);
    try {
      const response = await fetch(`${API_BASE_URL}/email-marketing/lists`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (response.ok) {
        const data = await response.json();
        setEmailLists(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch email lists:', error);
    } finally {
      setLoadingEmailLists(false);
    }
  };

  // Handle opening email import modal
  const handleOpenEmailImport = () => {
    setShowEmailImportModal(true);
    setSelectedEmailLists([]);
    fetchEmailLists();
  };

  // Handle email list selection toggle
  const handleEmailListToggle = (listId: string) => {
    setSelectedEmailLists(prev =>
      prev.includes(listId)
        ? prev.filter(id => id !== listId)
        : [...prev, listId]
    );
  };

  // Import leads to email lists
  const handleImportToEmailLists = async () => {
    if (selectedEmailLists.length === 0) return;

    const leadsToImport = leads.filter(lead => lead.email);
    if (leadsToImport.length === 0) return;

    setEmailImporting(true);
    let imported = 0;
    let skipped = 0;

    try {
      for (const lead of leadsToImport) {
        try {
          // Check if subscriber exists
          const checkResponse = await fetch(
            `${API_BASE_URL}/email-marketing/subscribers?email=${encodeURIComponent(lead.email!)}&limit=1`,
            {
              headers: getAuthHeaders(),
              credentials: 'include'
            }
          );

          if (checkResponse.ok) {
            const checkData = await checkResponse.json();
            const existingSubscriber = checkData.data?.[0];

            if (existingSubscriber) {
              // Update existing subscriber with new lists
              const currentListIds = existingSubscriber.listIds?.map((id: any) => id.toString()) || [];
              const newListIds = selectedEmailLists.filter(id => !currentListIds.includes(id));

              if (newListIds.length > 0) {
                await fetch(`${API_BASE_URL}/email-marketing/subscribers/${existingSubscriber._id}`, {
                  method: 'PUT',
                  headers: {
                    ...getAuthHeaders(),
                    'Content-Type': 'application/json'
                  },
                  credentials: 'include',
                  body: JSON.stringify({
                    listIds: [...currentListIds, ...newListIds],
                    tags: [...new Set([...(existingSubscriber.tags || []), 'social-lead', `platform:${lead.platform}`])]
                  })
                });
                imported++;
              } else {
                skipped++;
              }
            } else {
              // Create new subscriber
              const response = await fetch(`${API_BASE_URL}/email-marketing/subscribers`, {
                method: 'POST',
                headers: {
                  ...getAuthHeaders(),
                  'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                  email: lead.email,
                  firstName: lead.name?.split(' ')[0] || '',
                  lastName: lead.name?.split(' ').slice(1).join(' ') || '',
                  company: lead.company,
                  jobTitle: lead.jobTitle,
                  listIds: selectedEmailLists,
                  source: 'social_lead',
                  tags: ['social-lead', `platform:${lead.platform}`],
                  customFields: {
                    socialPlatform: lead.platform,
                    socialUsername: lead.username,
                    leadScore: lead.leadScore
                  }
                })
              });

              if (response.ok) {
                imported++;
              } else {
                skipped++;
              }
            }
          }
        } catch (error) {
          console.error(`Failed to import lead ${lead.email}:`, error);
          skipped++;
        }
      }

      setEmailImportResult({ imported, skipped, timestamp: new Date() });
      setShowEmailImportModal(false);
    } catch (error) {
      console.error('Email import failed:', error);
    } finally {
      setEmailImporting(false);
    }
  };

  const getPlatformIcon = (platform: string) => {
    const platformData = platforms.find(p => p.id === platform);
    if (!platformData) return MessageSquare;
    return platformData.icon;
  };

  const getPlatformColor = (platform: string) => {
    const platformData = platforms.find(p => p.id === platform);
    return platformData?.color || 'text-gray-400';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-blue-900/20 text-blue-300';
      case 'contacted': return 'bg-yellow-900/50 text-yellow-300';
      case 'qualified': return 'bg-green-900/50 text-green-300';
      case 'converted': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400';
      case 'unqualified': return 'bg-gray-800/50 text-gray-300';
      default: return 'bg-gray-800/50 text-gray-300';
    }
  };

  // Transform leads from store format to component format
  const transformedLeads: SocialLead[] = leads.map(lead => ({
    id: lead.id,
    platform: lead.platform as any,
    socialId: lead.socialId,
    name: lead.name || lead.username || 'Unknown',
    username: lead.username || '',
    profileUrl: lead.profileUrl || '',
    avatar: lead.avatarUrl || 'https://via.placeholder.com/100',
    email: lead.email,
    phone: lead.phone,
    company: lead.company,
    jobTitle: lead.jobTitle,
    location: lead.location,
    followers: lead.followersCount,
    connectionType: lead.connectionType as any || 'message',
    interactionType: lead.interactionType || 'Social interaction',
    message: lead.message,
    timestamp: lead.interactionTimestamp || lead.createdAt,
    leadScore: lead.leadScore,
    status: lead.status as any,
    assignedTo: lead.assignedTo,
    territory: lead.territory,
    tags: lead.tags,
    socialData: {
      bio: lead.bio,
      website: lead.website,
      verified: lead.isVerified,
      interests: lead.interests
    },
    crmStatus: lead.crmStatus as any,
    lastSync: lead.lastSync
  }));

  const filteredLeads = transformedLeads.filter(lead => {
    const matchesPlatform = selectedPlatform === 'all' || lead.platform === selectedPlatform;
    const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
    const matchesSearch = searchQuery === '' ||
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.username.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesPlatform && matchesStatus && matchesSearch;
  });

  const totalLeadsToday = stats?.new || platforms.reduce((sum, platform) => sum + platform.leadsToday, 0);
  const avgEngagement = platforms.reduce((sum, platform) => sum + platform.engagementRate, 0) / platforms.length;
  const connectedPlatforms = platforms.filter(p => p.connected).length;
  const conversionRate = stats?.conversionRate || 18.4;

  if (isLoading && leads.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Social Lead Capture</h2>
          <p className="text-gray-400">
            Capture and qualify leads from social media interactions
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Auto CRM Sync Toggle */}
          <button
            onClick={toggleAutoSync}
            className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
              autoSyncEnabled
                ? 'bg-purple-600 text-white hover:bg-purple-700'
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
            title={autoSyncEnabled ? 'Auto-sync to CRM enabled' : 'Auto-sync to CRM disabled'}
          >
            <Database className="w-4 h-4 mr-2" />
            {autoSyncEnabled ? 'Auto CRM Sync ON' : 'Auto CRM Sync OFF'}
          </button>

          {/* Bulk Sync Button */}
          {pendingCrmSyncCount > 0 && (
            <button
              onClick={handleBulkSyncToCRM}
              disabled={bulkSyncing}
              className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {bulkSyncing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Syncing...
                </>
              ) : (
                <>
                  <CheckCheck className="w-4 h-4 mr-2" />
                  Sync All ({pendingCrmSyncCount})
                </>
              )}
            </button>
          )}

          {/* Import to Email Lists Button */}
          {leadsWithEmailCount > 0 && (
            <button
              onClick={handleOpenEmailImport}
              className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Mail className="w-4 h-4 mr-2" />
              Import to Email ({leadsWithEmailCount})
            </button>
          )}

          <button
            onClick={() => setRealTimeMode(!realTimeMode)}
            className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
              realTimeMode
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
          >
            {realTimeMode ? <Bell className="w-4 h-4 mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            {realTimeMode ? 'Live Mode' : 'Manual Refresh'}
          </button>
          <button
            onClick={() => setShowPlatformConfig(true)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Settings className="w-4 h-4 mr-2" />
            Configure Platforms
          </button>
        </div>
      </div>

      {/* Bulk Sync Result Banner */}
      {lastBulkSyncResult && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-green-900/30 border border-green-500/30 rounded-lg flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <span className="text-green-300">
              Bulk sync complete: {lastBulkSyncResult.synced} synced
              {lastBulkSyncResult.failed > 0 && `, ${lastBulkSyncResult.failed} failed`}
            </span>
          </div>
          <button
            onClick={() => setLastBulkSyncResult(null)}
            className="text-gray-400 hover:text-white"
          >
            ×
          </button>
        </motion.div>
      )}

      {/* Platform Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Leads Today</p>
              <p className="text-2xl font-bold text-white">{totalLeadsToday}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Connected Platforms</p>
              <p className="text-2xl font-bold text-white">{connectedPlatforms}/4</p>
            </div>
            <Share2 className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Engagement</p>
              <p className="text-2xl font-bold text-white">{avgEngagement.toFixed(1)}%</p>
            </div>
            <Activity className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Conversion Rate</p>
              <p className="text-2xl font-bold text-white">{conversionRate.toFixed(1)}%</p>
            </div>
            <Target className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Platform Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {platforms.map(platform => {
          const Icon = platform.icon;
          return (
            <div
              key={platform.id}
              className="glass-effect rounded-xl p-6 border border-gray-700"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Icon className={`w-8 h-8 ${platform.color}`} />
                  <div>
                    <h3 className="font-semibold text-white">{platform.name}</h3>
                    <p className="text-sm text-gray-400">
                      {platform.connected ? 'Connected' : 'Disconnected'}
                    </p>
                  </div>
                </div>
                <div className={`w-3 h-3 rounded-full ${platform.connected ? 'bg-green-500' : 'bg-gray-400'}`} />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Today</span>
                  <span className="font-medium text-white">{platform.leadsToday}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Total</span>
                  <span className="font-medium text-white">{platform.totalLeads}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Engagement</span>
                  <span className="font-medium text-white">{platform.engagementRate}%</span>
                </div>
              </div>

              {platform.lastSync && (
                <div className="mt-3 pt-3 border-t border-gray-700">
                  <p className="text-xs text-gray-400">
                    Last sync: {new Date(platform.lastSync).toLocaleTimeString()}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search leads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
          />
        </div>
        <select
          value={selectedPlatform}
          onChange={(e) => setSelectedPlatform(e.target.value)}
          className="px-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
        >
          <option value="all">All Platforms</option>
          {platforms.map(platform => (
            <option key={platform.id} value={platform.id}>{platform.name}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
        >
          <option value="all">All Status</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="qualified">Qualified</option>
          <option value="converted">Converted</option>
          <option value="unqualified">Unqualified</option>
        </select>
      </div>

      {/* Leads List */}
      <div className="glass-effect rounded-xl border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">
              Social Media Leads ({filteredLeads.length})
            </h3>
            <button className="flex items-center px-4 py-2 text-purple-400 hover:bg-purple-600/20 rounded-lg transition-colors">
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </button>
          </div>
        </div>

        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {filteredLeads.map(lead => {
            const Icon = getPlatformIcon(lead.platform);
            return (
              <motion.div
                key={lead.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 hover:bg-gray-700/50 transition-colors cursor-pointer"
                onClick={() => setSelectedLead(lead)}
              >
                <div className="flex items-start space-x-4">
                  {/* Avatar */}
                  <div className="relative flex-shrink-0">
                    <img
                      src={lead.avatar}
                      alt={lead.name}
                      loading="lazy"
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <div className="absolute -bottom-1 -right-1">
                      <Icon className={`w-5 h-5 ${getPlatformColor(lead.platform)} glass-effect rounded-full p-1`} />
                    </div>
                  </div>

                  {/* Lead Info */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-white">{lead.name}</h4>
                        <p className="text-gray-400">{lead.username}</p>
                        {lead.company && (
                          <p className="text-sm text-gray-400 mt-1">
                            {lead.jobTitle} at {lead.company}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(lead.status)}`}>
                          {lead.status}
                        </span>
                        <div className="flex items-center space-x-1">
                          <Star className={`w-4 h-4 ${lead.leadScore >= 80 ? 'text-yellow-500' : 'text-gray-300'}`} />
                          <span className="text-sm font-medium text-white">
                            {lead.leadScore}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Interaction */}
                    <div className="mt-2">
                      <p className="text-sm font-medium text-gray-300">
                        {lead.interactionType}
                      </p>
                      {lead.message && (
                        <p className="text-sm text-gray-400 mt-1 line-clamp-2">
                          "{lead.message}"
                        </p>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center space-x-4 text-xs text-gray-400">
                        <div className="flex items-center">
                          <Users className="w-3 h-3 mr-1" />
                          {lead.followers.toLocaleString()} followers
                        </div>
                        {lead.location && (
                          <div className="flex items-center">
                            <MapPin className="w-3 h-3 mr-1" />
                            {lead.location}
                          </div>
                        )}
                        <div className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {new Date(lead.timestamp).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {/* CRM Sync Status & Button */}
                        {syncingLeadIds.has(lead.id) ? (
                          <span className="flex items-center gap-1 px-2 py-1 text-xs bg-indigo-900/30 text-indigo-300 rounded">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            Syncing...
                          </span>
                        ) : lead.crmStatus === 'synced' ? (
                          <span className="flex items-center gap-1 px-2 py-1 text-xs bg-green-900/30 text-green-300 rounded">
                            <CheckCircle className="w-3 h-3" />
                            In CRM
                          </span>
                        ) : lead.crmStatus === 'error' ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSyncToCRM(lead.id);
                            }}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-red-900/30 text-red-300 rounded hover:bg-red-900/50"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Retry Sync
                          </button>
                        ) : lead.email ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSyncToCRM(lead.id);
                            }}
                            className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700"
                          >
                            <Database className="w-3 h-3" />
                            Sync to CRM
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-800 text-gray-400 rounded">
                            <Clock className="w-3 h-3" />
                            No email
                          </span>
                        )}

                        {lead.status === 'new' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLeadAction(lead.id, 'contact');
                            }}
                            className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                          >
                            Contact
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Tags */}
                    {lead.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {lead.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs bg-gray-800/50 text-gray-300 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {filteredLeads.length === 0 && (
          <div className="p-12 text-center">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">No leads found</h3>
            <p className="text-gray-400">
              Try adjusting your filters or check your platform connections
            </p>
          </div>
        )}
      </div>

      {/* Lead Detail Modal */}
      <AnimatePresence>
        {selectedLead && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedLead(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="glass-effect rounded-xl p-6 max-w-4xl w-full max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">
                  {selectedLead.name} - Social Lead Details
                </h3>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="text-gray-400 hover:text-gray-300"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Lead Profile */}
                <div className="space-y-4">
                  <div className="flex items-center space-x-4">
                    <img
                      src={selectedLead.avatar}
                      alt={selectedLead.name}
                      loading="lazy"
                      className="w-16 h-16 rounded-full object-cover"
                    />
                    <div>
                      <h4 className="text-lg font-semibold text-white">
                        {selectedLead.name}
                      </h4>
                      <p className="text-gray-400">{selectedLead.username}</p>
                      {selectedLead.company && (
                        <p className="text-sm text-gray-400">
                          {selectedLead.jobTitle} at {selectedLead.company}
                        </p>
                      )}
                    </div>
                  </div>

                  {selectedLead.socialData.bio && (
                    <div>
                      <h5 className="font-medium text-white mb-2">Bio</h5>
                      <p className="text-gray-400 text-sm">
                        {selectedLead.socialData.bio}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <h5 className="font-medium text-white mb-1">Followers</h5>
                      <p className="text-gray-400">
                        {selectedLead.followers.toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <h5 className="font-medium text-white mb-1">Lead Score</h5>
                      <p className="text-gray-400">{selectedLead.leadScore}/100</p>
                    </div>
                  </div>

                  {selectedLead.socialData.interests && (
                    <div>
                      <h5 className="font-medium text-white mb-2">Interests</h5>
                      <div className="flex flex-wrap gap-1">
                        {selectedLead.socialData.interests.map((interest, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs bg-blue-900/20 text-blue-300 rounded"
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Interaction Details */}
                <div className="space-y-4">
                  <div>
                    <h5 className="font-medium text-white mb-2">Interaction</h5>
                    <div className="bg-gray-700/50 p-4 rounded-lg">
                      <p className="font-medium text-white mb-1">
                        {selectedLead.interactionType}
                      </p>
                      {selectedLead.message && (
                        <p className="text-gray-400 text-sm">
                          "{selectedLead.message}"
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(selectedLead.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {selectedLead.socialData.recentPosts && (
                    <div>
                      <h5 className="font-medium text-white mb-2">Recent Posts</h5>
                      <div className="space-y-2">
                        {selectedLead.socialData.recentPosts.map((post, index) => (
                          <div key={index} className="bg-gray-700/50 p-3 rounded text-sm">
                            <p className="text-white">{post.content}</p>
                            <div className="flex justify-between mt-2 text-xs text-gray-400">
                              <span>{post.engagement} engagements</span>
                              <span>{new Date(post.timestamp).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div>
                    <h5 className="font-medium text-white mb-3">Quick Actions</h5>
                    <div className="space-y-2">
                      {selectedLead.crmStatus === 'synced' ? (
                        <div className="w-full flex items-center justify-center px-4 py-2 bg-green-900/30 text-green-300 rounded-lg border border-green-500/30">
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Already synced to CRM
                        </div>
                      ) : (
                        <button
                          onClick={() => handleSyncToCRM(selectedLead.id)}
                          disabled={syncingLeadIds.has(selectedLead.id) || !selectedLead.email}
                          className="w-full flex items-center justify-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                        >
                          {syncingLeadIds.has(selectedLead.id) ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Syncing to CRM...
                            </>
                          ) : !selectedLead.email ? (
                            <>
                              <AlertTriangle className="w-4 h-4 mr-2" />
                              No email - Cannot sync
                            </>
                          ) : (
                            <>
                              <Database className="w-4 h-4 mr-2" />
                              Sync to CRM
                            </>
                          )}
                        </button>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleLeadAction(selectedLead.id, 'qualify')}
                          className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Qualify
                        </button>
                        <button
                          onClick={() => handleLeadAction(selectedLead.id, 'unqualify')}
                          className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Unqualify
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Email Import Result Banner */}
      {emailImportResult && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 right-4 z-50 p-4 bg-blue-900/90 border border-blue-500/30 rounded-lg flex items-center justify-between shadow-lg"
        >
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-400" />
            <span className="text-blue-300">
              Email import complete: {emailImportResult.imported} imported
              {emailImportResult.skipped > 0 && `, ${emailImportResult.skipped} skipped`}
            </span>
          </div>
          <button
            onClick={() => setEmailImportResult(null)}
            className="ml-4 text-gray-400 hover:text-white"
          >
            ×
          </button>
        </motion.div>
      )}

      {/* Email Import Modal */}
      <AnimatePresence>
        {showEmailImportModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-800 rounded-xl p-6 w-full max-w-md border border-gray-700"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <Mail className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white">Import to Email Lists</h3>
                    <p className="text-sm text-gray-400">{leadsWithEmailCount} leads with email</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowEmailImportModal(false)}
                  className="text-gray-400 hover:text-white p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Email Lists Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-3">
                  Select Email Lists
                </label>
                {loadingEmailLists ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                  </div>
                ) : emailLists.length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    <Mail className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No email lists found</p>
                    <p className="text-sm">Create a list in Email Marketing first</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {emailLists.map(list => (
                      <label
                        key={list._id}
                        className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                          selectedEmailLists.includes(list._id)
                            ? 'bg-blue-500/20 border border-blue-500/50'
                            : 'bg-gray-700/50 border border-gray-600/50 hover:bg-gray-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedEmailLists.includes(list._id)}
                          onChange={() => handleEmailListToggle(list._id)}
                          className="w-4 h-4 text-blue-600 bg-gray-700 border-gray-600 rounded focus:ring-blue-500"
                        />
                        <div className="flex-1">
                          <span className="text-white">{list.name}</span>
                          {list.subscriberCount !== undefined && (
                            <span className="text-xs text-gray-500 ml-2">
                              ({list.subscriberCount} subscribers)
                            </span>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="mb-6 p-3 bg-gray-700/50 rounded-lg">
                <p className="text-sm text-gray-400">
                  <strong className="text-gray-300">Note:</strong> Leads will be added as subscribers with their social platform info.
                  Existing subscribers will have lists added without duplicating.
                </p>
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowEmailImportModal(false)}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportToEmailLists}
                  disabled={selectedEmailLists.length === 0 || emailImporting}
                  className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {emailImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Import {leadsWithEmailCount} Leads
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

export default SocialLeadCapture;