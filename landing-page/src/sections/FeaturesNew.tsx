import { motion } from 'framer-motion';
import {
  Brain,
  Megaphone,
  Users,
  Workflow,
  BarChart3,
  Building2,
  Sparkles,
  Zap,
  Target,
  Mail,
  Share2,
  Search,
  FileText,
  DollarSign,
  Shield,
  Palette,
  MessageSquare,
  Calendar,
  PenTool,
  Video,
  Presentation,
  RefreshCw,
  StickyNote,
  History,
  Settings,
  FolderOpen,
} from 'lucide-react';

/**
 * Comprehensive Features Section
 * Showcases all major dashboard capabilities organized by category
 */
const FeaturesNew = () => {
  const featureCategories = [
    {
      category: 'AI Content Generation Suite',
      icon: Brain,
      gradient: 'from-purple-500 to-pink-500',
      description: '5 powerful AI generators to create any content you need',
      features: [
        {
          icon: Target,
          title: 'Ad Copy Generator',
          description: 'Create high-converting ad copy for Google, Facebook, LinkedIn, and more platforms',
        },
        {
          icon: Video,
          title: 'Video Script Generator',
          description: 'Generate engaging video scripts for YouTube and social media content',
        },
        {
          icon: PenTool,
          title: 'Blog Post Generator',
          description: 'Create SEO-optimized blog posts with proper structure and keyword integration',
        },
        {
          icon: Presentation,
          title: 'Landing Page Generator',
          description: 'Generate compelling landing page copy that converts visitors to customers',
        },
      ],
    },
    {
      category: 'AI-Powered Intelligence',
      icon: Sparkles,
      gradient: 'from-violet-500 to-fuchsia-500',
      description: 'Advanced AI capabilities that power your entire platform',
      features: [
        {
          icon: RefreshCw,
          title: 'Content Repurposer',
          description: 'Transform existing content into multiple formats for different platforms',
        },
        {
          icon: Brain,
          title: 'Predictive Analytics',
          description: 'ML-powered predictions, trend detection, and smart recommendations',
        },
        {
          icon: Zap,
          title: 'Smart Workflows',
          description: 'Intelligent task management and scheduling with AI-powered optimization',
        },
        {
          icon: Sparkles,
          title: 'Real-Time Insights',
          description: 'AI-driven insights and recommendations that adapt to your business',
        },
      ],
    },
    {
      category: 'Marketing Excellence',
      icon: Megaphone,
      gradient: 'from-blue-500 to-cyan-500',
      description: 'Complete marketing automation suite for modern campaigns',
      features: [
        {
          icon: Target,
          title: 'Multi-Platform Ad Management',
          description: 'Manage Google, Facebook, LinkedIn ads with AI optimization and A/B testing',
        },
        {
          icon: Mail,
          title: 'Email Marketing Suite',
          description: 'Campaign builder, automation, A/B testing, ESP integration (SendGrid, Mailchimp)',
        },
        {
          icon: Share2,
          title: 'Social Media Management',
          description: 'Schedule, analyze, and automate across all major platforms with lead capture',
        },
        {
          icon: Search,
          title: 'SEO & Content Tools',
          description: 'Keyword tracking, SERP analysis, backlink monitoring, and content optimization',
        },
      ],
    },
    {
      category: 'Client Management',
      icon: Users,
      gradient: 'from-green-500 to-emerald-500',
      description: 'Everything you need to manage and delight your clients',
      features: [
        {
          icon: Users,
          title: 'Advanced CRM System',
          description: 'Pipeline management, lead scoring, behavioral tracking, and nurture sequences',
        },
        {
          icon: Building2,
          title: 'White-Label Client Portals',
          description: 'Custom-branded portals with SSO, 2FA, dashboards, and file sharing',
        },
        {
          icon: MessageSquare,
          title: 'Communication Hub',
          description: 'In-platform messaging, meeting scheduler, automated check-ins',
        },
        {
          icon: Shield,
          title: 'Team Collaboration',
          description: 'Role-based permissions, multi-user access, and agency management',
        },
      ],
    },
    {
      category: 'Workflow & Collaboration',
      icon: Workflow,
      gradient: 'from-orange-500 to-red-500',
      description: 'Streamlined workflows that keep your team and clients in sync',
      features: [
        {
          icon: FileText,
          title: 'Content Approval System',
          description: 'Client review portals, version control, comment system, and approval workflows',
        },
        {
          icon: Calendar,
          title: 'Task Management',
          description: 'Kanban boards, task assignments, deadlines, and team collaboration',
        },
        {
          icon: Zap,
          title: 'Integration Hub',
          description: '37+ integrations with major platforms and custom webhook support',
        },
        {
          icon: Workflow,
          title: 'Time Tracking',
          description: 'Track billable hours, generate timesheets, and monitor project progress',
        },
      ],
    },
    {
      category: 'Analytics & Reporting',
      icon: BarChart3,
      gradient: 'from-indigo-500 to-purple-500',
      description: 'Deep insights and comprehensive reporting capabilities',
      features: [
        {
          icon: BarChart3,
          title: 'Real-Time Dashboard',
          description: 'Unified business metrics, performance tracking, and live updates',
        },
        {
          icon: Target,
          title: 'Custom Reports',
          description: 'Build custom reports, export to CSV/PDF/Excel, and schedule delivery',
        },
        {
          icon: Brain,
          title: 'Predictive Insights',
          description: 'ML-powered forecasting, anomaly detection, and trend analysis',
        },
        {
          icon: Zap,
          title: 'Performance Analytics',
          description: 'Campaign analytics, ROI tracking, and behavioral data',
        },
      ],
    },
    {
      category: 'Business Operations',
      icon: Building2,
      gradient: 'from-yellow-500 to-orange-500',
      description: 'Essential tools for running your business efficiently',
      features: [
        {
          icon: DollarSign,
          title: 'Financial Management',
          description: 'Invoicing, payment tracking, time tracking, and revenue analytics',
        },
        {
          icon: FolderOpen,
          title: 'File & Asset Management',
          description: 'Complete file management with versioning, sharing, and organization',
        },
        {
          icon: Palette,
          title: 'Brand Asset Library',
          description: 'Centralized brand guidelines, asset version control, and analytics',
        },
        {
          icon: StickyNote,
          title: 'Sticky Notes',
          description: 'Quick note-taking boards for ideas, reminders, and team collaboration',
        },
      ],
    },
    {
      category: 'Platform Management',
      icon: Settings,
      gradient: 'from-slate-500 to-gray-500',
      description: 'Complete control over your platform and team',
      features: [
        {
          icon: Users,
          title: 'Team Management',
          description: 'Role-based permissions, multi-user access, and agency management',
        },
        {
          icon: History,
          title: 'Activity History',
          description: 'Complete audit logs and activity tracking for transparency',
        },
        {
          icon: Settings,
          title: 'Platform Settings',
          description: 'Customize your workspace, notifications, and account preferences',
        },
        {
          icon: Shield,
          title: 'Security & Compliance',
          description: 'CSRF protection, audit logging, platform monitoring, and SOC 2 compliance',
        },
      ],
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const categoryVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
      },
    },
  };

  return (
    <section id="features" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-20"
        >
          <h2 className="text-section-title mb-6 text-white">
            Everything Your Agency Needs to{' '}
            <span className="gradient-text">Manage Clients</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            A complete platform built specifically for social media agencies.
            Manage clients, create content, schedule posts, and deliver reports - all in one place.
          </p>
        </motion.div>

        {/* Feature Categories */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="space-y-16"
        >
          {featureCategories.map((category, categoryIndex) => {
            const CategoryIcon = category.icon;
            return (
              <motion.div
                key={categoryIndex}
                variants={categoryVariants}
                className="group"
              >
                {/* Category Header */}
                <div className="flex items-center space-x-4 mb-8">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${category.gradient} p-4 flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-shadow duration-300`}
                  >
                    <CategoryIcon className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-2">
                      {category.category}
                    </h3>
                    <p className="text-gray-300">{category.description}</p>
                  </div>
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {category.features.map((feature, featureIndex) => {
                    const FeatureIcon = feature.icon;
                    return (
                      <motion.div
                        key={featureIndex}
                        whileHover={{ y: -5, scale: 1.02 }}
                        transition={{ duration: 0.3 }}
                        className="card-premium"
                      >
                        <div className="mb-4">
                          <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${category.gradient} p-3 flex items-center justify-center shadow-lg`}>
                            <FeatureIcon className="w-6 h-6 text-white" />
                          </div>
                        </div>
                        <h4 className="text-lg font-semibold text-white mb-2">
                          {feature.title}
                        </h4>
                        <p className="text-sm text-gray-300 leading-relaxed">
                          {feature.description}
                        </p>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Premium Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mt-20"
        >
          <div className="inline-block card-premium max-w-3xl relative overflow-hidden">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 via-violet-600/20 to-indigo-600/20 blur-xl"></div>
            <div className="relative">
              <h3 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Over 100+ Features at Your Fingertips
              </h3>
              <p className="text-gray-300 mb-8">
                From AI-powered content generation to complete client portals, Iverton AI
                has everything you need to run and scale your business efficiently.
              </p>
              <a
                href="https://dashboard.ivertonai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-block glow-effect"
              >
                Explore All Features
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturesNew;
