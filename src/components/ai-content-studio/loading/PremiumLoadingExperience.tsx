import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Loader,
  CheckCircle,
  Clock,
  Sparkles,
  Search,
  Users,
  PenTool,
  GitBranch,
  TrendingUp,
  List,
  FileText,
  Eye,
  Monitor,
  Layout,
  Video,
  Zap,
  Target,
  Shield,
  Download,
  MessageSquare,
  Layers,
  Wand2,
} from 'lucide-react';
import { loadingStages, GeneratorType, getRandomTip } from './loadingStages';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  Sparkles,
  Search,
  Users,
  PenTool,
  GitBranch,
  CheckCircle,
  TrendingUp,
  List,
  FileText,
  Eye,
  Monitor,
  Layout,
  Video,
  Zap,
  Clock,
  Target,
  Shield,
  Download,
  MessageSquare,
  Layers,
  Wand2,
};

interface PremiumLoadingExperienceProps {
  generatorType: GeneratorType;
  title: string;
  onComplete?: () => void;
  clientName?: string;
  platformCount?: number;
}

const PremiumLoadingExperience: React.FC<PremiumLoadingExperienceProps> = ({
  generatorType,
  title,
  onComplete: _onComplete, // eslint-disable-line
  clientName,
  platformCount = 1,
}) => {
  const stages = loadingStages[generatorType];
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [stageProgress, setStageProgress] = useState(0);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [currentTip, setCurrentTip] = useState(getRandomTip());

  // Update elapsed time every second
  useEffect(() => {
    const timeInterval = setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timeInterval);
  }, []);

  // Rotate tips every 5 seconds
  useEffect(() => {
    const tipInterval = setInterval(() => {
      setCurrentTip(getRandomTip());
    }, 5000);

    return () => clearInterval(tipInterval);
  }, []);

  // Progress through stages
  useEffect(() => {
    const currentStage = stages[currentStageIndex];
    if (!currentStage) return;

    const progressInterval = setInterval(() => {
      setStageProgress((prev) => {
        const increment = 100 / (currentStage.duration / 100);
        if (prev >= 100) {
          if (currentStageIndex < stages.length - 1) {
            setCurrentStageIndex(currentStageIndex + 1);
            return 0;
          }
          return 100;
        }
        return Math.min(100, prev + increment);
      });
    }, 100);

    return () => clearInterval(progressInterval);
  }, [currentStageIndex, stages]);

  // Calculate overall progress
  const totalProgress = useMemo(() => {
    const completedStages = currentStageIndex;
    const currentStageContribution = stageProgress / 100;
    return Math.round(((completedStages + currentStageContribution) / stages.length) * 100);
  }, [currentStageIndex, stageProgress, stages.length]);

  // Format time
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const _currentStage = stages[currentStageIndex]; // eslint-disable-line

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto"
    >
      {/* Main Card */}
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 relative overflow-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-gradient-to-br from-purple-500/10 to-transparent rounded-full blur-3xl animate-pulse" />
          <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-gradient-to-tl from-pink-500/10 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        </div>

        <div className="relative z-10">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/25">
                  <Loader className="w-7 h-7 text-white animate-spin" />
                </div>
                <motion.div
                  className="absolute -inset-1 rounded-2xl bg-purple-500/30 -z-10"
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{title}</h2>
                <p className="text-sm text-gray-400">
                  {clientName ? `For ${clientName}` : 'Processing your request'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl">
              <Clock className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-mono text-white">{formatTime(elapsedTime)}</span>
            </div>
          </div>

          {/* Overall Progress */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-300">Overall Progress</span>
              <span className="text-sm font-mono text-purple-400">{totalProgress}%</span>
            </div>
            <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 bg-[length:200%_100%]"
                initial={{ width: 0 }}
                animate={{
                  width: `${totalProgress}%`,
                  backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                }}
                transition={{
                  width: { duration: 0.3 },
                  backgroundPosition: { duration: 2, repeat: Infinity, ease: 'linear' },
                }}
              />
            </div>
          </div>

          {/* Stages */}
          <div className="space-y-3 mb-8">
            {stages.map((stage, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;
              const _isPending = index > currentStageIndex; // eslint-disable-line
              const Icon = iconMap[stage.icon] || Sparkles;

              return (
                <motion.div
                  key={stage.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                    isCurrent
                      ? 'bg-purple-500/20 border border-purple-500/30'
                      : isCompleted
                      ? 'bg-green-500/10 border border-green-500/20'
                      : 'bg-white/5 border border-white/5'
                  }`}
                >
                  {/* Icon */}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isCompleted
                        ? 'bg-green-500/20'
                        : isCurrent
                        ? 'bg-purple-500/20'
                        : 'bg-white/5'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-5 h-5 text-green-400" />
                    ) : isCurrent ? (
                      <Icon className="w-5 h-5 text-purple-400 animate-pulse" />
                    ) : (
                      <Icon className="w-5 h-5 text-gray-600" />
                    )}
                  </div>

                  {/* Label */}
                  <div className="flex-1">
                    <p
                      className={`text-sm font-medium ${
                        isCurrent
                          ? 'text-purple-300'
                          : isCompleted
                          ? 'text-green-300'
                          : 'text-gray-500'
                      }`}
                    >
                      {stage.label}
                    </p>
                    {isCurrent && stage.tip && (
                      <p className="text-xs text-gray-500 mt-0.5">{stage.tip}</p>
                    )}
                  </div>

                  {/* Progress */}
                  {isCurrent && (
                    <span className="text-xs font-mono text-purple-400">
                      {Math.round(stageProgress)}%
                    </span>
                  )}
                  {isCompleted && (
                    <span className="text-xs font-mono text-green-400">Done</span>
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Rotating Tip */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTip}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl"
            >
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-blue-300">{currentTip}</p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Stats Preview */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="grid grid-cols-3 gap-4 mt-6"
      >
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-white">
            {platformCount > 1 ? platformCount : 1}
          </p>
          <p className="text-xs text-gray-500 mt-1">Platform{platformCount > 1 ? 's' : ''}</p>
        </div>
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-white">AI</p>
          <p className="text-xs text-gray-500 mt-1">Powered</p>
        </div>
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-white">35+</p>
          <p className="text-xs text-gray-500 mt-1">Min Saved</p>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default PremiumLoadingExperience;
