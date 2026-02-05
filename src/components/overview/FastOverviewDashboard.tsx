import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Users, DollarSign, Target, Zap, Clock, Bell, CheckCircle, Rocket, PlusCircle, Link, Mail, Share2, BarChart3, ArrowRight } from 'lucide-react';
import { EnhancedBadge, StatusIndicator } from '../ui/EnhancedVisualHierarchy';
import { useComprehensiveClientStore } from '../../stores/comprehensiveClientStore';
import { useCustomAuthStore } from '../../stores/customAuthStore';

// Lightweight, instant-loading overview component with cached data
const FastOverviewDashboard: React.FC = () => {
  const navigate = useNavigate();
  // Check if user is new (no clients added yet)
  const { clients, selectedClient } = useComprehensiveClientStore();
  const { user: authUser, getUserDisplayName } = useCustomAuthStore();
  const isNewUser = clients.length === 0;

  // Get currency settings from selected client
  const currency = selectedClient?.business?.currency || 'INR';
  const currencySymbol = currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';

  // Getting started steps for new users
  const gettingStartedSteps = [
    {
      icon: Users,
      title: 'Add Your First Client',
      description: 'Start by adding a client to manage their marketing and campaigns',
      action: 'add-client',
      color: 'purple',
      priority: 1
    },
    {
      icon: Link,
      title: 'Connect Integrations',
      description: 'Link your social media, email, and analytics platforms',
      action: 'integrations',
      color: 'blue',
      priority: 2
    },
    {
      icon: Mail,
      title: 'Set Up Email Marketing',
      description: 'Create email lists and design your first campaign',
      action: 'email-marketing',
      color: 'green',
      priority: 3
    },
    {
      icon: Share2,
      title: 'Schedule Social Posts',
      description: 'Plan and schedule content across all platforms',
      action: 'social-media',
      color: 'pink',
      priority: 4
    },
    {
      icon: Zap,
      title: 'Create Automations',
      description: 'Automate repetitive tasks with n8n workflows',
      action: 'automations',
      color: 'yellow',
      priority: 5
    },
    {
      icon: BarChart3,
      title: 'Explore Analytics',
      description: 'View insights and track performance metrics',
      action: 'analytics',
      color: 'orange',
      priority: 6
    }
  ];

  const getColorClasses = (color: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      purple: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' },
      blue: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
      green: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
      pink: { bg: 'bg-pink-500/20', text: 'text-pink-400', border: 'border-pink-500/30' },
      yellow: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
      orange: { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30' },
    };
    return colors[color] || colors.purple;
  };

  // Empty State for New Users
  if (isNewUser) {
    const userName = getUserDisplayName ? getUserDisplayName() : (authUser?.full_name || 'there');

    return (
      <div className="p-6 space-y-8 max-w-5xl mx-auto">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-8"
        >
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
            <Rocket className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">
            Welcome to Iverton AI, {userName}!
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Your all-in-one marketing automation platform is ready. Let's get you set up with a few simple steps.
          </p>
        </motion.div>

        {/* Progress Indicator */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Getting Started Progress</h2>
            <EnhancedBadge variant="info" size="sm">0 of 6 completed</EnhancedBadge>
          </div>
          <div className="w-full bg-gray-700/50 rounded-full h-2">
            <div className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full" style={{ width: '0%' }} />
          </div>
        </motion.div>

        {/* Getting Started Steps Grid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-xl font-semibold text-white mb-4">Quick Start Guide</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {gettingStartedSteps.map((step, index) => {
              const colorClasses = getColorClasses(step.color);
              const IconComponent = step.icon;
              return (
                <motion.a
                  key={step.title}
                  href={`#${step.action}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className={`group glass-effect rounded-xl p-5 border ${colorClasses.border} hover:scale-[1.02] transition-all cursor-pointer`}
                  onClick={(e) => {
                    e.preventDefault();
                    if (step.action === 'add-client') {
                      // Navigate to CRM onboarding tab
                      navigate('/dashboard/crm?tab=onboarding');
                    } else {
                      // Navigate to the section - this will be handled by parent
                      window.dispatchEvent(new CustomEvent('navigate-section', { detail: step.action }));
                    }
                  }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-3 rounded-lg ${colorClasses.bg} ${colorClasses.text}`}>
                      <IconComponent className="w-6 h-6" />
                    </div>
                    <span className="text-gray-500 text-sm font-medium">Step {step.priority}</span>
                  </div>
                  <h3 className="text-white font-semibold mb-2 group-hover:text-purple-300 transition-colors">
                    {step.title}
                  </h3>
                  <p className="text-gray-400 text-sm mb-3">{step.description}</p>
                  <div className="flex items-center text-purple-400 text-sm font-medium group-hover:translate-x-1 transition-transform">
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </div>
                </motion.a>
              );
            })}
          </div>
        </motion.div>

        {/* Helpful Tips */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="glass-effect rounded-xl p-6 border border-purple-500/30 bg-purple-500/5"
        >
          <div className="flex items-start space-x-4">
            <div className="p-3 rounded-lg bg-purple-500/20 text-purple-400 flex-shrink-0">
              <CheckCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-white font-semibold mb-2">Pro Tip</h3>
              <p className="text-gray-400 text-sm">
                Start by adding your first client to unlock personalized analytics and reporting.
                You can manage multiple clients with different campaigns and track everything from one dashboard.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // Get stats from selected client data
  const getClientStats = () => {
    if (!selectedClient) {
      return {
        revenue: 0,
        contacts: 0,
        conversionRate: 0,
        automations: 0
      };
    }

    // Get data from client
    const monthlyRetainer = selectedClient.business?.monthlyRetainer || selectedClient.business?.monthly_retainer || 0;
    const totalContacts = selectedClient.crm?.contacts?.length || 0;
    const pipelineDeals = selectedClient.crm?.pipeline?.deals || [];
    const wonDeals = pipelineDeals.filter((d: any) => d.status === 'won' || d.currentStage === '4').length;
    const totalDeals = pipelineDeals.length;
    const conversionRate = totalDeals > 0 ? ((wonDeals / totalDeals) * 100).toFixed(1) : '0';

    return {
      revenue: monthlyRetainer,
      contacts: totalContacts,
      conversionRate,
      automations: selectedClient.automations?.length || 0
    };
  };

  const clientStats = getClientStats();

  // Dynamic stats based on selected client data
  const quickStats = [
    {
      title: 'Monthly Retainer',
      value: `${currencySymbol}${clientStats.revenue.toLocaleString(locale)}`,
      change: selectedClient ? '+8.2%' : '-',
      icon: DollarSign,
      color: 'green',
      trend: 'up' as const
    },
    {
      title: 'Total Contacts',
      value: clientStats.contacts.toLocaleString(locale),
      change: selectedClient ? '+12.5%' : '-',
      icon: Users,
      color: 'blue',
      trend: 'up' as const
    },
    {
      title: 'Conversion Rate',
      value: `${clientStats.conversionRate}%`,
      change: selectedClient ? '-2.1%' : '-',
      icon: Target,
      color: 'purple',
      trend: 'down' as const
    },
    {
      title: 'Automations',
      value: clientStats.automations.toString(),
      change: selectedClient ? '+15.8%' : '-',
      icon: Zap,
      color: 'yellow',
      trend: 'up' as const
    }
  ];

  const recentActivity = [
    {
      id: 1,
      title: 'Email Campaign Completed',
      description: 'Marketing campaign sent to 2,450 subscribers',
      time: '5 minutes ago',
      status: 'success',
      icon: CheckCircle
    },
    {
      id: 2,
      title: 'CRM Sync in Progress',
      description: 'Synchronizing 1,200 contact records',
      time: '12 minutes ago',
      status: 'pending',
      icon: Clock
    },
    {
      id: 3,
      title: 'New Lead Generated',
      description: 'High-value lead from social media campaign',
      time: '25 minutes ago',
      status: 'success',
      icon: TrendingUp
    }
  ];

  const alerts = [
    {
      id: 1,
      title: 'Server Performance',
      message: 'Response time 15% slower than usual',
      severity: 'warning',
      time: '10 min ago'
    },
    {
      id: 2,
      title: 'Storage Space',
      message: 'Database storage 85% full',
      severity: 'alert',
      time: '1 hour ago'
    }
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Dashboard Overview</h1>
          <p className="text-gray-400">
            {selectedClient
              ? `Viewing data for ${selectedClient.company || selectedClient.name}`
              : 'Select a client to view their data'}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <StatusIndicator status="active" label="All Systems" />
          {selectedClient && (
            <EnhancedBadge variant="success" animate>
              Live Data
            </EnhancedBadge>
          )}
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {quickStats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className="glass-effect rounded-xl p-6 border border-white/10 hover:border-purple-500/30 transition-all group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`p-3 rounded-lg bg-${stat.color}-500/20 text-${stat.color}-400 group-hover:scale-110 transition-transform`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <EnhancedBadge 
                variant={stat.trend === 'up' ? 'success' : 'error'} 
                size="sm"
              >
                {stat.change}
              </EnhancedBadge>
            </div>
            <div>
              <h3 className="text-2xl font-bold text-white mb-1">{stat.value}</h3>
              <p className="text-gray-400 text-sm">{stat.title}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">Recent Activity</h2>
            <TrendingUp className="w-5 h-5 text-purple-400" />
          </div>
          
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-700/30 transition-colors">
                <div className={`flex-shrink-0 p-2 rounded-lg ${
                  activity.status === 'success' ? 'bg-green-500/20 text-green-400' : 
                  activity.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' : 
                  'bg-gray-500/20 text-gray-400'
                }`}>
                  <activity.icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-white font-medium mb-1">{activity.title}</h4>
                  <p className="text-gray-400 text-sm mb-1">{activity.description}</p>
                  <p className="text-gray-500 text-xs">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Alerts & Notifications */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
          className="glass-effect rounded-xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">System Alerts</h2>
            <div className="relative">
              <Bell className="w-5 h-5 text-purple-400" />
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-xs text-white font-bold">{alerts.length}</span>
              </span>
            </div>
          </div>
          
          <div className="space-y-3">
            {alerts.map((alert) => (
              <div key={alert.id} className="p-3 rounded-lg border border-gray-600/50 hover:border-orange-500/30 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="text-white font-medium">{alert.title}</h4>
                      <EnhancedBadge 
                        variant={alert.severity === 'alert' ? 'error' : 'warning'} 
                        size="sm"
                      >
                        {alert.severity}
                      </EnhancedBadge>
                    </div>
                    <p className="text-gray-400 text-sm mb-1">{alert.message}</p>
                    <p className="text-gray-500 text-xs">{alert.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Performance Chart Placeholder */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="glass-effect rounded-xl p-6 border border-white/10"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Performance Overview</h2>
          <div className="flex items-center space-x-2">
            <EnhancedBadge variant="info" size="sm">Last 30 Days</EnhancedBadge>
            <StatusIndicator status="active" showIcon={false} />
          </div>
        </div>
        
        <div className="h-64 bg-gray-700/30 rounded-lg flex items-center justify-center">
          <div className="text-center">
            <TrendingUp className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Performance Chart</h3>
            <p className="text-gray-400 text-sm">Interactive chart loading...</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Memoize to prevent unnecessary re-renders
export default memo(FastOverviewDashboard);