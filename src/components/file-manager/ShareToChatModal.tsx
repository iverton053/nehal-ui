/**
 * ShareToChatModal
 *
 * Modal component for sharing files from File Manager to Communication Hub conversations.
 * Allows users to select a conversation and send a file with an optional message.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  MessageCircle,
  Users,
  User,
  Send,
  File,
  Image,
  FileText,
  Loader2,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import { useCommunicationBridge } from '../../hooks/useCommunicationBridge';
import { useCommunicationStore, Conversation } from '../../stores/communicationStore';
import { FileItem } from '../../types/fileManagement';

interface ShareToChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  file: FileItem | null;
  onSuccess?: () => void;
}

const ShareToChatModal: React.FC<ShareToChatModalProps> = ({
  isOpen,
  onClose,
  file,
  onSuccess,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [message, setMessage] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newConversationName, setNewConversationName] = useState('');
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);

  // Communication bridge and store
  const {
    getRecentConversations,
    getAllContacts,
    shareFileToConversation,
    currentUser,
  } = useCommunicationBridge();

  const { conversations, createConversation } = useCommunicationStore();

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setSelectedConversation(null);
      setMessage('');
      setShareSuccess(false);
      setShowNewConversation(false);
      setNewConversationName('');
      setSelectedContacts([]);
    }
  }, [isOpen]);

  // Filter conversations based on search
  const filteredConversations = useMemo(() => {
    const allConversations = getRecentConversations(50);
    if (!searchTerm) return allConversations;

    const lowerSearch = searchTerm.toLowerCase();
    return allConversations.filter(conv =>
      conv.name.toLowerCase().includes(lowerSearch) ||
      conv.participants?.some(p => p.name.toLowerCase().includes(lowerSearch))
    );
  }, [getRecentConversations, searchTerm]);

  // Get contacts for new conversation
  const contacts = useMemo(() => {
    const allContacts = getAllContacts();
    if (!searchTerm) return allContacts;

    const lowerSearch = searchTerm.toLowerCase();
    return allContacts.filter(c =>
      c.name.toLowerCase().includes(lowerSearch) ||
      c.email.toLowerCase().includes(lowerSearch)
    );
  }, [getAllContacts, searchTerm]);

  // Get file icon based on type
  const getFileIcon = (mimeType: string) => {
    if (mimeType?.startsWith('image/')) return <Image className="w-5 h-5 text-blue-400" />;
    if (mimeType?.includes('pdf')) return <FileText className="w-5 h-5 text-red-400" />;
    return <File className="w-5 h-5 text-gray-400" />;
  };

  // Get conversation icon
  const getConversationIcon = (type: string) => {
    switch (type) {
      case 'group':
        return <Users className="w-4 h-4 text-purple-400" />;
      case 'client':
        return <User className="w-4 h-4 text-green-400" />;
      default:
        return <MessageCircle className="w-4 h-4 text-blue-400" />;
    }
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  // Handle share
  const handleShare = async () => {
    if (!file || !selectedConversation || !currentUser) return;

    setIsSharing(true);
    try {
      await shareFileToConversation({
        conversationId: selectedConversation.id,
        fileId: file.id,
        fileName: file.name,
        fileUrl: file.url || '',
        fileSize: file.size,
        message: message || `Shared file: ${file.name}`,
      });

      setShareSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Failed to share file:', error);
    } finally {
      setIsSharing(false);
    }
  };

  // Handle create new conversation and share
  const handleCreateAndShare = async () => {
    if (!file || selectedContacts.length === 0 || !currentUser) return;

    setIsSharing(true);
    try {
      // Get selected contact details
      const contactDetails = contacts.filter(c => selectedContacts.includes(c.id));

      // Create new conversation
      const conversationId = await createConversation({
        type: selectedContacts.length === 1 ? 'direct' : 'group',
        name: newConversationName || contactDetails.map(c => c.name).join(', '),
        participants: [
          { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: 'team' },
          ...contactDetails.map(c => ({
            id: c.id,
            name: c.name,
            email: c.email,
            role: c.role,
          })),
        ],
        lastMessage: '',
        unreadCount: 0,
        isEncrypted: true,
        status: 'offline',
      });

      // Share file to the new conversation
      await shareFileToConversation({
        conversationId,
        fileId: file.id,
        fileName: file.name,
        fileUrl: file.url || '',
        fileSize: file.size,
        message: message || `Shared file: ${file.name}`,
      });

      setShareSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Failed to create conversation and share:', error);
    } finally {
      setIsSharing(false);
    }
  };

  // Toggle contact selection
  const toggleContactSelection = (contactId: string) => {
    setSelectedContacts(prev =>
      prev.includes(contactId)
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="bg-gray-900 rounded-xl border border-white/10 w-full max-w-lg max-h-[80vh] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-700/50">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <MessageCircle className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Share to Chat</h3>
                <p className="text-sm text-gray-400">Send this file to a conversation</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700/50 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* File Preview */}
          {file && (
            <div className="p-4 border-b border-gray-700/50 bg-gray-800/30">
              <div className="flex items-center space-x-3">
                <div className="p-3 rounded-lg bg-gray-700/50">
                  {getFileIcon(file.mimeType)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{file.name}</p>
                  <p className="text-sm text-gray-400">{formatFileSize(file.size)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Success State */}
          {shareSuccess ? (
            <div className="p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center"
              >
                <CheckCircle2 className="w-8 h-8 text-green-400" />
              </motion.div>
              <h4 className="text-lg font-medium text-white mb-2">File Shared!</h4>
              <p className="text-gray-400">The file has been sent to the conversation</p>
            </div>
          ) : (
            <>
              {/* Tab Toggle */}
              <div className="flex border-b border-gray-700/50">
                <button
                  onClick={() => setShowNewConversation(false)}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                    !showNewConversation
                      ? 'text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Existing Conversation
                </button>
                <button
                  onClick={() => setShowNewConversation(true)}
                  className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                    showNewConversation
                      ? 'text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Plus className="w-4 h-4 inline mr-1" />
                  New Conversation
                </button>
              </div>

              {/* Search */}
              <div className="p-4 border-b border-gray-700/50">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder={showNewConversation ? "Search contacts..." : "Search conversations..."}
                    className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Content */}
              <div className="max-h-[300px] overflow-y-auto">
                {!showNewConversation ? (
                  // Existing Conversations
                  <div className="p-2">
                    {filteredConversations.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No conversations found</p>
                      </div>
                    ) : (
                      filteredConversations.map(conv => (
                        <button
                          key={conv.id}
                          onClick={() => setSelectedConversation(conv)}
                          className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                            selectedConversation?.id === conv.id
                              ? 'bg-blue-500/20 border border-blue-500/30'
                              : 'hover:bg-gray-800/50'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                            {getConversationIcon(conv.type)}
                          </div>
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-white font-medium truncate">{conv.name}</p>
                            <p className="text-sm text-gray-400 truncate">
                              {conv.lastMessage || 'No messages yet'}
                            </p>
                          </div>
                          {selectedConversation?.id === conv.id && (
                            <CheckCircle2 className="w-5 h-5 text-blue-400" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  // New Conversation - Contact Selection
                  <div className="p-2">
                    {contacts.length === 0 ? (
                      <div className="text-center py-8 text-gray-400">
                        <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p>No contacts found</p>
                      </div>
                    ) : (
                      contacts.map(contact => (
                        <button
                          key={contact.id}
                          onClick={() => toggleContactSelection(contact.id)}
                          className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                            selectedContacts.includes(contact.id)
                              ? 'bg-blue-500/20 border border-blue-500/30'
                              : 'hover:bg-gray-800/50'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full bg-gray-700 flex items-center justify-center">
                            {contact.role === 'team' ? (
                              <User className="w-4 h-4 text-blue-400" />
                            ) : (
                              <User className="w-4 h-4 text-green-400" />
                            )}
                          </div>
                          <div className="flex-1 text-left min-w-0">
                            <p className="text-white font-medium truncate">{contact.name}</p>
                            <p className="text-sm text-gray-400 truncate">
                              {contact.role === 'team' ? contact.department : contact.company} • {contact.email}
                            </p>
                          </div>
                          {selectedContacts.includes(contact.id) && (
                            <CheckCircle2 className="w-5 h-5 text-blue-400" />
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-gray-700/50">
                <textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Add a message (optional)..."
                  rows={2}
                  className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end space-x-3 p-4 border-t border-gray-700/50 bg-gray-800/30">
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={showNewConversation ? handleCreateAndShare : handleShare}
                  disabled={
                    isSharing ||
                    (!showNewConversation && !selectedConversation) ||
                    (showNewConversation && selectedContacts.length === 0)
                  }
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  {isSharing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sharing...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Share</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ShareToChatModal;
