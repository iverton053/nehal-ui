import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  FileText,
  Video,
  Layout,
  RefreshCw,
  Lightbulb,
  TrendingUp,
  Clock,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import StudioHeader from './StudioHeader';
import GeneratorCard from './GeneratorCard';
import AdCopyWizard from './wizard/generators/AdCopyWizard';
import BlogPostWizard from './wizard/generators/BlogPostWizard';
import ScriptWizard from './wizard/generators/ScriptWizard';
import LandingPageWizard from './wizard/generators/LandingPageWizard';
import RepurposerWizard from './wizard/generators/RepurposerWizard';
import { useGeneratorStats } from './hooks/useGeneratorStats';

interface AIContentStudioProps {
  onBack: () => void;
}

type GeneratorType = 'ad-copy' | 'blog-post' | 'script' | 'landing-page' | 'repurposer' | null;

const generators = [
  {
    id: 'ad-copy' as const,
    title: 'Ad Copy Generator',
    description: 'Create high-converting ad copy for Google, Facebook, Instagram & LinkedIn',
    icon: Target,
    iconColor: 'from-blue-500 to-cyan-500',
    isPopular: true,
  },
  {
    id: 'blog-post' as const,
    title: 'Blog Post Generator',
    description: 'SEO-optimized blog posts with exact word count control',
    icon: FileText,
    iconColor: 'from-green-500 to-emerald-500',
    isPopular: false,
  },
  {
    id: 'script' as const,
    title: 'Video Script Generator',
    description: 'Platform-optimized scripts for TikTok, YouTube, Reels & more',
    icon: Video,
    iconColor: 'from-purple-500 to-pink-500',
    isPopular: true,
  },
  {
    id: 'landing-page' as const,
    title: 'Landing Page Copy',
    description: 'High-converting landing page copy with CRO principles',
    icon: Layout,
    iconColor: 'from-orange-500 to-amber-500',
    isPopular: false,
  },
  {
    id: 'repurposer' as const,
    title: 'Content Repurposer',
    description: 'Transform blog posts into social content for 6+ platforms',
    icon: RefreshCw,
    iconColor: 'from-violet-500 to-purple-500',
    isPopular: false,
  },
];

const AIContentStudio: React.FC<AIContentStudioProps> = ({ onBack }) => {
  const [activeGenerator, setActiveGenerator] = useState<GeneratorType>(null);
  const { stats, totalGenerations, credits, recentGenerations } = useGeneratorStats();

  // Smart recommendations based on activity
  const recommendations = useMemo(() => {
    const recs = [];

    // Check for gaps in content types
    const adCopyCount = stats['ad-copy'] || 0;
    const blogCount = stats['blog-post'] || 0;
    const scriptCount = stats['script'] || 0;

    if (adCopyCount === 0) {
      recs.push({
        icon: Target,
        title: 'Get Started with Ad Copy',
        description: 'Create your first high-converting ad copy',
        action: 'ad-copy' as GeneratorType,
        color: 'from-blue-500 to-cyan-500',
      });
    }

    if (blogCount > 0 && stats['repurposer'] === 0) {
      recs.push({
        icon: RefreshCw,
        title: 'Repurpose Your Blog Content',
        description: 'Transform your blog posts into social media content',
        action: 'repurposer' as GeneratorType,
        color: 'from-violet-500 to-purple-500',
      });
    }

    if (scriptCount === 0 && totalGenerations > 5) {
      recs.push({
        icon: Video,
        title: 'Try Video Scripts',
        description: 'Create engaging video content for social platforms',
        action: 'script' as GeneratorType,
        color: 'from-purple-500 to-pink-500',
      });
    }

    // Default recommendation
    if (recs.length === 0) {
      recs.push({
        icon: Lightbulb,
        title: 'Create More Content',
        description: 'Keep your content fresh with AI-powered generation',
        action: 'ad-copy' as GeneratorType,
        color: 'from-amber-500 to-orange-500',
      });
    }

    return recs.slice(0, 2);
  }, [stats, totalGenerations]);

  // Render active generator wizard
  if (activeGenerator) {
    const wizardProps = {
      onBack: () => setActiveGenerator(null),
      onComplete: () => setActiveGenerator(null),
    };

    switch (activeGenerator) {
      case 'ad-copy':
        return <AdCopyWizard {...wizardProps} />;
      case 'blog-post':
        return <BlogPostWizard {...wizardProps} />;
      case 'script':
        return <ScriptWizard {...wizardProps} />;
      case 'landing-page':
        return <LandingPageWizard {...wizardProps} />;
      case 'repurposer':
        return <RepurposerWizard {...wizardProps} />;
      default:
        return null;
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen p-6 lg:p-8"
    >
      {/* Header */}
      <StudioHeader
        onBack={onBack}
        credits={credits}
        totalGenerations={totalGenerations}
      />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Generator Cards */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section Title */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white">AI Generators</h2>
              <p className="text-sm text-gray-400">Select a generator to create content</p>
            </div>
          </div>

          {/* Generator Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {generators.map((generator, index) => (
              <motion.div
                key={generator.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <GeneratorCard
                  id={generator.id}
                  title={generator.title}
                  description={generator.description}
                  icon={generator.icon}
                  iconColor={generator.iconColor}
                  usageCount={stats[generator.id] || 0}
                  onClick={() => setActiveGenerator(generator.id)}
                  isPopular={generator.isPopular}
                />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right: Sidebar */}
        <div className="space-y-6">
          {/* Smart Recommendations */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Lightbulb className="w-5 h-5 text-amber-400" />
              <h3 className="font-semibold text-white">Smart Recommendations</h3>
            </div>

            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveGenerator(rec.action)}
                  className="w-full p-3 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl transition-all group text-left"
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${rec.color} flex items-center justify-center flex-shrink-0`}>
                      <rec.icon className="w-5 h-5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-white group-hover:text-purple-300 transition-colors">
                        {rec.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {rec.description}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-purple-400 transition-colors flex-shrink-0 mt-1" />
                  </div>
                </motion.button>
              ))}
            </div>
          </motion.div>

          {/* Recent Generations */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-purple-400" />
              <h3 className="font-semibold text-white">Recent Generations</h3>
            </div>

            {recentGenerations.length > 0 ? (
              <div className="space-y-3">
                {recentGenerations.slice(0, 5).map((gen, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${
                      generators.find(g => g.id === gen.type)?.iconColor || 'from-gray-500 to-gray-600'
                    } flex items-center justify-center`}>
                      {React.createElement(
                        generators.find(g => g.id === gen.type)?.icon || Sparkles,
                        { className: 'w-4 h-4 text-white' }
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">{gen.title}</p>
                      <p className="text-xs text-gray-500">{gen.timeAgo}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-6 h-6 text-gray-500" />
                </div>
                <p className="text-sm text-gray-500">No generations yet</p>
                <p className="text-xs text-gray-600 mt-1">Start creating content above</p>
              </div>
            )}
          </motion.div>

          {/* Performance Teaser */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              <h3 className="font-semibold text-white">AI Advantage</h3>
            </div>
            <p className="text-sm text-gray-400 mb-3">
              Our AI analyzes brand guidelines, platform best practices, and top-performing content patterns.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-white">35+</p>
                <p className="text-xs text-gray-500">Min saved per content</p>
              </div>
              <div className="bg-white/5 rounded-lg p-3 text-center">
                <p className="text-xl font-bold text-white">94%</p>
                <p className="text-xs text-gray-500">Brand compliance</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
};

export default AIContentStudio;
