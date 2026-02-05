import React from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Info, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface CostEstimation {
  baseTokens: number;
  multipliers: {
    label: string;
    value: number;
    description: string;
  }[];
  totalTokens: number;
  estimatedCost: number;
  complexity: 'low' | 'medium' | 'high';
}

interface CostEstimatorProps {
  estimation: CostEstimation;
  showBreakdown?: boolean;
}

const CostEstimator: React.FC<CostEstimatorProps> = ({ estimation, showBreakdown = false }) => {
  const [isExpanded, setIsExpanded] = React.useState(showBreakdown);

  // Cost per 1K tokens (approximate GPT-4 pricing)
  const COST_PER_1K_TOKENS = 2.50; // ₹2.50 per 1K tokens (input)
  const OUTPUT_MULTIPLIER = 2; // Output tokens typically cost 2x input

  const formatCost = (cost: number): string => {
    if (cost < 1) return '<₹1';
    return `₹${cost.toFixed(2)}`;
  };

  const getComplexityColor = (complexity: string) => {
    const colors = {
      low: { bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400', icon: TrendingDown },
      medium: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', icon: Minus },
      high: { bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400', icon: TrendingUp }
    };
    return colors[complexity as keyof typeof colors] || colors.medium;
  };

  const complexityColors = getComplexityColor(estimation.complexity);
  const ComplexityIcon = complexityColors.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-lg border ${complexityColors.bg} ${complexityColors.border} p-4`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <DollarSign className={`w-5 h-5 ${complexityColors.text}`} />
          <h3 className="text-sm font-semibold text-white">Estimated Cost</h3>
        </div>
        <div className="flex items-center gap-3">
          {/* Complexity Badge */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full ${complexityColors.bg} ${complexityColors.border} border`}>
            <ComplexityIcon className={`w-3.5 h-3.5 ${complexityColors.text}`} />
            <span className={`text-xs font-medium ${complexityColors.text} capitalize`}>
              {estimation.complexity}
            </span>
          </div>
          {/* Cost */}
          <span className={`text-lg font-bold ${complexityColors.text}`}>
            {formatCost(estimation.estimatedCost)}
          </span>
        </div>
      </div>

      {/* Token Info */}
      <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
        <span>Estimated tokens: ~{estimation.totalTokens.toLocaleString()}</span>
        {!isExpanded && (
          <button
            onClick={() => setIsExpanded(true)}
            className="text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1"
          >
            <Info className="w-3 h-3" />
            View breakdown
          </button>
        )}
      </div>

      {/* Breakdown */}
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 pt-3 border-t border-white/10 space-y-2"
        >
          {/* Base Tokens */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Base tokens</span>
            <span className="text-gray-300 font-mono">{estimation.baseTokens.toLocaleString()}</span>
          </div>

          {/* Multipliers */}
          {estimation.multipliers.map((multiplier, index) => (
            <div key={index} className="flex items-start justify-between text-sm">
              <div className="flex-1">
                <div className="text-gray-400">{multiplier.label}</div>
                <div className="text-xs text-gray-500 mt-0.5">{multiplier.description}</div>
              </div>
              <span className={`text-gray-300 font-mono ml-2 ${multiplier.value > 1 ? 'text-yellow-400' : ''}`}>
                ×{multiplier.value.toFixed(1)}
              </span>
            </div>
          ))}

          {/* Divider */}
          <div className="border-t border-white/10 pt-2">
            <div className="flex items-center justify-between text-sm font-semibold">
              <span className="text-gray-300">Total tokens</span>
              <span className="text-white font-mono">{estimation.totalTokens.toLocaleString()}</span>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="mt-3 p-2.5 bg-white/5 rounded space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Input cost</span>
              <span className="text-gray-300 font-mono">
                {formatCost((estimation.totalTokens / 1000) * COST_PER_1K_TOKENS)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Output cost (est. 2x)</span>
              <span className="text-gray-300 font-mono">
                {formatCost((estimation.totalTokens / 1000) * COST_PER_1K_TOKENS * OUTPUT_MULTIPLIER)}
              </span>
            </div>
            <div className="border-t border-white/10 pt-1.5 flex items-center justify-between text-sm font-semibold">
              <span className="text-gray-300">Total</span>
              <span className={`font-mono ${complexityColors.text}`}>
                {formatCost(estimation.estimatedCost)}
              </span>
            </div>
          </div>

          {/* Tips */}
          <div className="mt-3 p-3 bg-blue-500/10 border border-blue-500/20 rounded">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-blue-300 space-y-1">
                <p className="font-medium">Cost saving tips:</p>
                <ul className="list-disc list-inside text-blue-400/80 space-y-0.5">
                  <li>Reduce number of platforms/formats for lower costs</li>
                  <li>Disable A/B testing if not needed</li>
                  <li>Use shorter content lengths when possible</li>
                </ul>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsExpanded(false)}
            className="w-full text-xs text-gray-500 hover:text-gray-400 transition-colors mt-2"
          >
            Hide breakdown
          </button>
        </motion.div>
      )}

      {/* Note */}
      <div className="mt-3 text-xs text-gray-500 italic">
        * Actual cost may vary based on AI model response length
      </div>
    </motion.div>
  );
};

// Helper function to calculate cost estimation
export const calculateCostEstimation = (params: {
  baseTokens: number;
  platforms?: number;
  abTesting?: boolean;
  wordCount?: number;
  formats?: number;
  scriptLength?: string;
  pageLength?: string;
}): CostEstimation => {
  const {
    baseTokens,
    platforms = 1,
    abTesting = false,
    wordCount,
    formats,
    scriptLength,
    pageLength
  } = params;

  const multipliers: CostEstimation['multipliers'] = [];

  // Platform/Format multiplier
  if (platforms && platforms > 1) {
    multipliers.push({
      label: `${platforms} platforms`,
      value: platforms,
      description: 'Generating for multiple platforms'
    });
  }

  if (formats && formats > 1) {
    multipliers.push({
      label: `${formats} formats`,
      value: formats,
      description: 'Repurposing to multiple formats'
    });
  }

  // A/B Testing multiplier
  if (abTesting) {
    multipliers.push({
      label: 'A/B testing',
      value: 2,
      description: 'Creating test variants'
    });
  }

  // Word count multiplier
  if (wordCount) {
    const wordCountMultiplier = Math.max(1, wordCount / 500); // Scale based on 500 words baseline
    multipliers.push({
      label: `${wordCount} words`,
      value: wordCountMultiplier,
      description: 'Content length adjustment'
    });
  }

  // Script length multiplier
  if (scriptLength) {
    const lengthMultipliers: Record<string, number> = {
      '15-30 seconds': 0.8,
      '30-60 seconds': 1,
      '1-2 minutes': 1.5,
      '2-5 minutes': 2.5,
      '5-10 minutes': 4,
      '10+ minutes': 6
    };
    const multiplier = lengthMultipliers[scriptLength] || 1;
    if (multiplier !== 1) {
      multipliers.push({
        label: scriptLength,
        value: multiplier,
        description: 'Script length adjustment'
      });
    }
  }

  // Page length multiplier
  if (pageLength) {
    const lengthMultipliers: Record<string, number> = {
      'short': 0.8,
      'medium': 1,
      'long': 1.8
    };
    const multiplier = lengthMultipliers[pageLength] || 1;
    if (multiplier !== 1) {
      multipliers.push({
        label: `${pageLength} page`,
        value: multiplier,
        description: 'Page length adjustment'
      });
    }
  }

  // Calculate total multiplier
  const totalMultiplier = multipliers.reduce((acc, m) => acc * m.value, 1);
  const totalTokens = Math.round(baseTokens * totalMultiplier);

  // Cost calculation (input + output with 2x multiplier)
  const COST_PER_1K_TOKENS = 0.03;
  const OUTPUT_MULTIPLIER = 2;
  const estimatedCost = (totalTokens / 1000) * COST_PER_1K_TOKENS * (1 + OUTPUT_MULTIPLIER);

  // Determine complexity
  let complexity: 'low' | 'medium' | 'high' = 'low';
  if (totalTokens > 2000 || estimatedCost > 0.15) {
    complexity = 'high';
  } else if (totalTokens > 1000 || estimatedCost > 0.08) {
    complexity = 'medium';
  }

  return {
    baseTokens,
    multipliers,
    totalTokens,
    estimatedCost,
    complexity
  };
};

export default CostEstimator;
