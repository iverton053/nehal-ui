import React from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  CheckCircle,
  Shield,
  Target,
  Eye,
  TrendingUp,
  Sparkles,
} from 'lucide-react';

interface QualityScore {
  label: string;
  score: number;
  icon: React.FC<{ className?: string }>;
  color: string;
  description?: string;
}

interface QualityAnalysisPanelProps {
  scores: {
    brandCompliance: number;
    platformFit: number;
    readability: number;
    engagementPrediction: number;
  };
  showDetails?: boolean;
}

const QualityAnalysisPanel: React.FC<QualityAnalysisPanelProps> = ({
  scores,
  showDetails = true,
}) => {
  const qualityScores: QualityScore[] = [
    {
      label: 'Brand Compliance',
      score: scores.brandCompliance,
      icon: Shield,
      color: scores.brandCompliance >= 90 ? 'green' : scores.brandCompliance >= 70 ? 'amber' : 'red',
      description: 'Adherence to brand guidelines',
    },
    {
      label: 'Platform Fit',
      score: scores.platformFit,
      icon: Target,
      color: scores.platformFit >= 90 ? 'green' : scores.platformFit >= 70 ? 'amber' : 'red',
      description: 'Optimized for platform requirements',
    },
    {
      label: 'Readability',
      score: scores.readability,
      icon: Eye,
      color: scores.readability >= 90 ? 'green' : scores.readability >= 70 ? 'amber' : 'red',
      description: 'Clear and easy to understand',
    },
    {
      label: 'Engagement Prediction',
      score: scores.engagementPrediction,
      icon: TrendingUp,
      color: scores.engagementPrediction >= 80 ? 'green' : scores.engagementPrediction >= 60 ? 'amber' : 'red',
      description: 'Estimated audience engagement',
    },
  ];

  const overallScore = Math.round(
    (scores.brandCompliance + scores.platformFit + scores.readability + scores.engagementPrediction) / 4
  );

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'green':
        return {
          bg: 'bg-green-500',
          text: 'text-green-400',
          lightBg: 'bg-green-500/20',
          border: 'border-green-500/30',
        };
      case 'amber':
        return {
          bg: 'bg-amber-500',
          text: 'text-amber-400',
          lightBg: 'bg-amber-500/20',
          border: 'border-amber-500/30',
        };
      case 'red':
        return {
          bg: 'bg-red-500',
          text: 'text-red-400',
          lightBg: 'bg-red-500/20',
          border: 'border-red-500/30',
        };
      default:
        return {
          bg: 'bg-purple-500',
          text: 'text-purple-400',
          lightBg: 'bg-purple-500/20',
          border: 'border-purple-500/30',
        };
    }
  };

  const getOverallGrade = (score: number) => {
    if (score >= 95) return { grade: 'A+', color: 'green' };
    if (score >= 90) return { grade: 'A', color: 'green' };
    if (score >= 85) return { grade: 'A-', color: 'green' };
    if (score >= 80) return { grade: 'B+', color: 'green' };
    if (score >= 75) return { grade: 'B', color: 'amber' };
    if (score >= 70) return { grade: 'B-', color: 'amber' };
    if (score >= 65) return { grade: 'C+', color: 'amber' };
    if (score >= 60) return { grade: 'C', color: 'amber' };
    return { grade: 'D', color: 'red' };
  };

  const { grade, color: gradeColor } = getOverallGrade(overallScore);
  const gradeColors = getColorClasses(gradeColor);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Quality Analysis</h3>
            <p className="text-sm text-gray-400">AI-powered content evaluation</p>
          </div>
        </div>

        {/* Overall Score */}
        <div className={`flex items-center gap-3 px-4 py-2 ${gradeColors.lightBg} border ${gradeColors.border} rounded-xl`}>
          <Sparkles className={`w-5 h-5 ${gradeColors.text}`} />
          <div className="text-right">
            <p className="text-xs text-gray-400">Quality Grade</p>
            <p className={`text-2xl font-bold ${gradeColors.text}`}>{grade}</p>
          </div>
        </div>
      </div>

      {/* Score Bars */}
      <div className="space-y-4">
        {qualityScores.map((item, index) => {
          const colors = getColorClasses(item.color);
          const Icon = item.icon;

          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-6 h-6 rounded-lg ${colors.lightBg} flex items-center justify-center`}>
                    <Icon className={`w-3.5 h-3.5 ${colors.text}`} />
                  </div>
                  <span className="text-sm font-medium text-gray-300">{item.label}</span>
                </div>
                <span className={`text-sm font-mono font-semibold ${colors.text}`}>
                  {item.score}%
                </span>
              </div>

              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full ${colors.bg}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${item.score}%` }}
                  transition={{ duration: 0.8, delay: index * 0.1, ease: 'easeOut' }}
                />
              </div>

              {showDetails && item.description && (
                <p className="text-xs text-gray-500 mt-1">{item.description}</p>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Summary */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 p-4 bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 rounded-xl"
      >
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-white">
              {overallScore >= 85
                ? 'Excellent quality content!'
                : overallScore >= 70
                ? 'Good quality with room for improvement'
                : 'Consider reviewing and enhancing'}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {overallScore >= 85
                ? 'This content meets all quality standards and is ready to use.'
                : overallScore >= 70
                ? 'Minor adjustments could improve engagement and compliance.'
                : 'Review the scores above for areas to improve.'}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default QualityAnalysisPanel;
