import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader, CheckCircle, Clock, Sparkles } from 'lucide-react';

interface LoadingStage {
  id: string;
  label: string;
  duration: number; // milliseconds
}

interface LoadingProgressProps {
  stages: LoadingStage[];
  operation: string; // e.g., "Generating Ad Copy", "Creating Script"
}

const LoadingProgress: React.FC<LoadingProgressProps> = ({ stages, operation }) => {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);

  useEffect(() => {
    // Update elapsed time every second
    const timeInterval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timeInterval);
  }, []);

  useEffect(() => {
    // Progress through stages
    const currentStage = stages[currentStageIndex];
    if (!currentStage) return;

    // Update progress bar smoothly
    const progressInterval = setInterval(() => {
      setStageProgress(prev => {
        if (prev >= 100) {
          // Move to next stage if not last
          if (currentStageIndex < stages.length - 1) {
            setCurrentStageIndex(currentStageIndex + 1);
            return 0;
          }
          return 100;
        }
        return prev + (100 / (currentStage.duration / 100));
      });
    }, 100);

    return () => clearInterval(progressInterval);
  }, [currentStageIndex, stages]);

  const totalProgress = stages.reduce((acc, stage, idx) => {
    if (idx < currentStageIndex) return acc + 100;
    if (idx === currentStageIndex) return acc + stageProgress;
    return acc;
  }, 0) / stages.length;

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Loader className="w-6 h-6 text-purple-400 animate-spin" />
            <Sparkles className="w-3 h-3 text-yellow-400 absolute -top-1 -right-1 animate-pulse" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{operation}</h3>
            <p className="text-sm text-gray-400">Please wait while we process your request</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-gray-400">
          <Clock className="w-4 h-4" />
          <span className="text-sm font-mono">{formatTime(elapsedTime)}</span>
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-300">Overall Progress</span>
          <span className="text-sm font-mono text-purple-400">{Math.round(totalProgress)}%</span>
        </div>
        <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 bg-[length:200%_100%]"
            initial={{ width: 0 }}
            animate={{
              width: `${totalProgress}%`,
              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
            }}
            transition={{
              width: { duration: 0.3 },
              backgroundPosition: { duration: 2, repeat: Infinity, ease: 'linear' }
            }}
          />
        </div>
      </div>

      {/* Stages */}
      <div className="space-y-3">
        {stages.map((stage, index) => {
          const isCompleted = index < currentStageIndex;
          const isCurrent = index === currentStageIndex;
          const isPending = index > currentStageIndex;

          return (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`flex items-center gap-3 p-3 rounded-lg transition-all ${
                isCurrent ? 'bg-purple-500/20 border border-purple-500/30' :
                isCompleted ? 'bg-green-500/10 border border-green-500/20' :
                'bg-white/5 border border-white/5'
              }`}
            >
              {/* Status Icon */}
              <div className="flex-shrink-0">
                {isCompleted ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : isCurrent ? (
                  <Loader className="w-5 h-5 text-purple-400 animate-spin" />
                ) : (
                  <div className="w-5 h-5 rounded-full border-2 border-gray-600" />
                )}
              </div>

              {/* Stage Label */}
              <div className="flex-1">
                <p className={`text-sm font-medium ${
                  isCurrent ? 'text-purple-300' :
                  isCompleted ? 'text-green-300' :
                  'text-gray-500'
                }`}>
                  {stage.label}
                </p>
              </div>

              {/* Current Stage Progress */}
              {isCurrent && (
                <span className="text-xs font-mono text-purple-400">
                  {Math.round(stageProgress)}%
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Tips */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStageIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg"
        >
          <p className="text-sm text-blue-300">
            <span className="font-medium">Tip:</span>{' '}
            {getTipForStage(currentStageIndex)}
          </p>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
};

// Helper function for contextual tips
function getTipForStage(stageIndex: number): string {
  const tips = [
    'Complex requests with multiple platforms may take up to 2 minutes.',
    'Our AI is analyzing your requirements to generate the best content.',
    'A/B testing enabled requests generate multiple variations for optimal results.',
    'You can export and save the generated content after completion.',
    'The AI considers your brand voice, audience, and platform best practices.',
  ];
  return tips[stageIndex % tips.length];
}

export default LoadingProgress;
