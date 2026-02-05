import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Edit,
  ThumbsUp,
  ThumbsDown,
  Share2,
  Clock,
  Eye,
  User,
  Tag,
  MessageSquare,
  CheckCircle,
  Send,
  History,
  AlertCircle,
  Link2
} from 'lucide-react';
import { useKnowledgeBaseStore } from '../../stores/knowledgeBaseStore';
import { KnowledgeArticle, CATEGORY_INFO, STATUS_INFO } from '../../types/knowledgeBase';
import { sanitizeHTML } from '../../utils/sanitize';
import ShareArticleModal from './ShareArticleModal';

interface ArticleViewerProps {
  article: KnowledgeArticle;
  onBack: () => void;
  onEdit: () => void;
}

const ArticleViewer: React.FC<ArticleViewerProps> = ({ article, onBack, onEdit }) => {
  const { markHelpful, addComment, markReviewed } = useKnowledgeBaseStore();

  const [showComments, setShowComments] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [voted, setVoted] = useState<'up' | 'down' | null>(null);

  const categoryInfo = CATEGORY_INFO[article.category];
  const statusInfo = STATUS_INFO[article.status];

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleVote = async (helpful: boolean) => {
    if (voted) return;
    await markHelpful(article.id, helpful);
    setVoted(helpful ? 'up' : 'down');
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    await addComment(article.id, newComment.trim());
    setNewComment('');
  };

  const handleMarkReviewed = async () => {
    await markReviewed(article.id);
  };

  const needsReview = article.nextReviewDate && new Date(article.nextReviewDate) <= new Date();

  // Simple markdown rendering
  const renderContent = (content: string) => {
    return content
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-semibold text-white mt-6 mb-3">$1</h3>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold text-white mt-8 mb-4">$1</h2>')
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-bold text-white mt-8 mb-4">$1</h1>')
      .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-semibold text-white">$1</strong>')
      .replace(/\*(.*?)\*/gim, '<em class="italic">$1</em>')
      .replace(/`(.*?)`/gim, '<code class="px-1 py-0.5 bg-gray-700 rounded text-indigo-400 font-mono text-sm">$1</code>')
      .replace(/^- (.*$)/gim, '<li class="ml-4 text-gray-300">$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li class="ml-4 text-gray-300 list-decimal">$1</li>')
      .replace(/\n\n/gim, '</p><p class="text-gray-300 leading-relaxed mb-4">')
      .replace(/\n/gim, '<br>');
  };

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Header */}
      <div className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <span
                className="px-2 py-1 text-xs font-medium rounded"
                style={{ backgroundColor: `${categoryInfo.color}20`, color: categoryInfo.color }}
              >
                {categoryInfo.label}
              </span>
              <span
                className="px-2 py-1 text-xs rounded"
                style={{ backgroundColor: `${statusInfo.color}20`, color: statusInfo.color }}
              >
                {statusInfo.label}
              </span>
              {needsReview && (
                <span className="px-2 py-1 text-xs bg-yellow-500/20 text-yellow-400 rounded flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Needs Review
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {needsReview && (
              <button
                onClick={handleMarkReviewed}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                <CheckCircle className="w-4 h-4" />
                Mark Reviewed
              </button>
            )}
            <button
              onClick={() => setShowShareModal(true)}
              className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700 transition-colors"
              title="Share to Chat"
            >
              <Share2 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`p-2 rounded-lg transition-colors ${
                showHistory ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <History className="w-5 h-5" />
            </button>
            <button
              onClick={onEdit}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Edit className="w-4 h-4" />
              Edit
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {/* Title */}
          <h1 className="text-3xl font-bold text-white mb-4">{article.title}</h1>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400 mb-8 pb-8 border-b border-gray-700">
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" />
              {article.createdByName || 'Unknown'}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {formatDate(article.updatedAt)}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-4 h-4" />
              {article.viewCount} views
            </span>
            {article.version > 1 && (
              <span className="flex items-center gap-1">
                Version {article.version}
              </span>
            )}
          </div>

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-8">
              {article.tags.map(tag => (
                <span
                  key={tag}
                  className="flex items-center gap-1 px-3 py-1 bg-gray-800 text-gray-300 rounded-full text-sm"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Article Content */}
          <div
            className="prose prose-invert max-w-none"
            dangerouslySetInnerHTML={{ __html: sanitizeHTML(`<p class="text-gray-300 leading-relaxed mb-4">${renderContent(article.content)}</p>`) }}
          />

          {/* Helpful Vote */}
          <div className="mt-12 pt-8 border-t border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-white font-medium mb-2">Was this article helpful?</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleVote(true)}
                    disabled={voted !== null}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      voted === 'up'
                        ? 'bg-green-600 text-white'
                        : voted
                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    Yes ({article.helpfulCount})
                  </button>
                  <button
                    onClick={() => handleVote(false)}
                    disabled={voted !== null}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                      voted === 'down'
                        ? 'bg-red-600 text-white'
                        : voted
                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <ThumbsDown className="w-4 h-4" />
                    No ({article.notHelpfulCount})
                  </button>
                </div>
              </div>

              <button
                onClick={() => setShowComments(!showComments)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                  showComments
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
                Comments ({article.comments?.length || 0})
              </button>
            </div>
          </div>

          {/* Comments Section */}
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="mt-8 pt-8 border-t border-gray-700"
            >
              <h3 className="text-lg font-medium text-white mb-4">Comments</h3>

              {/* Add Comment */}
              <div className="flex gap-3 mb-6">
                <input
                  type="text"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddComment()}
                  placeholder="Add a comment..."
                  className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={handleAddComment}
                  disabled={!newComment.trim()}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              {/* Comment List */}
              <div className="space-y-4">
                {article.comments?.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No comments yet. Be the first to comment!</p>
                ) : (
                  article.comments?.map(comment => (
                    <div key={comment.id} className="bg-gray-800 rounded-lg p-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-medium">
                          {comment.userName?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="text-white font-medium text-sm">{comment.userName}</p>
                          <p className="text-gray-500 text-xs">{formatDate(comment.createdAt)}</p>
                        </div>
                      </div>
                      <p className="text-gray-300">{comment.content}</p>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}

          {/* Version History */}
          {showHistory && article.changelog && article.changelog.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="fixed right-0 top-0 h-full w-80 bg-gray-800 border-l border-gray-700 p-6 overflow-auto z-50"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-medium text-white">Version History</h3>
                <button
                  onClick={() => setShowHistory(false)}
                  className="text-gray-400 hover:text-white"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                {article.changelog.slice().reverse().map((version, index) => (
                  <div
                    key={version.version}
                    className={`p-4 rounded-lg ${index === 0 ? 'bg-indigo-600/20 border border-indigo-500' : 'bg-gray-700'}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-white font-medium">v{version.version}</span>
                      {index === 0 && (
                        <span className="text-xs text-indigo-400">Current</span>
                      )}
                    </div>
                    <p className="text-gray-300 text-sm mb-2">{version.changes}</p>
                    <p className="text-gray-500 text-xs">
                      by {version.updatedByName || 'Unknown'} on {formatDate(version.updatedAt)}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Share Article Modal */}
      <ShareArticleModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        article={article}
      />
    </div>
  );
};

export default ArticleViewer;
