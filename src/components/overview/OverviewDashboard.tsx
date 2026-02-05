import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  RefreshCw,
  DollarSign,
  Users,
  Target,
  Zap,
  TrendingUp,
  TrendingDown,
  Mail,
  Share2,
  Megaphone,
  Clock,
  CheckCircle2,
  ArrowRight,
  BarChart3,
  Activity,
  PlayCircle,
  PauseCircle,
  XCircle,
  Building2,
  UserPlus,
  Briefcase,
  Calendar,
  MessageSquare,
  Bot
} from 'lucide-react';
import { useOverviewStore } from '../../stores/overviewStore';
import { useAutomationStore } from '../../stores/automationStore';
import CRMDashboardWidget from '../dashboard/CRMDashboardWidget';
// Note: CRM deals are now managed in external CRMs (HubSpot, Zoho, Salesforce)

interface OverviewDashboardProps {
  clientData?: any; // Reserved for future client-specific filtering
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// KPI Card Component
const KPICard: React.FC<{
  title: string;
  value: string | number;
  subValue?: string;
  change?: number;
  icon: React.ReactNode;
  iconBg: string;
  onClick?: () => void;
}> = ({ title, value, subValue, change, icon, iconBg, onClick }) => (
  <motion.div
    variants={itemVariants}
    whileHover={{ scale: 1.02 }}
    className={`glass-effect rounded-xl p-5 ${onClick ? 'cursor-pointer' : ''}`}
    onClick={onClick}
  >
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-gray-400 text-sm font-medium mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-white mb-1">{value}</h3>
        {subValue && <p className="text-gray-500 text-xs">{subValue}</p>}
      </div>
      <div className={`p-3 rounded-xl ${iconBg}`}>
        {icon}
      </div>
    </div>
    {change !== undefined && (
      <div className="flex items-center gap-1 mt-3">
        {change >= 0 ? (
          <TrendingUp className="w-4 h-4 text-green-400" />
        ) : (
          <TrendingDown className="w-4 h-4 text-red-400" />
        )}
        <span className={`text-sm font-medium ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
          {change >= 0 ? '+' : ''}{change.toFixed(1)}%
        </span>
        <span className="text-gray-500 text-xs ml-1">vs last month</span>
      </div>
    )}
  </motion.div>
);

// Section Header Component
const SectionHeader: React.FC<{
  title: string;
  icon: React.ReactNode;
  action?: { label: string; onClick: () => void };
}> = ({ title, icon, action }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-2">
      {icon}
      <h3 className="text-lg font-semibold text-white">{title}</h3>
    </div>
    {action && (
      <button
        onClick={action.onClick}
        className="text-sm text-purple-400 hover:text-purple-300 flex items-center gap-1"
      >
        {action.label}
        <ArrowRight className="w-4 h-4" />
      </button>
    )}
  </div>
);

// Mini Stat Component
const MiniStat: React.FC<{
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}> = ({ label, value, icon, color }) => (
  <div className="flex items-center gap-3 p-3 bg-gray-800/50 rounded-lg">
    <div className={`p-2 rounded-lg ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-white font-semibold">{value}</p>
    </div>
  </div>
);

// Progress Ring Component
const ProgressRing: React.FC<{
  progress: number;
  size?: number;
  strokeWidth?: number;
  color: string;
}> = ({ progress, size = 60, strokeWidth = 6, color }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke="rgba(255,255,255,0.1)"
        fill="none"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={strokeWidth}
        stroke={color}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-500"
      />
    </svg>
  );
};

// Utility functions (moved outside component to prevent recreation on each render)
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
};

const formatNumber = (value: number) => {
  if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return value.toLocaleString();
};

const formatTimeAgo = (date: string) => {
  const now = new Date();
  const then = new Date(date);
  const diff = Math.floor((now.getTime() - then.getTime()) / 1000);

  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

// Activity Item Component
const ActivityItem: React.FC<{
  type: string;
  title: string;
  description: string;
  time: string;
  icon: React.ReactNode;
  iconBg: string;
}> = ({ title, description, time, icon, iconBg }) => (
  <div className="flex items-start gap-3 p-3 hover:bg-gray-800/30 rounded-lg transition-colors">
    <div className={`p-2 rounded-lg ${iconBg} shrink-0`}>
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-white font-medium text-sm truncate">{title}</p>
      <p className="text-gray-400 text-xs truncate">{description}</p>
    </div>
    <span className="text-gray-500 text-xs whitespace-nowrap">{time}</span>
  </div>
);

const OverviewDashboard: React.FC<OverviewDashboardProps> = ({ clientData: _clientData }) => {
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Get data from all stores
  const overviewStore = useOverviewStore();
  const automationStore = useAutomationStore();

  // Computed metrics
  const metrics = useMemo(() => {
    const activeWorkflows = automationStore.workflows.filter(w => w.status === 'active');
    const totalExecutions = automationStore.workflows.reduce((sum, w) => sum + w.execution_count, 0);
    const avgSuccessRate = automationStore.workflows.length > 0
      ? automationStore.workflows.reduce((sum, w) => sum + w.success_rate, 0) / automationStore.workflows.length
      : 0;
    const totalTimeSaved = automationStore.workflows.reduce((sum, w) => sum + (w.total_time_saved || 0), 0);

    const recentExecutions = automationStore.executions.slice(0, 5);
    const successfulExecutions = automationStore.executions.filter(e => e.status === 'completed').length;
    const failedExecutions = automationStore.executions.filter(e => e.status === 'failed').length;

    return {
      // Financial
      revenue: overviewStore.business.revenue,
      revenueGrowth: overviewStore.business.revenueGrowth,
      mrr: overviewStore.business.monthlyRecurringRevenue,

      // Clients
      totalClients: overviewStore.business.totalClients,
      activeClients: overviewStore.business.activeClients,
      newClients: overviewStore.business.newClientsThisMonth,
      retentionRate: overviewStore.business.clientRetentionRate,

      // Leads & CRM
      totalLeads: overviewStore.analytics.totalLeads,
      qualifiedLeads: overviewStore.analytics.qualifiedLeads,
      conversionRate: overviewStore.analytics.conversionRate,
      // Deals are now managed in external CRM (HubSpot, Zoho, Salesforce)
      dealsCount: 0,
      dealsValue: 0,

      // Marketing
      emailCampaigns: overviewStore.marketing.emailCampaigns,
      emailOpenRate: overviewStore.marketing.emailOpenRate,
      socialPosts: overviewStore.marketing.socialPosts,
      socialEngagement: overviewStore.marketing.socialEngagement,
      adCampaigns: overviewStore.marketing.adCampaigns,
      adSpend: overviewStore.marketing.adSpend,
      adImpressions: overviewStore.marketing.adImpressions,

      // Automation
      activeWorkflows: activeWorkflows.length,
      totalWorkflows: automationStore.workflows.length,
      totalExecutions,
      avgSuccessRate,
      totalTimeSaved,
      recentExecutions,
      successfulExecutions,
      failedExecutions,

      // Team
      teamMembers: overviewStore.team.totalMembers,
      activeMembers: overviewStore.team.activeMembers,
      tasksCompleted: overviewStore.team.tasksCompleted,
      productivity: overviewStore.team.averageProductivity,

      // Communication
      unreadMessages: overviewStore.communication.unreadMessages,
      upcomingMeetings: overviewStore.communication.upcomingMeetings,

      // Analytics
      websiteVisitors: overviewStore.analytics.websiteVisitors,
      pageViews: overviewStore.analytics.pageViews,
      bounceRate: overviewStore.analytics.bounceRate,
      avgSessionDuration: overviewStore.analytics.averageSessionDuration,

      // Operations
      activeIntegrations: overviewStore.operations.activeIntegrations,
      systemUptime: overviewStore.operations.systemUptime
    };
  }, [overviewStore, automationStore]);

  // Refresh handler
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      overviewStore.refreshAll();
      setLastUpdated(new Date());
    } catch (error) {
      console.error('Failed to refresh:', error);
    } finally {
      setRefreshing(false);
    }
  };

  // Auto-refresh every 5 minutes
  // Note: Empty dependency array to prevent re-creating interval on every store update
  useEffect(() => {
    const interval = setInterval(() => {
      // Get fresh store reference inside the interval callback
      const store = useOverviewStore.getState();
      store.refreshAll();
      setLastUpdated(new Date());
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Generate recent activities from real data sources
  const recentActivities = useMemo(() => {
    const activities: Array<{
      id: string;
      type: string;
      title: string;
      description: string;
      time: string;
      icon: React.ReactNode;
      iconBg: string;
    }> = [];

    // Add automation executions from real data
    metrics.recentExecutions.forEach(exec => {
      activities.push({
        id: exec.id,
        type: 'automation',
        title: exec.workflow_name,
        description: exec.status === 'completed' ? 'Completed successfully' : 'Execution failed',
        time: exec.started_at,
        icon: exec.status === 'completed'
          ? <CheckCircle2 className="w-4 h-4 text-green-400" />
          : <XCircle className="w-4 h-4 text-red-400" />,
        iconBg: exec.status === 'completed' ? 'bg-green-500/20' : 'bg-red-500/20'
      });
    });

    // Add lead activities from metrics if available
    if (metrics.leads?.recent) {
      metrics.leads.recent.forEach((lead: { id: string; name: string; source: string; created_at: string }) => {
        activities.push({
          id: `lead-${lead.id}`,
          type: 'lead',
          title: 'New Lead Captured',
          description: `${lead.name} from ${lead.source}`,
          time: lead.created_at,
          icon: <UserPlus className="w-4 h-4 text-blue-400" />,
          iconBg: 'bg-blue-500/20'
        });
      });
    }

    // Add email campaign activities from metrics if available
    if (metrics.emailCampaigns?.recent) {
      metrics.emailCampaigns.recent.forEach((campaign: { id: string; name: string; recipients: number; sent_at: string }) => {
        activities.push({
          id: `email-${campaign.id}`,
          type: 'email',
          title: 'Email Campaign Sent',
          description: `${campaign.name} delivered to ${campaign.recipients.toLocaleString()} subscribers`,
          time: campaign.sent_at,
          icon: <Mail className="w-4 h-4 text-purple-400" />,
          iconBg: 'bg-purple-500/20'
        });
      });
    }

    // Add deal activities from metrics if available
    if (metrics.deals?.recent) {
      metrics.deals.recent.forEach((deal: { id: string; name: string; value: number; closed_at: string }) => {
        activities.push({
          id: `deal-${deal.id}`,
          type: 'deal',
          title: 'Deal Closed Won',
          description: `${deal.name} worth ₹${deal.value.toLocaleString('en-IN')}`,
          time: deal.closed_at,
          icon: <Briefcase className="w-4 h-4 text-green-400" />,
          iconBg: 'bg-green-500/20'
        });
      });
    }

    return activities
      .sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      .slice(0, 8);
  }, [metrics.recentExecutions, metrics.leads, metrics.emailCampaigns, metrics.deals]);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Overview</h1>
          <p className="text-gray-400 text-sm">
            Last updated {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="btn-base btn-secondary btn-sm flex items-center gap-2"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Revenue"
          value={formatCurrency(metrics.revenue)}
          subValue={`MRR: ${formatCurrency(metrics.mrr)}`}
          change={metrics.revenueGrowth}
          icon={<DollarSign className="w-6 h-6 text-green-400" />}
          iconBg="bg-green-500/20"
        />
        <KPICard
          title="Active Clients"
          value={metrics.activeClients}
          subValue={`+${metrics.newClients} this month`}
          change={((metrics.newClients / metrics.totalClients) * 100)}
          icon={<Building2 className="w-6 h-6 text-blue-400" />}
          iconBg="bg-blue-500/20"
        />
        <KPICard
          title="Total Leads"
          value={metrics.totalLeads}
          subValue={`${metrics.qualifiedLeads} qualified`}
          change={metrics.conversionRate}
          icon={<Target className="w-6 h-6 text-purple-400" />}
          iconBg="bg-purple-500/20"
        />
        <KPICard
          title="Active Automations"
          value={metrics.activeWorkflows}
          subValue={`${formatNumber(metrics.totalExecutions)} executions`}
          change={metrics.avgSuccessRate - 90}
          icon={<Zap className="w-6 h-6 text-yellow-400" />}
          iconBg="bg-yellow-500/20"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Marketing Performance - Takes 2 columns */}
        <motion.div variants={itemVariants} className="lg:col-span-2 glass-effect rounded-xl p-5">
          <SectionHeader
            title="Marketing Performance"
            icon={<Megaphone className="w-5 h-5 text-purple-400" />}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Email Marketing */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Mail className="w-5 h-5 text-blue-400" />
                <span className="text-white font-medium">Email</span>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">Open Rate</span>
                    <span className="text-white font-medium">{metrics.emailOpenRate}%</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full transition-all"
                      style={{ width: `${Math.min(metrics.emailOpenRate * 3, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Campaigns</span>
                  <span className="text-white">{metrics.emailCampaigns} active</span>
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <Share2 className="w-5 h-5 text-pink-400" />
                <span className="text-white font-medium">Social</span>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">Engagement</span>
                    <span className="text-white font-medium">{formatNumber(metrics.socialEngagement)}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-pink-500 rounded-full transition-all"
                      style={{ width: `${Math.min(metrics.socialEngagement / 30, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Posts</span>
                  <span className="text-white">{metrics.socialPosts} scheduled</span>
                </div>
              </div>
            </div>

            {/* Ad Campaigns */}
            <div className="bg-gray-800/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <BarChart3 className="w-5 h-5 text-green-400" />
                <span className="text-white font-medium">Ads</span>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">Spend</span>
                    <span className="text-white font-medium">{formatCurrency(metrics.adSpend)}</span>
                  </div>
                  <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${Math.min(metrics.adSpend / 50, 100)}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Impressions</span>
                  <span className="text-white">{formatNumber(metrics.adImpressions)}</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* CRM Dashboard Widget */}
        <motion.div variants={itemVariants}>
          <CRMDashboardWidget />
        </motion.div>
      </div>

      {/* Second Row - Automation & Team */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Automation Hub */}
        <motion.div variants={itemVariants} className="lg:col-span-2 glass-effect rounded-xl p-5">
          <SectionHeader
            title="Automation Hub"
            icon={<Bot className="w-5 h-5 text-yellow-400" />}
          />

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-gray-800/50 rounded-lg p-3 text-center">
              <div className="flex items-center justify-center mb-2">
                <div className="relative">
                  <ProgressRing progress={metrics.avgSuccessRate} color="#22c55e" />
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
                    {metrics.avgSuccessRate.toFixed(0)}%
                  </span>
                </div>
              </div>
              <p className="text-gray-400 text-xs">Success Rate</p>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <PlayCircle className="w-4 h-4 text-green-400" />
                <span className="text-lg font-bold text-white">{metrics.activeWorkflows}</span>
              </div>
              <p className="text-gray-400 text-xs">Active Workflows</p>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-blue-400" />
                <span className="text-lg font-bold text-white">{formatNumber(metrics.successfulExecutions)}</span>
              </div>
              <p className="text-gray-400 text-xs">Successful Runs</p>
            </div>

            <div className="bg-gray-800/50 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-purple-400" />
                <span className="text-lg font-bold text-white">{metrics.totalTimeSaved.toFixed(0)}h</span>
              </div>
              <p className="text-gray-400 text-xs">Time Saved</p>
            </div>
          </div>

          {/* Recent Workflow Executions */}
          <div className="space-y-2">
            <p className="text-gray-400 text-sm font-medium">Recent Executions</p>
            {metrics.recentExecutions.slice(0, 3).map((exec) => (
              <div key={exec.id} className="flex items-center justify-between p-2 bg-gray-800/30 rounded-lg">
                <div className="flex items-center gap-3">
                  {exec.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-green-400" />
                  ) : exec.status === 'failed' ? (
                    <XCircle className="w-4 h-4 text-red-400" />
                  ) : (
                    <PauseCircle className="w-4 h-4 text-yellow-400" />
                  )}
                  <span className="text-white text-sm">{exec.workflow_name}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-gray-400 text-xs">{exec.duration?.toFixed(1)}s</span>
                  <span className="text-gray-500 text-xs">{formatTimeAgo(exec.started_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Team & Activity */}
        <motion.div variants={itemVariants} className="glass-effect rounded-xl p-5">
          <SectionHeader
            title="Team Performance"
            icon={<Users className="w-5 h-5 text-cyan-400" />}
          />

          <div className="space-y-4">
            <div className="flex items-center justify-center mb-4">
              <div className="relative">
                <ProgressRing progress={metrics.productivity} size={80} color="#06b6d4" />
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold text-white">
                  {metrics.productivity}%
                </span>
              </div>
            </div>
            <p className="text-center text-gray-400 text-sm -mt-2 mb-4">Productivity Score</p>

            <div className="grid grid-cols-2 gap-3">
              <MiniStat
                label="Team Size"
                value={`${metrics.activeMembers}/${metrics.teamMembers}`}
                icon={<Users className="w-4 h-4 text-cyan-400" />}
                color="bg-cyan-500/20"
              />
              <MiniStat
                label="Tasks Done"
                value={metrics.tasksCompleted}
                icon={<CheckCircle2 className="w-4 h-4 text-green-400" />}
                color="bg-green-500/20"
              />
            </div>

            <div className="pt-3 border-t border-gray-700 space-y-2">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-400" />
                  <span className="text-gray-400">Unread Messages</span>
                </div>
                <span className="text-white font-medium">{metrics.unreadMessages}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  <span className="text-gray-400">Upcoming Meetings</span>
                </div>
                <span className="text-white font-medium">{metrics.upcomingMeetings}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Activity Feed - Full Width */}
      <motion.div variants={itemVariants} className="glass-effect rounded-xl p-5">
        <SectionHeader
          title="Recent Activity"
          icon={<Activity className="w-5 h-5 text-green-400" />}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
          {recentActivities.map((activity) => (
            <ActivityItem
              key={activity.id}
              type={activity.type}
              title={activity.title}
              description={activity.description}
              time={formatTimeAgo(activity.time)}
              icon={activity.icon}
              iconBg={activity.iconBg}
            />
          ))}
        </div>
      </motion.div>

      {/* Quick Stats Footer */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">Website Visitors</p>
          <p className="text-white font-bold">{formatNumber(metrics.websiteVisitors)}</p>
        </div>
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">Page Views</p>
          <p className="text-white font-bold">{formatNumber(metrics.pageViews)}</p>
        </div>
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">Bounce Rate</p>
          <p className="text-white font-bold">{metrics.bounceRate}%</p>
        </div>
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">Avg. Session</p>
          <p className="text-white font-bold">{Math.floor(metrics.avgSessionDuration / 60)}m {metrics.avgSessionDuration % 60}s</p>
        </div>
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">Integrations</p>
          <p className="text-white font-bold">{metrics.activeIntegrations} active</p>
        </div>
        <div className="glass-effect rounded-lg p-3 text-center">
          <p className="text-gray-400 text-xs mb-1">System Uptime</p>
          <p className="text-green-400 font-bold">{metrics.systemUptime}%</p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default OverviewDashboard;
