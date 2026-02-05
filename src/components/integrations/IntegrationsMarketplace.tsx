import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  AlertCircle,
  ExternalLink,
  ArrowRight,
  Zap,
  Shield,
  TrendingUp,
  Globe,
  Mail,
  MessageSquare,
  BarChart3,
  Users,
  Megaphone,
  Search,
  Lock,
  RefreshCw,
  Info,
  ChevronRight,
  Sparkles,
  Link2,
  Settings,
  CheckCircle2,
  XCircle,
  Clock
} from 'lucide-react';

// Integration categories with actual services used in dashboard
interface IntegrationService {
  id: string;
  name: string;
  icon: string;
  description: string;
  authType: 'OAuth 2.0' | 'API Key' | 'SAML' | 'Webhook';
  configuredIn: string;
  sectionPath: string;
  status: 'connected' | 'disconnected' | 'pending' | 'error';
  features: string[];
  docsUrl?: string;
}

interface IntegrationCategory {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  gradient: string;
  services: IntegrationService[];
}

const IntegrationsMarketplace: React.FC = () => {
  const [selectedService, setSelectedService] = useState<IntegrationService | null>(null);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  const integrationCategories: IntegrationCategory[] = [
    {
      id: 'advertising',
      name: 'Advertising Platforms',
      description: 'Connect ad accounts to manage campaigns and track performance',
      icon: <Megaphone className="w-6 h-6" />,
      gradient: 'from-orange-500 to-red-500',
      services: [
        {
          id: 'google-ads',
          name: 'Google Ads',
          icon: '🔍',
          description: 'Run search, display, and video campaigns across Google network',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Campaign Management', 'Keyword Bidding', 'Performance Tracking', 'Audience Targeting'],
          docsUrl: 'https://developers.google.com/google-ads/api'
        },
        {
          id: 'facebook-ads',
          name: 'Facebook Ads',
          icon: '📘',
          description: 'Reach audiences on Facebook, Instagram, Messenger and Audience Network',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Ad Creation', 'Audience Insights', 'Pixel Tracking', 'A/B Testing'],
          docsUrl: 'https://developers.facebook.com/docs/marketing-apis'
        },
        {
          id: 'instagram-ads',
          name: 'Instagram Ads',
          icon: '📸',
          description: 'Create visual ads for Instagram feed, stories, and reels',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Story Ads', 'Reels Ads', 'Shopping Ads', 'Influencer Insights'],
          docsUrl: 'https://developers.facebook.com/docs/instagram-api'
        },
        {
          id: 'linkedin-ads',
          name: 'LinkedIn Ads',
          icon: '💼',
          description: 'B2B advertising with professional targeting options',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Sponsored Content', 'Lead Gen Forms', 'Company Targeting', 'Job Title Targeting'],
          docsUrl: 'https://docs.microsoft.com/linkedin/marketing/'
        },
        {
          id: 'twitter-ads',
          name: 'Twitter/X Ads',
          icon: '🐦',
          description: 'Promote tweets and accounts to reach engaged audiences',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Promoted Tweets', 'Follower Campaigns', 'Trend Takeovers', 'Video Ads'],
          docsUrl: 'https://developer.twitter.com/en/docs/twitter-ads-api'
        },
        {
          id: 'pinterest-ads',
          name: 'Pinterest Ads',
          icon: '📌',
          description: 'Visual discovery advertising for shopping and inspiration',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Promoted Pins', 'Shopping Ads', 'Video Pins', 'Carousel Ads'],
          docsUrl: 'https://developers.pinterest.com/docs/ads/overview/'
        },
        {
          id: 'snapchat-ads',
          name: 'Snapchat Ads',
          icon: '👻',
          description: 'Reach Gen-Z and millennial audiences with immersive ads',
          authType: 'OAuth 2.0',
          configuredIn: 'Ad Campaigns',
          sectionPath: 'ad-campaigns',
          status: 'disconnected',
          features: ['Snap Ads', 'AR Lenses', 'Story Ads', 'Collection Ads'],
          docsUrl: 'https://developers.snapchat.com/ads/'
        }
      ]
    },
    {
      id: 'social-media',
      name: 'Social Media',
      description: 'Connect social accounts for publishing and analytics',
      icon: <Globe className="w-6 h-6" />,
      gradient: 'from-blue-500 to-purple-500',
      services: [
        {
          id: 'facebook',
          name: 'Facebook Pages',
          icon: '📘',
          description: 'Manage pages, schedule posts, and track engagement',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Post Scheduling', 'Page Insights', 'Comment Management', 'Audience Analytics'],
          docsUrl: 'https://developers.facebook.com/docs/pages'
        },
        {
          id: 'instagram',
          name: 'Instagram Business',
          icon: '📸',
          description: 'Schedule posts, stories, and reels with analytics',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Content Publishing', 'Story Scheduling', 'Hashtag Analytics', 'Follower Insights'],
          docsUrl: 'https://developers.facebook.com/docs/instagram-api'
        },
        {
          id: 'linkedin',
          name: 'LinkedIn',
          icon: '💼',
          description: 'Share professional content and grow B2B presence',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Post Publishing', 'Company Updates', 'Engagement Tracking', 'Lead Insights'],
          docsUrl: 'https://docs.microsoft.com/linkedin/'
        },
        {
          id: 'youtube',
          name: 'YouTube',
          icon: '▶️',
          description: 'Manage videos, playlists, and channel analytics',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Video Upload', 'Playlist Management', 'Analytics', 'Comment Moderation'],
          docsUrl: 'https://developers.google.com/youtube/v3'
        },
        {
          id: 'twitter',
          name: 'Twitter/X',
          icon: '🐦',
          description: 'Tweet, engage, and monitor brand mentions',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Tweet Scheduling', 'Mention Monitoring', 'Analytics', 'Thread Creation'],
          docsUrl: 'https://developer.twitter.com/en/docs'
        },
        {
          id: 'threads',
          name: 'Threads',
          icon: '🧵',
          description: 'Share text updates and join conversations',
          authType: 'OAuth 2.0',
          configuredIn: 'Social Media',
          sectionPath: 'social-media',
          status: 'disconnected',
          features: ['Post Publishing', 'Reply Management', 'Cross-posting from Instagram'],
          docsUrl: 'https://developers.facebook.com/docs/threads'
        }
      ]
    },
    {
      id: 'email',
      name: 'Email Marketing',
      description: 'Connect email service providers for campaigns and automation',
      icon: <Mail className="w-6 h-6" />,
      gradient: 'from-green-500 to-teal-500',
      services: [
        {
          id: 'sendgrid',
          name: 'SendGrid',
          icon: '📧',
          description: 'Transactional and marketing email delivery at scale',
          authType: 'API Key',
          configuredIn: 'Email Marketing',
          sectionPath: 'email-marketing',
          status: 'disconnected',
          features: ['Email Campaigns', 'Transactional Email', 'Analytics', 'Templates'],
          docsUrl: 'https://docs.sendgrid.com/'
        },
        {
          id: 'resend',
          name: 'Resend',
          icon: '✉️',
          description: 'Modern email API for developers with great deliverability',
          authType: 'API Key',
          configuredIn: 'Email Marketing',
          sectionPath: 'email-marketing',
          status: 'disconnected',
          features: ['Email API', 'React Email', 'Webhooks', 'Analytics'],
          docsUrl: 'https://resend.com/docs'
        },
        {
          id: 'mailchimp',
          name: 'Mailchimp',
          icon: '🐵',
          description: 'All-in-one marketing platform with email automation',
          authType: 'OAuth 2.0',
          configuredIn: 'Email Marketing',
          sectionPath: 'email-marketing',
          status: 'disconnected',
          features: ['Campaign Builder', 'Automation', 'Audience Management', 'Landing Pages'],
          docsUrl: 'https://mailchimp.com/developer/'
        }
      ]
    },
    {
      id: 'analytics',
      name: 'Analytics & SEO',
      description: 'Connect analytics tools for insights and SEO tracking',
      icon: <BarChart3 className="w-6 h-6" />,
      gradient: 'from-purple-500 to-pink-500',
      services: [
        {
          id: 'google-analytics',
          name: 'Google Analytics',
          icon: '📊',
          description: 'Track website traffic, user behavior, and conversions',
          authType: 'OAuth 2.0',
          configuredIn: 'Analytics',
          sectionPath: 'analytics',
          status: 'disconnected',
          features: ['Traffic Analysis', 'User Behavior', 'Conversion Tracking', 'Custom Reports'],
          docsUrl: 'https://developers.google.com/analytics'
        },
        {
          id: 'google-search-console',
          name: 'Google Search Console',
          icon: '🔎',
          description: 'Monitor search performance and indexing status',
          authType: 'OAuth 2.0',
          configuredIn: 'SEO',
          sectionPath: 'seo',
          status: 'disconnected',
          features: ['Search Performance', 'Index Coverage', 'Core Web Vitals', 'URL Inspection'],
          docsUrl: 'https://developers.google.com/webmaster-tools'
        },
        {
          id: 'serpapi',
          name: 'SerpAPI',
          icon: '🔍',
          description: 'Real-time search engine results and ranking data',
          authType: 'API Key',
          configuredIn: 'SEO',
          sectionPath: 'seo',
          status: 'disconnected',
          features: ['Rank Tracking', 'SERP Analysis', 'Keyword Research', 'Competitor Monitoring'],
          docsUrl: 'https://serpapi.com/documentation'
        }
      ]
    },
    {
      id: 'automation',
      name: 'Automation & Workflows',
      description: 'Connect automation tools for workflow orchestration',
      icon: <Zap className="w-6 h-6" />,
      gradient: 'from-yellow-500 to-orange-500',
      services: [
        {
          id: 'n8n',
          name: 'n8n',
          icon: '⚡',
          description: 'Workflow automation with 200+ integrations',
          authType: 'Webhook',
          configuredIn: 'Automation',
          sectionPath: 'automations',
          status: 'disconnected',
          features: ['Visual Workflows', 'Webhooks', 'Custom Code', 'Error Handling'],
          docsUrl: 'https://docs.n8n.io/'
        },
        {
          id: 'slack',
          name: 'Slack',
          icon: '💬',
          description: 'Send notifications and alerts to Slack channels',
          authType: 'Webhook',
          configuredIn: 'Automation',
          sectionPath: 'automations',
          status: 'disconnected',
          features: ['Notifications', 'Alerts', 'Bot Commands', 'Channel Updates'],
          docsUrl: 'https://api.slack.com/'
        },
        {
          id: 'google-sheets',
          name: 'Google Sheets',
          icon: '📋',
          description: 'Export data and sync reports to spreadsheets',
          authType: 'OAuth 2.0',
          configuredIn: 'Automation',
          sectionPath: 'automations',
          status: 'disconnected',
          features: ['Data Export', 'Report Sync', 'Real-time Updates', 'Custom Formulas'],
          docsUrl: 'https://developers.google.com/sheets/api'
        }
      ]
    },
    {
      id: 'sso',
      name: 'Single Sign-On',
      description: 'Enterprise authentication for client portals',
      icon: <Shield className="w-6 h-6" />,
      gradient: 'from-indigo-500 to-blue-500',
      services: [
        {
          id: 'azure-ad',
          name: 'Microsoft Azure AD',
          icon: '🔷',
          description: 'Enterprise identity and access management',
          authType: 'SAML',
          configuredIn: 'Client Portal',
          sectionPath: 'client-portal',
          status: 'disconnected',
          features: ['SAML 2.0', 'OpenID Connect', 'MFA Support', 'Directory Sync'],
          docsUrl: 'https://docs.microsoft.com/azure/active-directory/'
        },
        {
          id: 'google-workspace',
          name: 'Google Workspace',
          icon: '🔵',
          description: 'Sign in with Google for enterprise users',
          authType: 'OAuth 2.0',
          configuredIn: 'Client Portal',
          sectionPath: 'client-portal',
          status: 'disconnected',
          features: ['Google Sign-In', 'Domain Verification', 'User Provisioning', 'Group Sync'],
          docsUrl: 'https://developers.google.com/identity'
        },
        {
          id: 'okta',
          name: 'Okta',
          icon: '🔒',
          description: 'Enterprise identity management platform',
          authType: 'SAML',
          configuredIn: 'Client Portal',
          sectionPath: 'client-portal',
          status: 'disconnected',
          features: ['SAML SSO', 'SCIM Provisioning', 'MFA', 'Lifecycle Management'],
          docsUrl: 'https://developer.okta.com/'
        }
      ]
    }
  ];

  const totalServices = integrationCategories.reduce((acc, cat) => acc + cat.services.length, 0);
  const connectedServices = integrationCategories.reduce(
    (acc, cat) => acc + cat.services.filter(s => s.status === 'connected').length, 0
  );

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'connected':
        return { icon: <CheckCircle2 className="w-4 h-4" />, text: 'Connected', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
      case 'pending':
        return { icon: <Clock className="w-4 h-4" />, text: 'Pending', color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' };
      case 'error':
        return { icon: <AlertCircle className="w-4 h-4" />, text: 'Error', color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30' };
      default:
        return { icon: <XCircle className="w-4 h-4" />, text: 'Not Connected', color: 'text-gray-400', bg: 'bg-gray-500/10', border: 'border-gray-500/30' };
    }
  };

  return (
    <div className="space-y-8">
      {/* Premium Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 border border-gray-700/50">
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl" />

        <div className="relative p-8">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-gradient-to-br from-purple-500 to-blue-500 rounded-xl">
                  <Link2 className="w-6 h-6 text-white" />
                </div>
                <h1 className="text-3xl font-bold text-white">Integration Hub</h1>
              </div>
              <p className="text-gray-400 text-lg max-w-2xl">
                Central overview of all platform connections. Configure integrations in their respective sections for seamless data flow across your marketing stack.
              </p>
            </div>

            {/* Stats Cards */}
            <div className="flex gap-4">
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50 min-w-[140px]">
                <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Available
                </div>
                <div className="text-3xl font-bold text-white">{totalServices}</div>
                <div className="text-xs text-gray-500">integrations</div>
              </div>
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700/50 min-w-[140px]">
                <div className="flex items-center gap-2 text-gray-400 text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Connected
                </div>
                <div className="text-3xl font-bold text-emerald-400">{connectedServices}</div>
                <div className="text-xs text-gray-500">active now</div>
              </div>
            </div>
          </div>

          {/* Quick Info Bar */}
          <div className="mt-6 flex items-center gap-6 text-sm">
            <div className="flex items-center gap-2 text-gray-400">
              <Info className="w-4 h-4 text-blue-400" />
              <span>Connections are managed within each section</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Shield className="w-4 h-4 text-green-400" />
              <span>OAuth 2.0 & API Key authentication supported</span>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <RefreshCw className="w-4 h-4 text-purple-400" />
              <span>Real-time sync available</span>
            </div>
          </div>
        </div>
      </div>

      {/* Integration Categories */}
      <div className="space-y-6">
        {integrationCategories.map((category, categoryIndex) => {
          const connectedCount = category.services.filter(s => s.status === 'connected').length;
          const isExpanded = expandedCategory === category.id;

          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: categoryIndex * 0.1 }}
              className="bg-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-700/50 overflow-hidden"
            >
              {/* Category Header */}
              <button
                onClick={() => setExpandedCategory(isExpanded ? null : category.id)}
                className="w-full p-6 flex items-center justify-between hover:bg-gray-800/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl bg-gradient-to-br ${category.gradient} shadow-lg`}>
                    {category.icon}
                  </div>
                  <div className="text-left">
                    <h2 className="text-xl font-semibold text-white flex items-center gap-3">
                      {category.name}
                      <span className="text-sm font-normal px-2 py-0.5 bg-gray-700 rounded-full text-gray-300">
                        {category.services.length} services
                      </span>
                    </h2>
                    <p className="text-gray-400 text-sm mt-0.5">{category.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {connectedCount > 0 && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400 text-sm font-medium">{connectedCount} connected</span>
                    </div>
                  )}
                  <motion.div
                    animate={{ rotate: isExpanded ? 90 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronRight className="w-5 h-5 text-gray-400" />
                  </motion.div>
                </div>
              </button>

              {/* Services Grid */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {category.services.map((service, serviceIndex) => {
                        const statusInfo = getStatusInfo(service.status);

                        return (
                          <motion.div
                            key={service.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: serviceIndex * 0.05 }}
                            onClick={() => setSelectedService(service)}
                            className="group relative bg-gray-800/50 hover:bg-gray-800 rounded-xl p-4 border border-gray-700/50 hover:border-gray-600 cursor-pointer transition-all duration-200 hover:shadow-xl hover:shadow-purple-500/5"
                          >
                            {/* Service Icon & Name */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <span className="text-2xl">{service.icon}</span>
                                <div>
                                  <h3 className="font-semibold text-white group-hover:text-purple-300 transition-colors">
                                    {service.name}
                                  </h3>
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <Lock className="w-3 h-3" />
                                    {service.authType}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Description */}
                            <p className="text-sm text-gray-400 mb-3 line-clamp-2">
                              {service.description}
                            </p>

                            {/* Status Badge */}
                            <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${statusInfo.bg} ${statusInfo.border} border`}>
                              <span className={statusInfo.color}>{statusInfo.icon}</span>
                              <span className={`text-xs font-medium ${statusInfo.color}`}>{statusInfo.text}</span>
                            </div>

                            {/* Configure Link */}
                            <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                              <div className="flex items-center gap-1 text-purple-400 text-sm">
                                <span>Configure</span>
                                <ArrowRight className="w-4 h-4" />
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Access Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-purple-900/30 to-purple-800/10 rounded-xl p-5 border border-purple-500/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Settings className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="font-semibold text-white">How to Connect</h3>
          </div>
          <p className="text-sm text-gray-400">
            Navigate to the respective section (e.g., Ad Campaigns, Social Media) and use the connection settings to link your accounts.
          </p>
        </div>

        <div className="bg-gradient-to-br from-blue-900/30 to-blue-800/10 rounded-xl p-5 border border-blue-500/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="font-semibold text-white">Secure Authentication</h3>
          </div>
          <p className="text-sm text-gray-400">
            All connections use industry-standard OAuth 2.0 or encrypted API keys. Your credentials are never stored in plain text.
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-900/30 to-emerald-800/10 rounded-xl p-5 border border-emerald-500/20">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <h3 className="font-semibold text-white">Real-time Sync</h3>
          </div>
          <p className="text-sm text-gray-400">
            Once connected, data flows automatically between your tools and this dashboard for unified reporting.
          </p>
        </div>
      </div>

      {/* Service Detail Modal */}
      <AnimatePresence>
        {selectedService && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
            onClick={() => setSelectedService(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 rounded-2xl border border-gray-700 max-w-lg w-full overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-6 border-b border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="text-4xl">{selectedService.icon}</span>
                    <div>
                      <h3 className="text-xl font-bold text-white">{selectedService.name}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm text-gray-400">{selectedService.authType}</span>
                        <span className="text-gray-600">•</span>
                        <span className="text-sm text-purple-400">{selectedService.configuredIn}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedService(null)}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                <p className="text-gray-300">{selectedService.description}</p>

                {/* Status */}
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Connection Status</h4>
                  {(() => {
                    const statusInfo = getStatusInfo(selectedService.status);
                    return (
                      <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg ${statusInfo.bg} ${statusInfo.border} border`}>
                        <span className={statusInfo.color}>{statusInfo.icon}</span>
                        <span className={`font-medium ${statusInfo.color}`}>{statusInfo.text}</span>
                      </div>
                    );
                  })()}
                </div>

                {/* Features */}
                <div>
                  <h4 className="text-sm font-medium text-gray-400 mb-2">Capabilities</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedService.features.map((feature, index) => (
                      <span
                        key={index}
                        className="px-3 py-1.5 bg-gray-800 text-gray-300 text-sm rounded-lg border border-gray-700"
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      // Navigate to section - you'd implement actual navigation here
                      setSelectedService(null);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-xl font-medium transition-all shadow-lg shadow-purple-500/25"
                  >
                    <Settings className="w-4 h-4" />
                    Configure in {selectedService.configuredIn}
                  </button>
                  {selectedService.docsUrl && (
                    <a
                      href={selectedService.docsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl font-medium transition-colors border border-gray-700"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Docs
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IntegrationsMarketplace;
