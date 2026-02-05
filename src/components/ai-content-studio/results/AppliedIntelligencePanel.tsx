import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Building2,
  Users,
  Target,
  Ban,
  Globe,
  Clock,
  CheckCircle,
  Zap,
} from 'lucide-react';

interface AppliedContext {
  clientName?: string;
  brandVoice?: string;
  industry?: string;
  targetAudience?: string;
  targetKeywords?: string[];
  phrasesAvoided?: number;
  platforms?: string[];
  optimizations?: string[];
}

interface AppliedIntelligencePanelProps {
  context: AppliedContext;
  timeSaved?: number; // in minutes
  generatorType: string;
}

const AppliedIntelligencePanel: React.FC<AppliedIntelligencePanelProps> = ({
  context,
  timeSaved = 35,
  generatorType: _generatorType, // eslint-disable-line
}) => {
  const appliedItems = [
    context.brandVoice && {
      icon: Sparkles,
      label: 'Brand Voice',
      value: context.brandVoice,
      color: 'purple',
    },
    context.industry && {
      icon: Building2,
      label: 'Industry Context',
      value: context.industry,
      color: 'blue',
    },
    context.targetAudience && {
      icon: Users,
      label: 'Target Audience',
      value: context.targetAudience,
      color: 'green',
    },
    context.targetKeywords && context.targetKeywords.length > 0 && {
      icon: Target,
      label: 'Keywords Targeted',
      value: `${context.targetKeywords.length} keywords`,
      color: 'amber',
    },
    context.phrasesAvoided && context.phrasesAvoided > 0 && {
      icon: Ban,
      label: 'Phrases Avoided',
      value: `${context.phrasesAvoided} restricted phrases`,
      color: 'red',
    },
    context.platforms && context.platforms.length > 0 && {
      icon: Globe,
      label: 'Platforms Optimized',
      value: context.platforms.join(', '),
      color: 'cyan',
    },
  ].filter(Boolean) as Array<{
    icon: React.FC<{ className?: string }>;
    label: string;
    value: string;
    color: string;
  }>;

  const optimizations = context.optimizations || [
    'Character limits optimized per platform',
    'Emotional triggers calibrated',
    'CTA strength maximized',
    'Readability level adjusted',
  ];

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, { bg: string; text: string; border: string }> = {
      purple: { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' },
      blue: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
      green: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
      amber: { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/30' },
      red: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
      cyan: { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' },
    };
    return colorMap[color] || colorMap.purple;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-2xl p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Applied Intelligence</h3>
            <p className="text-sm text-gray-400">
              {context.clientName ? `Customized for ${context.clientName}` : 'AI optimizations applied'}
            </p>
          </div>
        </div>

        {/* Time Saved */}
        <div className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/20 rounded-xl">
          <Clock className="w-5 h-5 text-green-400" />
          <div className="text-right">
            <p className="text-xs text-gray-400">Time Saved</p>
            <p className="text-lg font-bold text-green-400">{timeSaved}+ min</p>
          </div>
        </div>
      </div>

      {/* Applied Context Items */}
      {appliedItems.length > 0 && (
        <div className="space-y-3 mb-6">
          {appliedItems.map((item, index) => {
            const colors = getColorClasses(item.color);
            const Icon = item.icon;

            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
                className={`flex items-center gap-3 p-3 ${colors.bg} border ${colors.border} rounded-xl`}
              >
                <div className={`w-8 h-8 rounded-lg ${colors.bg} flex items-center justify-center`}>
                  <Icon className={`w-4 h-4 ${colors.text}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="text-sm font-medium text-white truncate">{item.value}</p>
                </div>
                <CheckCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
              </motion.div>
            );
          })}
        </div>
      )}

      {/* AI Optimizations */}
      <div>
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
          AI Optimizations Applied
        </p>
        <div className="grid grid-cols-2 gap-2">
          {optimizations.map((opt, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 + index * 0.05 }}
              className="flex items-center gap-2 p-2 bg-white/5 rounded-lg"
            >
              <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
              <span className="text-xs text-gray-400">{opt}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Bottom Message */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 p-3 bg-white/5 rounded-xl flex items-center gap-3"
      >
        <Sparkles className="w-5 h-5 text-purple-400 flex-shrink-0" />
        <p className="text-xs text-gray-400">
          This content was optimized using advanced AI analysis of brand guidelines, platform requirements, and industry best practices.
        </p>
      </motion.div>
    </motion.div>
  );
};

export default AppliedIntelligencePanel;
