/**
 * LinkToTaskModal
 *
 * Modal for linking knowledge base articles to tasks.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Link2,
  Search,
  Loader2,
  CheckCircle,
  Circle,
  Clock,
  AlertCircle,
  CheckCircle2,
  Folder,
  Building,
} from 'lucide-react';
import { useArticleToTask, TaskForLinking } from '../../hooks/useArticleToTask';
import { KnowledgeArticle, CATEGORY_INFO } from '../../types/knowledgeBase';

interface LinkToTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  article: KnowledgeArticle;
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  todo: <Circle className="w-4 h-4 text-gray-400" />,
  in_progress: <Clock className="w-4 h-4 text-blue-400" />,
  review: <AlertCircle className="w-4 h-4 text-yellow-400" />,
  done: <CheckCircle2 className="w-4 h-4 text-green-400" />,
};

const PRIORITY_COLORS: Record<string, string> = {
  low: 'bg-gray-500/20 text-gray-400',
  medium: 'bg-blue-500/20 text-blue-400',
  high: 'bg-orange-500/20 text-orange-400',
  urgent: 'bg-red-500/20 text-red-400',
};

const LinkToTaskModal: React.FC<LinkToTaskModalProps> = ({
  isOpen,
  onClose,
  article,
}) => {
  const {
    linking,
    linkArticleToTask,
    getTasks,
  } = useArticleToTask();

  const [tasks, setTasks] = useState<TaskForLinking[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<TaskForLinking | null>(null);
  const [linkResult, setLinkResult] = useState<{ success: boolean; message: string } | null>(null);

  // Load tasks
  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      getTasks()
        .then(setTasks)
        .finally(() => setLoading(false));
    }
  }, [isOpen, getTasks]);

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setSelectedTask(null);
      setLinkResult(null);
      setSearchQuery('');
    }
  }, [isOpen]);

  // Check if article is already linked to a task (using linkedArticles from task data)
  const isTaskLinked = (task: TaskForLinking): boolean => {
    return task.linkedArticles?.some(link => link.articleId === article.id) || false;
  };

  const handleLink = async () => {
    if (!selectedTask) return;

    const result = await linkArticleToTask({
      article,
      taskId: selectedTask._id,
      taskTitle: selectedTask.title,
    });

    setLinkResult({
      success: result.success,
      message: result.success
        ? `Article linked to "${selectedTask.title}"`
        : result.error || 'Failed to link',
    });

    if (result.success) {
      // Update local task state to reflect the link
      setTasks(prev => prev.map(t => {
        if (t._id === selectedTask._id) {
          return {
            ...t,
            linkedArticles: [
              ...(t.linkedArticles || []),
              {
                articleId: article.id,
                articleTitle: article.title,
                articleCategory: article.category,
                linkedAt: new Date().toISOString(),
                linkedBy: '',
                linkedByName: '',
              }
            ]
          };
        }
        return t;
      }));

      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [tasks, searchQuery]);

  const categoryInfo = CATEGORY_INFO[article.category];

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-md overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <div className="flex items-center gap-2">
              <Link2 className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-white">Link to Task</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Article Preview */}
          <div className="p-4 border-b border-gray-700">
            <div className="flex items-start gap-3 bg-gray-700/50 rounded-lg p-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: `${categoryInfo.color}20` }}
              >
                <span className="text-lg">📄</span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-white font-medium truncate">{article.title}</h3>
                <p className="text-sm text-gray-400 line-clamp-1">{article.excerpt}</p>
                <span
                  className="inline-block mt-1 px-2 py-0.5 text-xs rounded"
                  style={{ backgroundColor: `${categoryInfo.color}20`, color: categoryInfo.color }}
                >
                  {categoryInfo.label}
                </span>
              </div>
            </div>
          </div>

          {/* Success/Error Message */}
          {linkResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mx-4 mt-4 p-3 rounded-lg flex items-center gap-2 ${
                linkResult.success
                  ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                  : 'bg-red-500/10 border border-red-500/20 text-red-400'
              }`}
            >
              {linkResult.success ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <X className="w-4 h-4" />
              )}
              <span className="text-sm">{linkResult.message}</span>
            </motion.div>
          )}

          {/* Content */}
          {!linkResult?.success && (
            <div className="p-4 space-y-4">
              {/* Search Tasks */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Tasks List */}
              <div className="max-h-64 overflow-y-auto space-y-2">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                ) : filteredTasks.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    {searchQuery ? 'No tasks found' : 'No active tasks available'}
                  </div>
                ) : (
                  filteredTasks.map((task) => {
                    const alreadyLinked = isTaskLinked(task);

                    return (
                      <button
                        key={task._id}
                        onClick={() => !alreadyLinked && setSelectedTask(task)}
                        disabled={alreadyLinked}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          alreadyLinked
                            ? 'border-green-500/30 bg-green-500/10 cursor-not-allowed'
                            : selectedTask?._id === task._id
                            ? 'border-indigo-500 bg-indigo-500/10'
                            : 'border-gray-600 bg-gray-700/50 hover:border-gray-500'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">
                            {STATUS_ICONS[task.status] || <Circle className="w-4 h-4 text-gray-400" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-white font-medium truncate">{task.title}</span>
                              {alreadyLinked && (
                                <span className="text-xs text-green-400 flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" />
                                  Linked
                                </span>
                              )}
                            </div>
                            {task.description && (
                              <p className="text-sm text-gray-400 line-clamp-1 mt-0.5">
                                {task.description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <span
                                className={`px-2 py-0.5 text-xs rounded ${
                                  PRIORITY_COLORS[task.priority] || 'bg-gray-500/20 text-gray-400'
                                }`}
                              >
                                {task.priority}
                              </span>
                              {task.projectId && (
                                <span className="flex items-center gap-1 text-xs text-gray-500">
                                  <Folder className="w-3 h-3" />
                                  {task.projectId.name}
                                </span>
                              )}
                              {task.clientId && (
                                <span className="flex items-center gap-1 text-xs text-gray-500">
                                  <Building className="w-3 h-3" />
                                  {task.clientId.client_name}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Footer */}
          {!linkResult?.success && (
            <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-700">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleLink}
                disabled={!selectedTask || linking}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {linking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Linking...
                  </>
                ) : (
                  <>
                    <Link2 className="w-4 h-4" />
                    Link Article
                  </>
                )}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default LinkToTaskModal;
