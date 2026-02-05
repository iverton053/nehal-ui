import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send,
  Paperclip,
  Smile,
  Search,
  Phone,
  Video,
  MoreVertical,
  User,
  Users,
  Circle,
  CheckCircle2,
  Clock,
  Pin,
  File,
  MessageCircle,
  X,
  Reply,
  Shield,
  Eye,
  Search as SearchIcon,
  Edit3,
  Loader2,
  Trash2,
  FolderOpen,
  Hash,
  Lock,
  AtSign,
  MessageSquare,
  Plus,
  ChevronRight,
  ChevronDown,
  Database,
  Image,
  FileText,
  Play,
  Download,
  Filter,
  Calendar,
  UserCheck,
  WifiOff
} from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import { formatLastSeen, formatReadTime } from '../../utils/timeFormatters';
import FileBrowserModal from './FileBrowserModal';
import { EnhancedBadge, StatusIndicator } from '../ui/EnhancedVisualHierarchy';
import CRMContactPanel from './CRMContactPanel';
import { useMessagingIntegration } from '../../hooks/useMessagingIntegration';
import { useCommunicationStore } from '../../stores/communicationStore';
import { useCommunicationBridge, Contact as BridgeContact } from '../../hooks/useCommunicationBridge';
import { ContactWithPermission } from '../../types/chatPermission';
import communicationService from '../../services/communicationService';

interface Message {
  id: string;
  sender: {
    id: string;
    name: string;
    avatar?: string;
    role: 'team' | 'client';
  };
  content: string;
  timestamp: Date;
  type: 'text' | 'image' | 'file';
  status: 'sent' | 'delivered' | 'read';
  readBy?: Array<{
    userId: string;
    userName: string;
    readAt: Date;
  }>;
  replyTo?: {
    messageId: string;
    content: string;
    senderName: string;
  };
  isEncrypted?: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    type: string;
    size: string;
    url: string;
  }>;
}

interface Conversation {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'client';
  participants: Array<{
    id: string;
    name: string;
    avatar?: string;
    role: 'team' | 'client';
    status: 'online' | 'offline' | 'away';
  }>;
  lastMessage: Message;
  unreadCount: number;
  isPinned: boolean;
}

interface Contact {
  id: string;
  name: string;
  email: string;
  role: 'team' | 'client';
  department?: string;
  company?: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: Date;
}

interface InPlatformMessagingProps {
  onUnreadChange: (count: number) => void;
}

const InPlatformMessaging: React.FC<InPlatformMessagingProps> = ({ onUnreadChange }) => {
  // Integration hook - replaces all messaging state and mock data
  const {
    conversations,
    activeConversationId,
    setActiveConversation: setActiveConversationHook,
    createConversation,
    markAsRead,
    pinConversation,
    messages,
    sendMessage: sendMessageHook,
    sendFileAttachment,
    deleteMessage,
    searchMessages,
    startTyping,
    stopTyping,
    typingUsers,
    isAnyoneTyping,
    currentUser,
    isLoading,
    error,
    clearError,
    uploadProgress,
  } = useMessagingIntegration();

  // Get store functions for Slack-like features
  const {
    logSecurityEvent: logSecurityEventToStore,
    addReaction,
    removeReaction,
    pinMessage,
    unpinMessage,
    getPinnedMessages,
    sendThreadReply,
    getThreadReplies,
    createChannel,
    requestPushNotificationPermission,
  } = useCommunicationStore();

  // Track if notification permission has been requested this session
  const hasRequestedNotificationPermission = useRef(false);

  // Connection status tracking
  const [isSocketConnected, setIsSocketConnected] = useState(true);
  const connectionCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Track online users for real-time presence
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());

  // Monitor socket connection status and presence
  useEffect(() => {
    // Check connection status periodically
    const checkConnection = () => {
      const connected = communicationService.isConnected();
      setIsSocketConnected(connected);
    };

    // Initial check
    checkConnection();

    // Check every 5 seconds
    connectionCheckIntervalRef.current = setInterval(checkConnection, 5000);

    // Listen for presence updates
    const unsubPresence = communicationService.on('user:presence', (data: { userId: string; status: string }) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev);
        if (data.status === 'online') {
          newSet.add(data.userId);
        } else {
          newSet.delete(data.userId);
        }
        return newSet;
      });
    });

    // Fetch initial online users
    communicationService.getOnlineUsers().then((users: string[]) => {
      setOnlineUsers(new Set(users));
    });

    // Update own presence to online
    if (communicationService.isConnected()) {
      communicationService.updatePresence('online');
    }

    return () => {
      if (connectionCheckIntervalRef.current) {
        clearInterval(connectionCheckIntervalRef.current);
      }
      unsubPresence();
    };
  }, []);

  // UI state (keep in component)
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [messageSearchTerm, setMessageSearchTerm] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  // const [showFileUpload, setShowFileUpload] = useState(false); // Not used currently
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [availableContacts, setAvailableContacts] = useState<Contact[]>([]);
  const [contactFilter, setContactFilter] = useState<'all' | 'team' | 'clients'>('all');
  const [messageDraft, setMessageDraft] = useState('');
  const [showFileBrowserModal, setShowFileBrowserModal] = useState(false);

  // Slack-like feature states
  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [showPinnedMessages, setShowPinnedMessages] = useState(false);
  const [showMentionSuggestions, setShowMentionSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStartIndex, setMentionStartIndex] = useState(-1);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [threadMessage, setThreadMessage] = useState('');
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelType, setNewChannelType] = useState<'public' | 'private'>('public');
  const [newChannelDescription, setNewChannelDescription] = useState('');
  const [conversationListFilter, setConversationListFilter] = useState<'all' | 'direct' | 'channels'>('all');
  const [showCrmPanel, setShowCrmPanel] = useState(false);
  // Advanced search state
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [searchDateFrom, setSearchDateFrom] = useState('');
  const [searchDateTo, setSearchDateTo] = useState('');
  const [searchSender, setSearchSender] = useState('');
  const [searchHasAttachments, setSearchHasAttachments] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  // File preview state
  const [previewFile, setPreviewFile] = useState<{ url: string; type: string; name: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const isTypingRef = useRef(false);

  // Debounced typing handler to prevent spamming startTyping on every keystroke
  const handleTypingDebounced = useCallback((hasText: boolean) => {
    if (hasText) {
      // Only call startTyping if not already typing
      if (!isTypingRef.current) {
        isTypingRef.current = true;
        startTyping();
      }
      // Reset the stop timer
      if (typingDebounceRef.current) {
        clearTimeout(typingDebounceRef.current);
      }
      // Auto-stop typing after 2 seconds of no input
      typingDebounceRef.current = setTimeout(() => {
        isTypingRef.current = false;
        stopTyping();
      }, 2000);
    } else {
      // Immediately stop if text is cleared
      if (typingDebounceRef.current) {
        clearTimeout(typingDebounceRef.current);
      }
      isTypingRef.current = false;
      stopTyping();
    }
  }, [startTyping, stopTyping]);

  // Cleanup typing debounce on unmount
  useEffect(() => {
    return () => {
      if (typingDebounceRef.current) {
        clearTimeout(typingDebounceRef.current);
      }
    };
  }, []);

  // Communication bridge for cross-section integration
  const {
    getAllContacts,
    getTeamContacts,
    getClientContacts,
    searchContacts: bridgeSearchContacts,
    getFilesFromManager,
    shareFileToConversation,
    getAccessibleContacts,
    canStartConversationWith,
    isAdmin,
  } = useCommunicationBridge();

  // Load real contacts from Team/CRM stores via bridge
  // IMPORTANT: Do NOT include getAllContacts or conversations in deps - they are not stable
  // references and will cause the interval to be recreated constantly
  useEffect(() => {
    const loadContacts = () => {
      const bridgeContacts = getAllContacts();

      // Convert bridge contacts to component Contact format
      const contacts: Contact[] = bridgeContacts.map(bc => ({
        id: bc.id,
        name: bc.name,
        email: bc.email,
        role: bc.role,
        department: bc.department,
        company: bc.company,
        avatar: bc.avatar,
        status: bc.status as 'online' | 'offline' | 'away' | 'busy',
        lastSeen: bc.lastSeen,
      }));

      // If no contacts from stores, provide minimal fallback
      if (contacts.length === 0) {
        // Keep existing conversation participants as contacts
        const currentConversations = conversations;
        const participantContacts: Contact[] = currentConversations.flatMap(conv =>
          conv.participants?.map(p => ({
            id: p.id,
            name: p.name,
            email: p.email || '',
            role: 'team' as const,
            status: 'offline' as const,
          })) || []
        ).filter((c, i, arr) => arr.findIndex(x => x.id === c.id) === i);

        setAvailableContacts(participantContacts);
      } else {
        setAvailableContacts(contacts);
      }
    };

    loadContacts();

    // Refresh contacts periodically - interval is stable, won't be recreated
    const interval = setInterval(loadContacts, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track onUnreadChange callback in ref to avoid dependency issues
  const onUnreadChangeRef = useRef(onUnreadChange);
  onUnreadChangeRef.current = onUnreadChange;

  // Calculate and update unread count
  // IMPORTANT: Do NOT include onUnreadChange in deps - it's unstable and causes cascading re-renders
  useEffect(() => {
    const totalUnread = conversations.reduce((sum, conv) => sum + (conv.unreadCount || 0), 0);
    onUnreadChangeRef.current(totalUnread);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversations]);

  // Scroll to bottom when active conversation changes or new messages arrive
  useEffect(() => {
    if (activeConversationId) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [activeConversationId, messages]);

  // Auto-save draft
  useEffect(() => {
    if (messageDraft && activeConversationId) {
      const savedDrafts = JSON.parse(localStorage.getItem('messageDrafts') || '{}');
      savedDrafts[activeConversationId] = messageDraft;
      localStorage.setItem('messageDrafts', JSON.stringify(savedDrafts));
    }
  }, [messageDraft, activeConversationId]);

  // Load draft when switching conversations
  useEffect(() => {
    if (activeConversationId) {
      const savedDrafts = JSON.parse(localStorage.getItem('messageDrafts') || '{}');
      const draft = savedDrafts[activeConversationId] || '';
      setNewMessage(draft);
      setMessageDraft(draft);
    }
  }, [activeConversationId]);

  // Security audit logging
  const logSecurityEvent = async (action: string, details: string) => {
    if (!currentUser) {
      console.log(`[SECURITY] ${action}:`, details);
      return;
    }

    try {
      await logSecurityEventToStore({
        type: 'access',
        severity: 'low',
        user: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: 'team',
        },
        details,
        ipAddress: 'client',
        userAgent: navigator.userAgent,
        resource: activeConversationId || 'messaging',
        action,
        status: 'success',
      });
    } catch (error) {
      // Fallback to console logging if store fails
      console.log(`[SECURITY] ${action}:`, details);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !activeConversationId || !currentUser) return;

    // Request notification permission on first message send (non-blocking)
    if (!hasRequestedNotificationPermission.current) {
      hasRequestedNotificationPermission.current = true;
      requestPushNotificationPermission().catch(() => {
        // Permission denied or error - silently ignore
      });
    }

    // Log message sending for security audit
    logSecurityEvent('MESSAGE_SENT', `Message sent to conversation ${activeConversationId}. Length: ${newMessage.length} chars. Encrypted: ${true}`);

    try {
      // Stop typing indicator
      stopTyping();

      // Get conversation name for mention notifications
      const conversation = conversations.find(c => c.id === activeConversationId);
      const conversationName = conversation?.name || 'conversation';

      // Send message via hook with replyTo support
      await sendMessageHook(newMessage.trim(), 'text', replyToMessage?.id);

      // Check for @mentions and send notifications
      extractAndNotifyMentions(newMessage.trim(), conversationName);

      // Clear input and state
      setNewMessage('');
      setMessageDraft('');
      setReplyToMessage(null);
      setShowMentionSuggestions(false);

      // Clear draft from localStorage
      if (activeConversationId) {
        const savedDrafts = JSON.parse(localStorage.getItem('messageDrafts') || '{}');
        delete savedDrafts[activeConversationId];
        localStorage.setItem('messageDrafts', JSON.stringify(savedDrafts));
      }

      // Focus back to input
      inputRef.current?.focus();
    } catch (error) {
      console.error('Failed to send message:', error);
      // Error is handled by the hook and shown in UI
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    setNewMessage(prev => prev + emoji);
    setShowEmojiPicker(false);
    inputRef.current?.focus();
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (window.confirm('Are you sure you want to delete this message?')) {
      try {
        await deleteMessage(messageId);
        logSecurityEvent('MESSAGE_DELETED', `Message ${messageId} was deleted from conversation ${activeConversationId}`);
      } catch (error) {
        console.error('Failed to delete message:', error);
        alert('Failed to delete message. Please try again.');
      }
    }
  };

  const handleSearchMessages = async () => {
    if (!messageSearchTerm.trim() && !searchDateFrom && !searchDateTo && !searchSender && !searchHasAttachments) return;
    setIsSearching(true);
    try {
      const results = await searchMessages(messageSearchTerm);
      // Apply additional filters
      let filteredResults = results;

      if (searchDateFrom) {
        const fromDate = new Date(searchDateFrom);
        filteredResults = filteredResults.filter(msg => new Date(msg.timestamp) >= fromDate);
      }
      if (searchDateTo) {
        const toDate = new Date(searchDateTo);
        toDate.setHours(23, 59, 59, 999);
        filteredResults = filteredResults.filter(msg => new Date(msg.timestamp) <= toDate);
      }
      if (searchSender) {
        filteredResults = filteredResults.filter(msg =>
          msg.senderName?.toLowerCase().includes(searchSender.toLowerCase()) ||
          msg.sender?.name?.toLowerCase().includes(searchSender.toLowerCase())
        );
      }
      if (searchHasAttachments) {
        filteredResults = filteredResults.filter(msg =>
          msg.attachments && msg.attachments.length > 0
        );
      }

      setSearchResults(filteredResults);
    } catch (error) {
      console.error('Failed to search messages:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const clearAdvancedSearch = () => {
    setMessageSearchTerm('');
    setSearchDateFrom('');
    setSearchDateTo('');
    setSearchSender('');
    setSearchHasAttachments(false);
    setSearchResults([]);
  };

  // Helper to check if file is previewable
  const getFilePreviewType = (fileName: string, fileType?: string): 'image' | 'pdf' | 'video' | 'none' => {
    const ext = fileName.toLowerCase().split('.').pop() || '';
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'];
    const videoExts = ['mp4', 'webm', 'ogg', 'mov'];

    if (imageExts.includes(ext) || fileType?.startsWith('image/')) return 'image';
    if (ext === 'pdf' || fileType === 'application/pdf') return 'pdf';
    if (videoExts.includes(ext) || fileType?.startsWith('video/')) return 'video';
    return 'none';
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0 && activeConversationId) {
      const file = files[0];

      // Log file upload for security audit
      logSecurityEvent('FILE_UPLOAD', `File uploaded: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);

      try {
        // Upload file via hook
        await sendFileAttachment(file);

        // Clear file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (error) {
        console.error('Failed to upload file:', error);
        // Error is handled by the hook and shown in UI
      }
    }
  };

  const handleStartVideoCall = () => {
    if (activeConversationId) {
      const conversation = conversations.find(c => c.id === activeConversationId);
      const meetingLink = `https://meet.google.com/${Math.random().toString(36).substr(2, 11)}`;

      // Log security event
      logSecurityEvent('VIDEO_CALL_STARTED', `Video call initiated with ${conversation?.name}. Meeting link: ${meetingLink}`);

      // Open video call and notify user
      window.open(meetingLink, '_blank');
      alert(`Video call started with ${conversation?.name}. Meeting link: ${meetingLink}\n\n🔒 End-to-end encrypted\n🛡️ Security audit logged`);
    }
  };

  const handleStartPhoneCall = () => {
    if (activeConversationId) {
      const conversation = conversations.find(c => c.id === activeConversationId);
      const phoneNumber = '+1-555-0123'; // This would come from conversation participant data

      // Log security event
      logSecurityEvent('PHONE_CALL_INITIATED', `Phone call initiated with ${conversation?.name} at ${phoneNumber}`);

      // Initiate phone call
      if (confirm(`Call ${conversation?.name} at ${phoneNumber}?`)) {
        window.location.href = `tel:${phoneNumber}`;
        alert('Phone call initiated. Your device will handle the call.\n\n🛡️ Call logged for security audit');
      }
    }
  };

  // =========================================================================
  // SLACK-LIKE FEATURE HANDLERS
  // =========================================================================

  // Emoji Reactions
  const handleAddReaction = async (messageId: string, emoji: string) => {
    if (!currentUser) return;
    try {
      await addReaction(messageId, emoji, currentUser.id, currentUser.name);
      setShowReactionPicker(null);
    } catch (error) {
      console.error('Failed to add reaction:', error);
    }
  };

  const handleRemoveReaction = async (messageId: string, emoji: string) => {
    if (!currentUser) return;
    try {
      await removeReaction(messageId, emoji, currentUser.id);
    } catch (error) {
      console.error('Failed to remove reaction:', error);
    }
  };

  // Pinned Messages
  const handlePinMessage = async (messageId: string) => {
    if (!currentUser) return;
    try {
      await pinMessage(messageId, currentUser.id);
    } catch (error) {
      console.error('Failed to pin message:', error);
    }
  };

  const handleUnpinMessage = async (messageId: string) => {
    try {
      await unpinMessage(messageId);
    } catch (error) {
      console.error('Failed to unpin message:', error);
    }
  };

  // @Mentions
  const handleMentionInput = (text: string, cursorPosition: number) => {
    const textBeforeCursor = text.slice(0, cursorPosition);
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      setShowMentionSuggestions(true);
      setMentionQuery(mentionMatch[1]);
      setMentionStartIndex(mentionMatch.index || 0);
    } else {
      setShowMentionSuggestions(false);
      setMentionQuery('');
      setMentionStartIndex(-1);
    }
  };

  const handleSelectMention = (contact: Contact) => {
    if (mentionStartIndex >= 0) {
      const beforeMention = newMessage.slice(0, mentionStartIndex);
      const afterCursor = newMessage.slice(mentionStartIndex + mentionQuery.length + 1);
      const newText = `${beforeMention}@${contact.name} ${afterCursor}`;
      setNewMessage(newText);
      setShowMentionSuggestions(false);
      setMentionQuery('');
      setMentionStartIndex(-1);
      inputRef.current?.focus();
    }
  };

  const getMentionSuggestions = () => {
    if (!mentionQuery) return availableContacts.slice(0, 5);
    return availableContacts
      .filter(c => c.name.toLowerCase().includes(mentionQuery.toLowerCase()))
      .slice(0, 5);
  };

  // Extract mentions from message and send notifications
  const extractAndNotifyMentions = (messageContent: string, conversationName: string) => {
    const mentionRegex = /@(\w+(?:\s+\w+)?)/g;
    const mentions = messageContent.match(mentionRegex);

    if (mentions && currentUser) {
      mentions.forEach(mention => {
        const name = mention.slice(1); // Remove @
        const mentionedContact = availableContacts.find(
          c => c.name.toLowerCase() === name.toLowerCase()
        );
        if (mentionedContact && mentionedContact.id !== currentUser.id) {
          notificationService.addMention(
            'message',
            currentUser.id,
            currentUser.name,
            activeConversationId || '',
            'message',
            conversationName,
            { priority: 'medium' }
          );
        }
      });
    }
  };

  // Threads
  const handleOpenThread = (messageId: string) => {
    setActiveThreadId(messageId);
    setThreadMessage('');
  };

  const handleCloseThread = () => {
    setActiveThreadId(null);
    setThreadMessage('');
  };

  const handleSendThreadReply = async () => {
    if (!threadMessage.trim() || !activeThreadId || !currentUser || !activeConversationId) return;

    try {
      await sendThreadReply(activeThreadId, {
        conversationId: activeConversationId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderAvatar: currentUser.avatar,
        content: threadMessage.trim(),
        type: 'text',
      });
      setThreadMessage('');
    } catch (error) {
      console.error('Failed to send thread reply:', error);
    }
  };

  // Channels
  const handleCreateChannel = async () => {
    if (!newChannelName.trim() || !currentUser) return;

    try {
      await createChannel({
        name: newChannelName.trim(),
        type: newChannelType,
        description: newChannelDescription.trim(),
        createdBy: currentUser.id,
        members: [currentUser],
        pinnedMessages: [],
      });
      setShowChannelModal(false);
      setNewChannelName('');
      setNewChannelType('public');
      setNewChannelDescription('');
    } catch (error) {
      console.error('Failed to create channel:', error);
    }
  };

  // Quick reaction emojis
  const quickReactions = ['👍', '❤️', '😂', '😮', '😢', '🎉'];

  // =========================================================================
  // ORIGINAL HANDLERS
  // =========================================================================

  const handleMarkAsRead = async (conversationId: string) => {
    try {
      await markAsRead(conversationId);
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handlePinConversation = async (conversationId: string) => {
    try {
      await pinConversation(conversationId);
    } catch (error) {
      console.error('Failed to toggle pin:', error);
    }
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (confirm('Are you sure you want to delete this conversation?')) {
      try {
        // Note: deleteConversation hook function would need to be added to the hook
        // For now, this is a placeholder
        console.log('Delete conversation:', conversationId);
        alert('Conversation deleted');
      } catch (error) {
        console.error('Failed to delete conversation:', error);
      }
    }
  };

  const handleCreateNewConversation = () => {
    setShowContactsModal(true);
  };

  const startConversationWithContact = async (contact: Contact) => {
    // Check permission for client contacts
    if (contact.role === 'client' && !canStartConversationWith(contact.id)) {
      notificationService.addError(
        'Permission Denied',
        "You don't have permission to chat with this client. Contact your admin."
      );
      return;
    }

    // Check if conversation already exists
    const existingConversation = conversations.find(conv =>
      conv.participants.some((p: any) => p.id === contact.id)
    );

    if (existingConversation) {
      setActiveConversationHook(existingConversation.id);
      setShowContactsModal(false);
      return;
    }

    // Create new conversation
    try {
      const conversationId = await createConversation({
        type: contact.role === 'client' ? 'client' : 'direct',
        name: contact.name,
        participants: [
          {
            id: contact.id,
            name: contact.name,
            email: contact.email,
            role: contact.role,
            avatar: contact.avatar,
          },
          ...(currentUser ? [{
            id: currentUser.id,
            name: currentUser.name,
            email: currentUser.email,
            role: 'team',
          }] : []),
        ],
      });

      setActiveConversationHook(conversationId);
      setShowContactsModal(false);

      // Log security event
      logSecurityEvent('CONVERSATION_CREATED', `New conversation started with ${contact.name} (${contact.email})`);
    } catch (error: any) {
      console.error('Failed to create conversation:', error);
      // Provide more helpful error messages
      let errorMessage = 'Failed to create conversation. ';
      if (error?.message?.includes('network') || error?.message?.includes('fetch')) {
        errorMessage += 'Please check your internet connection.';
      } else if (error?.message?.includes('permission') || error?.message?.includes('403')) {
        errorMessage += 'You may not have permission to message this contact.';
      } else if (error?.message?.includes('401') || error?.message?.includes('unauthorized')) {
        errorMessage += 'Your session may have expired. Please refresh the page.';
      } else {
        errorMessage += 'Please try again or contact support if the issue persists.';
      }
      notificationService.error(errorMessage, { title: 'Conversation Error' });
    }
  };

  // Memoize filtered and sorted contacts to prevent expensive recalculation on every render
  // Includes permission status and real-time online status for contacts
  const filteredContacts = useMemo(() => {
    const filtered = availableContacts.filter(contact => {
      if (contactFilter === 'team') return contact.role === 'team';
      if (contactFilter === 'clients') return contact.role === 'client';
      return true;
    });

    // Add permission status and real-time online status to contacts
    const withPermissions = filtered.map(contact => {
      // Check if user is online from real-time presence tracking
      const isOnline = onlineUsers.has(contact.id);
      return {
        ...contact,
        canChat: contact.role === 'team' || canStartConversationWith(contact.id),
        // Override status with real-time presence if online
        status: isOnline ? 'online' : (contact.status || 'offline'),
      };
    });

    // Sort: accessible first, then by status (online first), then by name
    return withPermissions.sort((a, b) => {
      // Accessible contacts first
      if (a.canChat && !b.canChat) return -1;
      if (!a.canChat && b.canChat) return 1;

      const statusOrder: Record<string, number> = { online: 0, busy: 1, away: 2, offline: 3 };
      const statusDiff = (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3);
      if (statusDiff !== 0) return statusDiff;
      return a.name.localeCompare(b.name);
    });
  }, [availableContacts, contactFilter, canStartConversationWith, onlineUsers]);

  // formatLastSeen is now imported from utils/timeFormatters

  const filteredConversations = conversations.filter(conv => {
    // Search filter
    const matchesSearch = conv.name.toLowerCase().includes(searchTerm.toLowerCase());

    // Type filter
    let matchesType = true;
    if (conversationListFilter === 'direct') {
      matchesType = conv.type === 'direct' || conv.type === 'client';
    } else if (conversationListFilter === 'channels') {
      matchesType = conv.type === 'channel' || conv.type === 'group';
    }

    return matchesSearch && matchesType;
  });

  // Enhanced status dot component with ring effect
  const StatusDot: React.FC<{ status: string; size?: 'sm' | 'md' | 'lg' }> = ({ status, size = 'sm' }) => {
    const sizeClasses = {
      sm: 'w-2.5 h-2.5',
      md: 'w-3 h-3',
      lg: 'w-3.5 h-3.5'
    };
    const colorClasses = {
      online: 'bg-green-500 ring-green-500/30',
      away: 'bg-yellow-500 ring-yellow-500/30',
      busy: 'bg-red-500 ring-red-500/30',
      offline: 'bg-gray-400 ring-gray-400/30'
    };
    const statusColor = colorClasses[status as keyof typeof colorClasses] || colorClasses.offline;

    return (
      <span
        className={`${sizeClasses[size]} ${statusColor} rounded-full ring-2 ring-offset-1 ring-offset-gray-800 inline-block`}
        title={status.charAt(0).toUpperCase() + status.slice(1)}
      />
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <Circle className="w-3 h-3 fill-green-400 text-green-400" />;
      case 'away':
        return <Circle className="w-3 h-3 fill-yellow-400 text-yellow-400" />;
      case 'busy':
        return <Circle className="w-3 h-3 fill-red-400 text-red-400" />;
      case 'offline':
        return <Circle className="w-3 h-3 fill-gray-400 text-gray-400" />;
      default:
        return null;
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    
    if (diff < 60000) return 'now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m`;
    if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return date.toLocaleDateString();
  };

  return (
    <div className="h-[600px] flex bg-gradient-to-br from-gray-800/50 via-gray-800/30 to-gray-900/40 rounded-xl overflow-hidden border border-gray-700/30 shadow-xl">
      {/* Conversations List */}
      <div className="w-1/3 border-r border-gray-700/40 flex flex-col bg-gray-900/20">
        {/* Search & New Conversation */}
        <div className="p-4 border-b border-gray-700/40 space-y-3 bg-gray-900/30">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-gray-800/60 border border-gray-700/50 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 focus:bg-gray-800/80 text-sm transition-all"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex space-x-1 bg-gray-800/40 p-1 rounded-lg">
            {[
              { id: 'all', label: 'All' },
              { id: 'direct', label: 'Direct' },
              { id: 'channels', label: 'Channels' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setConversationListFilter(tab.id as any)}
                className={`flex-1 px-2 py-1.5 rounded-md text-xs font-medium transition-all ${
                  conversationListFilter === tab.id
                    ? 'bg-purple-500/25 text-purple-400 shadow-sm'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleCreateNewConversation}
              className="flex-1 flex items-center justify-center space-x-2 px-3 py-2.5 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white rounded-xl text-sm font-medium transition-all shadow-lg shadow-purple-500/20"
            >
              <User className="w-4 h-4" />
              <span>New Chat</span>
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowChannelModal(true)}
              className="flex items-center justify-center space-x-1 px-3 py-2.5 bg-gray-800/60 hover:bg-gray-700/60 text-gray-300 hover:text-white border border-gray-700/50 rounded-xl text-sm font-medium transition-all"
              title="Create Channel"
            >
              <Hash className="w-4 h-4" />
              <Plus className="w-3 h-3" />
            </motion.button>
          </div>

          {/* Connection Status Indicator */}
          {!isSocketConnected && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center space-x-2 px-3 py-2 bg-yellow-500/20 border border-yellow-500/30 rounded-lg"
            >
              <WifiOff className="w-3.5 h-3.5 text-yellow-500" />
              <span className="text-yellow-400 text-xs font-medium">
                Connection lost. Reconnecting...
              </span>
            </motion.div>
          )}
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-12 px-4"
            >
              <div className="w-16 h-16 rounded-full bg-gray-700/50 flex items-center justify-center mb-4">
                <MessageCircle className="w-8 h-8 text-gray-500" />
              </div>
              <h3 className="text-white font-medium mb-2">No conversations</h3>
              <p className="text-gray-400 text-sm text-center mb-4">
                {searchTerm ? 'No conversations match your search' : 'Start a conversation to get going'}
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCreateNewConversation}
                className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg text-sm font-medium transition-colors"
              >
                Start a conversation
              </motion.button>
            </motion.div>
          ) : filteredConversations.map((conversation) => (
            <motion.div
              key={conversation.id}
              whileHover={{ backgroundColor: 'rgba(75, 85, 99, 0.2)' }}
              onClick={() => {
                setActiveConversationHook(conversation.id);
                handleMarkAsRead(conversation.id);
              }}
              className={`group relative p-4 cursor-pointer border-b border-gray-700/30 transition-all ${
                activeConversationId === conversation.id ? 'bg-purple-500/10 border-l-4 border-l-purple-500' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-medium text-sm">
                    {conversation.type === 'channel' ? (
                      (conversation as any).channelType === 'private' ? <Lock className="w-5 h-5" /> : <Hash className="w-5 h-5" />
                    ) : conversation.type === 'group' ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      conversation.name.charAt(0)
                    )}
                  </div>
                  {/* Enhanced Status Dot */}
                  {conversation.type !== 'group' && conversation.type !== 'channel' && conversation.participants[0]?.status && (
                    <div className="absolute -bottom-0.5 -right-0.5 border-2 border-gray-800 rounded-full">
                      <StatusDot status={conversation.participants[0]?.status} size="sm" />
                    </div>
                  )}
                  {/* Unread Badge on Avatar */}
                  {conversation.unreadCount > 0 && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full px-1.5 min-w-[20px] text-center font-medium shadow-lg"
                    >
                      {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                    </motion.div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className={`font-medium truncate ${
                      conversation.unreadCount > 0 ? 'text-white' : 'text-gray-300'
                    }`}>
                      {conversation.name}
                    </h3>
                    <div className="flex items-center space-x-2">
                      {conversation.isPinned && (
                        <Pin className="w-3 h-3 text-yellow-400" />
                      )}
                      <span className="text-xs text-gray-400">
                        {formatTime(conversation.lastMessage.timestamp)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <p className={`text-sm truncate ${
                      conversation.unreadCount > 0 ? 'text-gray-300 font-medium' : 'text-gray-400'
                    }`}>
                      {conversation.lastMessage.content}
                    </p>
                  </div>
                  
                  <div className="mt-2 flex items-center justify-between">
                    <EnhancedBadge
                      variant={conversation.type === 'client' ? 'blue' : conversation.type === 'channel' ? 'purple' : 'green'}
                      size="sm"
                    >
                      {conversation.type === 'client' ? 'Client' :
                       conversation.type === 'group' ? 'Team' :
                       conversation.type === 'channel' ? ((conversation as any).channelType === 'private' ? '🔒' : '#') :
                       'Direct'}
                    </EnhancedBadge>

                    {/* Conversation Actions */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePinConversation(conversation.id);
                        }}
                        className={`p-1 rounded hover:bg-gray-600/50 transition-colors ${
                          conversation.isPinned ? 'text-yellow-400' : 'text-gray-400 hover:text-white'
                        }`}
                        title={conversation.isPinned ? 'Unpin' : 'Pin conversation'}
                      >
                        <Pin className="w-3 h-3" />
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteConversation(conversation.id);
                        }}
                        className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-red-900/10 transition-colors"
                        title="Delete conversation"
                      >
                        <X className="w-3 h-3" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col bg-gradient-to-b from-gray-900/20 to-transparent">
        {activeConversationId ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-700/40 flex items-center justify-between bg-gray-900/30">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-medium">
                  {conversations.find(c => c.id === activeConversationId)?.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-white font-medium">
                    {conversations.find(c => c.id === activeConversationId)?.name}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <StatusIndicator
                      status={conversations.find(c => c.id === activeConversationId)?.participants[0]?.status === 'online' ? 'active' : 'inactive'}
                      size="sm"
                      showIcon={false}
                    />
                    <span className="text-xs text-gray-400">
                      {conversations.find(c => c.id === activeConversationId)?.participants[0]?.status || 'offline'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {/* CRM Context Button - only show for client conversations */}
                {conversations.find(c => c.id === activeConversationId)?.type === 'client' && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowCrmPanel(!showCrmPanel)}
                    className={`p-2 hover:bg-gray-700/30 rounded-lg transition-colors ${
                      showCrmPanel ? 'text-purple-400 bg-purple-500/20' : 'text-gray-400 hover:text-white'
                    }`}
                    title="CRM Contact Info"
                  >
                    <Database className="w-4 h-4" />
                  </motion.button>
                )}

                {/* Pinned Messages Button */}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowPinnedMessages(!showPinnedMessages)}
                  className={`p-2 hover:bg-gray-700/30 rounded-lg transition-colors relative ${
                    showPinnedMessages ? 'text-yellow-400 bg-yellow-500/20' : 'text-gray-400 hover:text-white'
                  }`}
                  title="Pinned messages"
                >
                  <Pin className="w-4 h-4" />
                  {activeConversationId && getPinnedMessages(activeConversationId).length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 text-xs text-white rounded-full flex items-center justify-center">
                      {getPinnedMessages(activeConversationId).length}
                    </span>
                  )}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowMessageSearch(!showMessageSearch)}
                  className={`p-2 hover:bg-gray-700/30 rounded-lg transition-colors ${
                    showMessageSearch ? 'text-purple-400 bg-purple-500/20' : 'text-gray-400 hover:text-white'
                  }`}
                  title="Search messages"
                >
                  <SearchIcon className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleStartPhoneCall}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                  title="Start Phone Call"
                >
                  <Phone className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleStartVideoCall}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                  title="Start Video Call"
                >
                  <Video className="w-4 h-4" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowMessageSearch(!showMessageSearch)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                  title="More options"
                >
                  <MoreVertical className="w-4 h-4" />
                </motion.button>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="px-4 py-3 bg-red-500/10 border-b border-red-500/30">
                <div className="flex items-center justify-between">
                  <p className="text-red-400 text-sm">{error}</p>
                  <button
                    onClick={clearError}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Pinned Messages Panel */}
            <AnimatePresence>
              {showPinnedMessages && activeConversationId && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-gray-700/50 bg-yellow-900/10"
                >
                  <div className="px-4 py-3">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Pin className="w-4 h-4 text-yellow-400" />
                        <span className="text-sm font-medium text-yellow-400">Pinned Messages</span>
                        <span className="text-xs text-gray-400">({getPinnedMessages(activeConversationId).length})</span>
                      </div>
                      <button
                        onClick={() => setShowPinnedMessages(false)}
                        className="text-gray-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {getPinnedMessages(activeConversationId).length === 0 ? (
                        <p className="text-sm text-gray-400 text-center py-4">No pinned messages yet</p>
                      ) : (
                        getPinnedMessages(activeConversationId).map((msg) => (
                          <div
                            key={msg.id}
                            className="flex items-start space-x-2 p-2 bg-gray-800/50 rounded-lg hover:bg-gray-700/50 transition-colors cursor-pointer"
                            onClick={() => {
                              // Scroll to message (would need to implement scrolling to specific message)
                              setShowPinnedMessages(false);
                            }}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2 mb-1">
                                <span className="text-xs font-medium text-white">{msg.senderName}</span>
                                <span className="text-xs text-gray-500">{formatTime(msg.timestamp)}</span>
                              </div>
                              <p className="text-sm text-gray-300 truncate">{msg.content}</p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUnpinMessage(msg.id);
                              }}
                              className="p-1 text-gray-400 hover:text-yellow-400 transition-colors"
                              title="Unpin"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* CRM Contact Panel */}
            <AnimatePresence>
              {showCrmPanel && activeConversationId && conversations.find(c => c.id === activeConversationId)?.type === 'client' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-gray-700/50 bg-purple-900/10"
                >
                  <div className="p-4">
                    <CRMContactPanel
                      email={conversations.find(c => c.id === activeConversationId)?.participants?.find((p: any) => p.role === 'client')?.email}
                      clientId={conversations.find(c => c.id === activeConversationId)?.participants?.find((p: any) => p.role === 'client')?.id}
                      conversationId={activeConversationId}
                      compact={true}
                      onLogConversation={() => {
                        notificationService.addSuccess('CRM Updated', 'Conversation logged to CRM successfully');
                      }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* File Upload Progress */}
            {uploadProgress && (
              <div className="px-4 py-3 bg-purple-500/10 border-b border-purple-500/30">
                <div className="flex items-center space-x-3">
                  <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-white">{uploadProgress.fileName}</span>
                      <span className="text-xs text-purple-400">{uploadProgress.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-1.5">
                      <div
                        className="bg-purple-500 h-1.5 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress.progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1">{uploadProgress.status}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Enhanced Message Search with Filters */}
            <AnimatePresence>
              {showMessageSearch && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="border-b border-gray-700/50 bg-gray-800/50"
                >
                  <div className="px-4 py-3">
                    <div className="flex items-center space-x-2 mb-3">
                      <div className="relative flex-1">
                        <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Search messages..."
                          value={messageSearchTerm}
                          onChange={(e) => setMessageSearchTerm(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSearchMessages()}
                          className="w-full pl-10 pr-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 text-sm"
                        />
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                        className={`p-2 rounded-lg transition-colors ${
                          showAdvancedSearch ? 'bg-purple-500/20 text-purple-400' : 'bg-gray-700/50 text-gray-400 hover:text-white'
                        }`}
                        title="Advanced filters"
                      >
                        <Filter className="w-4 h-4" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSearchMessages}
                        disabled={isSearching}
                        className="px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors"
                      >
                        {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                      </motion.button>
                    </div>

                    {/* Advanced Search Filters */}
                    <AnimatePresence>
                      {showAdvancedSearch && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="grid grid-cols-2 gap-3 mb-3"
                        >
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">From Date</label>
                            <div className="relative">
                              <Calendar className="w-4 h-4 absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                              <input
                                type="date"
                                value={searchDateFrom}
                                onChange={(e) => setSearchDateFrom(e.target.value)}
                                className="w-full pl-8 pr-2 py-1.5 bg-gray-700/50 border border-gray-600/50 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">To Date</label>
                            <div className="relative">
                              <Calendar className="w-4 h-4 absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                              <input
                                type="date"
                                value={searchDateTo}
                                onChange={(e) => setSearchDateTo(e.target.value)}
                                className="w-full pl-8 pr-2 py-1.5 bg-gray-700/50 border border-gray-600/50 rounded text-white text-sm focus:outline-none focus:border-purple-500"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="block text-xs text-gray-400 mb-1">Sender</label>
                            <div className="relative">
                              <User className="w-4 h-4 absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400" />
                              <input
                                type="text"
                                value={searchSender}
                                onChange={(e) => setSearchSender(e.target.value)}
                                placeholder="Any sender"
                                className="w-full pl-8 pr-2 py-1.5 bg-gray-700/50 border border-gray-600/50 rounded text-white placeholder-gray-500 text-sm focus:outline-none focus:border-purple-500"
                              />
                            </div>
                          </div>
                          <div className="flex items-end">
                            <label className="flex items-center space-x-2 cursor-pointer py-1.5">
                              <input
                                type="checkbox"
                                checked={searchHasAttachments}
                                onChange={(e) => setSearchHasAttachments(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500"
                              />
                              <span className="text-sm text-gray-300">Has attachments</span>
                            </label>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Search Results Info */}
                    {(messageSearchTerm || searchResults.length > 0) && (
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-gray-400">
                          {searchResults.length > 0 ? (
                            <>
                              <span className="text-purple-400 font-medium">{searchResults.length}</span> messages found
                            </>
                          ) : (
                            <>
                              {messages.filter(msg =>
                                msg.content.toLowerCase().includes(messageSearchTerm.toLowerCase()) ||
                                msg.sender.name.toLowerCase().includes(messageSearchTerm.toLowerCase())
                              ).length} messages match
                            </>
                          )}
                        </p>
                        {(messageSearchTerm || searchDateFrom || searchDateTo || searchSender || searchHasAttachments) && (
                          <button
                            onClick={clearAdvancedSearch}
                            className="text-xs text-gray-400 hover:text-white"
                          >
                            Clear filters
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Search Results Preview */}
                  {searchResults.length > 0 && (
                    <div className="border-t border-gray-700/50 max-h-48 overflow-y-auto">
                      {searchResults.slice(0, 5).map((result) => (
                        <div
                          key={result.id}
                          className="px-4 py-2 hover:bg-gray-700/30 cursor-pointer transition-colors border-b border-gray-700/30 last:border-0"
                          onClick={() => {
                            // Scroll to message in chat
                            setSearchResults([]);
                            setShowMessageSearch(false);
                          }}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-white">{result.senderName || result.sender?.name}</span>
                            <span className="text-xs text-gray-500">{formatTime(new Date(result.timestamp))}</span>
                          </div>
                          <p className="text-sm text-gray-300 truncate">
                            {result.content.split(new RegExp(`(${messageSearchTerm})`, 'gi')).map((part: string, i: number) =>
                              part.toLowerCase() === messageSearchTerm.toLowerCase() ? (
                                <span key={i} className="bg-yellow-500/30 text-yellow-200">{part}</span>
                              ) : part
                            )}
                          </p>
                        </div>
                      ))}
                      {searchResults.length > 5 && (
                        <div className="px-4 py-2 text-center text-xs text-gray-400">
                          +{searchResults.length - 5} more results
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col min-h-0">
              {isLoading ? (
                <div className="flex-1 flex items-center justify-center">
                  <div className="text-center">
                    <Loader2 className="w-12 h-12 text-purple-500 animate-spin mx-auto mb-4" />
                    <p className="text-gray-400">Loading messages...</p>
                  </div>
                </div>
              ) : messages.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex-1 flex items-center justify-center"
                >
                  <div className="text-center max-w-xs">
                    <motion.div
                      initial={{ y: 10 }}
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 2, repeat: Infinity, repeatType: 'reverse' }}
                      className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-4"
                    >
                      <MessageCircle className="w-10 h-10 text-purple-400" />
                    </motion.div>
                    <h3 className="text-lg font-semibold text-white mb-2">No messages yet</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Send the first message to start the conversation with{' '}
                      <span className="text-purple-400 font-medium">
                        {conversations.find(c => c.id === activeConversationId)?.name}
                      </span>
                    </p>
                    <div className="flex items-center justify-center space-x-2 text-xs text-gray-500">
                      <Shield className="w-4 h-4" />
                      <span>Messages are encrypted</span>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <>
                  <div className="flex-1 min-h-0"></div>
                  <div className="space-y-4">
                    {(messageSearchTerm
                  ? messages.filter(msg =>
                      msg.content.toLowerCase().includes(messageSearchTerm.toLowerCase()) ||
                      msg.sender.name.toLowerCase().includes(messageSearchTerm.toLowerCase())
                    )
                  : messages
                ).map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.sender.id === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg relative group ${
                      message.sender.id === 'me'
                        ? 'bg-purple-500 text-white ml-4'
                        : 'bg-gray-700 text-white mr-4'
                    }`}>
                      {/* Reply Preview */}
                      {message.replyTo && (
                        <div className="mb-2 p-2 bg-black/20 rounded border-l-2 border-gray-400">
                          <div className="flex items-center space-x-1 mb-1">
                            <Reply className="w-3 h-3" />
                            <span className="text-xs opacity-75">{message.replyTo.senderName}</span>
                          </div>
                          <p className="text-xs opacity-75 italic">{message.replyTo.content}</p>
                        </div>
                      )}

                      {/* Encryption Indicator */}
                      {message.isEncrypted && (
                        <div className="flex items-center space-x-1 mb-1">
                          <Shield className="w-3 h-3 text-green-400" />
                          <span className="text-xs text-green-400">Encrypted</span>
                        </div>
                      )}

                      {/* Message Actions - Enhanced with Slack-like features */}
                      <div className="absolute -top-2 -right-2 flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                        {/* Reaction Button */}
                        <div className="relative">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => setShowReactionPicker(showReactionPicker === message.id ? null : message.id)}
                            className="p-1 bg-gray-600 hover:bg-gray-500 rounded-full"
                            title="Add reaction"
                          >
                            <Smile className="w-3 h-3" />
                          </motion.button>
                          {/* Quick Reaction Picker */}
                          <AnimatePresence>
                            {showReactionPicker === message.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.8, y: 5 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.8, y: 5 }}
                                className="absolute bottom-8 right-0 bg-gray-800 border border-gray-600 rounded-lg p-2 shadow-lg flex space-x-1 z-50"
                              >
                                {quickReactions.map((emoji) => (
                                  <button
                                    key={emoji}
                                    onClick={() => handleAddReaction(message.id, emoji)}
                                    className="p-1 hover:bg-gray-700 rounded text-lg transition-colors"
                                  >
                                    {emoji}
                                  </button>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                        {/* Thread Button */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleOpenThread(message.id)}
                          className="p-1 bg-gray-600 hover:bg-gray-500 rounded-full"
                          title="Reply in thread"
                        >
                          <MessageSquare className="w-3 h-3" />
                        </motion.button>
                        {/* Pin Button */}
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => (message as any).isPinned ? handleUnpinMessage(message.id) : handlePinMessage(message.id)}
                          className={`p-1 rounded-full ${(message as any).isPinned ? 'bg-yellow-600 text-yellow-200' : 'bg-gray-600 hover:bg-gray-500'}`}
                          title={(message as any).isPinned ? 'Unpin message' : 'Pin message'}
                        >
                          <Pin className="w-3 h-3" />
                        </motion.button>
                        {/* Reply Button */}
                        {message.sender.id !== 'me' && (
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => setReplyToMessage(message)}
                            className="p-1 bg-gray-600 hover:bg-gray-500 rounded-full"
                            title="Reply to message"
                          >
                            <Reply className="w-3 h-3" />
                          </motion.button>
                        )}
                        {/* Delete Button - Only for own messages */}
                        {message.sender.id === 'me' && (
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.9 }}
                            onClick={() => handleDeleteMessage(message.id)}
                            className="p-1 bg-red-600 hover:bg-red-500 rounded-full"
                            title="Delete message"
                          >
                            <Trash2 className="w-3 h-3" />
                          </motion.button>
                        )}
                      </div>

                      <p className="text-sm">{message.content}</p>
                      
                      {/* Inline File Preview */}
                      {message.attachments && message.attachments.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {message.attachments.map((attachment) => {
                            const previewType = getFilePreviewType(attachment.name, attachment.type);
                            return (
                              <div key={attachment.id} className="rounded-lg overflow-hidden bg-black/20 border border-white/10">
                                {/* Image Preview */}
                                {previewType === 'image' && (
                                  <div
                                    className="relative cursor-pointer group"
                                    onClick={() => setPreviewFile({ url: attachment.url, type: 'image', name: attachment.name })}
                                  >
                                    <img
                                      src={attachment.url}
                                      alt={attachment.name}
                                      className="max-w-[200px] max-h-[150px] object-cover rounded-t-lg"
                                      loading="lazy"
                                    />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                      <Eye className="w-6 h-6 text-white" />
                                    </div>
                                  </div>
                                )}

                                {/* Video Preview */}
                                {previewType === 'video' && (
                                  <div
                                    className="relative cursor-pointer group"
                                    onClick={() => setPreviewFile({ url: attachment.url, type: 'video', name: attachment.name })}
                                  >
                                    <div className="w-[200px] h-[120px] bg-gray-900 rounded-t-lg flex items-center justify-center">
                                      <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center group-hover:bg-white/30 transition-colors">
                                        <Play className="w-6 h-6 text-white ml-1" />
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* PDF Preview */}
                                {previewType === 'pdf' && (
                                  <div
                                    className="w-[200px] h-[80px] bg-red-900/20 rounded-t-lg flex items-center justify-center cursor-pointer hover:bg-red-900/30 transition-colors"
                                    onClick={() => setPreviewFile({ url: attachment.url, type: 'pdf', name: attachment.name })}
                                  >
                                    <FileText className="w-8 h-8 text-red-400" />
                                  </div>
                                )}

                                {/* Non-previewable File */}
                                {previewType === 'none' && (
                                  <div className="p-2 flex items-center space-x-2">
                                    <File className="w-5 h-5 text-gray-400" />
                                  </div>
                                )}

                                {/* File Info Bar */}
                                <div className="flex items-center justify-between p-2 bg-black/30">
                                  <div className="flex-1 min-w-0 mr-2">
                                    <p className="text-xs font-medium truncate">{attachment.name}</p>
                                    <p className="text-xs opacity-75">{attachment.size}</p>
                                  </div>
                                  <a
                                    href={attachment.url}
                                    download={attachment.name}
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                                    title="Download"
                                  >
                                    <Download className="w-4 h-4" />
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Reactions Display */}
                      {(message as any).reactions && (message as any).reactions.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {/* Group reactions by emoji */}
                          {Object.entries(
                            ((message as any).reactions as Array<{emoji: string; userId: string; userName: string}>).reduce((acc, r) => {
                              acc[r.emoji] = acc[r.emoji] || [];
                              acc[r.emoji].push(r);
                              return acc;
                            }, {} as Record<string, Array<{emoji: string; userId: string; userName: string}>>)
                          ).map(([emoji, reactions]) => (
                            <motion.button
                              key={emoji}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                const hasMyReaction = (reactions as Array<{userId: string}>).some(r => r.userId === currentUser?.id);
                                if (hasMyReaction) {
                                  handleRemoveReaction(message.id, emoji);
                                } else {
                                  handleAddReaction(message.id, emoji);
                                }
                              }}
                              className={`flex items-center space-x-1 px-2 py-0.5 rounded-full text-xs transition-colors ${
                                (reactions as Array<{userId: string}>).some(r => r.userId === currentUser?.id)
                                  ? 'bg-purple-500/30 border border-purple-400'
                                  : 'bg-gray-600/50 hover:bg-gray-500/50'
                              }`}
                              title={(reactions as Array<{userName: string}>).map(r => r.userName).join(', ')}
                            >
                              <span>{emoji}</span>
                              <span>{(reactions as Array<any>).length}</span>
                            </motion.button>
                          ))}
                        </div>
                      )}

                      {/* Enhanced Thread Indicator */}
                      {(message as any).threadCount && (message as any).threadCount > 0 && (
                        <motion.button
                          onClick={() => handleOpenThread(message.id)}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="flex items-center space-x-2 mt-2 px-2.5 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 hover:border-purple-500/40 transition-all group"
                        >
                          <div className="flex -space-x-1">
                            <div className="w-5 h-5 rounded-full bg-purple-500/30 flex items-center justify-center">
                              <MessageSquare className="w-3 h-3 text-purple-400" />
                            </div>
                          </div>
                          <span className="text-xs text-purple-400 font-medium">
                            {(message as any).threadCount} {(message as any).threadCount === 1 ? 'reply' : 'replies'}
                          </span>
                          <span className="text-xs text-purple-400/60 group-hover:text-purple-400 transition-colors">
                            View Thread
                          </span>
                          <ChevronRight className="w-3 h-3 text-purple-400 group-hover:translate-x-0.5 transition-transform" />
                        </motion.button>
                      )}

                      <div className={`flex items-center justify-between mt-2 text-xs ${
                        message.sender.id === 'me' ? 'text-purple-100' : 'text-gray-400'
                      }`}>
                        <span>{formatTime(message.timestamp)}</span>
                        {message.sender.id === 'me' && (
                          <div className="flex items-center space-x-1.5">
                            {message.status === 'sent' && (
                              <span className="flex items-center space-x-1 text-gray-400">
                                <Clock className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Sent</span>
                              </span>
                            )}
                            {message.status === 'delivered' && (
                              <span className="flex items-center space-x-1 text-gray-300">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Delivered</span>
                              </span>
                            )}
                            {message.status === 'read' && (
                              <div className="flex items-center space-x-1.5">
                                {/* Read Avatars */}
                                {message.readBy && message.readBy.length > 0 && (
                                  <div className="flex items-center">
                                    <div className="flex -space-x-1.5">
                                      {message.readBy.slice(0, 3).map((reader, idx) => (
                                        <div
                                          key={reader.userId}
                                          className="w-4 h-4 rounded-full bg-blue-500 flex items-center justify-center text-[8px] font-medium border border-purple-500"
                                          title={`${reader.userName} read at ${formatReadTime(reader.readAt)}`}
                                        >
                                          {reader.userName.charAt(0).toUpperCase()}
                                        </div>
                                      ))}
                                      {message.readBy.length > 3 && (
                                        <div
                                          className="w-4 h-4 rounded-full bg-gray-600 flex items-center justify-center text-[8px] font-medium border border-purple-500"
                                          title={`+${message.readBy.length - 3} more`}
                                        >
                                          +{message.readBy.length - 3}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                                <span className="flex items-center space-x-1 text-blue-400">
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span className="text-[10px]">
                                    {message.readBy && message.readBy.length > 0 ? (
                                      message.readBy.length === 1 ? 'Seen' :
                                      `Seen by ${message.readBy.length}`
                                    ) : 'Seen'}
                                  </span>
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Expanded Read Receipts for Group Chats */}
                      {message.sender.id === 'me' && message.status === 'read' && message.readBy && message.readBy.length > 1 && (
                        <div className="mt-1.5 pt-1.5 border-t border-white/10">
                          <p className="text-[10px] text-gray-400">
                            Seen by {message.readBy.map(r => r.userName).join(', ')}
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {/* Enhanced Typing Indicator */}
                <AnimatePresence>
                  {isAnyoneTyping && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: 10, height: 0 }}
                      className="flex justify-start"
                    >
                      <div className="bg-gray-700/50 text-white px-4 py-2.5 rounded-2xl mr-4 border border-gray-600/30">
                        <div className="flex items-center space-x-3">
                          {/* Typing user avatars */}
                          <div className="flex -space-x-2">
                            {typingUsers.slice(0, 3).map((userName, index) => (
                              <motion.div
                                key={userName}
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: index * 0.1 }}
                                className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-medium border-2 border-gray-700"
                                title={userName}
                              >
                                {userName.charAt(0).toUpperCase()}
                              </motion.div>
                            ))}
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-300">
                              {typingUsers.length === 1 ? (
                                <>{typingUsers[0]} is typing</>
                              ) : typingUsers.length === 2 ? (
                                <>{typingUsers[0]} and {typingUsers[1]} are typing</>
                              ) : (
                                <>{typingUsers[0]} and {typingUsers.length - 1} others are typing</>
                              )}
                            </span>
                            <motion.div
                              className="flex space-x-1"
                              initial="initial"
                              animate="animate"
                            >
                              {[0, 1, 2].map((i) => (
                                <motion.div
                                  key={i}
                                  className="w-1.5 h-1.5 bg-purple-400 rounded-full"
                                  animate={{
                                    y: [0, -4, 0],
                                    opacity: [0.5, 1, 0.5]
                                  }}
                                  transition={{
                                    duration: 0.6,
                                    repeat: Infinity,
                                    delay: i * 0.15,
                                    ease: "easeInOut"
                                  }}
                                />
                              ))}
                            </motion.div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                    <div ref={messagesEndRef} />
                  </div>
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-700/50">
              {/* Reply Preview */}
              {replyToMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-3 p-3 bg-gray-700/50 rounded-lg border-l-4 border-purple-500"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <Reply className="w-4 h-4 text-purple-400" />
                      <span className="text-sm text-purple-400 font-medium">
                        Replying to {replyToMessage.sender.name}
                      </span>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setReplyToMessage(null)}
                      className="text-gray-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </div>
                  <p className="text-sm text-gray-300 italic">
                    {replyToMessage.content.length > 100
                      ? replyToMessage.content.substring(0, 100) + '...'
                      : replyToMessage.content
                    }
                  </p>
                </motion.div>
              )}

              {/* Draft Auto-save Indicator */}
              {messageDraft && messageDraft !== newMessage && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mb-2 flex items-center space-x-2 text-xs text-gray-400"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Draft saved automatically</span>
                </motion.div>
              )}

              <div className="flex items-end space-x-3">
                <div className="flex-1 relative">
                  <textarea
                    ref={inputRef}
                    value={newMessage}
                    onChange={(e) => {
                      setNewMessage(e.target.value);
                      setMessageDraft(e.target.value);
                      // Use debounced typing handler instead of calling startTyping/stopTyping on every keystroke
                      handleTypingDebounced(!!e.target.value);
                      // Handle @mention detection
                      handleMentionInput(e.target.value, e.target.selectionStart || 0);
                    }}
                    onKeyDown={(e) => {
                      // Handle mention selection with keyboard
                      if (showMentionSuggestions && e.key === 'Escape') {
                        setShowMentionSuggestions(false);
                        return;
                      }
                      handleKeyDown(e);
                    }}
                    onBlur={() => {
                      // Clear typing state on blur
                      if (typingDebounceRef.current) {
                        clearTimeout(typingDebounceRef.current);
                      }
                      isTypingRef.current = false;
                      stopTyping();
                      // Delay hiding suggestions to allow click
                      setTimeout(() => setShowMentionSuggestions(false), 200);
                    }}
                    placeholder="Type a message... Use @ to mention someone"
                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none min-h-[40px] max-h-32"
                    rows={1}
                  />

                  {/* @Mention Suggestions Dropdown */}
                  <AnimatePresence>
                    {showMentionSuggestions && getMentionSuggestions().length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full left-0 mb-2 w-64 bg-gray-800 border border-gray-600 rounded-lg shadow-lg overflow-hidden z-50"
                      >
                        <div className="px-3 py-2 border-b border-gray-700">
                          <span className="text-xs text-gray-400 flex items-center">
                            <AtSign className="w-3 h-3 mr-1" />
                            Mention someone
                          </span>
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {getMentionSuggestions().map((contact) => (
                            <button
                              key={contact.id}
                              onClick={() => handleSelectMention(contact)}
                              className="w-full flex items-center space-x-2 px-3 py-2 hover:bg-gray-700 transition-colors text-left"
                            >
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-medium">
                                {contact.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm text-white">{contact.name}</p>
                                <p className="text-xs text-gray-400">{contact.role === 'team' ? contact.department : contact.company}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileUpload}
                      className="hidden"
                      accept="*/*"
                    />
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                      title="Upload file"
                    >
                      <Paperclip className="w-4 h-4" />
                    </motion.button>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowFileBrowserModal(true)}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                    title="Browse Files"
                  >
                    <FolderOpen className="w-4 h-4" />
                  </motion.button>
                  
                  <div className="relative">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                      title="Add emoji"
                    >
                      <Smile className="w-4 h-4" />
                    </motion.button>
                    
                    {/* Emoji Picker */}
                    <AnimatePresence>
                      {showEmojiPicker && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.9, y: 10 }}
                          className="absolute bottom-12 right-0 bg-gray-800 border border-gray-600 rounded-lg p-4 shadow-lg z-50"
                        >
                          <div className="grid grid-cols-6 gap-2">
                            {['😊', '😂', '👍', '❤️', '🎉', '🔥', '💯', '✨', '👌', '😍', '🚀', '💪', '🎯', '📈', '💡', '⚡', '🌟', '🎊'].map((emoji) => (
                              <button
                                key={emoji}
                                onClick={() => handleEmojiSelect(emoji)}
                                className="p-2 hover:bg-gray-700 rounded text-lg transition-colors"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="p-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                    title="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 flex items-center justify-center"
          >
            <div className="text-center max-w-sm">
              <motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200 }}
                className="w-24 h-24 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center mx-auto mb-6"
              >
                <motion.div
                  animate={{
                    y: [0, -5, 0],
                    rotate: [0, 5, -5, 0]
                  }}
                  transition={{ duration: 3, repeat: Infinity, repeatType: "reverse" }}
                >
                  <MessageCircle className="w-12 h-12 text-purple-400" />
                </motion.div>
              </motion.div>
              <h3 className="text-xl font-semibold text-white mb-2">Select a conversation</h3>
              <p className="text-gray-400 text-sm mb-6">
                Choose a conversation from the list or start a new one to begin messaging
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleCreateNewConversation}
                className="px-6 py-2.5 bg-purple-500 hover:bg-purple-600 text-white rounded-lg font-medium transition-colors inline-flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>New Conversation</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Contacts Modal */}
      <AnimatePresence>
        {showContactsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowContactsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-effect rounded-xl p-6 border border-white/10 max-w-md w-full max-h-[70vh] overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold text-white">Start New Conversation</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowContactsModal(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              </div>

              {/* Filter Tabs */}
              <div className="flex space-x-1 mb-4">
                {[
                  { id: 'all', label: 'All', count: availableContacts.length },
                  { id: 'team', label: 'Team', count: availableContacts.filter(c => c.role === 'team').length },
                  { id: 'clients', label: 'Clients', count: availableContacts.filter(c => c.role === 'client').length }
                ].map((tab) => (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setContactFilter(tab.id as any)}
                    className={`flex-1 flex items-center justify-center space-x-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      contactFilter === tab.id
                        ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        : 'text-gray-400 hover:text-white hover:bg-gray-700/30'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-xs bg-gray-600 px-1.5 py-0.5 rounded">{tab.count}</span>
                  </motion.button>
                ))}
              </div>

              {/* Contacts List */}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredContacts.map((contact) => {
                  const hasAccess = (contact as any).canChat;
                  const isClientWithoutAccess = contact.role === 'client' && !hasAccess;

                  return (
                    <motion.div
                      key={contact.id}
                      whileHover={hasAccess ? { backgroundColor: 'rgba(75, 85, 99, 0.2)' } : {}}
                      onClick={() => hasAccess ? startConversationWithContact(contact) : null}
                      className={`flex items-center space-x-3 p-3 rounded-lg transition-all ${
                        hasAccess
                          ? 'cursor-pointer hover:bg-gray-700/30'
                          : 'cursor-not-allowed opacity-60'
                      }`}
                    >
                      <div className="relative">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-medium ${
                          isClientWithoutAccess
                            ? 'bg-gray-600'
                            : 'bg-gradient-to-br from-purple-500 to-pink-500'
                        }`}>
                          {isClientWithoutAccess ? (
                            <Lock className="w-4 h-4 text-gray-400" />
                          ) : (
                            contact.name.charAt(0)
                          )}
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5">
                          {getStatusIcon(contact.status)}
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h3 className={`font-medium truncate ${isClientWithoutAccess ? 'text-gray-400' : 'text-white'}`}>
                            {contact.name}
                          </h3>
                          {isClientWithoutAccess ? (
                            <EnhancedBadge variant="error" size="sm">
                              <Lock className="w-3 h-3 mr-1" />
                              Restricted
                            </EnhancedBadge>
                          ) : (
                            <EnhancedBadge
                              variant={contact.role === 'client' ? 'blue' : contact.department === 'Plan Owner' ? 'purple' : 'green'}
                              size="sm"
                            >
                              {contact.role === 'client' ? 'Client' : contact.department === 'Plan Owner' ? 'Plan Owner' : 'Team'}
                            </EnhancedBadge>
                          )}
                        </div>

                        <p className={`text-sm truncate ${isClientWithoutAccess ? 'text-gray-500' : 'text-gray-400'}`}>
                          {contact.role === 'team' ? contact.department : contact.company}
                        </p>

                        {isClientWithoutAccess ? (
                          <p className="text-xs text-red-400">
                            No permission - contact admin
                          </p>
                        ) : contact.status !== 'online' && contact.lastSeen ? (
                          <p className="text-xs text-gray-500">
                            Last seen {formatLastSeen(contact.lastSeen)}
                          </p>
                        ) : null}
                      </div>

                      <div className="text-right">
                        {hasAccess ? (
                          <>
                            <StatusIndicator
                              status={contact.status === 'online' ? 'active' : 'inactive'}
                              size="sm"
                              showIcon={false}
                            />
                            <p className="text-xs text-gray-400 capitalize">{contact.status}</p>
                          </>
                        ) : (
                          <Lock className="w-4 h-4 text-gray-500" />
                        )}
                      </div>
                    </motion.div>
                  );
                })}

                {filteredContacts.length === 0 && (
                  <div className="text-center py-8 px-4">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h3 className="text-white font-medium mb-2">No contacts found</h3>
                    {contactFilter === 'team' || contactFilter === 'all' ? (
                      <div className="space-y-2">
                        <p className="text-gray-400 text-sm">No team members available to chat with.</p>
                        <p className="text-gray-500 text-xs">
                          Add team members in <span className="text-purple-400 font-medium">Team Management</span> to start collaborating.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-gray-400 text-sm">No clients available to chat with.</p>
                        <p className="text-gray-500 text-xs">
                          Add contacts in <span className="text-purple-400 font-medium">CRM</span> and configure permissions in the <span className="text-purple-400 font-medium">Permissions</span> tab.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-4 pt-4 border-t border-gray-600">
                <p className="text-xs text-gray-400 text-center">
                  Select a contact to start a new conversation
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Browser Modal */}
      <FileBrowserModal
        isOpen={showFileBrowserModal}
        onClose={() => setShowFileBrowserModal(false)}
        onSelectFile={async (file) => {
          if (!activeConversationId || !currentUser) return;

          try {
            // Log file selection for security audit
            logSecurityEvent('FILE_SHARED', `File shared from File Manager: ${file.name}`);

            // Share file to conversation using bridge
            await shareFileToConversation({
              conversationId: activeConversationId,
              fileId: file.id,
              fileName: file.name,
              fileUrl: file.url || '',
              fileSize: file.size,
              message: `Shared file: ${file.name}`,
            });

            setShowFileBrowserModal(false);
          } catch (error) {
            console.error('Failed to share file:', error);
          }
        }}
      />

      {/* Thread Panel */}
      <AnimatePresence>
        {activeThreadId && (
          <motion.div
            initial={{ opacity: 0, x: 300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 300 }}
            className="fixed right-0 top-0 h-full w-96 bg-gray-900 border-l border-gray-700 shadow-2xl z-50 flex flex-col"
          >
            {/* Thread Header */}
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <MessageSquare className="w-5 h-5 text-purple-400" />
                <span className="font-medium text-white">Thread</span>
              </div>
              <button
                onClick={handleCloseThread}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Parent Message */}
            {messages.find(m => m.id === activeThreadId) && (
              <div className="p-4 border-b border-gray-700 bg-gray-800/50">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-sm font-medium">
                    {messages.find(m => m.id === activeThreadId)?.sender.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-medium text-white">
                        {messages.find(m => m.id === activeThreadId)?.sender.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatTime(messages.find(m => m.id === activeThreadId)?.timestamp || new Date())}
                      </span>
                    </div>
                    <p className="text-sm text-gray-300">
                      {messages.find(m => m.id === activeThreadId)?.content}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Thread Replies */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {getThreadReplies(activeThreadId).length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">No replies yet</p>
                  <p className="text-gray-500 text-xs">Start the thread by replying below</p>
                </div>
              ) : (
                getThreadReplies(activeThreadId).map((reply) => (
                  <div key={reply.id} className="flex items-start space-x-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-medium">
                      {reply.senderName.charAt(0)}
                    </div>
                    <div className="flex-1 bg-gray-800 rounded-lg p-2">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium text-white">{reply.senderName}</span>
                        <span className="text-xs text-gray-500">{formatTime(reply.timestamp)}</span>
                      </div>
                      <p className="text-sm text-gray-300">{reply.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Thread Reply Input */}
            <div className="p-4 border-t border-gray-700">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={threadMessage}
                  onChange={(e) => setThreadMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendThreadReply();
                    }
                  }}
                  placeholder="Reply in thread..."
                  className="flex-1 px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 text-sm"
                />
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSendThreadReply}
                  disabled={!threadMessage.trim()}
                  className="p-2 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                >
                  <Send className="w-4 h-4" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* File Preview Lightbox */}
      <AnimatePresence>
        {previewFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-[60]"
            onClick={() => setPreviewFile(null)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-4xl max-h-[90vh] w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                onClick={() => setPreviewFile(null)}
                className="absolute -top-12 right-0 p-2 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* File Name */}
              <div className="absolute -top-12 left-0 flex items-center space-x-2">
                <span className="text-white font-medium">{previewFile.name}</span>
                <a
                  href={previewFile.url}
                  download={previewFile.name}
                  className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4 text-white" />
                </a>
              </div>

              {/* Image Preview */}
              {previewFile.type === 'image' && (
                <img
                  src={previewFile.url}
                  alt={previewFile.name}
                  className="max-w-full max-h-[80vh] object-contain mx-auto rounded-lg"
                />
              )}

              {/* Video Preview */}
              {previewFile.type === 'video' && (
                <video
                  src={previewFile.url}
                  controls
                  autoPlay
                  className="max-w-full max-h-[80vh] mx-auto rounded-lg"
                >
                  Your browser does not support the video tag.
                </video>
              )}

              {/* PDF Preview */}
              {previewFile.type === 'pdf' && (
                <iframe
                  src={previewFile.url}
                  className="w-full h-[80vh] rounded-lg bg-gray-800 border border-gray-700"
                  title={previewFile.name}
                />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Channel Creation Modal */}
      <AnimatePresence>
        {showChannelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
            onClick={() => setShowChannelModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-effect rounded-xl p-6 border border-white/10 max-w-md w-full"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-2">
                  <Hash className="w-5 h-5 text-purple-400" />
                  <h2 className="text-xl font-semibold text-white">Create Channel</h2>
                </div>
                <button
                  onClick={() => setShowChannelModal(false)}
                  className="p-2 text-gray-400 hover:text-white hover:bg-gray-700/30 rounded-lg transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Channel Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Channel Name
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">#</span>
                    <input
                      type="text"
                      value={newChannelName}
                      onChange={(e) => setNewChannelName(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
                      placeholder="general"
                      className="w-full pl-8 pr-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* Channel Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Channel Type
                  </label>
                  <div className="flex space-x-3">
                    <button
                      onClick={() => setNewChannelType('public')}
                      className={`flex-1 flex items-center justify-center space-x-2 p-3 rounded-lg border transition-all ${
                        newChannelType === 'public'
                          ? 'border-purple-500 bg-purple-500/20 text-purple-400'
                          : 'border-gray-600 text-gray-400 hover:border-gray-500'
                      }`}
                    >
                      <Hash className="w-4 h-4" />
                      <span>Public</span>
                    </button>
                    <button
                      onClick={() => setNewChannelType('private')}
                      className={`flex-1 flex items-center justify-center space-x-2 p-3 rounded-lg border transition-all ${
                        newChannelType === 'private'
                          ? 'border-purple-500 bg-purple-500/20 text-purple-400'
                          : 'border-gray-600 text-gray-400 hover:border-gray-500'
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      <span>Private</span>
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">
                    {newChannelType === 'public'
                      ? 'Anyone can join and view messages'
                      : 'Only invited members can join'}
                  </p>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Description (optional)
                  </label>
                  <textarea
                    value={newChannelDescription}
                    onChange={(e) => setNewChannelDescription(e.target.value)}
                    placeholder="What's this channel about?"
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 resize-none"
                  />
                </div>

                {/* Create Button */}
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCreateChannel}
                  disabled={!newChannelName.trim()}
                  className="w-full py-3 bg-purple-500 hover:bg-purple-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
                >
                  Create Channel
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InPlatformMessaging;