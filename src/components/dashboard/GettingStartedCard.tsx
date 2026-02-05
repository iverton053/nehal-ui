import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, CheckCircle2, Circle, Sparkles, Search, FileText } from 'lucide-react';
import { useAppStore } from '../../stores';

interface Task {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  completed: boolean;
  action: () => void;
  actionLabel: string;
}

interface GettingStartedCardProps {
  onDismiss?: () => void;
}

const GettingStartedCard: React.FC<GettingStartedCardProps> = ({ onDismiss }) => {
  const { setActiveSection } = useAppStore();
  const [dismissed, setDismissed] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([
    {
      id: 'generate-content',
      title: 'Generate your first content',
      description: 'Use AI to create blog posts, ad copy, or social media content in seconds',
      icon: <Sparkles className="w-5 h-5" />,
      completed: false,
      action: () => {
        setActiveSection('content-generation');
      },
      actionLabel: 'Generate Content'
    },
    {
      id: 'run-seo-audit',
      title: 'Run an SEO audit',
      description: 'Analyze your website for SEO issues and get actionable recommendations',
      icon: <Search className="w-5 h-5" />,
      completed: false,
      action: () => {
        setActiveSection('seo');
      },
      actionLabel: 'Run SEO Audit'
    },
    {
      id: 'explore-automation',
      title: 'Explore automation workflows',
      description: 'See how our 49+ pre-built workflows can save you hours every week',
      icon: <FileText className="w-5 h-5" />,
      completed: false,
      action: () => {
        setActiveSection('automation');
      },
      actionLabel: 'View Workflows'
    }
  ]);

  const handleDismiss = () => {
    setDismissed(true);
    // Store dismissal in localStorage
    localStorage.setItem('gettingStartedDismissed', 'true');
    onDismiss?.();
  };

  const toggleTask = (taskId: string) => {
    setTasks(tasks.map(task =>
      task.id === taskId ? { ...task, completed: !task.completed } : task
    ));
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const progress = Math.round((completedCount / tasks.length) * 100);

  // Check if dismissed in localStorage
  if (dismissed || localStorage.getItem('gettingStartedDismissed') === 'true') {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="glass-effect rounded-xl p-6 border border-blue-500/20 bg-gradient-to-br from-blue-500/10 to-purple-500/10"
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-500/20">
            <Sparkles className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Getting Started</h3>
            <p className="text-sm text-gray-400">
              Complete these tasks to unlock the full power of IvertonAI
            </p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="p-1 hover:bg-white/10 rounded-lg transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-5 h-5 text-gray-400 hover:text-white" />
        </button>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">Your Progress</span>
          <span className="text-sm font-medium text-blue-400">{progress}% Complete</span>
        </div>
        <div className="h-2 bg-gray-700/50 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
          />
        </div>
      </div>

      {/* Task list */}
      <div className="space-y-3">
        {tasks.map((task, index) => (
          <motion.div
            key={task.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`
              flex items-center gap-4 p-4 rounded-lg border transition-all
              ${task.completed
                ? 'border-green-500/30 bg-green-500/10'
                : 'border-gray-700/50 bg-gray-800/30 hover:bg-gray-800/50'
              }
            `}
          >
            <button
              onClick={() => toggleTask(task.id)}
              className="flex-shrink-0 transition-transform hover:scale-110"
            >
              {task.completed ? (
                <CheckCircle2 className="w-6 h-6 text-green-400" />
              ) : (
                <Circle className="w-6 h-6 text-gray-500" />
              )}
            </button>

            <div className="flex-shrink-0 text-gray-400">
              {task.icon}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className={`font-medium ${task.completed ? 'text-gray-400 line-through' : 'text-white'}`}>
                {task.title}
              </h4>
              <p className="text-sm text-gray-500 mt-0.5">
                {task.description}
              </p>
            </div>

            {!task.completed && (
              <button
                onClick={task.action}
                className="flex-shrink-0 px-4 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-sm font-medium transition-colors"
              >
                {task.actionLabel}
              </button>
            )}
          </motion.div>
        ))}
      </div>

      {/* Completion message */}
      {completedCount === tasks.length && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 rounded-lg bg-green-500/10 border border-green-500/30"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-400 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-green-400">Great job!</h4>
              <p className="text-sm text-gray-400">
                You've completed all getting started tasks. You're ready to maximize your marketing automation!
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default GettingStartedCard;
