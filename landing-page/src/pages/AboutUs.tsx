import { motion } from 'framer-motion';
import { ArrowLeft, Users, Target, Zap, Heart, Globe, Award } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * About Us Page
 */
const AboutUs = () => {
  const values = [
    {
      icon: Target,
      title: 'Agency-First',
      description: 'Everything we build is designed specifically for social media agencies and their unique needs.',
    },
    {
      icon: Zap,
      title: 'Automation',
      description: 'We believe in eliminating repetitive tasks so you can focus on creative work that matters.',
    },
    {
      icon: Heart,
      title: 'Client Success',
      description: 'Your success is our success. We measure ourselves by the growth of your agency.',
    },
    {
      icon: Globe,
      title: 'Innovation',
      description: 'We continuously push boundaries with AI and automation to give you a competitive edge.',
    },
  ];

  const stats = [
    { value: '500+', label: 'Agencies' },
    { value: '10K+', label: 'Clients Managed' },
    { value: '1M+', label: 'Posts Scheduled' },
    { value: '40hrs', label: 'Saved Weekly' },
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
            <Users className="w-8 h-8 text-purple-400" />
            <h1 className="text-3xl font-bold text-white">About Us</h1>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Mission */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-6">Our Mission</h2>
          <p className="text-xl text-gray-300 leading-relaxed mb-6">
            We're on a mission to empower social media agencies with the tools they need to
            scale their business, delight their clients, and reclaim their time.
          </p>
          <p className="text-gray-400 leading-relaxed">
            Iverton AI was born from a simple observation: social media agencies spend too much
            time on repetitive tasks and not enough time on creative strategy. We built the
            all-in-one platform that handles the busy work—content scheduling, client reporting,
            approval workflows, and more—so you can focus on what you do best: growing your
            clients' brands.
          </p>
        </motion.section>

        {/* Stats */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-16"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <div
                key={index}
                className="text-center p-6 bg-gray-800/50 rounded-xl border border-purple-500/20"
              >
                <div className="text-3xl font-bold gradient-text mb-2">{stat.value}</div>
                <div className="text-sm text-gray-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Values */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-8">Our Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {values.map((value, index) => {
              const Icon = value.icon;
              return (
                <div
                  key={index}
                  className="p-6 bg-gray-800/50 rounded-xl border border-purple-500/20"
                >
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 p-3 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-2">{value.title}</h3>
                  <p className="text-gray-400">{value.description}</p>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Story */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-bold text-white mb-6">Our Story</h2>
          <div className="space-y-4 text-gray-300">
            <p>
              Iverton AI started in 2024 when our founders, who had run their own social media
              agencies, realized they were spending more time on admin work than creative work.
              Spreadsheets for client data, email threads for approvals, manual reports that
              took hours—it was chaos.
            </p>
            <p>
              They set out to build the tool they wished they had: a single platform that
              brings together everything an agency needs. Content creation with AI, scheduling
              across all platforms, beautiful client portals, automated reporting, and more.
            </p>
            <p>
              Today, Iverton AI serves hundreds of agencies worldwide, helping them manage
              thousands of clients while saving 40+ hours every week. We're just getting started.
            </p>
          </div>
        </motion.section>

        {/* CTA */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="text-center"
        >
          <div className="p-8 bg-gradient-to-br from-purple-600/20 to-indigo-600/20 rounded-2xl border border-purple-500/30">
            <Award className="w-12 h-12 text-purple-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-white mb-4">Join Our Journey</h3>
            <p className="text-gray-300 mb-6">
              Ready to transform your agency? Get started today.
            </p>
            <a
              href="https://dashboard.ivertonai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-block"
            >
              Get Started
            </a>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

export default AboutUs;
