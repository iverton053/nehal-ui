import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Send,
  Paperclip,
  Star,
  Archive,
  Clock,
  User,
  ChevronRight,
  Loader2,
  AlertCircle,
  Inbox,
  Mail
} from 'lucide-react';
import { clientPortalService } from '../../services/clientPortalService';
import { portalCrmSyncService } from '../../services/portalCrmSyncService';
import { format, formatDistanceToNow } from 'date-fns';

interface PortalMessagesProps {
  portalId: string;
  userEmail: string;
  userName: string;
}

interface Message {
  _id: string;
  threadId?: string;
  senderId: string;
  senderType: 'agency' | 'client';
  senderName: string;
  senderEmail: string;
  subject?: string;
  content: string;
  attachments: Array<{
    filename: string;
    url: string;
    size: number;
  }>;
  isRead: boolean;
  isStarred: boolean;
  priority: string;
  createdAt: string;
}

const PortalMessages: React.FC<PortalMessagesProps> = ({ portalId, userEmail, userName }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showCompose, setShowCompose] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);

  // Compose form state
  const [composeSubject, setComposeSubject] = useState('');
  const [composeContent, setComposeContent] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadMessages();
  }, [portalId]);

  const loadMessages = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await clientPortalService.getClientMessages(portalId);
      if (result.success) {
        setMessages(result.data || []);
        setUnreadCount(result.unreadCount || 0);
      } else {
        setError(result.error || 'Failed to load messages');
      }
    } catch (err) {
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!composeContent.trim()) return;

    try {
      setSending(true);
      const result = await clientPortalService.sendClientMessage(portalId, {
        subject: composeSubject || (replyTo ? `Re: ${replyTo.subject}` : undefined),
        content: composeContent,
        senderName: userName,
        senderEmail: userEmail,
        replyTo: replyTo?._id
      });

      if (result.success) {
        // Sync to CRM
        portalCrmSyncService.onMessageSent({
          portalId,
          userEmail,
          userName,
          subject: composeSubject || (replyTo ? `Re: ${replyTo.subject}` : undefined),
          isReply: !!replyTo
        }).catch(err => console.warn('CRM sync failed:', err));

        setShowCompose(false);
        setReplyTo(null);
        setComposeSubject('');
        setComposeContent('');
        loadMessages();
      } else {
        setError(result.error || 'Failed to send message');
      }
    } catch (err) {
      setError('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleReply = (message: Message) => {
    setReplyTo(message);
    setComposeSubject(message.subject ? `Re: ${message.subject}` : '');
    setShowCompose(true);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500">
        <AlertCircle className="w-12 h-12 mb-4" />
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold text-gray-900">Messages</h2>
          {unreadCount > 0 && (
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full">
              {unreadCount} unread
            </span>
          )}
        </div>
        <button
          onClick={() => { setShowCompose(true); setReplyTo(null); }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Mail className="w-4 h-4" />
          New Message
        </button>
      </div>

      {/* Compose Modal */}
      <AnimatePresence>
        {showCompose && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowCompose(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="bg-white rounded-xl shadow-xl w-full max-w-2xl"
            >
              <div className="p-6 border-b">
                <h3 className="text-lg font-semibold">
                  {replyTo ? `Reply to: ${replyTo.senderName}` : 'New Message'}
                </h3>
              </div>
              <div className="p-6 space-y-4">
                {!replyTo && (
                  <input
                    type="text"
                    value={composeSubject}
                    onChange={e => setComposeSubject(e.target.value)}
                    placeholder="Subject"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                )}
                <textarea
                  value={composeContent}
                  onChange={e => setComposeContent(e.target.value)}
                  placeholder="Write your message..."
                  rows={6}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                />
              </div>
              <div className="p-6 border-t flex justify-end gap-3">
                <button
                  onClick={() => setShowCompose(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={sendMessage}
                  disabled={sending || !composeContent.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message Detail View */}
      {selectedMessage ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-white rounded-xl shadow-sm border"
        >
          <div className="p-6 border-b">
            <button
              onClick={() => setSelectedMessage(null)}
              className="text-blue-600 hover:text-blue-800 flex items-center gap-2 mb-4"
            >
              <ChevronRight className="w-4 h-4 rotate-180" />
              Back to Messages
            </button>
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  {selectedMessage.subject || 'No Subject'}
                </h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {selectedMessage.senderName}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {format(new Date(selectedMessage.createdAt), 'MMM d, yyyy h:mm a')}
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleReply(selectedMessage)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                Reply
              </button>
            </div>
          </div>
          <div className="p-6">
            <div className="whitespace-pre-wrap text-gray-700">
              {selectedMessage.content}
            </div>
            {selectedMessage.attachments && selectedMessage.attachments.length > 0 && (
              <div className="mt-6 pt-6 border-t">
                <h4 className="text-sm font-medium text-gray-500 mb-3">Attachments</h4>
                <div className="space-y-2">
                  {selectedMessage.attachments.map((att, index) => (
                    <a
                      key={index}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                    >
                      <Paperclip className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-700">{att.filename}</span>
                      <span className="text-xs text-gray-400">{(att.size / 1024).toFixed(1)} KB</span>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      ) : (
        /* Message List */
        <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-500">
              <Inbox className="w-12 h-12 mb-4" />
              <p className="text-lg font-medium">No messages yet</p>
              <p className="text-sm">Start a conversation with your agency.</p>
            </div>
          ) : (
            <div className="divide-y">
              {messages.map(message => (
                <motion.div
                  key={message._id}
                  whileHover={{ backgroundColor: '#f9fafb' }}
                  onClick={() => setSelectedMessage(message)}
                  className={`p-4 cursor-pointer ${!message.isRead ? 'bg-blue-50' : ''}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      message.senderType === 'agency' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'
                    }`}>
                      <User className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`font-medium ${!message.isRead ? 'text-gray-900' : 'text-gray-700'}`}>
                          {message.senderName}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className={`text-sm ${!message.isRead ? 'font-medium text-gray-900' : 'text-gray-600'}`}>
                        {message.subject || 'No Subject'}
                      </p>
                      <p className="text-sm text-gray-500 truncate mt-1">
                        {message.content}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        {message.priority !== 'normal' && (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getPriorityColor(message.priority)}`}>
                            {message.priority}
                          </span>
                        )}
                        {message.attachments && message.attachments.length > 0 && (
                          <span className="text-xs text-gray-400 flex items-center gap-1">
                            <Paperclip className="w-3 h-3" />
                            {message.attachments.length}
                          </span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PortalMessages;
