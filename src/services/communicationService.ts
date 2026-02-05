/**
 * Communication Service
 * Handles all communication with the MongoDB backend + Socket.io for real-time
 * Replaces Supabase for the Communication Hub
 */

import { io, Socket } from 'socket.io-client';
import api from './api';
import { getAuthToken } from '../utils/authStorage';

// ============================================================================
// TYPES
// ============================================================================

export interface User {
  id: string;
  name: string;
  email?: string;
  role?: string;
  avatar?: string;
}

export interface Conversation {
  id: string;
  _id?: string;
  type: 'direct' | 'group' | 'client' | 'channel';
  name: string;
  description?: string;
  topic?: string;
  participants: User[];
  isEncrypted: boolean;
  lastMessage?: string;
  lastMessageAt?: Date;
  unreadCount: number;
  status: 'online' | 'offline' | 'away';
  channelType?: 'public' | 'private';
  pinnedMessageIds: string[];
  avatar?: string;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageReaction {
  emoji: string;
  userId: string;
  userName: string;
  timestamp: Date;
}

export interface Message {
  id: string;
  _id?: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  content: string;
  type: 'text' | 'image' | 'file';
  status: 'sent' | 'delivered' | 'read';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  replyTo?: string;
  reactions: MessageReaction[];
  isPinned?: boolean;
  pinnedBy?: string;
  pinnedAt?: Date;
  threadId?: string;
  threadCount?: number;
  mentions?: string[];
  editedAt?: Date;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  timestamp?: Date; // Alias for createdAt
}

export interface MeetingParticipant {
  id: string;
  name: string;
  email: string;
  role: 'team' | 'client';
  status: 'pending' | 'accepted' | 'declined';
  isOrganizer?: boolean;
}

export interface MeetingNote {
  id: string;
  content: string;
  timestamp: Date;
  author: string;
}

export interface Meeting {
  id: string;
  _id?: string;
  title: string;
  description?: string;
  type: 'one-on-one' | 'team-sync' | 'client-meeting' | 'training' | 'video' | 'phone' | 'in-person';
  startTime: Date;
  endTime: Date;
  participants: MeetingParticipant[];
  agenda: Array<{ id: string; item: string; duration?: number }>;
  notes?: string;
  meetingNotes: MeetingNote[];
  meetingLink?: string;
  location?: string;
  status: 'scheduled' | 'confirmed' | 'in-progress' | 'ongoing' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  calendarIntegration: {
    googleCalendar?: boolean;
    outlookCalendar?: boolean;
    calendarId?: string;
  };
  recurringPattern: 'none' | 'daily' | 'weekly' | 'monthly';
  template?: {
    id: string;
    name: string;
    agenda?: string[];
    defaultDuration?: number;
  };
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckIn {
  id: string;
  _id?: string;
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
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CheckInResponse {
  id: string;
  _id?: string;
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

export interface MeetingTemplate {
  id: string;
  _id?: string;
  name: string;
  description?: string;
  type: string;
  duration: number;
  agenda: string[];
  defaultParticipants: User[];
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// SOCKET EVENT TYPES
// ============================================================================

export type SocketEventType =
  | 'message:new'
  | 'message:edited'
  | 'message:deleted'
  | 'message:reaction'
  | 'message:read'
  | 'message:incoming'
  | 'message:mention'
  | 'conversation:new'
  | 'conversation:updated'
  | 'conversation:deleted'
  | 'conversation:read'
  | 'user:typing'
  | 'user:presence'
  | 'user:joined'
  | 'user:left'
  | 'meeting:new'
  | 'meeting:updated'
  | 'meeting:status'
  | 'meeting:note'
  | 'meeting:deleted'
  | 'meeting:userJoined'
  | 'meeting:userLeft';

// ============================================================================
// COMMUNICATION SERVICE CLASS
// ============================================================================

class CommunicationService {
  private socket: Socket | null = null;
  private eventListeners: Map<string, Set<(data: any) => void>> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private isConnecting = false;

  // ========================================================================
  // SOCKET CONNECTION
  // ========================================================================

  /**
   * Connect to Socket.io server
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        resolve();
        return;
      }

      if (this.isConnecting) {
        // Wait for ongoing connection
        const checkConnection = setInterval(() => {
          if (this.socket?.connected) {
            clearInterval(checkConnection);
            resolve();
          }
        }, 100);
        return;
      }

      this.isConnecting = true;
      const token = getAuthToken();

      if (!token) {
        this.isConnecting = false;
        reject(new Error('No auth token available'));
        return;
      }

      const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

      this.socket = io(wsUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
      });

      this.socket.on('connect', () => {
        console.log('Socket.io connected');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('Socket.io connection error:', error);
        this.isConnecting = false;
        this.reconnectAttempts++;

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
          reject(error);
        }
      });

      this.socket.on('disconnect', (reason) => {
        console.log('Socket.io disconnected:', reason);
      });

      // Set up event forwarding
      this.setupEventForwarding();
    });
  }

  /**
   * Disconnect from Socket.io server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.eventListeners.clear();
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Set up event forwarding from socket to listeners
   */
  private setupEventForwarding(): void {
    if (!this.socket) return;

    const events: SocketEventType[] = [
      'message:new',
      'message:edited',
      'message:deleted',
      'message:reaction',
      'message:read',
      'message:incoming',
      'message:mention',
      'conversation:new',
      'conversation:updated',
      'conversation:deleted',
      'conversation:read',
      'user:typing',
      'user:presence',
      'user:joined',
      'user:left',
      'meeting:new',
      'meeting:updated',
      'meeting:status',
      'meeting:note',
      'meeting:deleted',
      'meeting:userJoined',
      'meeting:userLeft',
    ];

    events.forEach((event) => {
      this.socket?.on(event, (data: any) => {
        this.notifyListeners(event, data);
      });
    });
  }

  /**
   * Subscribe to a socket event
   */
  on(event: SocketEventType | string, callback: (data: any) => void): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set());
    }
    this.eventListeners.get(event)!.add(callback);

    // Return unsubscribe function
    return () => {
      this.eventListeners.get(event)?.delete(callback);
    };
  }

  /**
   * Notify all listeners for an event
   */
  private notifyListeners(event: string, data: any): void {
    this.eventListeners.get(event)?.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in socket event listener for ${event}:`, error);
      }
    });
  }

  /**
   * Emit a socket event
   */
  emit(event: string, data: any): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn('Socket not connected, cannot emit:', event);
    }
  }

  // ========================================================================
  // CONVERSATION ROOM MANAGEMENT
  // ========================================================================

  /**
   * Join a conversation room for real-time updates
   */
  joinConversation(conversationId: string): void {
    this.emit('conversation:join', conversationId);
  }

  /**
   * Leave a conversation room
   */
  leaveConversation(conversationId: string): void {
    this.emit('conversation:leave', conversationId);
  }

  /**
   * Join a meeting room
   */
  joinMeeting(meetingId: string): void {
    this.emit('meeting:join', meetingId);
  }

  /**
   * Leave a meeting room
   */
  leaveMeeting(meetingId: string): void {
    this.emit('meeting:leave', meetingId);
  }

  // ========================================================================
  // TYPING INDICATORS
  // ========================================================================

  /**
   * Send typing start indicator
   */
  startTyping(conversationId: string): void {
    this.emit('typing:start', { conversationId });
  }

  /**
   * Send typing stop indicator
   */
  stopTyping(conversationId: string): void {
    this.emit('typing:stop', { conversationId });
  }

  // ========================================================================
  // PRESENCE
  // ========================================================================

  /**
   * Update user presence
   */
  updatePresence(status: 'online' | 'away' | 'busy' | 'offline'): void {
    this.emit('presence:update', status);
  }

  /**
   * Get list of online users
   */
  getOnlineUsers(): Promise<string[]> {
    return new Promise((resolve) => {
      if (!this.socket?.connected) {
        resolve([]);
        return;
      }
      this.socket.emit('presence:getOnline', (users: string[]) => {
        resolve(users);
      });
    });
  }

  // ========================================================================
  // CONVERSATIONS API
  // ========================================================================

  /**
   * Get all conversations
   */
  async getConversations(): Promise<Conversation[]> {
    const response = await api.get('/communication/conversations');
    return this.normalizeConversations(response.data.data);
  }

  /**
   * Create a conversation
   */
  async createConversation(data: {
    type: Conversation['type'];
    name: string;
    participants: User[];
    isEncrypted?: boolean;
    description?: string;
    channelType?: 'public' | 'private';
  }): Promise<Conversation> {
    const response = await api.post('/communication/conversations', data);
    return this.normalizeConversation(response.data.data);
  }

  /**
   * Update a conversation
   */
  async updateConversation(id: string, updates: Partial<Conversation>): Promise<Conversation> {
    const response = await api.put(`/communication/conversations/${id}`, updates);
    return this.normalizeConversation(response.data.data);
  }

  /**
   * Delete a conversation
   */
  async deleteConversation(id: string): Promise<void> {
    await api.delete(`/communication/conversations/${id}`);
  }

  /**
   * Mark conversation as read
   */
  async markConversationAsRead(conversationId: string): Promise<void> {
    await api.put(`/communication/conversations/${conversationId}/read`);
  }

  // ========================================================================
  // MESSAGES API
  // ========================================================================

  /**
   * Get messages for a conversation
   */
  async getMessages(conversationId: string, options?: { limit?: number; before?: string }): Promise<Message[]> {
    const params = new URLSearchParams();
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.before) params.append('before', options.before);

    const response = await api.get(
      `/communication/conversations/${conversationId}/messages?${params.toString()}`
    );
    return this.normalizeMessages(response.data.data);
  }

  /**
   * Send a message
   */
  async sendMessage(conversationId: string, data: {
    content: string;
    type?: 'text' | 'image' | 'file';
    fileUrl?: string;
    fileName?: string;
    fileSize?: number;
    replyTo?: string;
    mentions?: string[];
  }): Promise<Message> {
    const response = await api.post(`/communication/conversations/${conversationId}/messages`, data);
    return this.normalizeMessage(response.data.data);
  }

  /**
   * Edit a message
   */
  async editMessage(messageId: string, content: string): Promise<Message> {
    const response = await api.put(`/communication/messages/${messageId}`, { content });
    return this.normalizeMessage(response.data.data);
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId: string): Promise<void> {
    await api.delete(`/communication/messages/${messageId}`);
  }

  /**
   * Add reaction to a message
   */
  async addReaction(messageId: string, emoji: string): Promise<Message> {
    const response = await api.post(`/communication/messages/${messageId}/reactions`, { emoji });
    return this.normalizeMessage(response.data.data);
  }

  /**
   * Mark message as read
   */
  async markMessageAsRead(messageId: string): Promise<void> {
    await api.put(`/communication/messages/${messageId}/read`);
  }

  /**
   * Send typing indicator via API (fallback if socket not connected)
   */
  async sendTypingIndicator(conversationId: string, isTyping: boolean): Promise<void> {
    await api.post(`/communication/conversations/${conversationId}/typing`, { isTyping });
  }

  // ========================================================================
  // MEETINGS API
  // ========================================================================

  /**
   * Get all meetings
   */
  async getMeetings(options?: { status?: string; startDate?: string; endDate?: string }): Promise<Meeting[]> {
    const params = new URLSearchParams();
    if (options?.status) params.append('status', options.status);
    if (options?.startDate) params.append('startDate', options.startDate);
    if (options?.endDate) params.append('endDate', options.endDate);

    const response = await api.get(`/communication/meetings?${params.toString()}`);
    return this.normalizeMeetings(response.data.data);
  }

  /**
   * Get a single meeting
   */
  async getMeeting(id: string): Promise<Meeting> {
    const response = await api.get(`/communication/meetings/${id}`);
    return this.normalizeMeeting(response.data.data);
  }

  /**
   * Create a meeting
   */
  async createMeeting(data: Omit<Meeting, 'id' | '_id' | 'createdAt' | 'updatedAt'>): Promise<Meeting> {
    const response = await api.post('/communication/meetings', data);
    return this.normalizeMeeting(response.data.data);
  }

  /**
   * Update a meeting
   */
  async updateMeeting(id: string, updates: Partial<Meeting>): Promise<Meeting> {
    const response = await api.put(`/communication/meetings/${id}`, updates);
    return this.normalizeMeeting(response.data.data);
  }

  /**
   * Update meeting status
   */
  async updateMeetingStatus(id: string, status: Meeting['status']): Promise<Meeting> {
    const response = await api.put(`/communication/meetings/${id}/status`, { status });
    return this.normalizeMeeting(response.data.data);
  }

  /**
   * Add note to a meeting
   */
  async addMeetingNote(meetingId: string, content: string, author: string): Promise<Meeting> {
    const response = await api.post(`/communication/meetings/${meetingId}/notes`, { content, author });
    return this.normalizeMeeting(response.data.data);
  }

  /**
   * Delete a meeting
   */
  async deleteMeeting(id: string): Promise<void> {
    await api.delete(`/communication/meetings/${id}`);
  }

  // ========================================================================
  // MEETING TEMPLATES API
  // ========================================================================

  /**
   * Get meeting templates
   */
  async getMeetingTemplates(): Promise<MeetingTemplate[]> {
    const response = await api.get('/communication/meeting-templates');
    return response.data.data.map((t: any) => ({
      ...t,
      id: t._id || t.id,
      createdAt: new Date(t.createdAt),
      updatedAt: new Date(t.updatedAt),
    }));
  }

  /**
   * Create a meeting template
   */
  async createMeetingTemplate(data: Omit<MeetingTemplate, 'id' | '_id' | 'createdAt' | 'updatedAt'>): Promise<MeetingTemplate> {
    const response = await api.post('/communication/meeting-templates', data);
    const t = response.data.data;
    return {
      ...t,
      id: t._id || t.id,
      createdAt: new Date(t.createdAt),
      updatedAt: new Date(t.updatedAt),
    };
  }

  // ========================================================================
  // CHECK-INS API
  // ========================================================================

  /**
   * Get all check-ins
   */
  async getCheckIns(): Promise<CheckIn[]> {
    const response = await api.get('/communication/checkins');
    return response.data.data.map((c: any) => ({
      ...c,
      id: c._id || c.id,
      createdAt: new Date(c.createdAt),
      updatedAt: new Date(c.updatedAt),
    }));
  }

  /**
   * Create a check-in
   */
  async createCheckIn(data: Omit<CheckIn, 'id' | '_id' | 'createdAt' | 'updatedAt' | 'createdBy'>): Promise<CheckIn> {
    const response = await api.post('/communication/checkins', data);
    const c = response.data.data;
    return {
      ...c,
      id: c._id || c.id,
      createdAt: new Date(c.createdAt),
      updatedAt: new Date(c.updatedAt),
    };
  }

  /**
   * Update a check-in
   */
  async updateCheckIn(id: string, updates: Partial<CheckIn>): Promise<CheckIn> {
    const response = await api.put(`/communication/checkins/${id}`, updates);
    const c = response.data.data;
    return {
      ...c,
      id: c._id || c.id,
      createdAt: new Date(c.createdAt),
      updatedAt: new Date(c.updatedAt),
    };
  }

  /**
   * Delete a check-in
   */
  async deleteCheckIn(id: string): Promise<void> {
    await api.delete(`/communication/checkins/${id}`);
  }

  /**
   * Submit a check-in response
   */
  async submitCheckInResponse(checkInId: string, data: {
    responses: Array<{ questionId: string; answer: string | number | boolean }>;
    sentimentScore?: number;
  }): Promise<CheckInResponse> {
    const response = await api.post(`/communication/checkins/${checkInId}/responses`, data);
    const r = response.data.data;
    return {
      ...r,
      id: r._id || r.id,
      submittedAt: new Date(r.submittedAt),
    };
  }

  /**
   * Get check-in responses
   */
  async getCheckInResponses(checkInId: string): Promise<CheckInResponse[]> {
    const response = await api.get(`/communication/checkins/${checkInId}/responses`);
    return response.data.data.map((r: any) => ({
      ...r,
      id: r._id || r.id,
      submittedAt: new Date(r.submittedAt),
    }));
  }

  // ========================================================================
  // HELPER METHODS
  // ========================================================================

  private normalizeConversation(conv: any): Conversation {
    return {
      ...conv,
      id: conv._id || conv.id,
      createdAt: new Date(conv.createdAt),
      updatedAt: new Date(conv.updatedAt),
      lastMessageAt: conv.lastMessageAt ? new Date(conv.lastMessageAt) : undefined,
      timestamp: new Date(conv.updatedAt),
    };
  }

  private normalizeConversations(convs: any[]): Conversation[] {
    return convs.map((c) => this.normalizeConversation(c));
  }

  private normalizeMessage(msg: any): Message {
    return {
      ...msg,
      id: msg._id || msg.id,
      createdAt: new Date(msg.createdAt),
      updatedAt: new Date(msg.updatedAt),
      timestamp: new Date(msg.createdAt),
      editedAt: msg.editedAt ? new Date(msg.editedAt) : undefined,
      deletedAt: msg.deletedAt ? new Date(msg.deletedAt) : undefined,
      pinnedAt: msg.pinnedAt ? new Date(msg.pinnedAt) : undefined,
      reactions: (msg.reactions || []).map((r: any) => ({
        ...r,
        timestamp: new Date(r.timestamp),
      })),
    };
  }

  private normalizeMessages(msgs: any[]): Message[] {
    return msgs.map((m) => this.normalizeMessage(m));
  }

  private normalizeMeeting(meeting: any): Meeting {
    return {
      ...meeting,
      id: meeting._id || meeting.id,
      startTime: new Date(meeting.startTime),
      endTime: new Date(meeting.endTime),
      createdAt: new Date(meeting.createdAt),
      updatedAt: new Date(meeting.updatedAt),
      meetingNotes: (meeting.meetingNotes || []).map((n: any) => ({
        ...n,
        timestamp: new Date(n.timestamp),
      })),
    };
  }

  private normalizeMeetings(meetings: any[]): Meeting[] {
    return meetings.map((m) => this.normalizeMeeting(m));
  }
}

// Export singleton instance
export const communicationService = new CommunicationService();
export default communicationService;
