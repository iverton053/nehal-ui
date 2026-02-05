/**
 * useCheckInsIntegration Hook
 *
 * Complete integration layer for the AutomatedCheckIns component
 */

import { useEffect, useState, useRef } from 'react';
import { useCommunicationStore, type CheckIn, type CheckInResponse } from '../stores/communicationStore';
import { useRealTimeCheckIns } from './useRealTimeMessages';
import { useCustomAuthStore } from '../stores/customAuthStore';

export interface UseCheckInsIntegrationReturn {
  // Check-ins
  checkIns: CheckIn[];
  checkInResponses: CheckInResponse[];
  createCheckIn: (data: Omit<CheckIn, 'id' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateCheckIn: (id: string, updates: Partial<CheckIn>) => Promise<void>;
  deleteCheckIn: (id: string) => Promise<void>;
  submitCheckInResponse: (checkInId: string, responses: any[]) => Promise<void>;
  fetchCheckInResponses: (checkInId: string) => Promise<void>;

  // Current User
  currentUser: { id: string; name: string } | null;

  // State
  isLoading: boolean;
  error: string | undefined;
  clearError: () => void;
}

export const useCheckInsIntegration = (): UseCheckInsIntegrationReturn => {
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null);

  // Get store state and actions
  const {
    checkIns,
    checkInResponses,
    isLoading,
    error,
    fetchCheckIns,
    createCheckIn: storeCreateCheckIn,
    updateCheckIn: storeUpdateCheckIn,
    deleteCheckIn: storeDeleteCheckIn,
    submitCheckInResponse: storeSubmitCheckInResponse,
    fetchCheckInResponses: storeFetchCheckInResponses,
    clearError,
  } = useCommunicationStore();

  // Real-time sync
  useRealTimeCheckIns();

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
  const hasFetchedCheckIns = useRef(false);

  // Fetch check-ins on mount - only once
  // IMPORTANT: Do NOT include fetchCheckIns in deps - it's not a stable reference
  useEffect(() => {
    if (hasFetchedCheckIns.current) return;
    hasFetchedCheckIns.current = true;
    fetchCheckIns();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wrapper functions
  const createCheckIn = async (data: Omit<CheckIn, 'id' | 'createdAt' | 'updatedAt'>) => {
    return storeCreateCheckIn(data);
  };

  const updateCheckIn = async (id: string, updates: Partial<CheckIn>) => {
    return storeUpdateCheckIn(id, updates);
  };

  const deleteCheckIn = async (id: string) => {
    return storeDeleteCheckIn(id);
  };

  const submitCheckInResponse = async (checkInId: string, responses: any[]) => {
    if (!currentUser) throw new Error('User not authenticated');

    return storeSubmitCheckInResponse({
      checkInId,
      respondentId: currentUser.id,
      respondentName: currentUser.name,
      responses,
    });
  };

  const fetchCheckInResponses = async (checkInId: string) => {
    return storeFetchCheckInResponses(checkInId);
  };

  return {
    checkIns,
    checkInResponses,
    createCheckIn,
    updateCheckIn,
    deleteCheckIn,
    submitCheckInResponse,
    fetchCheckInResponses,
    currentUser,
    isLoading,
    error,
    clearError,
  };
};
