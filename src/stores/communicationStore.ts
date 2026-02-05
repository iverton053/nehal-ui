import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { communicationService } from '../services/communicationService';
import { notificationService } from '../services/notificationService';

// Feature flag: Use MongoDB backend instead of Supabase
const USE_MONGODB = true;

// ============================================================================
// PUSH NOTIFICATION HELPERS
// ============================================================================

/**
 * Request notification permission from the user
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!('Notification' in window)) {
    console.warn('This browser does not support desktop notifications');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  return false;
};

/**
 * Show a desktop notification for a new message
 */
const showMessageNotification = (
  conversationName: string,
  senderName: string,
  messageContent: string,
  conversationId: string
) => {
  // Check if notifications are enabled in preferences
  const prefs = notificationService.getPreferences();
  if (!prefs.enableDesktop) return;

  // Check browser permission
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  try {
    const notification = new Notification(`New message from ${senderName}`, {
      body: messageContent.length > 100 ? messageContent.substring(0, 100) + '...' : messageContent,
      icon: '/favicon.ico',
      tag: `message-${conversationId}`,
      requireInteraction: false,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
      // Navigate to conversation would happen here
    };

    // Auto-close after 5 seconds
    setTimeout(() => notification.close(), 5000);
  } catch (error) {
    console.warn('Failed to show notification:', error);
  }
};

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

export interface Channel {
  id: string;
  name: string;
  description?: string;
  type: 'public' | 'private';
  createdBy: string;
  members: User[];
  pinnedMessages: string[]; // Message IDs
  topic?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group' | 'client' | 'channel';
  name: string;
  lastMessage: string;
  timestamp: Date;
  unreadCount: number;
  participants: User[];
  avatar?: string;
  isEncrypted: boolean;
  status: 'online' | 'offline' | 'away';
  createdAt: Date;
  updatedAt: Date;
  // Channel-specific fields
  channelType?: 'public' | 'private';
  description?: string;
  topic?: string;
  pinnedMessageIds?: string[];
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  userName: string;
  timestamp: Date;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  timestamp: Date;
  status: 'sent' | 'delivered' | 'read';
  type: 'text' | 'image' | 'file';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  replyTo?: string;
  reactions?: MessageReaction[];
  isPinned?: boolean;
  pinnedBy?: string;
  pinnedAt?: Date;
  threadId?: string; // Parent message ID if this is a thread reply
  threadCount?: number; // Number of replies if this is a parent message
  mentions?: string[]; // User IDs mentioned in this message
}

export interface Meeting {
  id: string;
  title: string;
  description?: string;
  type: 'one-on-one' | 'team-sync' | 'client-meeting' | 'training';
  startTime: Date;
  endTime: Date;
  participants: User[];
  agenda?: Array<{ id: string; item: string; duration?: number }>;
  notes?: Array<{ id: string; content: string; timestamp: Date; author: string }>;
  recordingUrl?: string;
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
  calendarSync?: {
    google?: boolean;
    outlook?: boolean;
  };
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckIn {
  id: string;
  name: string;
  type: 'satisfaction' | 'feedback' | 'status' | 'follow-up';
  questions: Array<{
    id: string;
    type: 'rating' | 'text' | 'multiple-choice' | 'yes-no';
    question: string;
    options?: string[];
    required: boolean;
  }>;
  frequency: 'once' | 'daily' | 'weekly' | 'monthly';
  targetAudience: string[];
  isActive: boolean;
  crmIntegration?: {
    platform: 'salesforce' | 'hubspot' | 'pipedrive';
    enabled: boolean;
    fieldMapping: Array<{ checkInField: string; crmField: string }>;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckInResponse {
  id: string;
  checkInId: string;
  respondentId: string;
  respondentName: string;
  responses: Array<{
    questionId: string;
    answer: string | number | boolean;
  }>;
  sentimentScore?: number;
  submittedAt: Date;
}

export interface SecurityEvent {
  id: string;
  type: 'login' | 'access' | 'data_export' | 'permission_change' | 'encryption' | 'breach_attempt' | 'compliance_check';
  severity: 'low' | 'medium' | 'high' | 'critical';
  user: User;
  timestamp: Date;
  details: string;
  ipAddress: string;
  userAgent: string;
  resource?: string;
  action: string;
  status: 'success' | 'failed' | 'pending' | 'blocked';
}

export interface ComplianceReport {
  id: string;
  type: 'gdpr' | 'hipaa' | 'sox' | 'iso27001' | 'ccpa';
  status: 'compliant' | 'non_compliant' | 'pending_review';
  lastAudit: Date;
  nextAudit: Date;
  findings: Array<{
    id: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    remediation: string;
    status: 'open' | 'in_progress' | 'resolved';
  }>;
  score: number;
}

export interface SecurityPolicy {
  id: string;
  name: string;
  category: 'access' | 'data' | 'communication' | 'retention' | 'encryption';
  description: string;
  isActive: boolean;
  lastModified: Date;
  modifiedBy: string;
  enforcement: 'strict' | 'moderate' | 'advisory';
  applicableTo: string[];
}

// ============================================================================
// CLIENT COMMUNICATION LOG TYPES (n8n Workflow Integration)
// ============================================================================

export type ClientCommunicationEventType =
  | 'client_onboarded'
  | 'project_completed'
  | 'monthly_checkin'
  | 'payment_overdue'
  | 'contract_renewal_due'
  | 'project_milestone'
  | 'performance_report_ready'
  | 'issue_escalation'
  | 'satisfaction_survey'
  | 'account_review'
  | 'service_upgrade'
  | 'general_update';

// Communication status with approval workflow
export type ClientCommunicationStatus =
  | 'pending_approval'  // Waiting for user to approve
  | 'approved'          // Approved, ready to send
  | 'sending'           // Currently being sent
  | 'sent'              // Successfully sent
  | 'delivered'         // Confirmed delivery
  | 'read'              // Recipient read/opened
  | 'failed'            // Failed to send
  | 'rejected';         // User rejected, won't send

export interface ClientCommunicationLog {
  id: string;
  clientId: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  eventType: ClientCommunicationEventType;
  workflowType: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  channels: string[];
  status: ClientCommunicationStatus;
  emailData?: {
    to: string;
    subject: string;
    htmlBody: string;
    eventType: string;
    priority: string;
    channel: 'email';
  };
  smsData?: {
    to: string;
    message: string;
    isUrgent: boolean;
  };
  slackData?: {
    title: string;
    message: string;
    priority: string;
    mentionChannel: boolean;
  };
  phoneData?: {
    to: string;
    contactName: string;
    script: string;
    isUrgent: boolean;
    callbackRequired: boolean;
  };
  metadata?: Record<string, any>;
  personalization?: {
    contactName: string;
    companyName: string;
    industry: string;
    accountManager: string;
    relationshipDuration: number;
    isLongTermClient: boolean;
    communicationGap: 'recent' | 'normal' | 'long' | 'critical';
  };
  metrics?: {
    lifecycleStage: 'new' | 'onboarding' | 'growing' | 'established' | 'mature';
    daysSinceOnboarding: number;
    daysSinceLastComm: number;
    communicationFrequency: 'low' | 'normal' | 'high';
    isBusinessHours: boolean;
  };
  sentAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
  approvedAt?: Date;
  approvedBy?: string;
  rejectedAt?: Date;
  rejectedBy?: string;
  rejectionReason?: string;
  errorMessage?: string;
  retryCount: number;
  workflowId: string;
  workflowExecutionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ClientCommunicationFilters {
  clientId?: string;
  eventType?: ClientCommunicationEventType;
  priority?: string;
  status?: string;
  channel?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

export interface ClientCommunicationAnalytics {
  totalSent: number;
  byChannel: Record<string, number>;
  byEventType: Record<string, number>;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
  deliveryRate: number;
  readRate: number;
}

export interface TypingIndicator {
  userId: string;
  userName: string;
  conversationId: string;
  timestamp: Date;
}

// ============================================================================
// STORE STATE INTERFACE
// ============================================================================

interface CommunicationState {
  // Messaging State
  conversations: Conversation[];
  messages: Record<string, Message[]>; // conversationId -> messages[]
  activeConversationId: string | null;
  typingIndicators: TypingIndicator[];

  // Meetings State
  meetings: Meeting[];
  meetingTemplates: Array<{ id: string; name: string; type: Meeting['type']; duration: number }>;

  // Check-ins State
  checkIns: CheckIn[];
  checkInResponses: CheckInResponse[];

  // Security State
  securityEvents: SecurityEvent[];
  complianceReports: ComplianceReport[];
  securityPolicies: SecurityPolicy[];

  // Client Communication Logs State (n8n Workflow Integration)
  clientCommunicationLogs: ClientCommunicationLog[];
  clientCommunicationAnalytics: ClientCommunicationAnalytics | null;

  // UI State
  isLoading: boolean;
  error: string | undefined;

  // ========================================================================
  // MESSAGING ACTIONS
  // ========================================================================

  // Conversations
  fetchConversations: () => Promise<void>;
  createConversation: (conversation: Omit<Conversation, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateConversation: (id: string, updates: Partial<Conversation>) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  setActiveConversation: (id: string | null) => void;

  // Messages
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (message: Omit<Message, 'id' | 'timestamp' | 'status'>) => Promise<void>;
  updateMessageStatus: (messageId: string, status: Message['status']) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
  searchMessages: (query: string) => Promise<Message[]>;

  // Conversation Actions
  markAsRead: (conversationId: string) => Promise<void>;
  pinConversation: (conversationId: string) => Promise<void>;

  // Typing Indicators
  setTyping: (conversationId: string, userId: string, userName: string) => void;
  removeTyping: (conversationId: string, userId: string) => void;

  // Push Notifications
  handleIncomingMessage: (message: Message, conversationName: string) => void;
  requestPushNotificationPermission: () => Promise<boolean>;

  // Reactions
  addReaction: (messageId: string, emoji: string, userId: string, userName: string) => Promise<void>;
  removeReaction: (messageId: string, emoji: string, userId: string) => Promise<void>;

  // Pinned Messages
  pinMessage: (messageId: string, userId: string) => Promise<void>;
  unpinMessage: (messageId: string) => Promise<void>;
  getPinnedMessages: (conversationId: string) => Message[];

  // Threads
  sendThreadReply: (parentMessageId: string, message: Omit<Message, 'id' | 'timestamp' | 'status' | 'threadId'>) => Promise<void>;
  getThreadReplies: (parentMessageId: string) => Message[];

  // Channels
  createChannel: (channel: Omit<Channel, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateChannel: (channelId: string, updates: Partial<Channel>) => Promise<void>;
  deleteChannel: (channelId: string) => Promise<void>;
  joinChannel: (channelId: string, user: User) => Promise<void>;
  leaveChannel: (channelId: string, userId: string) => Promise<void>;

  // ========================================================================
  // MEETINGS ACTIONS
  // ========================================================================

  fetchMeetings: () => Promise<void>;
  createMeeting: (meeting: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateMeeting: (id: string, updates: Partial<Meeting>) => Promise<void>;
  deleteMeeting: (id: string) => Promise<void>;
  addMeetingNote: (meetingId: string, note: string, author: string) => Promise<void>;
  updateMeetingStatus: (meetingId: string, status: Meeting['status']) => Promise<void>;

  // ========================================================================
  // CHECK-INS ACTIONS
  // ========================================================================

  fetchCheckIns: () => Promise<void>;
  createCheckIn: (checkIn: Omit<CheckIn, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateCheckIn: (id: string, updates: Partial<CheckIn>) => Promise<void>;
  deleteCheckIn: (id: string) => Promise<void>;
  submitCheckInResponse: (response: Omit<CheckInResponse, 'id' | 'submittedAt'>) => Promise<void>;
  fetchCheckInResponses: (checkInId: string) => Promise<void>;

  // ========================================================================
  // SECURITY ACTIONS
  // ========================================================================

  logSecurityEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => Promise<void>;
  fetchSecurityEvents: (filters?: { severity?: string; type?: string }) => Promise<void>;
  fetchComplianceReports: () => Promise<void>;
  triggerComplianceAudit: (type: ComplianceReport['type']) => Promise<void>;
  fetchSecurityPolicies: () => Promise<void>;
  updateSecurityPolicy: (id: string, updates: Partial<SecurityPolicy>) => Promise<void>;

  // ========================================================================
  // CLIENT COMMUNICATION LOGS ACTIONS (n8n Workflow Integration)
  // ========================================================================

  fetchClientCommunicationLogs: (filters?: ClientCommunicationFilters) => Promise<void>;
  fetchPendingApprovals: () => Promise<void>;
  addClientCommunicationLog: (log: Omit<ClientCommunicationLog, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateClientCommunicationLog: (id: string, updates: Partial<ClientCommunicationLog>) => Promise<void>;
  deleteClientCommunicationLog: (id: string) => Promise<void>;
  approveClientCommunication: (id: string) => Promise<{ success: boolean; error?: string }>;
  rejectClientCommunication: (id: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  retryClientCommunication: (id: string) => Promise<{ success: boolean; error?: string }>;
  handleWorkflowEmailOutput: (data: any) => Promise<void>;
  handleWorkflowHubOutput: (data: any) => Promise<void>;
  fetchClientCommunicationAnalytics: (clientId?: string) => Promise<void>;
  triggerClientCommunication: (clientId: string, eventType: ClientCommunicationEventType, options?: {
    priority?: 'low' | 'normal' | 'high' | 'urgent';
    customMessage?: string;
    channels?: string[];
    metadata?: Record<string, any>;
  }) => Promise<{ success: boolean; communicationId?: string; error?: string }>;

  // ========================================================================
  // UTILITY ACTIONS
  // ========================================================================

  clearError: () => void;
  reset: () => void;
}

// ============================================================================
// INITIAL STATE
// ============================================================================

const initialState = {
  conversations: [],
  messages: {},
  activeConversationId: null,
  typingIndicators: [],
  meetings: [],
  meetingTemplates: [
    { id: 'template-1', name: 'Quick Standup', type: 'team-sync' as const, duration: 15 },
    { id: 'template-2', name: 'Client Review', type: 'client-meeting' as const, duration: 60 },
    { id: 'template-3', name: '1-on-1', type: 'one-on-one' as const, duration: 30 },
    { id: 'template-4', name: 'Training Session', type: 'training' as const, duration: 120 },
  ],
  checkIns: [],
  checkInResponses: [],
  securityEvents: [],
  complianceReports: [],
  securityPolicies: [],
  clientCommunicationLogs: [],
  clientCommunicationAnalytics: null,
  isLoading: false,
  error: undefined,
};

// ============================================================================
// STORE IMPLEMENTATION
// ============================================================================

export const useCommunicationStore = create<CommunicationState>()(
  persist(
    (set, get) => ({
      ...initialState,

      // ======================================================================
      // MESSAGING ACTIONS IMPLEMENTATION
      // ======================================================================

      fetchConversations: async () => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            // Use MongoDB backend
            const conversations = await communicationService.getConversations();
            set({ conversations: conversations as any[], isLoading: false });
          } else {
            // Legacy Supabase
            if (!isSupabaseConfigured) {
              console.warn('Supabase not configured - skipping fetchConversations');
              set({ isLoading: false });
              return;
            }
            const { data, error } = await supabase
              .from('conversations')
              .select('*')
              .order('updated_at', { ascending: false });

            if (error) throw error;

            const conversations = data.map(conv => ({
              ...conv,
              timestamp: new Date(conv.updated_at),
              createdAt: new Date(conv.created_at),
              updatedAt: new Date(conv.updated_at),
              participants: conv.participants || [],
            }));

            set({ conversations, isLoading: false });
          }
        } catch (error) {
          console.error('Error fetching conversations:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      createConversation: async (conversation) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const newConversation = await communicationService.createConversation({
              type: conversation.type,
              name: conversation.name,
              participants: conversation.participants,
              isEncrypted: conversation.isEncrypted,
              description: (conversation as any).description,
              channelType: (conversation as any).channelType,
            });

            set(state => ({
              conversations: [newConversation as any, ...state.conversations],
              isLoading: false,
            }));

            return newConversation.id;
          } else {
            const { data, error } = await supabase
              .from('conversations')
              .insert({
                type: conversation.type,
                name: conversation.name,
                participants: conversation.participants,
                is_encrypted: conversation.isEncrypted,
                last_message: conversation.lastMessage,
                unread_count: conversation.unreadCount || 0,
                status: conversation.status || 'offline',
              })
              .select()
              .single();

            if (error) throw error;

            const newConversation: Conversation = {
              ...conversation,
              id: data.id,
              createdAt: new Date(data.created_at),
              updatedAt: new Date(data.updated_at),
              timestamp: new Date(data.updated_at),
            };

            set(state => ({
              conversations: [newConversation, ...state.conversations],
              isLoading: false,
            }));

            return data.id;
          }
        } catch (error) {
          console.error('Error creating conversation:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateConversation: async (id, updates) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const updatedConversation = await communicationService.updateConversation(id, updates);
            set(state => ({
              conversations: state.conversations.map(conv =>
                conv.id === id ? { ...conv, ...updatedConversation } as any : conv
              ),
              isLoading: false,
            }));
          } else {
            const { error } = await supabase
              .from('conversations')
              .update({
                ...updates,
                updated_at: new Date().toISOString(),
              })
              .eq('id', id);

            if (error) throw error;

            set(state => ({
              conversations: state.conversations.map(conv =>
                conv.id === id ? { ...conv, ...updates, updatedAt: new Date() } : conv
              ),
              isLoading: false,
            }));
          }
        } catch (error) {
          console.error('Error updating conversation:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      deleteConversation: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            await communicationService.deleteConversation(id);
          } else {
            const { error } = await supabase
              .from('conversations')
              .delete()
              .eq('id', id);

            if (error) throw error;
          }

          set(state => ({
            conversations: state.conversations.filter(conv => conv.id !== id),
            messages: Object.fromEntries(
              Object.entries(state.messages).filter(([convId]) => convId !== id)
            ),
            activeConversationId: state.activeConversationId === id ? null : state.activeConversationId,
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error deleting conversation:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      setActiveConversation: (id) => {
        set({ activeConversationId: id });

        // Mark messages as read
        if (id) {
          const { updateConversation } = get();
          updateConversation(id, { unreadCount: 0 });
        }
      },

      // Messages
      fetchMessages: async (conversationId) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const messages = await communicationService.getMessages(conversationId);
            set(state => ({
              messages: {
                ...state.messages,
                [conversationId]: messages as any[],
              },
              isLoading: false,
            }));
          } else {
            if (!isSupabaseConfigured) {
              console.warn('Supabase not configured - skipping fetchMessages');
              set({ isLoading: false });
              return;
            }
            const { data, error } = await supabase
              .from('messages')
              .select('*')
              .eq('conversation_id', conversationId)
              .order('created_at', { ascending: true });

            if (error) throw error;

            const messages = data.map(msg => ({
              id: msg.id,
              conversationId: msg.conversation_id,
              senderId: msg.sender_id,
              senderName: msg.sender_name,
              senderAvatar: msg.sender_avatar,
              content: msg.content,
              timestamp: new Date(msg.created_at),
              status: msg.status,
              type: msg.type,
              fileUrl: msg.file_url,
              fileName: msg.file_name,
              fileSize: msg.file_size,
              replyTo: msg.reply_to,
              reactions: msg.reactions || [],
            }));

            set(state => ({
              messages: {
                ...state.messages,
                [conversationId]: messages,
              },
              isLoading: false,
            }));
          }
        } catch (error) {
          console.error('Error fetching messages:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      sendMessage: async (message) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const newMessage = await communicationService.sendMessage(message.conversationId, {
              content: message.content,
              type: message.type,
              fileUrl: message.fileUrl,
              fileName: message.fileName,
              fileSize: message.fileSize,
              replyTo: message.replyTo,
              mentions: message.mentions,
            });

            // Update messages state
            set(state => ({
              messages: {
                ...state.messages,
                [message.conversationId]: [
                  ...(state.messages[message.conversationId] || []),
                  newMessage as any,
                ],
              },
              isLoading: false,
            }));
          } else {
            const { data, error } = await supabase
              .from('messages')
              .insert({
                conversation_id: message.conversationId,
                sender_id: message.senderId,
                sender_name: message.senderName,
                sender_avatar: message.senderAvatar,
                content: message.content,
                type: message.type,
                file_url: message.fileUrl,
                file_name: message.fileName,
                file_size: message.fileSize,
                reply_to: message.replyTo,
                status: 'sent',
              })
              .select()
              .single();

            if (error) throw error;

            const newMessage: Message = {
              ...message,
              id: data.id,
              timestamp: new Date(data.created_at),
              status: 'sent',
            };

            // Update messages state
            set(state => ({
              messages: {
                ...state.messages,
                [message.conversationId]: [
                  ...(state.messages[message.conversationId] || []),
                  newMessage,
                ],
              },
              isLoading: false,
            }));

            // Update conversation last message
            const { updateConversation } = get();
            await updateConversation(message.conversationId, {
              lastMessage: message.content.substring(0, 50),
              timestamp: new Date(),
            });
          }
        } catch (error) {
          console.error('Error sending message:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateMessageStatus: async (messageId, status) => {
        try {
          if (USE_MONGODB) {
            await communicationService.markMessageAsRead(messageId);
          } else {
            const { error } = await supabase
              .from('messages')
              .update({ status })
              .eq('id', messageId);

            if (error) throw error;
          }

          set(state => {
            const newMessages = { ...state.messages };
            Object.keys(newMessages).forEach(convId => {
              newMessages[convId] = newMessages[convId].map(msg =>
                msg.id === messageId ? { ...msg, status } : msg
              );
            });
            return { messages: newMessages };
          });
        } catch (error) {
          console.error('Error updating message status:', error);
        }
      },

      deleteMessage: async (messageId) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            await communicationService.deleteMessage(messageId);
          } else {
            const { error } = await supabase
              .from('messages')
              .delete()
              .eq('id', messageId);

            if (error) throw error;
          }

          set(state => {
            const newMessages = { ...state.messages };
            Object.keys(newMessages).forEach(convId => {
              newMessages[convId] = newMessages[convId].filter(msg => msg.id !== messageId);
            });
            return { messages: newMessages, isLoading: false };
          });
        } catch (error) {
          console.error('Error deleting message:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      searchMessages: async (query) => {
        try {
          const { data, error } = await supabase
            .from('messages')
            .select('*')
            .textSearch('content', query)
            .order('created_at', { ascending: false })
            .limit(50);

          if (error) throw error;

          return data.map(msg => ({
            id: msg.id,
            conversationId: msg.conversation_id,
            senderId: msg.sender_id,
            senderName: msg.sender_name,
            senderAvatar: msg.sender_avatar,
            content: msg.content,
            timestamp: new Date(msg.created_at),
            status: msg.status,
            type: msg.type,
            fileUrl: msg.file_url,
            fileName: msg.file_name,
            fileSize: msg.file_size,
            replyTo: msg.reply_to,
            reactions: msg.reactions || [],
          }));
        } catch (error) {
          console.error('Error searching messages:', error);
          return [];
        }
      },

      // Conversation Actions
      markAsRead: async (conversationId) => {
        try {
          const conversation = get().conversations.find(c => c.id === conversationId);
          if (!conversation || conversation.unreadCount === 0) return;

          if (USE_MONGODB) {
            await communicationService.markConversationAsRead(conversationId);
          } else {
            const { error } = await supabase
              .from('conversations')
              .update({ unread_count: 0, updated_at: new Date().toISOString() })
              .eq('id', conversationId);

            if (error) throw error;
          }

          set(state => ({
            conversations: state.conversations.map(conv =>
              conv.id === conversationId ? { ...conv, unreadCount: 0 } : conv
            ),
          }));
        } catch (error) {
          console.error('Error marking conversation as read:', error);
        }
      },

      pinConversation: async (conversationId) => {
        try {
          const conversation = get().conversations.find(c => c.id === conversationId);
          if (!conversation) return;

          const newPinnedState = !(conversation as any).isPinned;

          if (USE_MONGODB) {
            await communicationService.updateConversation(conversationId, { isPinned: newPinnedState } as any);
          } else {
            const { error } = await supabase
              .from('conversations')
              .update({ is_pinned: newPinnedState, updated_at: new Date().toISOString() })
              .eq('id', conversationId);

            if (error) throw error;
          }

          set(state => ({
            conversations: state.conversations.map(conv =>
              conv.id === conversationId ? { ...conv, isPinned: newPinnedState } as any : conv
            ),
          }));
        } catch (error) {
          console.error('Error toggling pin on conversation:', error);
        }
      },

      // Typing Indicators
      setTyping: (conversationId, userId, userName) => {
        set(state => ({
          typingIndicators: [
            ...state.typingIndicators.filter(
              t => !(t.conversationId === conversationId && t.userId === userId)
            ),
            {
              userId,
              userName,
              conversationId,
              timestamp: new Date(),
            },
          ],
        }));

        // Auto-remove after 3 seconds
        setTimeout(() => {
          get().removeTyping(conversationId, userId);
        }, 3000);
      },

      removeTyping: (conversationId, userId) => {
        set(state => ({
          typingIndicators: state.typingIndicators.filter(
            t => !(t.conversationId === conversationId && t.userId === userId)
          ),
        }));
      },

      // ======================================================================
      // PUSH NOTIFICATIONS IMPLEMENTATION
      // ======================================================================

      handleIncomingMessage: (message, conversationName) => {
        const state = get();

        // Don't notify if the conversation is currently active (user is viewing it)
        if (state.activeConversationId === message.conversationId) {
          return;
        }

        // Show desktop notification
        showMessageNotification(
          conversationName,
          message.senderName,
          message.content,
          message.conversationId
        );

        // Also add to in-app notifications
        notificationService.add({
          type: 'info',
          title: `New message from ${message.senderName}`,
          message: message.content.length > 100 ? message.content.substring(0, 100) + '...' : message.content,
          priority: 'medium',
          icon: 'MessageCircle',
          category: 'communication',
          autoHide: true,
          hideDelay: 5000,
        });

        // Update unread count for the conversation
        set(state => ({
          conversations: state.conversations.map(conv =>
            conv.id === message.conversationId
              ? { ...conv, unreadCount: (conv.unreadCount || 0) + 1 }
              : conv
          ),
        }));
      },

      requestPushNotificationPermission: async () => {
        return await requestNotificationPermission();
      },

      // ======================================================================
      // REACTIONS IMPLEMENTATION
      // ======================================================================

      addReaction: async (messageId, emoji, userId, userName) => {
        try {
          // Find the message and its conversation
          const state = get();
          let targetConvId: string | null = null;

          for (const [convId, msgs] of Object.entries(state.messages)) {
            if (msgs.some(m => m.id === messageId)) {
              targetConvId = convId;
              break;
            }
          }

          if (!targetConvId) return;

          if (USE_MONGODB) {
            // Use MongoDB API - it handles toggle logic
            const updatedMessage = await communicationService.addReaction(messageId, emoji);
            set(state => {
              const newMessages = { ...state.messages };
              if (newMessages[targetConvId!]) {
                newMessages[targetConvId!] = newMessages[targetConvId!].map(msg =>
                  msg.id === messageId ? { ...msg, reactions: updatedMessage.reactions } : msg
                );
              }
              return { messages: newMessages };
            });
          } else {
            // Update local state
            set(state => {
              const newMessages = { ...state.messages };
              if (newMessages[targetConvId!]) {
                newMessages[targetConvId!] = newMessages[targetConvId!].map(msg => {
                  if (msg.id === messageId) {
                    const existingReactions = msg.reactions || [];
                    // Check if user already reacted with this emoji
                    const hasReacted = existingReactions.some(
                      r => r.userId === userId && r.emoji === emoji
                    );
                    if (hasReacted) return msg;

                    return {
                      ...msg,
                      reactions: [
                        ...existingReactions,
                        { emoji, userId, userName, timestamp: new Date() }
                      ]
                    };
                  }
                  return msg;
                });
              }
              return { messages: newMessages };
            });

            // Sync to database
            const message = state.messages[targetConvId]?.find(m => m.id === messageId);
            if (message) {
              const reactions = [
                ...(message.reactions || []),
                { emoji, userId, userName, timestamp: new Date() }
              ];
              await supabase
                .from('messages')
                .update({ reactions })
                .eq('id', messageId);
            }
          }
        } catch (error) {
          console.error('Error adding reaction:', error);
        }
      },

      removeReaction: async (messageId, emoji, userId) => {
        try {
          const state = get();
          let targetConvId: string | null = null;

          for (const [convId, msgs] of Object.entries(state.messages)) {
            if (msgs.some(m => m.id === messageId)) {
              targetConvId = convId;
              break;
            }
          }

          if (!targetConvId) return;

          if (USE_MONGODB) {
            // MongoDB addReaction endpoint toggles reactions
            const updatedMessage = await communicationService.addReaction(messageId, emoji);
            set(state => {
              const newMessages = { ...state.messages };
              if (newMessages[targetConvId!]) {
                newMessages[targetConvId!] = newMessages[targetConvId!].map(msg =>
                  msg.id === messageId ? { ...msg, reactions: updatedMessage.reactions } : msg
                );
              }
              return { messages: newMessages };
            });
          } else {
            // Update local state
            set(state => {
              const newMessages = { ...state.messages };
              if (newMessages[targetConvId!]) {
                newMessages[targetConvId!] = newMessages[targetConvId!].map(msg => {
                  if (msg.id === messageId) {
                    return {
                      ...msg,
                      reactions: (msg.reactions || []).filter(
                        r => !(r.userId === userId && r.emoji === emoji)
                      )
                    };
                  }
                  return msg;
                });
              }
              return { messages: newMessages };
            });

            // Sync to database
            const message = get().messages[targetConvId]?.find(m => m.id === messageId);
            if (message) {
              await supabase
                .from('messages')
                .update({ reactions: message.reactions })
                .eq('id', messageId);
            }
          }
        } catch (error) {
          console.error('Error removing reaction:', error);
        }
      },

      // ======================================================================
      // PINNED MESSAGES IMPLEMENTATION
      // ======================================================================

      pinMessage: async (messageId, userId) => {
        try {
          const state = get();
          let targetConvId: string | null = null;

          for (const [convId, msgs] of Object.entries(state.messages)) {
            if (msgs.some(m => m.id === messageId)) {
              targetConvId = convId;
              break;
            }
          }

          if (!targetConvId) return;

          // Update local state
          set(state => {
            const newMessages = { ...state.messages };
            if (newMessages[targetConvId!]) {
              newMessages[targetConvId!] = newMessages[targetConvId!].map(msg => {
                if (msg.id === messageId) {
                  return {
                    ...msg,
                    isPinned: true,
                    pinnedBy: userId,
                    pinnedAt: new Date()
                  };
                }
                return msg;
              });
            }
            return { messages: newMessages };
          });

          // Update conversation's pinned message list
          const conversation = state.conversations.find(c => c.id === targetConvId);
          if (conversation) {
            const pinnedIds = [...(conversation.pinnedMessageIds || []), messageId];
            await get().updateConversation(targetConvId, { pinnedMessageIds: pinnedIds });
          }

          // Sync to database
          await supabase
            .from('messages')
            .update({ is_pinned: true, pinned_by: userId, pinned_at: new Date().toISOString() })
            .eq('id', messageId);
        } catch (error) {
          console.error('Error pinning message:', error);
        }
      },

      unpinMessage: async (messageId) => {
        try {
          const state = get();
          let targetConvId: string | null = null;

          for (const [convId, msgs] of Object.entries(state.messages)) {
            if (msgs.some(m => m.id === messageId)) {
              targetConvId = convId;
              break;
            }
          }

          if (!targetConvId) return;

          // Update local state
          set(state => {
            const newMessages = { ...state.messages };
            if (newMessages[targetConvId!]) {
              newMessages[targetConvId!] = newMessages[targetConvId!].map(msg => {
                if (msg.id === messageId) {
                  return {
                    ...msg,
                    isPinned: false,
                    pinnedBy: undefined,
                    pinnedAt: undefined
                  };
                }
                return msg;
              });
            }
            return { messages: newMessages };
          });

          // Update conversation's pinned message list
          const conversation = state.conversations.find(c => c.id === targetConvId);
          if (conversation) {
            const pinnedIds = (conversation.pinnedMessageIds || []).filter(id => id !== messageId);
            await get().updateConversation(targetConvId, { pinnedMessageIds: pinnedIds });
          }

          // Sync to database
          await supabase
            .from('messages')
            .update({ is_pinned: false, pinned_by: null, pinned_at: null })
            .eq('id', messageId);
        } catch (error) {
          console.error('Error unpinning message:', error);
        }
      },

      getPinnedMessages: (conversationId) => {
        const messages = get().messages[conversationId] || [];
        return messages.filter(m => m.isPinned);
      },

      // ======================================================================
      // THREADS IMPLEMENTATION
      // ======================================================================

      sendThreadReply: async (parentMessageId, message) => {
        try {
          const state = get();
          let targetConvId: string | null = null;

          for (const [convId, msgs] of Object.entries(state.messages)) {
            if (msgs.some(m => m.id === parentMessageId)) {
              targetConvId = convId;
              break;
            }
          }

          if (!targetConvId) return;

          // Create the thread reply
          const { data, error } = await supabase
            .from('messages')
            .insert({
              conversation_id: message.conversationId,
              sender_id: message.senderId,
              sender_name: message.senderName,
              sender_avatar: message.senderAvatar,
              content: message.content,
              type: message.type,
              thread_id: parentMessageId,
              status: 'sent',
            })
            .select()
            .single();

          if (error) throw error;

          const newMessage: Message = {
            ...message,
            id: data.id,
            timestamp: new Date(data.created_at),
            status: 'sent',
            threadId: parentMessageId,
          };

          // Update messages state and increment parent's thread count
          set(state => {
            const newMessages = { ...state.messages };
            if (newMessages[targetConvId!]) {
              // Add the reply
              newMessages[targetConvId!] = [
                ...newMessages[targetConvId!].map(msg => {
                  if (msg.id === parentMessageId) {
                    return {
                      ...msg,
                      threadCount: (msg.threadCount || 0) + 1
                    };
                  }
                  return msg;
                }),
                newMessage
              ];
            }
            return { messages: newMessages };
          });

          // Update parent message thread count in database
          const parentMsg = state.messages[targetConvId]?.find(m => m.id === parentMessageId);
          if (parentMsg) {
            await supabase
              .from('messages')
              .update({ thread_count: (parentMsg.threadCount || 0) + 1 })
              .eq('id', parentMessageId);
          }
        } catch (error) {
          console.error('Error sending thread reply:', error);
          throw error;
        }
      },

      getThreadReplies: (parentMessageId) => {
        const state = get();
        for (const msgs of Object.values(state.messages)) {
          const replies = msgs.filter(m => m.threadId === parentMessageId);
          if (replies.length > 0) return replies;
        }
        return [];
      },

      // ======================================================================
      // CHANNELS IMPLEMENTATION
      // ======================================================================

      createChannel: async (channel) => {
        set({ isLoading: true, error: undefined });
        try {
          // Create a conversation with type 'channel'
          const conversationId = await get().createConversation({
            type: 'channel',
            name: `#${channel.name}`,
            participants: channel.members,
            lastMessage: `Channel created by ${channel.createdBy}`,
            unreadCount: 0,
            isEncrypted: true,
            status: 'online',
            channelType: channel.type,
            description: channel.description,
            topic: channel.topic,
            pinnedMessageIds: [],
          });

          set({ isLoading: false });
          return conversationId;
        } catch (error) {
          console.error('Error creating channel:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateChannel: async (channelId, updates) => {
        try {
          await get().updateConversation(channelId, {
            name: updates.name ? `#${updates.name}` : undefined,
            description: updates.description,
            topic: updates.topic,
            channelType: updates.type,
          });
        } catch (error) {
          console.error('Error updating channel:', error);
        }
      },

      deleteChannel: async (channelId) => {
        try {
          await get().deleteConversation(channelId);
        } catch (error) {
          console.error('Error deleting channel:', error);
        }
      },

      joinChannel: async (channelId, user) => {
        try {
          const conversation = get().conversations.find(c => c.id === channelId);
          if (!conversation) return;

          const participants = [...conversation.participants, user];
          await get().updateConversation(channelId, { participants });
        } catch (error) {
          console.error('Error joining channel:', error);
        }
      },

      leaveChannel: async (channelId, userId) => {
        try {
          const conversation = get().conversations.find(c => c.id === channelId);
          if (!conversation) return;

          const participants = conversation.participants.filter(p => p.id !== userId);
          await get().updateConversation(channelId, { participants });
        } catch (error) {
          console.error('Error leaving channel:', error);
        }
      },

      // ======================================================================
      // MEETINGS ACTIONS IMPLEMENTATION
      // ======================================================================

      fetchMeetings: async () => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const meetings = await communicationService.getMeetings();
            set({ meetings: meetings as any[], isLoading: false });
          } else {
            if (!isSupabaseConfigured) {
              console.warn('Supabase not configured - skipping fetchMeetings');
              set({ isLoading: false });
              return;
            }
            const { data, error } = await supabase
              .from('meetings')
              .select('*')
              .order('start_time', { ascending: true });

            if (error) throw error;

            const meetings = data.map(meeting => ({
              ...meeting,
              startTime: new Date(meeting.start_time),
              endTime: new Date(meeting.end_time),
              createdAt: new Date(meeting.created_at),
              updatedAt: new Date(meeting.updated_at),
              participants: meeting.participants || [],
              agenda: meeting.agenda || [],
              notes: meeting.notes || [],
              calendarSync: meeting.calendar_sync || {},
            }));

            set({ meetings, isLoading: false });
          }
        } catch (error) {
          console.error('Error fetching meetings:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      createMeeting: async (meeting) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const newMeeting = await communicationService.createMeeting(meeting as any);
            set(state => ({
              meetings: [...state.meetings, newMeeting as any],
              isLoading: false,
            }));
            return newMeeting.id;
          } else {
            const { data, error } = await supabase
              .from('meetings')
              .insert({
                title: meeting.title,
                description: meeting.description,
                type: meeting.type,
                start_time: meeting.startTime.toISOString(),
                end_time: meeting.endTime.toISOString(),
                participants: meeting.participants,
                agenda: meeting.agenda || [],
                notes: meeting.notes || [],
                status: meeting.status || 'scheduled',
                calendar_sync: meeting.calendarSync || {},
                created_by: meeting.createdBy,
              })
              .select()
              .single();

            if (error) throw error;

            const newMeeting: Meeting = {
              ...meeting,
              id: data.id,
              createdAt: new Date(data.created_at),
              updatedAt: new Date(data.updated_at),
            };

            set(state => ({
              meetings: [...state.meetings, newMeeting],
              isLoading: false,
            }));

            return data.id;
          }
        } catch (error) {
          console.error('Error creating meeting:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateMeeting: async (id, updates) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const updatedMeeting = await communicationService.updateMeeting(id, updates as any);
            set(state => ({
              meetings: state.meetings.map(meeting =>
                meeting.id === id ? { ...meeting, ...updatedMeeting } as any : meeting
              ),
              isLoading: false,
            }));
          } else {
            const { error } = await supabase
              .from('meetings')
              .update({
                ...updates,
                start_time: updates.startTime?.toISOString(),
                end_time: updates.endTime?.toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq('id', id);

            if (error) throw error;

            set(state => ({
              meetings: state.meetings.map(meeting =>
                meeting.id === id ? { ...meeting, ...updates, updatedAt: new Date() } : meeting
              ),
              isLoading: false,
            }));
          }
        } catch (error) {
          console.error('Error updating meeting:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      deleteMeeting: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            await communicationService.deleteMeeting(id);
          } else {
            const { error } = await supabase
              .from('meetings')
              .delete()
              .eq('id', id);

            if (error) throw error;
          }

          set(state => ({
            meetings: state.meetings.filter(meeting => meeting.id !== id),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error deleting meeting:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      addMeetingNote: async (meetingId, note, author) => {
        if (USE_MONGODB) {
          try {
            const updatedMeeting = await communicationService.addMeetingNote(meetingId, note, author);
            set(state => ({
              meetings: state.meetings.map(meeting =>
                meeting.id === meetingId ? { ...meeting, ...updatedMeeting } as any : meeting
              ),
            }));
          } catch (error) {
            console.error('Error adding meeting note:', error);
          }
        } else {
          const meeting = get().meetings.find(m => m.id === meetingId);
          if (!meeting) return;

          const newNote = {
            id: `note_${Date.now()}`,
            content: note,
            timestamp: new Date(),
            author,
          };

          const updatedNotes = [...(meeting.notes || []), newNote];
          await get().updateMeeting(meetingId, { notes: updatedNotes });
        }
      },

      updateMeetingStatus: async (meetingId, status) => {
        if (USE_MONGODB) {
          try {
            const updatedMeeting = await communicationService.updateMeetingStatus(meetingId, status);
            set(state => ({
              meetings: state.meetings.map(meeting =>
                meeting.id === meetingId ? { ...meeting, status: updatedMeeting.status, updatedAt: updatedMeeting.updatedAt } as any : meeting
              ),
            }));
          } catch (error) {
            console.error('Error updating meeting status:', error);
          }
        } else {
          await get().updateMeeting(meetingId, { status });
        }
      },

      // ======================================================================
      // CHECK-INS ACTIONS IMPLEMENTATION
      // ======================================================================

      fetchCheckIns: async () => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const checkIns = await communicationService.getCheckIns();
            set({ checkIns: checkIns as any[], isLoading: false });
          } else {
            if (!isSupabaseConfigured) {
              console.warn('Supabase not configured - skipping fetchCheckIns');
              set({ isLoading: false });
              return;
            }
            const { data, error } = await supabase
              .from('checkins')
              .select('*')
              .order('created_at', { ascending: false });

            if (error) throw error;

            const checkIns = data.map(checkIn => ({
              ...checkIn,
              createdAt: new Date(checkIn.created_at),
              updatedAt: new Date(checkIn.updated_at),
              questions: checkIn.questions || [],
              targetAudience: checkIn.target_audience || [],
              crmIntegration: checkIn.crm_integration,
            }));

            set({ checkIns, isLoading: false });
          }
        } catch (error) {
          console.error('Error fetching check-ins:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      createCheckIn: async (checkIn) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const newCheckIn = await communicationService.createCheckIn(checkIn as any);
            set(state => ({
              checkIns: [newCheckIn as any, ...state.checkIns],
              isLoading: false,
            }));
            return newCheckIn.id;
          } else {
            const { data, error } = await supabase
              .from('checkins')
              .insert({
                name: checkIn.name,
                type: checkIn.type,
                questions: checkIn.questions,
                frequency: checkIn.frequency,
                target_audience: checkIn.targetAudience,
                is_active: checkIn.isActive,
                crm_integration: checkIn.crmIntegration,
              })
              .select()
              .single();

            if (error) throw error;

            const newCheckIn: CheckIn = {
              ...checkIn,
              id: data.id,
              createdAt: new Date(data.created_at),
              updatedAt: new Date(data.updated_at),
            };

            set(state => ({
              checkIns: [newCheckIn, ...state.checkIns],
              isLoading: false,
            }));

            return data.id;
          }
        } catch (error) {
          console.error('Error creating check-in:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateCheckIn: async (id, updates) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const updatedCheckIn = await communicationService.updateCheckIn(id, updates as any);
            set(state => ({
              checkIns: state.checkIns.map(checkIn =>
                checkIn.id === id ? { ...checkIn, ...updatedCheckIn } as any : checkIn
              ),
              isLoading: false,
            }));
          } else {
            const { error } = await supabase
              .from('checkins')
              .update({
                ...updates,
                target_audience: updates.targetAudience,
                crm_integration: updates.crmIntegration,
                updated_at: new Date().toISOString(),
              })
              .eq('id', id);

            if (error) throw error;

            set(state => ({
              checkIns: state.checkIns.map(checkIn =>
                checkIn.id === id ? { ...checkIn, ...updates, updatedAt: new Date() } : checkIn
              ),
              isLoading: false,
            }));
          }
        } catch (error) {
          console.error('Error updating check-in:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      deleteCheckIn: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            await communicationService.deleteCheckIn(id);
          } else {
            const { error } = await supabase
              .from('checkins')
              .delete()
              .eq('id', id);

            if (error) throw error;
          }

          set(state => ({
            checkIns: state.checkIns.filter(checkIn => checkIn.id !== id),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error deleting check-in:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      submitCheckInResponse: async (response) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const newResponse = await communicationService.submitCheckInResponse(response.checkInId, {
              responses: response.responses,
              sentimentScore: response.sentimentScore,
            });
            set(state => ({
              checkInResponses: [...state.checkInResponses, newResponse as any],
              isLoading: false,
            }));
          } else {
            const { data, error } = await supabase
              .from('checkin_responses')
              .insert({
                checkin_id: response.checkInId,
                respondent_id: response.respondentId,
                respondent_name: response.respondentName,
                responses: response.responses,
                sentiment_score: response.sentimentScore,
              })
              .select()
              .single();

            if (error) throw error;

            const newResponse: CheckInResponse = {
              ...response,
              id: data.id,
              submittedAt: new Date(data.submitted_at),
            };

            set(state => ({
              checkInResponses: [...state.checkInResponses, newResponse],
              isLoading: false,
            }));
          }
        } catch (error) {
          console.error('Error submitting check-in response:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      fetchCheckInResponses: async (checkInId) => {
        set({ isLoading: true, error: undefined });
        try {
          if (USE_MONGODB) {
            const responses = await communicationService.getCheckInResponses(checkInId);
            set({ checkInResponses: responses as any[], isLoading: false });
          } else {
            if (!isSupabaseConfigured) {
              console.warn('Supabase not configured - skipping fetchCheckInResponses');
              set({ isLoading: false });
              return;
            }
            const { data, error } = await supabase
              .from('checkin_responses')
              .select('*')
              .eq('checkin_id', checkInId)
              .order('submitted_at', { ascending: false });

            if (error) throw error;

            const responses = data.map(response => ({
              id: response.id,
              checkInId: response.checkin_id,
              respondentId: response.respondent_id,
              respondentName: response.respondent_name,
              responses: response.responses || [],
              sentimentScore: response.sentiment_score,
              submittedAt: new Date(response.submitted_at),
            }));

            set({ checkInResponses: responses, isLoading: false });
          }
        } catch (error) {
          console.error('Error fetching check-in responses:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      // ======================================================================
      // SECURITY ACTIONS IMPLEMENTATION
      // ======================================================================

      logSecurityEvent: async (event) => {
        try {
          const { error } = await supabase
            .from('security_events')
            .insert({
              type: event.type,
              severity: event.severity,
              user_id: event.user.id,
              user_name: event.user.name,
              user_email: event.user.email,
              user_role: event.user.role,
              details: event.details,
              ip_address: event.ipAddress,
              user_agent: event.userAgent,
              resource: event.resource,
              action: event.action,
              status: event.status,
            });

          if (error) throw error;

          // Add to local state
          const newEvent: SecurityEvent = {
            ...event,
            id: `event_${Date.now()}`,
            timestamp: new Date(),
          };

          set(state => ({
            securityEvents: [newEvent, ...state.securityEvents],
          }));
        } catch (error) {
          console.error('Error logging security event:', error);
        }
      },

      fetchSecurityEvents: async (filters) => {
        set({ isLoading: true, error: undefined });
        try {
          let query = supabase
            .from('security_events')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(100);

          if (filters?.severity) {
            query = query.eq('severity', filters.severity);
          }
          if (filters?.type) {
            query = query.eq('type', filters.type);
          }

          const { data, error } = await query;

          if (error) throw error;

          const events = data.map(event => ({
            id: event.id,
            type: event.type,
            severity: event.severity,
            user: {
              id: event.user_id,
              name: event.user_name,
              email: event.user_email,
              role: event.user_role,
            },
            timestamp: new Date(event.created_at),
            details: event.details,
            ipAddress: event.ip_address,
            userAgent: event.user_agent,
            resource: event.resource,
            action: event.action,
            status: event.status,
          }));

          set({ securityEvents: events, isLoading: false });
        } catch (error) {
          console.error('Error fetching security events:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      fetchComplianceReports: async () => {
        set({ isLoading: true, error: undefined });
        try {
          const { data, error } = await supabase
            .from('compliance_reports')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) throw error;

          const reports = data.map(report => ({
            ...report,
            lastAudit: new Date(report.last_audit),
            nextAudit: new Date(report.next_audit),
            findings: report.findings || [],
          }));

          set({ complianceReports: reports, isLoading: false });
        } catch (error) {
          console.error('Error fetching compliance reports:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      triggerComplianceAudit: async (type) => {
        set({ isLoading: true, error: undefined });
        try {
          // This would trigger an actual audit process
          // For now, we'll just log the request
          console.log(`Triggering ${type} compliance audit...`);

          // In production, this would call a backend service
          // that performs the actual audit

          set({ isLoading: false });
        } catch (error) {
          console.error('Error triggering compliance audit:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      fetchSecurityPolicies: async () => {
        set({ isLoading: true, error: undefined });
        try {
          const { data, error } = await supabase
            .from('security_policies')
            .select('*')
            .order('created_at', { ascending: false });

          if (error) throw error;

          const policies = data.map(policy => ({
            ...policy,
            lastModified: new Date(policy.updated_at),
            modifiedBy: policy.modified_by,
            applicableTo: policy.applicable_to || [],
          }));

          set({ securityPolicies: policies, isLoading: false });
        } catch (error) {
          console.error('Error fetching security policies:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      updateSecurityPolicy: async (id, updates) => {
        set({ isLoading: true, error: undefined });
        try {
          const { error } = await supabase
            .from('security_policies')
            .update({
              ...updates,
              applicable_to: updates.applicableTo,
              modified_by: updates.modifiedBy,
              updated_at: new Date().toISOString(),
            })
            .eq('id', id);

          if (error) throw error;

          set(state => ({
            securityPolicies: state.securityPolicies.map(policy =>
              policy.id === id ? { ...policy, ...updates, lastModified: new Date() } : policy
            ),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error updating security policy:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      // ======================================================================
      // CLIENT COMMUNICATION LOGS ACTIONS (n8n Workflow Integration)
      // Uses backend API with MongoDB instead of Supabase
      // ======================================================================

      fetchClientCommunicationLogs: async (filters?: ClientCommunicationFilters) => {
        set({ isLoading: true, error: undefined });
        try {
          // Build query params
          const params = new URLSearchParams();
          if (filters?.clientId) params.append('clientId', filters.clientId);
          if (filters?.eventType) params.append('eventType', filters.eventType);
          if (filters?.priority) params.append('priority', filters.priority);
          if (filters?.status) params.append('status', filters.status);
          if (filters?.channel) params.append('channel', filters.channel);
          if (filters?.dateFrom) params.append('dateFrom', filters.dateFrom);
          if (filters?.dateTo) params.append('dateTo', filters.dateTo);
          if (filters?.limit) params.append('limit', filters.limit.toString());
          if (filters?.offset) params.append('offset', filters.offset.toString());

          const response = await fetch(`/api/crm/communication-logs?${params.toString()}`);
          const result = await response.json();

          if (!result.success) throw new Error(result.error || 'Failed to fetch communication logs');

          const logs: ClientCommunicationLog[] = result.data.map((log: any) => ({
            id: log._id || log.id,
            clientId: log.clientId,
            companyName: log.companyName,
            contactName: log.contactName,
            contactEmail: log.contactEmail,
            contactPhone: log.contactPhone,
            eventType: log.eventType,
            workflowType: log.workflowType,
            priority: log.priority,
            channels: log.channels || [],
            status: log.status,
            emailData: log.emailData,
            smsData: log.smsData,
            slackData: log.slackData,
            phoneData: log.phoneData,
            metadata: log.metadata,
            personalization: log.personalization,
            metrics: log.metrics,
            sentAt: log.sentAt ? new Date(log.sentAt) : undefined,
            deliveredAt: log.deliveredAt ? new Date(log.deliveredAt) : undefined,
            readAt: log.readAt ? new Date(log.readAt) : undefined,
            approvedAt: log.approvedAt ? new Date(log.approvedAt) : undefined,
            approvedBy: log.approvedBy,
            rejectedAt: log.rejectedAt ? new Date(log.rejectedAt) : undefined,
            rejectedBy: log.rejectedBy,
            rejectionReason: log.rejectionReason,
            errorMessage: log.errorMessage,
            retryCount: log.retryCount || 0,
            workflowId: log.workflowId,
            workflowExecutionId: log.workflowExecutionId,
            createdAt: new Date(log.createdAt),
            updatedAt: new Date(log.updatedAt),
          }));

          set({ clientCommunicationLogs: logs, isLoading: false });
        } catch (error) {
          console.error('Error fetching client communication logs:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      fetchPendingApprovals: async () => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch('/api/crm/communication-logs/pending');
          const result = await response.json();

          if (!result.success) throw new Error(result.error || 'Failed to fetch pending approvals');

          const logs: ClientCommunicationLog[] = result.data.map((log: any) => ({
            id: log._id || log.id,
            clientId: log.clientId,
            companyName: log.companyName,
            contactName: log.contactName,
            contactEmail: log.contactEmail,
            contactPhone: log.contactPhone,
            eventType: log.eventType,
            workflowType: log.workflowType,
            priority: log.priority,
            channels: log.channels || [],
            status: log.status,
            emailData: log.emailData,
            smsData: log.smsData,
            slackData: log.slackData,
            phoneData: log.phoneData,
            metadata: log.metadata,
            personalization: log.personalization,
            metrics: log.metrics,
            errorMessage: log.errorMessage,
            retryCount: log.retryCount || 0,
            workflowId: log.workflowId,
            workflowExecutionId: log.workflowExecutionId,
            createdAt: new Date(log.createdAt),
            updatedAt: new Date(log.updatedAt),
          }));

          set({ clientCommunicationLogs: logs, isLoading: false });
        } catch (error) {
          console.error('Error fetching pending approvals:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      addClientCommunicationLog: async (log) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch('/api/crm/communication-logs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(log),
          });

          const result = await response.json();
          if (!result.success) throw new Error(result.error || 'Failed to add communication log');

          const newLog: ClientCommunicationLog = {
            ...log,
            id: result.data._id || result.data.id,
            createdAt: new Date(result.data.createdAt),
            updatedAt: new Date(result.data.updatedAt),
          };

          set(state => ({
            clientCommunicationLogs: [newLog, ...state.clientCommunicationLogs],
            isLoading: false,
          }));

          return result.data._id || result.data.id;
        } catch (error) {
          console.error('Error adding client communication log:', error);
          set({ error: (error as Error).message, isLoading: false });
          throw error;
        }
      },

      updateClientCommunicationLog: async (id, updates) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch(`/api/crm/communication-logs/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates),
          });

          const result = await response.json();
          if (!result.success) throw new Error(result.error || 'Failed to update communication log');

          set(state => ({
            clientCommunicationLogs: state.clientCommunicationLogs.map(log =>
              log.id === id ? { ...log, ...updates, updatedAt: new Date() } : log
            ),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error updating client communication log:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      deleteClientCommunicationLog: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch(`/api/crm/communication-logs/${id}`, {
            method: 'DELETE',
          });

          const result = await response.json();
          if (!result.success) throw new Error(result.error || 'Failed to delete communication log');

          set(state => ({
            clientCommunicationLogs: state.clientCommunicationLogs.filter(log => log.id !== id),
            isLoading: false,
          }));
        } catch (error) {
          console.error('Error deleting client communication log:', error);
          set({ error: (error as Error).message, isLoading: false });
        }
      },

      approveClientCommunication: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch(`/api/crm/communication-logs/${id}/approve`, {
            method: 'POST',
          });

          const result = await response.json();
          if (!result.success) {
            set({ isLoading: false });
            return { success: false, error: result.error || 'Failed to approve communication' };
          }

          // Update local state
          set(state => ({
            clientCommunicationLogs: state.clientCommunicationLogs.map(log =>
              log.id === id ? {
                ...log,
                status: result.data.status,
                approvedAt: result.data.approvedAt ? new Date(result.data.approvedAt) : undefined,
                sentAt: result.data.sentAt ? new Date(result.data.sentAt) : undefined,
                updatedAt: new Date()
              } : log
            ),
            isLoading: false,
          }));

          return { success: true };
        } catch (error) {
          console.error('Error approving client communication:', error);
          set({ error: (error as Error).message, isLoading: false });
          return { success: false, error: (error as Error).message };
        }
      },

      rejectClientCommunication: async (id, reason) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch(`/api/crm/communication-logs/${id}/reject`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason }),
          });

          const result = await response.json();
          if (!result.success) {
            set({ isLoading: false });
            return { success: false, error: result.error || 'Failed to reject communication' };
          }

          // Update local state
          set(state => ({
            clientCommunicationLogs: state.clientCommunicationLogs.map(log =>
              log.id === id ? {
                ...log,
                status: 'rejected' as ClientCommunicationStatus,
                rejectedAt: new Date(),
                rejectionReason: reason,
                updatedAt: new Date()
              } : log
            ),
            isLoading: false,
          }));

          return { success: true };
        } catch (error) {
          console.error('Error rejecting client communication:', error);
          set({ error: (error as Error).message, isLoading: false });
          return { success: false, error: (error as Error).message };
        }
      },

      retryClientCommunication: async (id) => {
        set({ isLoading: true, error: undefined });
        try {
          const response = await fetch(`/api/crm/communication-logs/${id}/retry`, {
            method: 'POST',
          });

          const result = await response.json();
          if (!result.success) {
            set({ isLoading: false });
            return { success: false, error: result.error || 'Failed to retry communication' };
          }

          // Update local state
          set(state => ({
            clientCommunicationLogs: state.clientCommunicationLogs.map(log =>
              log.id === id ? {
                ...log,
                status: result.data.status,
                retryCount: result.data.retryCount,
                sentAt: result.data.sentAt ? new Date(result.data.sentAt) : undefined,
                errorMessage: result.data.errorMessage,
                updatedAt: new Date()
              } : log
            ),
            isLoading: false,
          }));

          return { success: true };
        } catch (error) {
          console.error('Error retrying client communication:', error);
          set({ error: (error as Error).message, isLoading: false });
          return { success: false, error: (error as Error).message };
        }
      },

      // Handle email sender webhook output from n8n workflow (via backend webhook)
      handleWorkflowEmailOutput: async (data: any) => {
        // This is now handled by the backend webhook endpoint
        // This method can be used to refresh the logs after webhook triggers
        try {
          await get().fetchClientCommunicationLogs();
        } catch (error) {
          console.error('Error handling workflow email output:', error);
          throw error;
        }
      },

      // Handle communication hub output from n8n workflow (via backend webhook)
      handleWorkflowHubOutput: async (data: any) => {
        // This is now handled by the backend webhook endpoint
        // This method can be used to refresh the logs after webhook triggers
        try {
          await get().fetchClientCommunicationLogs();
        } catch (error) {
          console.error('Error handling workflow hub output:', error);
          throw error;
        }
      },

      fetchClientCommunicationAnalytics: async (clientId?: string) => {
        set({ isLoading: true, error: undefined });
        try {
          const params = clientId ? `?clientId=${clientId}` : '';
          const response = await fetch(`/api/crm/communication-logs/analytics${params}`);
          const result = await response.json();

          if (!result.success) throw new Error(result.error || 'Failed to fetch analytics');

          set({ clientCommunicationAnalytics: result.data, isLoading: false });
        } catch (error) {
          console.error('Error fetching client communication analytics:', error);
          // Fallback to calculating analytics from local logs
          const logs = get().clientCommunicationLogs;
          const analytics: ClientCommunicationAnalytics = {
            totalSent: logs.length,
            byChannel: {},
            byEventType: {},
            byPriority: {},
            byStatus: {},
            deliveryRate: 0,
            readRate: 0,
          };

          logs.forEach(log => {
            (log.channels || []).forEach((channel: string) => {
              analytics.byChannel[channel] = (analytics.byChannel[channel] || 0) + 1;
            });
            analytics.byEventType[log.eventType] = (analytics.byEventType[log.eventType] || 0) + 1;
            analytics.byPriority[log.priority] = (analytics.byPriority[log.priority] || 0) + 1;
            analytics.byStatus[log.status] = (analytics.byStatus[log.status] || 0) + 1;
          });

          const delivered = logs.filter(l => l.status === 'delivered' || l.status === 'read' || l.status === 'sent').length;
          const read = logs.filter(l => l.status === 'read').length;
          analytics.deliveryRate = logs.length > 0 ? Math.round((delivered / logs.length) * 100) : 0;
          analytics.readRate = logs.length > 0 ? Math.round((read / logs.length) * 100) : 0;

          set({ clientCommunicationAnalytics: analytics, isLoading: false });
        }
      },

      triggerClientCommunication: async (clientId, eventType, options = {}) => {
        try {
          const response = await fetch('/api/crm/automation/client-communication', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              client_id: clientId,
              communication_type: eventType,
              channels: options.channels || ['email'],
              custom_message: options.customMessage,
              metadata: options.metadata,
            }),
          });

          const data = await response.json();

          if (!response.ok || !data.success) {
            return { success: false, error: data.error || 'Failed to trigger communication' };
          }

          return {
            success: true,
            communicationId: data.data?.communicationId || data.data?.message_id
          };
        } catch (error) {
          console.error('Error triggering client communication:', error);
          return { success: false, error: (error as Error).message };
        }
      },

      // ======================================================================
      // UTILITY ACTIONS
      // ======================================================================

      clearError: () => set({ error: undefined }),

      reset: () => set(initialState),
    }),
    {
      name: 'communication-storage',
      partialize: (state) => ({
        // Only persist necessary data, not loading states
        conversations: state.conversations,
        messages: state.messages,
        activeConversationId: state.activeConversationId,
        meetingTemplates: state.meetingTemplates,
      }),
    }
  )
);
