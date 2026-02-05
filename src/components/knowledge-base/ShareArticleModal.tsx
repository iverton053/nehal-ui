/**
 * ShareArticleModal
 *
 * Modal for sharing knowledge base articles to chat conversations.
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Share2,
  Search,
  User,
  Hash,
  Users,
  Send,
  Loader2,
  CheckCircle,
  Link2,
  Copy,
  Clock,
} from 'lucide-react';
import { useArticleShare, ChatRecipient } from '../../hooks/useArticleShare';
import { KnowledgeArticle, CATEGORY_INFO } from '../../types/knowledgeBase';

interface ShareArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  article: KnowledgeArticle;
}

const ShareArticleModal: React.FC<ShareArticleModalProps> = ({
  isOpen,
  onClose,
  article,
}) => {
  const {
    sharing,
    recentRecipients,
    shareArticle,
    getRecipients,
    copyArticleLink,
  } = useArticleShare();

  const [recipients, setRecipients] = useState<ChatRecipient[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState<ChatRecipient | null>(null);
  const [message, setMessage] = useState('');
  const [shareResult, setShareResult] = useState<{ success: boolean; message: string } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Load recipients
  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      getRecipients()
        .then(setRecipients)
        .finally(() => setLoading(false));
    }
  }, [isOpen, getRecipients]);

  // Reset state on close
  useEffect(() => {
    if (!isOpen) {
      setSelectedRecipient(null);
      setMessage('');
      setShareResult(null);
      setSearchQuery('');
      setLinkCopied(false);
    }
  }, [isOpen]);

  const handleShare = async () => {
    if (!selectedRecipient) return;

    const result = await shareArticle({
      article,
      recipientType: selectedRecipient.type,
      recipientId: selectedRecipient.id,
      recipientName: selectedRecipient.name,
      message: message.trim() || undefined,
    });

    setShareResult({
      success: result.success,
      message: result.success
        ? `Article shared with ${selectedRecipient.name}`
        : result.error || 'Failed to share',
    });

    if (result.success) {
      setTimeout(() => {
        onClose();
      }, 1500);
    }
  };

  const handleCopyLink = async () => {
    const success = await copyArticleLink(article);
    if (success) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  const filteredRecipients = recipients.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
              <Share2 className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-semibold text-white">Share Article</h2>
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
                <p className="text-sm text-gray-400 line-clamp-2">{article.excerpt}</p>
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
          {shareResult && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mx-4 mt-4 p-3 rounded-lg flex items-center gap-2 ${
                shareResult.success
                  ? 'bg-green-500/10 border border-green-500/20 text-green-400'
                  : 'bg-red-500/10 border border-red-500/20 text-red-400'
              }`}
            >
              {shareResult.success ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <X className="w-4 h-4" />
              )}
              <span className="text-sm">{shareResult.message}</span>
            </motion.div>
          )}

          {/* Content */}
          {!shareResult?.success && (
            <div className="p-4 space-y-4">
              {/* Copy Link */}
              <button
                onClick={handleCopyLink}
                className="w-full flex items-center justify-between px-4 py-3 bg-gray-700/50 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Link2 className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-300">Copy link to article</span>
                </div>
                {linkCopied ? (
                  <CheckCircle className="w-5 h-5 text-green-400" />
                ) : (
                  <Copy className="w-5 h-5 text-gray-400" />
                )}
              </button>

              <div className="text-center text-gray-500 text-sm">or share directly</div>

              {/* Search Recipients */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search people or channels..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Recent Recipients */}
              {recentRecipients.length > 0 && !searchQuery && (
                <div>
                  <div className="flex items-center gap-2 mb-2 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    <span>Recent</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentRecipients.map((recipient) => (
                      <button
                        key={recipient.id}
                        onClick={() => setSelectedRecipient(recipient)}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
                          selectedRecipient?.id === recipient.id
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {recipient.type === 'user' ? (
                          <User className="w-3 h-3" />
                        ) : recipient.type === 'channel' ? (
                          <Hash className="w-3 h-3" />
                        ) : (
                          <Users className="w-3 h-3" />
                        )}
                        <span>{recipient.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Recipients List */}
              <div className="max-h-48 overflow-y-auto space-y-1">
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                ) : filteredRecipients.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    {searchQuery ? 'No results found' : 'No recipients available'}
                  </div>
                ) : (
                  filteredRecipients.map((recipient) => (
                    <button
                      key={recipient.id}
                      onClick={() => setSelectedRecipient(recipient)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                        selectedRecipient?.id === recipient.id
                          ? 'bg-indigo-600 text-white'
                          : 'hover:bg-gray-700 text-gray-300'
                      }`}
                    >
                      <div className="relative">
                        {recipient.avatar ? (
                          <img
                            src={recipient.avatar}
                            alt={recipient.name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                            {recipient.type === 'user' ? (
                              <User className="w-4 h-4" />
                            ) : recipient.type === 'channel' ? (
                              <Hash className="w-4 h-4" />
                            ) : (
                              <Users className="w-4 h-4" />
                            )}
                          </div>
                        )}
                        {recipient.isOnline && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-gray-800" />
                        )}
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-medium">{recipient.name}</p>
                        <p className="text-xs text-gray-400 capitalize">{recipient.type}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Message */}
              {selectedRecipient && (
                <div>
                  <label className="text-sm text-gray-400 mb-1 block">
                    Add a message (optional)
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Add a note..."
                    rows={2}
                    className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          {!shareResult?.success && (
            <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-700">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleShare}
                disabled={!selectedRecipient || sharing}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {sharing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sharing...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Share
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

export default ShareArticleModal;
