import { motion } from 'framer-motion';
import {
  Puzzle,
  Mail,
  MessageSquare,
  CreditCard,
  Cloud,
  BarChart3,
  Globe,
  Smartphone,
  Share2,
  Lock,
  Zap,
  ArrowRight,
} from 'lucide-react';

/**
 * Integrations Showcase Section
 * Displays all platform integrations organized by category
 */
const Integrations = () => {
  const integrationCategories = [
    {
      category: 'Marketing & Ads',
      icon: BarChart3,
      color: 'from-blue-500 to-cyan-500',
      integrations: [
        { name: 'Google Ads', logo: '🔍' },
        { name: 'Facebook Ads', logo: '📘' },
        { name: 'LinkedIn Ads', logo: '💼' },
        { name: 'Twitter/X Ads', logo: '✖️' },
        { name: 'Google Analytics', logo: '📊' },
      ],
    },
    {
      category: 'Email & Communication',
      icon: Mail,
      color: 'from-purple-500 to-pink-500',
      integrations: [
        { name: 'SendGrid', logo: '📧' },
        { name: 'Mailchimp', logo: '🐵' },
        { name: 'Slack', logo: '💬' },
        { name: 'Discord', logo: '🎮' },
        { name: 'Twilio', logo: '📱' },
        { name: 'WhatsApp', logo: '💚' },
      ],
    },
    {
      category: 'CRM & Sales',
      icon: MessageSquare,
      color: 'from-green-500 to-emerald-500',
      integrations: [
        { name: 'Salesforce', logo: '☁️' },
        { name: 'HubSpot', logo: '🧡' },
        { name: 'Pipedrive', logo: '🔗' },
        { name: 'Zoho CRM', logo: '📋' },
        { name: 'Freshsales', logo: '🍃' },
        { name: 'Close.io', logo: '📞' },
      ],
    },
    {
      category: 'Payment & Finance',
      icon: CreditCard,
      color: 'from-yellow-500 to-orange-500',
      integrations: [
        { name: 'Stripe', logo: '💳' },
        { name: 'PayPal', logo: '🅿️' },
        { name: 'QuickBooks', logo: '📒' },
        { name: 'Xero', logo: '📈' },
        { name: 'Square', logo: '⬜' },
        { name: 'Razorpay', logo: '⚡' },
      ],
    },
    {
      category: 'Social Media',
      icon: Share2,
      color: 'from-pink-500 to-rose-500',
      integrations: [
        { name: 'Instagram', logo: '📸' },
        { name: 'Facebook', logo: '👤' },
        { name: 'LinkedIn', logo: '🔗' },
        { name: 'Twitter/X', logo: '🐦' },
        { name: 'YouTube', logo: '▶️' },
        { name: 'Pinterest', logo: '📌' },
      ],
    },
    {
      category: 'Productivity & Storage',
      icon: Cloud,
      color: 'from-indigo-500 to-purple-500',
      integrations: [
        { name: 'Google Drive', logo: '📁' },
        { name: 'Dropbox', logo: '📦' },
        { name: 'OneDrive', logo: '☁️' },
        { name: 'Notion', logo: '📝' },
        { name: 'Airtable', logo: '🗂️' },
        { name: 'Trello', logo: '📋' },
      ],
    },
  ];

  const featuredIntegrations = [
    { name: 'n8n Workflows', description: 'Visual workflow automation', icon: Zap },
    { name: 'OpenAI / GPT', description: 'AI content generation', icon: Smartphone },
    { name: 'Webhooks', description: 'Custom API integrations', icon: Globe },
    { name: 'Zapier', description: 'Connect 5000+ apps', icon: Puzzle },
  ];

  return (
    <section id="integrations" className="py-20 md:py-32 relative">
      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-300 rounded-full text-sm font-medium mb-6">
            <Puzzle className="w-4 h-4" />
            <span>Seamless Integrations</span>
          </div>
          <h2 className="text-section-title mb-6 text-white">
            Connect with{' '}
            <span className="gradient-text">37+ Platforms</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            Integrate your favorite tools and platforms seamlessly. From marketing to payments,
            we've got you covered with native integrations and powerful API support.
          </p>
        </motion.div>

        {/* Featured Integrations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16"
        >
          {featuredIntegrations.map((integration, index) => {
            const Icon = integration.icon;
            return (
              <motion.div
                key={index}
                whileHover={{ y: -5, scale: 1.02 }}
                className="card-premium text-center"
              >
                <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-500 p-4 flex items-center justify-center">
                  <Icon className="w-8 h-8 text-white" />
                </div>
                <h4 className="text-lg font-semibold text-white mb-1">
                  {integration.name}
                </h4>
                <p className="text-sm text-gray-400">{integration.description}</p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Integration Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {integrationCategories.map((category, categoryIndex) => {
            const CategoryIcon = category.icon;
            return (
              <motion.div
                key={categoryIndex}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{ duration: 0.5, delay: categoryIndex * 0.1 }}
                className="card-premium"
              >
                {/* Category Header */}
                <div className="flex items-center space-x-3 mb-6">
                  <div
                    className={`w-12 h-12 rounded-xl bg-gradient-to-br ${category.color} p-3 flex items-center justify-center`}
                  >
                    <CategoryIcon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-white">{category.category}</h3>
                </div>

                {/* Integration Items */}
                <div className="grid grid-cols-2 gap-3">
                  {category.integrations.map((integration, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-2 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50 hover:border-purple-500/30 transition-colors"
                    >
                      <span className="text-2xl">{integration.logo}</span>
                      <span className="text-sm text-gray-300 truncate">
                        {integration.name}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mt-16"
        >
          <div className="inline-block card-premium max-w-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 via-violet-600/20 to-indigo-600/20 blur-xl"></div>
            <div className="relative">
              <Lock className="w-12 h-12 text-purple-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-4">
                Custom Integrations & API Access
              </h3>
              <p className="text-gray-300 mb-6">
                Need a custom integration? Our powerful API and webhook support lets you
                connect any platform. Plus, get dedicated support for enterprise needs.
              </p>
              <a
                href="https://dashboard.ivertonai.com"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center space-x-2"
              >
                <span>Explore Integrations</span>
                <ArrowRight className="w-5 h-5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default Integrations;
