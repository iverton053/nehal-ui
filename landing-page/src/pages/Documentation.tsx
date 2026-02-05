import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Search, ChevronRight, Rocket, Settings, Users, BarChart3, Zap, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Documentation Page
 */
const Documentation = () => {
  const categories = [
    {
      icon: Rocket,
      title: 'Getting Started',
      description: 'Set up your account and start managing clients',
      articles: ['Quick Start Guide', 'Adding Your First Client', 'Connecting Social Accounts', 'Dashboard Overview'],
    },
    {
      icon: FileText,
      title: 'Content Management',
      description: 'Create, schedule, and manage content',
      articles: ['Content Calendar', 'AI Content Generator', 'Scheduling Posts', 'Content Approval Workflow'],
    },
    {
      icon: Users,
      title: 'Client Management',
      description: 'Manage clients and their portals',
      articles: ['Adding Clients', 'Client Portals Setup', 'White-Label Branding', 'Client Permissions'],
    },
    {
      icon: BarChart3,
      title: 'Analytics & Reports',
      description: 'Track performance and generate reports',
      articles: ['Dashboard Analytics', 'Custom Reports', 'Scheduled Reports', 'Exporting Data'],
    },
    {
      icon: Zap,
      title: 'Automations',
      description: 'Set up workflows and automations',
      articles: ['Workflow Builder', 'Triggers & Actions', 'Integration Nodes', 'Templates'],
    },
    {
      icon: Settings,
      title: 'Account & Settings',
      description: 'Manage your account and preferences',
      articles: ['Account Settings', 'Team Management', 'Billing & Plans', 'Security Settings'],
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <BookOpen className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Documentation</h1>
          </div>
          <p className="text-gray-400 mt-2">Learn how to use Iverton AI</p>
        </div>
      </div>

      {/* Search */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative max-w-2xl mx-auto"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search documentation..."
            className="w-full pl-12 pr-4 py-4 rounded-xl bg-gray-800/50 border border-purple-500/30 text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
          />
        </motion.div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, index) => {
            const Icon = category.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20 hover:border-purple-500/40 transition-colors"
              >
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-3 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{category.title}</h3>
                <p className="text-gray-400 text-sm mb-4">{category.description}</p>
                <ul className="space-y-2">
                  {category.articles.map((article, articleIndex) => (
                    <li key={articleIndex}>
                      <a
                        href="#"
                        className="flex items-center justify-between text-sm text-gray-300 hover:text-purple-400 transition-colors"
                      >
                        <span>{article}</span>
                        <ChevronRight className="w-4 h-4" />
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        {/* Help CTA */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-12 text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30 max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-white mb-4">Can't Find What You Need?</h3>
            <p className="text-gray-300 mb-6">
              Our support team is here to help you get the most out of Iverton AI.
            </p>
            <a
              href="mailto:support@ivertonai.com"
              className="btn-primary inline-block"
            >
              Contact Support
            </a>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default Documentation;
