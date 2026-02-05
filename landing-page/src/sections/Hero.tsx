import { motion } from 'framer-motion';
import { ArrowRight, Sparkles, Zap, TrendingUp } from 'lucide-react';

/**
 * Hero Section
 * Premium hero section with animated gradient background, compelling copy, and clear CTAs
 */
const Hero = () => {
  // Floating icons animation data
  const floatingIcons = [
    { Icon: Sparkles, delay: 0, duration: 3, className: 'top-20 left-10' },
    { Icon: Zap, delay: 0.5, duration: 4, className: 'top-40 right-20' },
    { Icon: TrendingUp, delay: 1, duration: 3.5, className: 'bottom-40 left-1/4' },
  ];

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Premium Dark Background - No additional orbs needed as they're in App.tsx */}

      {/* Floating icons */}
      {floatingIcons.map(({ Icon, delay, duration, className }, index) => (
        <motion.div
          key={index}
          animate={{
            y: [-20, 20, -20],
            rotate: [0, 10, -10, 0],
          }}
          transition={{
            duration,
            repeat: Infinity,
            ease: 'easeInOut',
            delay,
          }}
          className={`absolute hidden lg:block ${className} text-purple-400/30`}
        >
          <Icon className="w-12 h-12" />
        </motion.div>
      ))}

      {/* Content */}
      <div className="relative z-10 section-container py-20 md:py-32">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center space-x-2 px-4 py-2 bg-purple-600/20 border border-purple-500/30 text-purple-300 rounded-full text-sm font-medium mb-6"
          >
            <Sparkles className="w-4 h-4" />
            <span>Built for Social Media Agencies</span>
          </motion.div>

          {/* Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-hero text-shadow-lg mb-6 text-white"
          >
            Scale Your Agency with{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-fuchsia-400 to-indigo-400">AI-Powered Automation</span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-section-subtitle max-w-3xl mx-auto mb-10 text-gray-300"
          >
            The all-in-one platform for social media agencies. Manage multiple clients,
            automate content creation, schedule posts, track analytics, and deliver
            stunning reports - all from a single dashboard.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6"
          >
            <a
              href="https://dashboard.ivertonai.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center space-x-2 glow-effect text-lg px-8 py-4"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="w-5 h-5" />
            </a>
            <button
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="btn-secondary text-lg px-8 py-4"
            >
              Learn More
            </button>
          </motion.div>

          {/* Social proof / Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto"
          >
            {[
              { value: '500+', label: 'Agencies Trust Us' },
              { value: '10K+', label: 'Clients Managed' },
              { value: '1M+', label: 'Posts Scheduled' },
              { value: '40hrs', label: 'Saved Weekly' },
            ].map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 1 + index * 0.1 }}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400 mb-2">
                  {stat.value}
                </div>
                <div className="text-sm md:text-base text-gray-400">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Dashboard preview mockup */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1 }}
            className="mt-20 relative"
          >
            <div className="relative mx-auto max-w-5xl">
              {/* Premium Glow effect behind */}
              <div className="absolute -inset-4 bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 rounded-3xl blur-2xl opacity-30" />

              {/* Premium Mockup - Interactive Dashboard Preview */}
              <div className="relative bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-purple-500/30 p-2 md:p-4">
                {/* Browser Chrome */}
                <div className="flex items-center space-x-2 mb-3 px-2">
                  <div className="flex space-x-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                  </div>
                  <div className="flex-1 bg-gray-700/50 rounded-lg px-4 py-1.5 text-xs text-gray-400 font-mono">
                    dashboard.ivertonai.com
                  </div>
                </div>

                {/* Dashboard Content */}
                <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl overflow-hidden border border-purple-500/20">
                  <div className="flex">
                    {/* Sidebar */}
                    <div className="hidden md:block w-48 bg-gray-900/80 border-r border-purple-500/20 p-4">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2 p-2 bg-purple-600/20 rounded-lg">
                          <div className="w-4 h-4 bg-purple-500 rounded"></div>
                          <span className="text-xs text-purple-300">Overview</span>
                        </div>
                        {['Workflows', 'Marketing', 'CRM', 'Analytics', 'Content'].map((item, i) => (
                          <div key={i} className="flex items-center space-x-2 p-2 rounded-lg text-gray-500">
                            <div className="w-4 h-4 bg-gray-700 rounded"></div>
                            <span className="text-xs">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Main Content */}
                    <div className="flex-1 p-4 md:p-6">
                      {/* Stats Row */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                        {[
                          { label: 'Active Automations', value: '12', color: 'purple' },
                          { label: 'Success Rate', value: '94.7%', color: 'green' },
                          { label: 'Tasks Today', value: '47', color: 'blue' },
                          { label: 'Time Saved', value: '12.4h', color: 'orange' },
                        ].map((stat, i) => (
                          <div key={i} className="bg-gray-800/60 rounded-lg p-3 border border-gray-700/50">
                            <div className={`text-lg md:text-xl font-bold text-${stat.color}-400`}>{stat.value}</div>
                            <div className="text-xs text-gray-500">{stat.label}</div>
                          </div>
                        ))}
                      </div>

                      {/* Chart Placeholder */}
                      <div className="bg-gray-800/40 rounded-lg p-4 border border-gray-700/50">
                        <div className="flex items-end justify-between h-24 md:h-32">
                          {[40, 65, 45, 80, 55, 90, 70, 85, 60, 95, 75, 88].map((height, i) => (
                            <motion.div
                              key={i}
                              initial={{ height: 0 }}
                              animate={{ height: `${height}%` }}
                              transition={{ duration: 0.5, delay: 1.2 + i * 0.05 }}
                              className="w-full mx-0.5 bg-gradient-to-t from-purple-600 to-purple-400 rounded-t"
                            />
                          ))}
                        </div>
                        <div className="mt-2 text-xs text-gray-500 text-center">Performance Overview</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        animate={{
          y: [0, 10, 0],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2 hidden md:block"
      >
        <div className="w-6 h-10 border-2 border-purple-400/50 rounded-full flex items-start justify-center p-2">
          <motion.div
            animate={{
              y: [0, 12, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="w-1.5 h-1.5 bg-purple-400 rounded-full"
          />
        </div>
      </motion.div>
    </section>
  );
};

export default Hero;
