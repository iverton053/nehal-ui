/**
 * useSecurityIntegration Hook
 *
 * Complete integration layer for the SecurityCompliance component
 * Uses MongoDB backend API instead of Supabase
 */

import { useEffect, useState } from 'react';
import {
  useCommunicationStore,
  type SecurityEvent,
  type ComplianceReport,
  type SecurityPolicy
} from '../stores/communicationStore';
import { useRealTimeSecurityEvents } from './useRealTimeMessages';
import { useCustomAuthStore } from '../stores/customAuthStore';

export interface UseSecurityIntegrationReturn {
  // Security Events
  securityEvents: SecurityEvent[];
  logSecurityEvent: (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => Promise<void>;
  fetchSecurityEvents: (filters?: { severity?: string; type?: string }) => Promise<void>;

  // Compliance
  complianceReports: ComplianceReport[];
  fetchComplianceReports: () => Promise<void>;
  triggerComplianceAudit: (type: ComplianceReport['type']) => Promise<void>;

  // Policies
  securityPolicies: SecurityPolicy[];
  fetchSecurityPolicies: () => Promise<void>;
  updateSecurityPolicy: (id: string, updates: Partial<SecurityPolicy>) => Promise<void>;

  // Current User
  currentUser: { id: string; name: string; email: string; role: string } | null;

  // State
  isLoading: boolean;
  error: string | undefined;
  clearError: () => void;
}

export const useSecurityIntegration = (): UseSecurityIntegrationReturn => {
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string; email: string; role: string } | null>(null);

  // Get store state and actions
  const {
    securityEvents,
    complianceReports,
    securityPolicies,
    isLoading,
    error,
    logSecurityEvent: storeLogSecurityEvent,
    fetchSecurityEvents: storeFetchSecurityEvents,
    fetchComplianceReports: storeFetchComplianceReports,
    triggerComplianceAudit: storeTriggerComplianceAudit,
    fetchSecurityPolicies: storeFetchSecurityPolicies,
    updateSecurityPolicy: storeUpdateSecurityPolicy,
    clearError,
  } = useCommunicationStore();

  // Real-time security alerts
  useRealTimeSecurityEvents();

  // Get current user from MongoDB auth store
  const authUser = useCustomAuthStore(state => state.user);

  useEffect(() => {
    if (authUser) {
      setCurrentUser({
        id: authUser.id,
        name: authUser.full_name || authUser.username || authUser.email?.split('@')[0] || 'Unknown User',
        email: authUser.email || '',
        role: authUser.role || 'Admin',
      });
    }
  }, [authUser]);

  // Fetch data on mount
  useEffect(() => {
    storeFetchSecurityEvents();
    storeFetchComplianceReports();
    storeFetchSecurityPolicies();
  }, [storeFetchSecurityEvents, storeFetchComplianceReports, storeFetchSecurityPolicies]);

  // Wrapper functions
  const logSecurityEvent = async (event: Omit<SecurityEvent, 'id' | 'timestamp'>) => {
    return storeLogSecurityEvent(event);
  };

  const fetchSecurityEvents = async (filters?: { severity?: string; type?: string }) => {
    return storeFetchSecurityEvents(filters);
  };

  const fetchComplianceReports = async () => {
    return storeFetchComplianceReports();
  };

  const triggerComplianceAudit = async (type: ComplianceReport['type']) => {
    return storeTriggerComplianceAudit(type);
  };

  const fetchSecurityPolicies = async () => {
    return storeFetchSecurityPolicies();
  };

  const updateSecurityPolicy = async (id: string, updates: Partial<SecurityPolicy>) => {
    return storeUpdateSecurityPolicy(id, updates);
  };

  return {
    securityEvents,
    logSecurityEvent,
    fetchSecurityEvents,
    complianceReports,
    fetchComplianceReports,
    triggerComplianceAudit,
    securityPolicies,
    fetchSecurityPolicies,
    updateSecurityPolicy,
    currentUser,
    isLoading,
    error,
    clearError,
  };
};
