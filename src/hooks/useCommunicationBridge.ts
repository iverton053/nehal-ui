/**
 * useCommunicationBridge Hook
 *
 * Central service for cross-section integration with Communication Hub.
 * Enables any dashboard section to:
 * - Send quick messages
 * - Create entity-linked conversations (tasks, deals, content, etc.)
 * - Share files to conversations
 * - Schedule check-ins and meetings
 * - Get real contacts from Team/CRM
 * - Check chat permissions for team-to-client communication
 */

import { useCallback, useMemo, useEffect, useRef } from 'react';
import { useCommunicationStore, Conversation } from '../stores/communicationStore';
import { useTeamManagementStore } from '../stores/teamManagementStore';
import { useCRMStore } from '../stores/crmStore';
import { useCustomAuthStore } from '../stores/customAuthStore';
import { useFileManagerStore } from '../stores/fileManagerStore';
import { useActivityStreamStore } from '../stores/activityStreamStore';
import { useChatPermissionStore } from '../stores/chatPermissionStore';
import { ContactWithPermission, TeamMemberRole } from '../types/chatPermission';
import { userRoleService } from '../services/userRoleService';
import { notificationService } from '../services/notificationService';

// Entity types that can have linked conversations
export type EntityType = 'task' | 'deal' | 'content' | 'client' | 'team' | 'project' | 'invoice' | 'support';

export interface EntityReference {
  type: EntityType;
  id: string;
  name: string;
  metadata?: Record<string, any>;
}

export interface QuickMessageOptions {
  recipientId: string;
  recipientName: string;
  recipientEmail?: string;
  content: string;
  type?: 'text' | 'file';
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  entityRef?: EntityReference;
}

export interface CreateConversationOptions {
  entity: EntityReference;
  participants: Array<{ id: string; name: string; email: string; role?: string }>;
  initialMessage?: string;
}

export interface ShareFileOptions {
  conversationId: string;
  fileId: string;
  fileName: string;
  fileUrl: string;
  fileSize: number;
  message?: string;
}

export interface ScheduleCheckInOptions {
  name: string;
  type: 'satisfaction' | 'feedback' | 'status' | 'follow-up';
  questions: Array<{
    type: 'rating' | 'text' | 'multiple-choice' | 'yes-no';
    question: string;
    options?: string[];
    required?: boolean;
  }>;
  targetAudience: string[];
  frequency?: 'once' | 'daily' | 'weekly' | 'monthly';
  entityRef?: EntityReference;
}

export interface ScheduleMeetingOptions {
  title: string;
  description?: string;
  type: 'one-on-one' | 'team-sync' | 'client-meeting' | 'training';
  startTime: Date;
  endTime: Date;
  participants: Array<{ id: string; name: string; email: string }>;
  entityRef?: EntityReference;
  agenda?: string[];
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  role: 'team' | 'client';
  department?: string;
  company?: string;
  avatar?: string;
  status: 'online' | 'offline' | 'away' | 'busy';
  lastSeen?: Date;
  source: 'team' | 'crm';
}

export interface UseCommunicationBridgeReturn {
  // Quick actions
  sendQuickMessage: (options: QuickMessageOptions) => Promise<void>;
  createConversationFor: (options: CreateConversationOptions) => Promise<string>;
  getConversationForEntity: (entityType: EntityType, entityId: string) => Conversation | null;

  // File sharing
  shareFileToConversation: (options: ShareFileOptions) => Promise<void>;
  getFilesFromManager: () => any[];

  // Scheduling
  scheduleCheckIn: (options: ScheduleCheckInOptions) => Promise<string>;
  scheduleMeeting: (options: ScheduleMeetingOptions) => Promise<string>;

  // Contacts
  getAllContacts: () => Contact[];
  getTeamContacts: () => Contact[];
  getClientContacts: () => Contact[];
  searchContacts: (query: string) => Contact[];

  // Permission-aware contacts
  getAccessibleContacts: () => ContactWithPermission[];
  canStartConversationWith: (contactId: string) => boolean;

  // Conversations
  getRecentConversations: (limit?: number) => Conversation[];
  getConversationsByType: (type: 'direct' | 'group' | 'client') => Conversation[];

  // Current user
  currentUser: { id: string; name: string; email: string; role?: TeamMemberRole } | null;
  currentUserRole: TeamMemberRole;
  isAdmin: boolean;

  // Permission helpers
  pendingClientsCount: number;

  // Activity logging
  logActivity: (action: string, details: string, entityRef?: EntityReference) => void;

  // Navigation helpers
  navigateToConversation: (conversationId: string) => void;
  navigateToNewMessage: (recipientId: string) => void;
}

export const useCommunicationBridge = (): UseCommunicationBridgeReturn => {
  // Communication store
  const {
    conversations,
    createConversation,
    sendMessage,
    setActiveConversation,
    createMeeting,
    createCheckIn,
  } = useCommunicationStore();

  // Team store - derive members from teams
  const teams = useTeamManagementStore(state => state.teams);
  const teamMembers = useMemo(() => teams.flatMap(t => t.members || []), [teams]);

  // CRM store
  const crmContacts = useCRMStore(state => state.contacts);

  // Auth store
  const authUser = useCustomAuthStore(state => state.user);

  // File manager store
  const files = useFileManagerStore(state => state.files);

  // Activity stream store
  const addActivity = useActivityStreamStore(state => state.addActivity);

  // Chat permission store
  const {
    canChat,
    getAccessibleClients: getAccessibleClientsFromStore,
    pendingClients,
    checkForNewContacts,
    fetchPermissions,
    fetchRules,
  } = useChatPermissionStore();

  // Track previous CRM contacts for change detection
  const prevCrmContactsRef = useRef<typeof crmContacts>([]);

  // Get current user role
  const currentUserRole = useMemo((): TeamMemberRole => {
    const role = userRoleService.getCurrentUserRole();
    // Map to TeamMemberRole
    if (role === 'admin') return 'admin';
    if (role === 'manager') return 'manager';
    if (role === 'viewer') return 'viewer';
    return 'member';
  }, [authUser]);

  const isAdmin = currentUserRole === 'admin' || currentUserRole === 'owner';

  // Current user with role
  const currentUser = useMemo(() => {
    if (!authUser) return null;
    return {
      id: authUser.id,
      name: authUser.full_name || authUser.username || 'Unknown User',
      email: authUser.email || '',
      role: currentUserRole,
    };
  }, [authUser, currentUserRole]);

  // Initialize permissions on mount
  useEffect(() => {
    fetchPermissions();
    fetchRules();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Check for new CRM contacts and notify admin
  useEffect(() => {
    if (!crmContacts || crmContacts.length === 0) return;

    const prevContacts = prevCrmContactsRef.current;
    const prevIds = new Set(prevContacts.map(c => c.id));
    const newContacts = crmContacts.filter(c => !prevIds.has(c.id));

    if (newContacts.length > 0 && prevContacts.length > 0) {
      // Convert to Contact format for permission check
      const contactsToCheck: Contact[] = newContacts.map(c => ({
        id: c.id,
        name: c.name,
        email: c.email,
        role: 'client' as const,
        company: c.company,
        status: 'offline' as const,
        source: 'crm' as const,
      }));

      // Update pending clients list
      checkForNewContacts(contactsToCheck);

      // Notify admin users about new contacts
      if (isAdmin) {
        newContacts.forEach(contact => {
          notificationService.info(
            `New contact "${contact.name}" added. Configure chat permissions.`,
            { title: 'New Contact Added' }
          );
        });
      }
    }

    prevCrmContactsRef.current = crmContacts;
  }, [crmContacts, checkForNewContacts, isAdmin]);

  // Get all contacts (team + CRM clients), excluding current user
  const getAllContacts = useCallback((): Contact[] => {
    const contacts: Contact[] = [];
    const currentUserId = authUser?.id;

    // Add team members (excluding current user - can't message yourself)
    if (teamMembers && Array.isArray(teamMembers)) {
      teamMembers.forEach(member => {
        const memberAny = member as any; // Runtime data may have extended user properties
        const memberId = memberAny.id || memberAny._id || member.user_id;

        // Skip current user - prevent self-messaging
        if (currentUserId && memberId === currentUserId) {
          return;
        }

        // Format role display - show 'Plan Owner' for owners
        const memberRole = member.role || memberAny.role;
        let departmentDisplay = memberAny.department;
        if (!departmentDisplay) {
          switch (memberRole) {
            case 'owner':
              departmentDisplay = 'Plan Owner';
              break;
            case 'admin':
              departmentDisplay = 'Admin';
              break;
            case 'manager':
              departmentDisplay = 'Manager';
              break;
            case 'member':
              departmentDisplay = 'Team Member';
              break;
            case 'viewer':
              departmentDisplay = 'Viewer';
              break;
            case 'guest':
              departmentDisplay = 'Guest';
              break;
            default:
              departmentDisplay = memberRole || 'Team Member';
          }
        }
        contacts.push({
          id: memberId,
          name: `${memberAny.firstName || ''} ${memberAny.lastName || ''}`.trim() || memberAny.name || member.user_id || 'Unknown',
          email: memberAny.email || '',
          role: 'team',
          department: departmentDisplay,
          avatar: memberAny.avatar,
          status: memberAny.availability || memberAny.status || 'offline',
          lastSeen: member.last_active_at ? new Date(member.last_active_at) : undefined,
          source: 'team',
        });
      });
    }

    // Add CRM contacts/clients (excluding current user just in case)
    if (crmContacts && Array.isArray(crmContacts)) {
      crmContacts.forEach(contact => {
        // Skip if somehow current user is in CRM contacts
        if (currentUserId && contact.id === currentUserId) {
          return;
        }

        contacts.push({
          id: contact.id,
          name: contact.name || 'Unknown',
          email: contact.email || '',
          role: 'client',
          company: contact.company,
          avatar: contact.avatar,
          status: 'offline', // CRM contacts don't have real-time status
          lastSeen: contact.last_contact ? new Date(contact.last_contact) : undefined,
          source: 'crm',
        });
      });
    }

    return contacts;
  }, [teamMembers, crmContacts, authUser?.id]);

  // Get only team contacts
  const getTeamContacts = useCallback((): Contact[] => {
    return getAllContacts().filter(c => c.role === 'team');
  }, [getAllContacts]);

  // Get only client contacts
  const getClientContacts = useCallback((): Contact[] => {
    return getAllContacts().filter(c => c.role === 'client');
  }, [getAllContacts]);

  // Get all contacts with permission status
  const getAccessibleContacts = useCallback((): ContactWithPermission[] => {
    if (!currentUser) return [];

    const allContacts = getAllContacts();

    return allContacts.map(contact => {
      // Team members are always accessible
      if (contact.role === 'team') {
        return {
          ...contact,
          canChat: true,
          permissionSource: 'team_member' as const,
          isPending: false,
        };
      }

      // For clients, check permission
      const hasPermission = canChat(currentUser.id, contact.id, currentUserRole);
      const isPending = pendingClients.some(p => p.id === contact.id);

      return {
        ...contact,
        canChat: hasPermission,
        permissionSource: hasPermission ? 'individual_permission' : 'default_deny',
        isPending,
      };
    });
  }, [currentUser, getAllContacts, canChat, currentUserRole, pendingClients]);

  // Check if current user can start conversation with a contact
  const canStartConversationWith = useCallback((contactId: string): boolean => {
    if (!currentUser) return false;

    const contact = getAllContacts().find(c => c.id === contactId);
    if (!contact) return false;

    // Team members can always chat with each other
    if (contact.role === 'team') return true;

    // For clients, check permission
    return canChat(currentUser.id, contactId, currentUserRole);
  }, [currentUser, getAllContacts, canChat, currentUserRole]);

  // Search contacts
  const searchContacts = useCallback((query: string): Contact[] => {
    const lowerQuery = query.toLowerCase();
    return getAllContacts().filter(c =>
      c.name.toLowerCase().includes(lowerQuery) ||
      c.email.toLowerCase().includes(lowerQuery) ||
      c.company?.toLowerCase().includes(lowerQuery) ||
      c.department?.toLowerCase().includes(lowerQuery)
    );
  }, [getAllContacts]);

  // Generate entity conversation ID
  const getEntityConversationId = (entityType: EntityType, entityId: string): string => {
    return `${entityType}_${entityId}`;
  };

  // Get conversation for an entity
  const getConversationForEntity = useCallback((entityType: EntityType, entityId: string): Conversation | null => {
    const targetName = getEntityConversationId(entityType, entityId);
    return conversations.find(c =>
      c.id === targetName ||
      c.name.includes(`[${entityType}:${entityId}]`)
    ) || null;
  }, [conversations]);

  // Send quick message
  const sendQuickMessage = useCallback(async (options: QuickMessageOptions): Promise<void> => {
    if (!currentUser) throw new Error('User not authenticated');

    const { recipientId, recipientName, content, type = 'text', fileUrl, fileName, fileSize, entityRef } = options;

    // Check if recipient is a client and verify permission
    const recipient = getAllContacts().find(c => c.id === recipientId);
    if (recipient && recipient.role === 'client') {
      // Check permission for client communication
      if (!canChat(currentUser.id, recipientId, currentUserRole)) {
        throw new Error('You do not have permission to chat with this client. Contact your admin.');
      }
    }

    // Find or create conversation
    let conversation = conversations.find(c =>
      c.type === 'direct' &&
      c.participants.some(p => p.id === recipientId)
    );

    if (!conversation) {
      // Create new conversation
      const conversationId = await createConversation({
        type: 'direct',
        name: recipientName,
        participants: [
          { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: 'team' },
          { id: recipientId, name: recipientName, email: options.recipientEmail || '', role: recipient?.role || 'team' },
        ],
        lastMessage: '',
        timestamp: new Date(),
        unreadCount: 0,
        isEncrypted: true,
        status: 'offline',
      });

      conversation = { id: conversationId } as Conversation;
    }

    // Send message
    await sendMessage({
      conversationId: conversation.id,
      senderId: currentUser.id,
      senderName: currentUser.name,
      content: entityRef ? `[${entityRef.type}:${entityRef.id}] ${content}` : content,
      type,
      fileUrl,
      fileName,
      fileSize,
    });

    // Log activity
    addActivity({
      type: 'message',
      icon: 'MessageCircle',
      message: `Sent message to ${recipientName}`,
      sectionId: 'communication',
    });
  }, [currentUser, conversations, createConversation, sendMessage, addActivity, getAllContacts, canChat, currentUserRole]);

  // Create conversation for entity
  const createConversationFor = useCallback(async (options: CreateConversationOptions): Promise<string> => {
    if (!currentUser) throw new Error('User not authenticated');

    const { entity, participants, initialMessage } = options;
    const conversationName = `${entity.name} [${entity.type}:${entity.id}]`;

    // Check if conversation already exists
    const existing = getConversationForEntity(entity.type, entity.id);
    if (existing) return existing.id;

    // Create new group conversation
    const conversationId = await createConversation({
      type: 'group',
      name: conversationName,
      participants: [
        { id: currentUser.id, name: currentUser.name, email: currentUser.email, role: 'team' },
        ...participants.map(p => ({
          id: p.id,
          name: p.name,
          email: p.email,
          role: p.role || 'team',
        })),
      ],
      lastMessage: initialMessage || '',
      timestamp: new Date(),
      unreadCount: 0,
      isEncrypted: true,
      status: 'offline',
    });

    // Send initial message if provided
    if (initialMessage) {
      await sendMessage({
        conversationId,
        senderId: currentUser.id,
        senderName: currentUser.name,
        content: initialMessage,
        type: 'text',
      });
    }

    // Log activity
    addActivity({
      type: 'message',
      icon: 'MessageCircle',
      message: `Created discussion for ${entity.type}: ${entity.name}`,
      sectionId: 'communication',
    });

    return conversationId;
  }, [currentUser, createConversation, sendMessage, getConversationForEntity, addActivity]);

  // Share file to conversation
  const shareFileToConversation = useCallback(async (options: ShareFileOptions): Promise<void> => {
    if (!currentUser) throw new Error('User not authenticated');

    const { conversationId, fileName, fileUrl, fileSize, message } = options;

    await sendMessage({
      conversationId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      content: message || `Shared file: ${fileName}`,
      type: 'file',
      fileUrl,
      fileName,
      fileSize,
    });

    addActivity({
      type: 'message',
      icon: 'MessageCircle',
      message: `Shared file "${fileName}" to conversation`,
      sectionId: 'communication',
    });
  }, [currentUser, sendMessage, addActivity]);

  // Get files from file manager
  const getFilesFromManager = useCallback(() => {
    return files || [];
  }, [files]);

  // Schedule check-in
  const scheduleCheckIn = useCallback(async (options: ScheduleCheckInOptions): Promise<string> => {
    const { name, type, questions, targetAudience, frequency = 'once', entityRef } = options;

    const checkInName = entityRef ? `${name} [${entityRef.type}:${entityRef.id}]` : name;

    const checkInId = await createCheckIn({
      name: checkInName,
      type,
      questions: questions.map((q, i) => ({
        id: `q_${i}`,
        type: q.type,
        question: q.question,
        options: q.options,
        required: q.required ?? true,
      })),
      frequency,
      targetAudience,
      isActive: true,
    });

    addActivity({
      type: 'new',
      icon: 'CheckSquare',
      message: `Scheduled check-in: ${name}`,
      sectionId: 'communication',
    });

    return checkInId;
  }, [createCheckIn, addActivity]);

  // Schedule meeting
  const scheduleMeeting = useCallback(async (options: ScheduleMeetingOptions): Promise<string> => {
    if (!currentUser) throw new Error('User not authenticated');

    const { title, description, type, startTime, endTime, participants, entityRef, agenda } = options;

    const meetingTitle = entityRef ? `${title} [${entityRef.type}:${entityRef.id}]` : title;

    const meetingId = await createMeeting({
      title: meetingTitle,
      description,
      type,
      startTime,
      endTime,
      participants: participants.map(p => ({
        id: p.id,
        name: p.name,
        email: p.email,
        role: 'team',
      })),
      agenda: agenda?.map((item, i) => ({ id: `agenda_${i}`, item })),
      status: 'scheduled',
      createdBy: currentUser.id,
    });

    addActivity({
      type: 'new',
      icon: 'Users',
      message: `Scheduled meeting: ${title}`,
      sectionId: 'communication',
    });

    return meetingId;
  }, [currentUser, createMeeting, addActivity]);

  // Get recent conversations
  const getRecentConversations = useCallback((limit = 10): Conversation[] => {
    return [...conversations]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, limit);
  }, [conversations]);

  // Get conversations by type
  const getConversationsByType = useCallback((type: 'direct' | 'group' | 'client'): Conversation[] => {
    return conversations.filter(c => c.type === type);
  }, [conversations]);

  // Log activity
  const logActivity = useCallback((action: string, details: string, entityRef?: EntityReference) => {
    addActivity({
      type: 'message',
      icon: 'MessageCircle',
      message: entityRef ? `[${entityRef.type}] ${action}: ${details}` : `${action}: ${details}`,
      sectionId: 'communication',
    });
  }, [addActivity]);

  // Navigation helper - navigate to conversation
  const navigateToConversation = useCallback((conversationId: string) => {
    setActiveConversation(conversationId);
    // Note: Actual navigation to Communication Hub section would be handled by the calling component
    // via useAppStore().setActiveSection('communication')
  }, [setActiveConversation]);

  // Navigation helper - navigate to new message
  const navigateToNewMessage = useCallback((recipientId: string) => {
    // Find existing conversation or signal to create new
    const existing = conversations.find(c =>
      c.type === 'direct' &&
      c.participants.some(p => p.id === recipientId)
    );

    if (existing) {
      setActiveConversation(existing.id);
    }
    // Note: If no existing conversation, the calling component should trigger conversation creation
  }, [conversations, setActiveConversation]);

  return {
    // Quick actions
    sendQuickMessage,
    createConversationFor,
    getConversationForEntity,

    // File sharing
    shareFileToConversation,
    getFilesFromManager,

    // Scheduling
    scheduleCheckIn,
    scheduleMeeting,

    // Contacts
    getAllContacts,
    getTeamContacts,
    getClientContacts,
    searchContacts,

    // Permission-aware contacts
    getAccessibleContacts,
    canStartConversationWith,

    // Conversations
    getRecentConversations,
    getConversationsByType,

    // Current user
    currentUser,
    currentUserRole,
    isAdmin,

    // Permission helpers
    pendingClientsCount: pendingClients.length,

    // Activity logging
    logActivity,

    // Navigation helpers
    navigateToConversation,
    navigateToNewMessage,
  };
};

export default useCommunicationBridge;
