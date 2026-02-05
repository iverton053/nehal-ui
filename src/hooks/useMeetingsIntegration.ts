/**
 * useMeetingsIntegration Hook
 *
 * Complete integration layer for the MeetingScheduler component
 */

import { useEffect, useState, useRef } from 'react';
import { useCommunicationStore, type Meeting } from '../stores/communicationStore';
import { useRealTimeMeetings } from './useRealTimeMessages';
import { useCustomAuthStore } from '../stores/customAuthStore';

export interface UseMeetingsIntegrationReturn {
  // Meetings
  meetings: Meeting[];
  meetingTemplates: any[];
  createMeeting: (data: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateMeeting: (id: string, updates: Partial<Meeting>) => Promise<void>;
  deleteMeeting: (id: string) => Promise<void>;
  addMeetingNote: (meetingId: string, note: string, author: string) => Promise<void>;
  updateMeetingStatus: (meetingId: string, status: Meeting['status']) => Promise<void>;

  // Current User
  currentUser: { id: string; name: string } | null;

  // State
  isLoading: boolean;
  error: string | undefined;
  clearError: () => void;
}

export const useMeetingsIntegration = (): UseMeetingsIntegrationReturn => {
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);

  // Get store state and actions
  const {
    meetings,
    meetingTemplates,
    isLoading,
    error,
    fetchMeetings,
    createMeeting: storeCreateMeeting,
    updateMeeting: storeUpdateMeeting,
    deleteMeeting: storeDeleteMeeting,
    addMeetingNote,
    updateMeetingStatus: storeUpdateMeetingStatus,
    clearError,
  } = useCommunicationStore();

  // Real-time sync
  useRealTimeMeetings();

  // Get current user from MongoDB auth store
  const authUser = useCustomAuthStore(state => state.user);

  useEffect(() => {
    if (authUser) {
      setCurrentUser({
        id: authUser.id,
        name: authUser.full_name || authUser.username || 'Unknown User',
      });
    }
  }, [authUser]);

  // Track if initial fetch has been done to prevent infinite loops
  const hasFetchedMeetings = useRef(false);

  // Fetch meetings on mount - only once
  // IMPORTANT: Do NOT include fetchMeetings in deps - it's not a stable reference
  useEffect(() => {
    if (hasFetchedMeetings.current) return;
    hasFetchedMeetings.current = true;
    fetchMeetings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wrapper functions
  const createMeeting = async (data: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (!currentUser) throw new Error('User not authenticated');

    return storeCreateMeeting({
      ...data,
      createdBy: currentUser.id,
    });
  };

  const updateMeeting = async (id: string, updates: Partial<Meeting>) => {
    return storeUpdateMeeting(id, updates);
  };

  const deleteMeeting = async (id: string) => {
    return storeDeleteMeeting(id);
  };

  const updateMeetingStatus = async (meetingId: string, status: Meeting['status']) => {
    return storeUpdateMeetingStatus(meetingId, status);
  };

  return {
    meetings,
    meetingTemplates,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    addMeetingNote,
    updateMeetingStatus,
    currentUser,
    isLoading,
    error,
    clearError,
  };
};
