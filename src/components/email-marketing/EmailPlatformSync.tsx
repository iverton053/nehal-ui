import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTabState } from '../../hooks/useSectionState';
import {
  Mail, Send, Users, TrendingUp, Eye, MousePointer, Clock,
  CheckCircle, AlertTriangle, RefreshCw, Settings, Filter,
  Search, Download, Play, Pause, Zap, Target, BarChart3,
  Calendar, ExternalLink, UserPlus, ArrowRight, MessageSquare,
  Heart, Share2, Trash2, Edit, Plus, Activity, DollarSign
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';

interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  platform: 'mailchimp' | 'sendgrid' | 'constant_contact' | 'mailjet' | 'aws_ses';
  platformCampaignId: string;
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused';
  sentAt?: string;
  scheduledAt?: string;
  recipients: number;
  delivered: number;
  opens: number;
  clicks: number;
  bounces: number;
  unsubscribes: number;
  complaints: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  unsubscribeRate: number;
  revenue?: number;
  goals: Array<{
    type: 'awareness' | 'engagement' | 'conversion' | 'revenue';
    target: number;
    actual: number;
    achieved: boolean;
  }>;
  tags: string[];
  createdAt: string;
  lastSync: string;
  syncStatus: 'synced' | 'pending' | 'error';
}

interface EmailContact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  platform: string;
  platformContactId: string;
  subscriptionStatus: 'subscribed' | 'unsubscribed' | 'bounced' | 'complained';
  segments: string[];
  activities: Array<{
    type: 'open' | 'click' | 'bounce' | 'unsubscribe' | 'complaint';
    campaignId: string;
    campaignName: string;
    timestamp: string;
    metadata?: {
      linkUrl?: string;
      ipAddress?: string;
      userAgent?: string;
    };
  }>;
  leadScore: number;
  lastActivity: string;
  lifetimeValue?: number;
  crmContactId?: string;
  syncStatus: 'synced' | 'pending' | 'error';
  lastSync: string;
}

interface PlatformConnection {
  id: string;
  name: string;
  platform: string;
  connected: boolean;
  apiKey?: string;
  webhookUrl?: string;
  lastSync?: string;
  syncStatus: 'active' | 'error' | 'disconnected';
  stats: {
    totalCampaigns: number;
    totalContacts: number;
    totalRevenue: number;
    avgOpenRate: number;
    avgClickRate: number;
  };
  features: string[];
}

const EmailPlatformSync: React.FC = () => {
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [contacts, setContacts] = useState<EmailContact[]>([]);
  const [platforms, setPlatforms] = useState<PlatformConnection[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<EmailCampaign | null>(null);
  const [selectedContact, setSelectedContact] = useState<EmailContact | null>(null);
  const [activeTab, setActiveTab] = useTabState<'campaigns' | 'contacts' | 'platforms' | 'analytics'>('email-platform-sync-tab', 'campaigns');
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [autoSync, setAutoSync] = useState(true);
  const [loading, setLoading] = useState(true);

  // Load data - Platform sync feature is for future integration with external ESPs
  // Currently using Resend directly via the main email marketing system
  useEffect(() => {
    // Initialize with empty arrays - this feature is for external ESP integrations
    setPlatforms([]);
    setCampaigns([]);
    setContacts([]);
    setLoading(false);
  }, []);

  const handleSyncPlatform = async (platformId: string) => {
    setPlatforms(prev => prev.map(platform => 
      platform.id === platformId
        ? { ...platform, syncStatus: 'active', lastSync: new Date().toISOString() }
        : platform
    ));
  };

  const handleSyncToCRM = async (contactId: string) => {
    setContacts(prev => prev.map(contact => 
      contact.id === contactId
        ? { ...contact, syncStatus: 'synced', lastSync: new Date().toISOString() }
        : contact
    ));
  };

  const getPlatformColor = (platform: string) => {
    const colors = {
      mailchimp: 'text-yellow-500',
      sendgrid: 'text-blue-500',
      constant_contact: 'text-orange-500',
      mailjet: 'text-purple-500',
      aws_ses: 'text-red-500'
    };
    return colors[platform as keyof typeof colors] || 'text-gray-400';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'sent': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'sending': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'scheduled': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      case 'draft': return 'bg-gray-800/50 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
      case 'paused': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default: return 'bg-gray-800/50 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400';
    }
  };

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesPlatform = platformFilter === 'all' || campaign.platform === platformFilter;
    const matchesStatus = statusFilter === 'all' || campaign.status === statusFilter;
    const matchesSearch = searchQuery === '' ||
      campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      campaign.subject.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesPlatform && matchesStatus && matchesSearch;
  });

  const filteredContacts = contacts.filter(contact => {
    const matchesPlatform = platformFilter === 'all' || contact.platform === platformFilter;
    const matchesSearch = searchQuery === '' ||
      contact.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.company?.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesPlatform && matchesSearch;
  });

  const totalRevenue = campaigns.reduce((sum, campaign) => sum + (campaign.revenue || 0), 0);
  const avgOpenRate = campaigns.reduce((sum, campaign) => sum + campaign.openRate, 0) / campaigns.length;
  const avgClickRate = campaigns.reduce((sum, campaign) => sum + campaign.clickRate, 0) / campaigns.length;
  const totalContacts = platforms.reduce((sum, platform) => sum + platform.stats.totalContacts, 0);

  if (loading) {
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
          <h2 className="text-2xl font-bold text-white">Email Platform Sync</h2>
          <p className="text-gray-400 dark:text-gray-400">
            Sync email campaigns and contacts with your CRM for complete lead tracking
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setAutoSync(!autoSync)}
            className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
              autoSync
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-600 text-white hover:bg-gray-700'
            }`}
          >
            {autoSync ? <Play className="w-4 h-4 mr-2" /> : <Pause className="w-4 h-4 mr-2" />}
            {autoSync ? 'Auto Sync' : 'Manual Sync'}
          </button>
          <button className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <Settings className="w-4 h-4 mr-2" />
            Configure Webhooks
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 dark:text-gray-400 text-sm">Total Revenue</p>
              <p className="text-2xl font-bold text-white">
                ${totalRevenue.toLocaleString()}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 dark:text-gray-400 text-sm">Avg Open Rate</p>
              <p className="text-2xl font-bold text-white">
                {avgOpenRate.toFixed(1)}%
              </p>
            </div>
            <Eye className="w-8 h-8 text-blue-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 dark:text-gray-400 text-sm">Avg Click Rate</p>
              <p className="text-2xl font-bold text-white">
                {avgClickRate.toFixed(1)}%
              </p>
            </div>
            <MousePointer className="w-8 h-8 text-purple-500" />
          </div>
        </div>

        <div className="glass-effect rounded-xl p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 dark:text-gray-400 text-sm">Total Contacts</p>
              <p className="text-2xl font-bold text-white">
                {totalContacts.toLocaleString()}
              </p>
            </div>
            <Users className="w-8 h-8 text-orange-500" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-gray-800/50 dark:bg-gray-800 rounded-lg p-1">
        {[
          { id: 'campaigns', label: 'Campaigns', icon: Mail },
          { id: 'contacts', label: 'Contacts', icon: Users },
          { id: 'platforms', label: 'Platforms', icon: Settings },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 }
        ].map(tab => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center px-4 py-2 rounded-md transition-colors ${
                activeTab === tab.id
                  ? 'bg-gray-700 text-purple-400 shadow-sm'
                  : 'text-gray-400 dark:text-gray-400 hover:text-white dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 mr-2" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder={`Search ${activeTab}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
          />
        </div>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="px-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
        >
          <option value="all">All Platforms</option>
          {platforms.filter(p => p.connected).map(platform => (
            <option key={platform.id} value={platform.platform}>{platform.name}</option>
          ))}
        </select>
        {activeTab === 'campaigns' && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-blue-500 bg-gray-700 text-white"
          >
            <option value="all">All Status</option>
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="sending">Sending</option>
            <option value="sent">Sent</option>
            <option value="paused">Paused</option>
          </select>
        )}
      </div>

      <AnimatePresence mode="wait">
        {/* Campaigns Tab */}
        {activeTab === 'campaigns' && (
          <motion.div
            key="campaigns"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
            {filteredCampaigns.length === 0 ? (
              <div className="glass-effect rounded-xl p-12 border border-gray-700 text-center">
                <Mail className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No External Campaigns</h3>
                <p className="text-gray-400 mb-4">
                  Connect external email platforms like Mailchimp or SendGrid to sync campaigns here.
                </p>
                <p className="text-sm text-gray-500">
                  Use the main email marketing system with Resend for direct email campaigns.
                </p>
              </div>
            ) : filteredCampaigns.map(campaign => (
              <div
                key={campaign.id}
                className="glass-effect rounded-xl p-6 border border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedCampaign(campaign)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">
                        {campaign.name}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(campaign.status)}`}>
                        {campaign.status}
                      </span>
                      <span className={`text-sm font-medium ${getPlatformColor(campaign.platform)}`}>
                        {campaign.platform}
                      </span>
                    </div>
                    
                    <p className="text-gray-400 dark:text-gray-400 mb-4">
                      {campaign.subject}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Recipients</span>
                        <p className="font-medium text-white">
                          {campaign.recipients.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Opens</span>
                        <p className="font-medium text-white">
                          {campaign.opens.toLocaleString()} ({campaign.openRate.toFixed(1)}%)
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Clicks</span>
                        <p className="font-medium text-white">
                          {campaign.clicks.toLocaleString()} ({campaign.clickRate.toFixed(1)}%)
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Bounce Rate</span>
                        <p className="font-medium text-white">
                          {campaign.bounceRate.toFixed(2)}%
                        </p>
                      </div>
                      {campaign.revenue && (
                        <div>
                          <span className="text-gray-400 dark:text-gray-400">Revenue</span>
                          <p className="font-medium text-green-600">
                            ${campaign.revenue.toLocaleString()}
                          </p>
                        </div>
                      )}
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Last Sync</span>
                        <p className="font-medium text-white">
                          {new Date(campaign.lastSync).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    {campaign.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-4">
                        {campaign.tags.map((tag, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs bg-gray-800/50 dark:bg-gray-700 text-gray-400 dark:text-gray-300 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {campaign.syncStatus === 'synced' ? (
                      <CheckCircle className="w-5 h-5 text-green-500" />
                    ) : campaign.syncStatus === 'pending' ? (
                      <Clock className="w-5 h-5 text-yellow-500" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-red-500" />
                    )}
                    <button className="p-2 text-gray-400 hover:text-gray-400 dark:hover:text-gray-300">
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* Contacts Tab */}
        {activeTab === 'contacts' && (
          <motion.div
            key="contacts"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4"
          >
            {filteredContacts.length === 0 ? (
              <div className="glass-effect rounded-xl p-12 border border-gray-700 text-center">
                <Users className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Synced Contacts</h3>
                <p className="text-gray-400 mb-4">
                  Connect external email platforms to sync contacts from Mailchimp, SendGrid, or other ESPs.
                </p>
                <p className="text-sm text-gray-500">
                  Manage your email subscribers directly in the Subscribers section.
                </p>
              </div>
            ) : filteredContacts.map(contact => (
              <div
                key={contact.id}
                className="glass-effect rounded-xl p-6 border border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setSelectedContact(contact)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">
                        {contact.firstName} {contact.lastName}
                      </h3>
                      <span className={`text-sm font-medium ${getPlatformColor(contact.platform)}`}>
                        {contact.platform}
                      </span>
                      <span className="text-sm font-medium text-white">
                        Score: {contact.leadScore}
                      </span>
                    </div>
                    
                    <p className="text-gray-400 dark:text-gray-400 mb-2">
                      {contact.email} {contact.company && `• ${contact.company}`}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mb-3">
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Status</span>
                        <p className={`font-medium ${
                          contact.subscriptionStatus === 'subscribed' ? 'text-green-600' : 
                          contact.subscriptionStatus === 'unsubscribed' ? 'text-red-600' : 'text-yellow-600'
                        }`}>
                          {contact.subscriptionStatus}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Activities</span>
                        <p className="font-medium text-white">
                          {contact.activities.length}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Last Activity</span>
                        <p className="font-medium text-white">
                          {new Date(contact.lastActivity).toLocaleDateString()}
                        </p>
                      </div>
                      {contact.lifetimeValue && (
                        <div>
                          <span className="text-gray-400 dark:text-gray-400">LTV</span>
                          <p className="font-medium text-green-600">
                            ${contact.lifetimeValue.toLocaleString()}
                          </p>
                        </div>
                      )}
                    </div>

                    {contact.segments.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {contact.segments.map((segment, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded"
                          >
                            {segment}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    {contact.crmContactId ? (
                      <CheckCircle className="w-5 h-5 text-green-500" title="Synced to CRM" />
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSyncToCRM(contact.id);
                        }}
                        className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                      >
                        Sync to CRM
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* Platforms Tab */}
        {activeTab === 'platforms' && (
          <motion.div
            key="platforms"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {platforms.length === 0 ? (
              <div className="col-span-full glass-effect rounded-xl p-12 border border-gray-700 text-center">
                <Settings className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No External Platforms Connected</h3>
                <p className="text-gray-400 mb-6">
                  Connect your existing email marketing platforms to sync campaigns and contacts.
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <div className="px-4 py-3 bg-gray-800 rounded-lg border border-gray-700">
                    <p className="text-yellow-500 font-medium">Mailchimp</p>
                    <p className="text-xs text-gray-500">Coming Soon</p>
                  </div>
                  <div className="px-4 py-3 bg-gray-800 rounded-lg border border-gray-700">
                    <p className="text-blue-500 font-medium">SendGrid</p>
                    <p className="text-xs text-gray-500">Coming Soon</p>
                  </div>
                  <div className="px-4 py-3 bg-gray-800 rounded-lg border border-gray-700">
                    <p className="text-orange-500 font-medium">Constant Contact</p>
                    <p className="text-xs text-gray-500">Coming Soon</p>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-6">
                  Currently using Resend for email delivery. External platform sync will be available in a future update.
                </p>
              </div>
            ) : platforms.map(platform => (
              <div
                key={platform.id}
                className="glass-effect rounded-xl p-6 border border-gray-700"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${platform.connected ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <h3 className="font-semibold text-white">{platform.name}</h3>
                      <p className="text-sm text-gray-400 dark:text-gray-400 capitalize">{platform.platform}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleSyncPlatform(platform.id)}
                    className="flex items-center px-3 py-1 text-purple-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                  >
                    <RefreshCw className="w-4 h-4 mr-1" />
                    Sync
                  </button>
                </div>

                {platform.connected ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Campaigns</span>
                        <p className="font-medium text-white">
                          {platform.stats.totalCampaigns}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Contacts</span>
                        <p className="font-medium text-white">
                          {platform.stats.totalContacts.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Revenue</span>
                        <p className="font-medium text-green-600">
                          ${platform.stats.totalRevenue.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 dark:text-gray-400">Avg Open Rate</span>
                        <p className="font-medium text-white">
                          {platform.stats.avgOpenRate.toFixed(1)}%
                        </p>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-white mb-2">Features</h4>
                      <div className="flex flex-wrap gap-1">
                        {platform.features.map((feature, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs bg-gray-800/50 dark:bg-gray-700 text-gray-400 dark:text-gray-300 rounded"
                          >
                            {feature}
                          </span>
                        ))}
                      </div>
                    </div>

                    {platform.webhookUrl && (
                      <div>
                        <span className="text-gray-400 dark:text-gray-400 text-sm">Webhook URL:</span>
                        <p className="text-xs text-white font-mono bg-gray-800/50 dark:bg-gray-700 p-2 rounded mt-1 truncate">
                          {platform.webhookUrl}
                        </p>
                      </div>
                    )}

                    {platform.lastSync && (
                      <p className="text-xs text-gray-400 dark:text-gray-400">
                        Last sync: {new Date(platform.lastSync).toLocaleString()}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-400 dark:text-gray-400 mb-4">Platform not connected</p>
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                      Connect Platform
                    </button>
                  </div>
                )}
              </div>
            ))}
          </motion.div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <motion.div
            key="analytics"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            {campaigns.length === 0 ? (
              <div className="col-span-full glass-effect rounded-xl p-12 border border-gray-700 text-center">
                <BarChart3 className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">No Analytics Data</h3>
                <p className="text-gray-400">
                  Connect external email platforms to view analytics for synced campaigns.
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  View campaign analytics in the main Campaigns section for Resend-powered emails.
                </p>
              </div>
            ) : (
              <>
                {/* Campaign Performance Chart */}
                <div className="glass-effect rounded-xl p-6 border border-gray-700">
                  <h3 className="text-lg font-semibold text-white mb-4">
                    Campaign Performance
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={filteredCampaigns}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="name" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: '1px solid #374151',
                          borderRadius: '0.5rem'
                        }}
                      />
                      <Bar dataKey="openRate" fill="#8b5cf6" name="Open Rate %" />
                      <Bar dataKey="clickRate" fill="#06b6d4" name="Click Rate %" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Platform Distribution */}
                <div className="glass-effect rounded-xl p-6 border border-gray-700">
                  <h3 className="text-lg font-semibold text-white mb-4">
                    Platform Distribution
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={platforms.filter(p => p.connected).map(p => ({
                          name: p.name,
                          value: p.stats.totalContacts
                        }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={120}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {platforms.filter(p => p.connected).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={['#8b5cf6', '#06b6d4', '#10b981'][index % 3]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </>

            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Campaign Detail Modal */}
      <AnimatePresence>
        {selectedCampaign && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedCampaign(null)}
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
                  {selectedCampaign.name}
                </h3>
                <button
                  onClick={() => setSelectedCampaign(null)}
                  className="text-gray-400 hover:text-gray-400 dark:hover:text-gray-300"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-white mb-2">Campaign Details</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400 dark:text-gray-400">Subject:</span>
                        <span className="text-white">{selectedCampaign.subject}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400 dark:text-gray-400">Platform:</span>
                        <span className="text-white capitalize">{selectedCampaign.platform}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400 dark:text-gray-400">Status:</span>
                        <span className={`px-2 py-1 rounded text-xs ${getStatusColor(selectedCampaign.status)}`}>
                          {selectedCampaign.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-white mb-2">Performance Goals</h4>
                    <div className="space-y-2">
                      {selectedCampaign.goals.map((goal, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-700/50 dark:bg-gray-700 rounded">
                          <span className="text-white capitalize">
                            {goal.type.replace('_', ' ')}
                          </span>
                          <div className="flex items-center space-x-2">
                            <span className="text-gray-400 dark:text-gray-400 text-sm">
                              {goal.actual} / {goal.target}
                            </span>
                            {goal.achieved ? (
                              <CheckCircle className="w-4 h-4 text-green-500" />
                            ) : (
                              <Clock className="w-4 h-4 text-yellow-500" />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-white mb-2">Performance Metrics</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-gray-700/50 dark:bg-gray-700 rounded">
                        <div className="text-2xl font-bold text-white">
                          {selectedCampaign.opens.toLocaleString()}
                        </div>
                        <div className="text-sm text-gray-400 dark:text-gray-400">Opens</div>
                        <div className="text-sm text-purple-400">{selectedCampaign.openRate.toFixed(1)}%</div>
                      </div>
                      <div className="text-center p-3 bg-gray-700/50 dark:bg-gray-700 rounded">
                        <div className="text-2xl font-bold text-white">
                          {selectedCampaign.clicks.toLocaleString()}
                        </div>
                        <div className="text-sm text-gray-400 dark:text-gray-400">Clicks</div>
                        <div className="text-sm text-purple-600">{selectedCampaign.clickRate.toFixed(1)}%</div>
                      </div>
                      <div className="text-center p-3 bg-gray-700/50 dark:bg-gray-700 rounded">
                        <div className="text-2xl font-bold text-white">
                          {selectedCampaign.bounces.toLocaleString()}
                        </div>
                        <div className="text-sm text-gray-400 dark:text-gray-400">Bounces</div>
                        <div className="text-sm text-red-600">{selectedCampaign.bounceRate.toFixed(2)}%</div>
                      </div>
                      {selectedCampaign.revenue && (
                        <div className="text-center p-3 bg-gray-700/50 dark:bg-gray-700 rounded">
                          <div className="text-2xl font-bold text-green-600">
                            ${selectedCampaign.revenue.toLocaleString()}
                          </div>
                          <div className="text-sm text-gray-400 dark:text-gray-400">Revenue</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default EmailPlatformSync;