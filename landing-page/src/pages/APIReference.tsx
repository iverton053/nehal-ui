import { motion } from 'framer-motion';
import { ArrowLeft, Code, Key, Shield, Zap, BookOpen, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * API Reference Page
 */
const APIReference = () => {
  const endpoints = [
    {
      method: 'GET',
      path: '/api/v1/clients',
      description: 'List all clients',
    },
    {
      method: 'POST',
      path: '/api/v1/clients',
      description: 'Create a new client',
    },
    {
      method: 'GET',
      path: '/api/v1/posts',
      description: 'List scheduled posts',
    },
    {
      method: 'POST',
      path: '/api/v1/posts',
      description: 'Create a new post',
    },
    {
      method: 'GET',
      path: '/api/v1/analytics',
      description: 'Get analytics data',
    },
    {
      method: 'POST',
      path: '/api/v1/content/generate',
      description: 'Generate AI content',
    },
  ];

  const features = [
    {
      icon: Key,
      title: 'API Keys',
      description: 'Secure authentication with API keys and OAuth 2.0',
    },
    {
      icon: Shield,
      title: 'Rate Limiting',
      description: '1000 requests/minute with automatic scaling',
    },
    {
      icon: Zap,
      title: 'Webhooks',
      description: 'Real-time notifications for all events',
    },
    {
      icon: BookOpen,
      title: 'SDKs',
      description: 'Official SDKs for JavaScript, Python, and PHP',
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
            <Code className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">API Reference</h1>
          </div>
          <p className="text-gray-400 mt-2">Build integrations with our RESTful API</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Features */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="flex items-start space-x-4 p-4 bg-gray-800/50 rounded-xl border border-purple-500/20"
                >
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-2 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{feature.title}</h3>
                    <p className="text-sm text-gray-400">{feature.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Base URL */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Base URL</h2>
          <div className="p-4 bg-gray-800/50 rounded-xl border border-purple-500/20 font-mono text-green-400">
            https://api.ivertonai.com/v1
          </div>
        </motion.section>

        {/* Authentication */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Authentication</h2>
          <div className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20">
            <p className="text-gray-300 mb-4">
              Include your API key in the Authorization header:
            </p>
            <div className="p-4 bg-gray-900 rounded-lg font-mono text-sm text-gray-300 overflow-x-auto">
              <span className="text-purple-400">Authorization:</span> Bearer YOUR_API_KEY
            </div>
          </div>
        </motion.section>

        {/* Endpoints */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-4">Endpoints</h2>
          <div className="space-y-3">
            {endpoints.map((endpoint, index) => (
              <div
                key={index}
                className="flex items-center space-x-4 p-4 bg-gray-800/50 rounded-xl border border-purple-500/20"
              >
                <span
                  className={`px-2 py-1 rounded text-xs font-mono font-bold ${
                    endpoint.method === 'GET'
                      ? 'bg-green-500/20 text-green-400'
                      : 'bg-blue-500/20 text-blue-400'
                  }`}
                >
                  {endpoint.method}
                </span>
                <code className="font-mono text-purple-300">{endpoint.path}</code>
                <span className="text-gray-400 text-sm">{endpoint.description}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* CTA */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30">
            <Terminal className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-white mb-4">Ready to Build?</h3>
            <p className="text-gray-300 mb-6">
              Get your API keys from the dashboard and start integrating today.
            </p>
            <a
              href="https://dashboard.ivertonai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-block"
            >
              Get API Keys
            </a>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default APIReference;
