import { motion } from 'framer-motion';
import { ArrowLeft, LifeBuoy, MessageCircle, Mail, Phone, Clock, HelpCircle, FileText, Video } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Support Center Page
 */
const SupportCenter = () => {
  const supportOptions = [
    {
      icon: MessageCircle,
      title: 'Live Chat',
      description: 'Chat with our support team in real-time',
      availability: 'Available 24/7',
      action: 'Start Chat',
    },
    {
      icon: Mail,
      title: 'Email Support',
      description: 'Send us a detailed message',
      availability: 'Response within 24 hours',
      action: 'Send Email',
      href: 'mailto:support@ivertonai.com',
    },
    {
      icon: Phone,
      title: 'Phone Support',
      description: 'Talk to a support specialist',
      availability: 'Mon-Fri, 9AM-6PM IST',
      action: 'Call Us',
    },
  ];

  const resources = [
    {
      icon: FileText,
      title: 'Documentation',
      description: 'Detailed guides and tutorials',
      link: '/documentation',
    },
    {
      icon: Video,
      title: 'Video Tutorials',
      description: 'Step-by-step video guides',
      link: '#',
    },
    {
      icon: HelpCircle,
      title: 'FAQs',
      description: 'Common questions answered',
      link: '/#faq',
    },
  ];

  const commonIssues = [
    'How do I connect a social media account?',
    'How do I invite team members?',
    'How do I schedule posts?',
    'How do I generate reports?',
    'How do I set up client portals?',
    'How do I use the AI content generator?',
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
            <LifeBuoy className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">Support Center</h1>
          </div>
          <p className="text-gray-400 mt-2">We're here to help you succeed</p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Support Options */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Get Help</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {supportOptions.map((option, index) => {
              const Icon = option.icon;
              return (
                <div
                  key={index}
                  className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20 text-center"
                >
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-3 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{option.title}</h3>
                  <p className="text-gray-400 text-sm mb-2">{option.description}</p>
                  <div className="flex items-center justify-center text-xs text-purple-400 mb-4">
                    <Clock className="w-3 h-3 mr-1" />
                    <span>{option.availability}</span>
                  </div>
                  <a
                    href={option.href || '#'}
                    className="btn-secondary inline-block text-sm"
                  >
                    {option.action}
                  </a>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Quick Resources */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Quick Resources</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {resources.map((resource, index) => {
              const Icon = resource.icon;
              return (
                <Link
                  key={index}
                  to={resource.link}
                  className="flex items-center space-x-4 p-4 bg-gray-800/50 rounded-xl border border-purple-500/20 hover:border-purple-500/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-2 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{resource.title}</h3>
                    <p className="text-sm text-gray-400">{resource.description}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </motion.section>

        {/* Common Issues */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-12"
        >
          <h2 className="text-2xl font-bold text-white mb-6">Common Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {commonIssues.map((issue, index) => (
              <a
                key={index}
                href="#"
                className="flex items-center space-x-3 p-4 bg-gray-800/50 rounded-xl border border-purple-500/20 hover:border-purple-500/40 transition-colors text-gray-300 hover:text-white"
              >
                <HelpCircle className="w-5 h-5 text-purple-400 flex-shrink-0" />
                <span>{issue}</span>
              </a>
            ))}
          </div>
        </motion.section>

        {/* Emergency Support */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30">
            <h3 className="text-2xl font-bold text-white mb-4">Need Urgent Help?</h3>
            <p className="text-gray-300 mb-6">
              For critical issues affecting your business, our priority support team is available 24/7.
            </p>
            <a
              href="mailto:urgent@ivertonai.com"
              className="btn-primary inline-block"
            >
              Contact Priority Support
            </a>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default SupportCenter;
