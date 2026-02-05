import { motion } from 'framer-motion';
import {
  Bot,
  LayoutDashboard,
  Workflow,
  TrendingUp,
  Shield,
  Zap,
} from 'lucide-react';

/**
 * Features Section
 * Showcases the core features of Iverton's AI automation platform
 */
const Features = () => {
  const features = [
    {
      icon: Bot,
      title: 'AI-Powered Automation',
      description:
        'Leverage cutting-edge AI to automate repetitive tasks, streamline workflows, and boost productivity across your entire organization.',
      gradient: 'from-blue-500 to-cyan-500',
    },
    {
      icon: LayoutDashboard,
      title: 'Intelligent Dashboards',
      description:
        'Get real-time insights with beautifully designed, customizable dashboards that transform complex data into actionable intelligence.',
      gradient: 'from-purple-500 to-pink-500',
    },
    {
      icon: Workflow,
      title: 'Seamless Integrations',
      description:
        'Connect with your existing tools and platforms. Iverton integrates seamlessly with 100+ popular business applications and services.',
      gradient: 'from-green-500 to-emerald-500',
    },
    {
      icon: TrendingUp,
      title: 'Advanced Analytics',
      description:
        'Make data-driven decisions with sophisticated analytics, predictive insights, and comprehensive reporting tools built for modern businesses.',
      gradient: 'from-orange-500 to-red-500',
    },
    {
      icon: Shield,
      title: 'Enterprise Security',
      description:
        'Rest easy with bank-level encryption, SOC 2 compliance, and advanced security features that protect your sensitive business data 24/7.',
      gradient: 'from-indigo-500 to-blue-500',
    },
    {
      icon: Zap,
      title: 'Lightning Fast',
      description:
        'Experience blazing-fast performance with our optimized infrastructure. Process thousands of tasks per second with 99.9% uptime guarantee.',
      gradient: 'from-yellow-500 to-orange-500',
    },
  ];

  // Animation variants for staggered children
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  return (
    <section id="features" className="py-20 md:py-32 bg-white">
      <div className="section-container">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-section-title mb-6">
            Powerful Features for{' '}
            <span className="gradient-text">Modern Businesses</span>
          </h2>
          <p className="text-section-subtitle">
            Everything you need to automate, optimize, and scale your business operations
            with the power of artificial intelligence.
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-100px' }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{
                  y: -10,
                  transition: { duration: 0.3 },
                }}
                className="card-premium group cursor-pointer"
              >
                {/* Icon with gradient background */}
                <div className="mb-6 relative">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.gradient} p-4 flex items-center justify-center shadow-lg group-hover:shadow-2xl transition-shadow duration-300`}
                  >
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  {/* Glow effect */}
                  <div
                    className={`absolute inset-0 w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-300`}
                  />
                </div>

                {/* Content */}
                <h3 className="text-2xl font-bold text-gray-900 mb-4 group-hover:text-primary-600 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>

                {/* Hover indicator */}
                <div className="mt-6 flex items-center text-primary-600 font-medium opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <span>Learn more</span>
                  <motion.span
                    className="ml-2"
                    animate={{ x: [0, 5, 0] }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  >
                    →
                  </motion.span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-center mt-16"
        >
          <p className="text-gray-600 mb-6">
            Ready to transform your business with AI?
          </p>
          <a
            href="https://dashboard.ivertonai.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary inline-block"
          >
            Get Started Today
          </a>
        </motion.div>
      </div>
    </section>
  );
};

export default Features;
