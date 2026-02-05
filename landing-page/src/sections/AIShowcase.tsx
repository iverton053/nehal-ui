import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect } from 'react';
import {
  Search,
  TrendingUp,
  Link2,
  Code2,
  Share2,
  BarChart3,
  Workflow,
  Sparkles,
} from 'lucide-react';

/**
 * AI Automation Showcase
 * Subtle, elegant showcase of AI capabilities without being overly explicit
 */
const AIShowcase = () => {
  const [activeIndex, setActiveIndex] = useState(0);

  const aiCapabilities = [
    {
      icon: Search,
      title: 'SEO Intelligence',
      subtitle: 'Keyword tracking & SERP analysis',
      color: 'from-blue-500 to-cyan-500',
    },
    {
      icon: TrendingUp,
      title: 'Content Strategy',
      subtitle: 'Gap analysis & topic discovery',
      color: 'from-purple-500 to-pink-500',
    },
    {
      icon: Link2,
      title: 'Link Intelligence',
      subtitle: 'Backlink monitoring & opportunities',
      color: 'from-green-500 to-emerald-500',
    },
    {
      icon: Code2,
      title: 'Tech Stack Analysis',
      subtitle: 'Competitor technology insights',
      color: 'from-orange-500 to-red-500',
    },
    {
      icon: Share2,
      title: 'Social Trends',
      subtitle: 'Hashtag & engagement analytics',
      color: 'from-indigo-500 to-purple-500',
    },
    {
      icon: BarChart3,
      title: 'Market Intelligence',
      subtitle: 'Competitive landscape analysis',
      color: 'from-yellow-500 to-orange-500',
    },
    {
      icon: Workflow,
      title: 'Smart Scheduling',
      subtitle: 'Intelligent content & task scheduling',
      color: 'from-pink-500 to-rose-500',
    },
    {
      icon: Sparkles,
      title: 'Content Generation',
      subtitle: 'AI-powered copy & content creation',
      color: 'from-teal-500 to-cyan-500',
    },
  ];

  // Auto-rotate through capabilities
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % aiCapabilities.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [aiCapabilities.length]);

  return (
    <section className="py-20 md:py-32 bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-900 text-white overflow-hidden relative">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.2, 0.1],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute top-0 left-0 w-96 h-96 bg-purple-500 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.1, 0.15, 0.1],
          }}
          transition={{
            duration: 10,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: 1,
          }}
          className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500 rounded-full blur-3xl"
        />
      </div>

      <div className="section-container relative z-10">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-white/10 backdrop-blur-lg rounded-full mb-6">
            <Sparkles className="w-5 h-5 text-purple-300" />
            <span className="text-sm font-medium text-purple-100">Powered by AI</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Intelligence That{' '}
            <span className="bg-gradient-to-r from-purple-300 to-pink-300 bg-clip-text text-transparent">
              Works Behind the Scenes
            </span>
          </h2>
          <p className="text-xl text-purple-100">
            Our AI engine continuously monitors, analyzes, and optimizes your entire
            marketing ecosystem - so you don't have to.
          </p>
        </motion.div>

        {/* Rotating AI Capabilities Display */}
        <div className="max-w-5xl mx-auto">
          <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 md:p-12 border border-white/20 shadow-2xl">
            {/* Main Active Capability */}
            <div className="text-center mb-12">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeIndex}
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.9 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-6"
                >
                  {(() => {
                    const capability = aiCapabilities[activeIndex];
                    const Icon = capability.icon;
                    return (
                      <>
                        <div className="flex justify-center">
                          <div
                            className={`w-24 h-24 rounded-3xl bg-gradient-to-br ${capability.color} p-6 flex items-center justify-center shadow-2xl`}
                          >
                            <Icon className="w-12 h-12 text-white" />
                          </div>
                        </div>
                        <div>
                          <h3 className="text-3xl md:text-4xl font-bold mb-2">
                            {capability.title}
                          </h3>
                          <p className="text-lg text-purple-200">
                            {capability.subtitle}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Capability Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {aiCapabilities.map((capability, index) => {
                const Icon = capability.icon;
                const isActive = index === activeIndex;
                return (
                  <motion.button
                    key={index}
                    onClick={() => setActiveIndex(index)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`p-4 rounded-xl transition-all duration-300 ${
                      isActive
                        ? 'bg-white/20 border-2 border-white/40'
                        : 'bg-white/5 border border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex flex-col items-center space-y-2 text-center">
                      <div
                        className={`w-12 h-12 rounded-lg bg-gradient-to-br ${capability.color} p-2.5 flex items-center justify-center ${
                          isActive ? 'shadow-lg' : ''
                        }`}
                      >
                        <Icon className="w-full h-full text-white" />
                      </div>
                      <span className="text-xs font-medium text-white/80">
                        {capability.title}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Progress Indicator */}
            <div className="mt-8 flex justify-center space-x-2">
              {aiCapabilities.map((_, index) => (
                <div
                  key={index}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === activeIndex
                      ? 'bg-white w-8'
                      : 'bg-white/30 w-1.5'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Stats Row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6"
          >
            {[
              { value: '8+', label: 'AI Tools' },
              { value: '37+', label: 'Integrations' },
              { value: '24/7', label: 'Continuous Monitoring' },
              { value: '99.9%', label: 'Platform Uptime' },
            ].map((stat, index) => (
              <div
                key={index}
                className="text-center bg-white/10 backdrop-blur-lg rounded-xl p-6 border border-white/20"
              >
                <div className="text-3xl md:text-4xl font-bold mb-2">{stat.value}</div>
                <div className="text-sm text-purple-200">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AIShowcase;
