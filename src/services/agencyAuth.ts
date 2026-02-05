/**
 * Agency Auth Service Stub
 *
 * NOTE: Agency authentication is handled through customAuthService.
 * This stub exists to prevent breaking the agencyStore which has agency
 * management features that don't rely on this auth.
 *
 * TODO: Remove this stub and refactor agencyStore to use customAuthService
 */

import { Agency, AgencyUser } from '../types/agency';
import { getAuthToken } from '../utils/authStorage';

interface AuthResult {
  success: boolean;
  error?: string;
  user?: AgencyUser;
  agency?: Agency;
  token?: string;
}

export const AgencyAuthService = {
  async signUpAgency(_data: any): Promise<AuthResult> {
    console.warn('AgencyAuthService.signUpAgency is deprecated - use customAuthService');
    return { success: false, error: 'Agency signup not available - use main signup' };
  },

  async signIn(_data: any): Promise<AuthResult> {
    console.warn('AgencyAuthService.signIn is deprecated - use customAuthService');
    return { success: false, error: 'Agency signin not available - use main login' };
  },

  async acceptInvitation(_token: string, _userData: any): Promise<AuthResult> {
    console.warn('AgencyAuthService.acceptInvitation is deprecated');
    return { success: false, error: 'Not implemented' };
  },

  async signOut(): Promise<void> {
    console.warn('AgencyAuthService.signOut is deprecated - use customAuthService');
  },

  async inviteUser(_data: any): Promise<{ success: boolean; invitation?: any; error?: string }> {
    console.warn('AgencyAuthService.inviteUser is deprecated');
    return { success: false, error: 'Not implemented' };
  },

  async updateUserRole(_userId: string, _newRole: string): Promise<{ success: boolean; error?: string }> {
    console.warn('AgencyAuthService.updateUserRole is deprecated');
    return { success: false, error: 'Not implemented' };
  },

  async assignClientsToUser(_userId: string, _clientIds: string[]): Promise<{ success: boolean; error?: string }> {
    console.warn('AgencyAuthService.assignClientsToUser is deprecated');
    return { success: false, error: 'Not implemented' };
  },

  async getAgencyUsers(): Promise<{ success: boolean; users?: AgencyUser[]; error?: string }> {
    return { success: true, users: [] };
  },

  async getAgencyClients(): Promise<{ success: boolean; clients?: any[]; error?: string }> {
    return { success: true, clients: [] };
  },

  async createClient(_clientData: any): Promise<{ success: boolean; client?: any; error?: string }> {
    console.warn('AgencyAuthService.createClient is deprecated');
    return { success: false, error: 'Not implemented' };
  },

  async initialize(): Promise<{ user: AgencyUser | null; agency: Agency | null }> {
    return { user: null, agency: null };
  },

  getCurrentAuth(): { token: string | null } {
    return { token: getAuthToken() };
  }
};
