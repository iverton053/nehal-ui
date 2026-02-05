import { motion } from 'framer-motion';
import { ArrowLeft, Newspaper, Download, Image, FileText, Palette } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Press Kit Page
 */
const PressKit = () => {
  const assets = [
    {
      icon: Image,
      title: 'Logo Pack',
      description: 'SVG, PNG, and various formats of our logo',
      action: 'Download',
    },
    {
      icon: Palette,
      title: 'Brand Guidelines',
      description: 'Colors, typography, and usage guidelines',
      action: 'Download',
    },
    {
      icon: FileText,
      title: 'Company Fact Sheet',
      description: 'Key facts and figures about Iverton AI',
      action: 'Download',
    },
    {
      icon: Image,
      title: 'Product Screenshots',
      description: 'High-resolution screenshots of the platform',
      action: 'Download',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900">
      {/* Header */}
      <div className="bg-gray-900/80 backdrop-blur-lg border-b border-purple-500/20">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-purple-400 hover:text-purple-300 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <div className="flex items-center space-x-3">
            <Newspaper className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Press Kit</h1>
          </div>
          <p className="text-gray-400 mt-2">Resources for media and press</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* About */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">About Iverton AI</h2>
          <div className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20">
            <p className="text-gray-300 leading-relaxed">
              Iverton AI is the all-in-one platform for social media agencies. We help agencies
              manage multiple clients, automate content creation with AI, schedule posts across
              all major platforms, and deliver professional reports—all from a single dashboard.
              Founded in 2024, Iverton AI serves 500+ agencies worldwide, helping them save 40+
              hours per week and scale their business efficiently.
            </p>
          </div>
        </motion.section>

        {/* Key Facts */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Key Facts</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Founded', value: '2024' },
              { label: 'Agencies', value: '500+' },
              { label: 'Clients Managed', value: '10K+' },
              { label: 'Headquarters', value: 'India' },
            ].map((fact, index) => (
              <div key={index} className="p-4 bg-gray-800/50 rounded-xl border border-purple-500/20 text-center">
                <div className="text-2xl font-bold gradient-text">{fact.value}</div>
                <div className="text-sm text-gray-400">{fact.label}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Assets */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Brand Assets</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {assets.map((asset, index) => {
              const Icon = asset.icon;
              return (
                <div
                  key={index}
                  className="flex items-center justify-between p-6 bg-gray-800/50 rounded-xl border border-purple-500/20"
                >
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-3 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">{asset.title}</h3>
                      <p className="text-sm text-gray-400">{asset.description}</p>
                    </div>
                  </div>
                  <button className="btn-secondary flex items-center space-x-2">
                    <Download className="w-4 h-4" />
                    <span>{asset.action}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Contact */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30">
            <h3 className="text-2xl font-bold text-white mb-4">Media Inquiries</h3>
            <p className="text-gray-300 mb-6">
              For press inquiries, interviews, or additional assets, please contact us.
            </p>
            <a
              href="mailto:press@ivertonai.com"
              className="btn-primary inline-block"
            >
              Contact Press Team
            </a>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default PressKit;
