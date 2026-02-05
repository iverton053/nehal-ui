import { motion } from 'framer-motion';
import {
  Shield,
  Lock,
  Eye,
  Server,
  Key,
  Clock,
  FileCheck,
  Users2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

/**
 * Trust & Security Section
 * Showcases security features and compliance badges
 */
const TrustSecurity = () => {
  const securityFeatures = [
    {
      icon: Lock,
      title: 'End-to-End Encryption',
      description: 'All data is encrypted at rest and in transit using industry-standard AES-256 encryption.',
    },
    {
      icon: Shield,
      title: 'CSRF Protection',
      description: 'Built-in protection against Cross-Site Request Forgery attacks for all user actions.',
    },
    {
      icon: Eye,
      title: 'Audit Logging',
      description: 'Comprehensive activity logs for complete visibility into platform usage and changes.',
    },
    {
      icon: Key,
      title: 'Role-Based Access',
      description: 'Granular permissions control with customizable roles for team members and clients.',
    },
    {
      icon: Clock,
      title: 'Session Management',
      description: 'Automatic session timeouts and secure cookie handling to protect user accounts.',
    },
    {
      icon: AlertTriangle,
      title: 'Security Monitoring',
      description: '24/7 platform monitoring with real-time alerts for suspicious activities.',
    },
  ];

  const complianceBadges = [
    { name: 'SOC 2 Ready', description: 'Working towards compliance' },
    { name: 'GDPR Compliant', description: 'EU data protection' },
    { name: 'SSL/TLS', description: 'Secure connections' },
    { name: '99.9% Uptime', description: 'Reliable service' },
  ];

  const trustedStats = [
    { value: '256-bit', label: 'AES Encryption' },
    { value: '2FA', label: 'Authentication' },
    { value: '24/7', label: 'Monitoring' },
    { value: 'ISO 27001', label: 'Standards' },
  ];

  return (
    <section id="security" className="py-20 md:py-32 bg-gradient-to-br from-gray-900 via-indigo-900/30 to-gray-900 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl"></div>
      </div>

      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-green-600/20 border border-green-500/30 text-green-300 rounded-full text-sm font-medium mb-6">
            <Shield className="w-4 h-4" />
            <span>Enterprise-Grade Security</span>
          </div>
          <h2 className="text-section-title mb-6 text-white">
            Your Data is{' '}
            <span className="gradient-text">Safe with Us</span>
          </h2>
          <p className="text-section-subtitle text-gray-300">
            We take security seriously. Our platform is built with multiple layers of protection
            to keep your business data secure and compliant.
          </p>
        </motion.div>

        {/* Compliance Badges */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="flex flex-wrap justify-center gap-4 mb-16"
        >
          {complianceBadges.map((badge, index) => (
            <div
              key={index}
              className="flex items-center space-x-3 px-6 py-3 bg-gray-800/60 backdrop-blur-lg rounded-full border border-gray-700/50"
            >
              <CheckCircle2 className="w-5 h-5 text-green-400" />
              <div>
                <span className="text-white font-semibold">{badge.name}</span>
                <span className="text-gray-400 text-sm ml-2">- {badge.description}</span>
              </div>
            </div>
          ))}
        </motion.div>

        {/* Security Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {securityFeatures.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card-premium group"
              >
                <div className="flex items-start space-x-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 p-3 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-white mb-2">
                      {feature.title}
                    </h4>
                    <p className="text-sm text-gray-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Trust Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-gradient-to-br from-gray-800/60 to-gray-900/60 backdrop-blur-lg rounded-3xl p-8 md:p-12 border border-gray-700/50"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {trustedStats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: index * 0.1 }}
              >
                <div className="text-3xl md:text-4xl font-bold gradient-text mb-2">
                  {stat.value}
                </div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </motion.div>
            ))}
          </div>

          {/* Additional Info */}
          <div className="mt-8 pt-8 border-t border-gray-700/50 text-center">
            <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
              <div className="flex items-center space-x-2">
                <Server className="w-4 h-4 text-purple-400" />
                <span>Secure cloud infrastructure</span>
              </div>
              <div className="flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-purple-400" />
                <span>Regular security audits</span>
              </div>
              <div className="flex items-center space-x-2">
                <Users2 className="w-4 h-4 text-purple-400" />
                <span>Dedicated security team</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default TrustSecurity;
