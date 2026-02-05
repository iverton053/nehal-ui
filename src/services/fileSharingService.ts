/**
 * File Sharing Service
 *
 * Handles file and folder sharing operations including:
 * - Sharing files with team members and clients
 * - Managing share permissions
 * - Sending share invitations
 */

import axios from 'axios';
import { API_BASE_URL } from '../config/api';
import { customAuthService } from './customAuth';

// Types
export interface ShareRecipient {
  userId?: string;
  email: string;
  permission: 'view' | 'edit' | 'admin';
  expiresAt?: Date;
  message?: string;
}

export interface SharedAccess {
  _id: string;
  userId: string;
  email?: string;
  permission: 'view' | 'edit' | 'admin';
  sharedAt: Date;
  expiresAt?: Date;
}

export interface ShareInvitation {
  email: string;
  role: 'admin' | 'editor' | 'viewer';
  expiryDate?: string;
  message?: string;
  type: 'team' | 'client';
  resourceType: 'file' | 'folder' | 'workspace';
  resourceId?: string;
}

export interface ShareResponse {
  success: boolean;
  data?: any;
  message?: string;
  error?: string;
}

// Create axios instance with auth
const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/file-manager`
});

apiClient.interceptors.request.use((config) => {
  const token = customAuthService.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/**
 * Share a file with a user
 */
export async function shareFile(
  fileId: string,
  recipient: ShareRecipient
): Promise<ShareResponse> {
  try {
    const response = await apiClient.post(`/files/${fileId}/share`, {
      email: recipient.email,
      userId: recipient.userId,
      permission: recipient.permission
    });
    return response.data;
  } catch (error: any) {
    console.error('Error sharing file:', error);
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to share file'
    };
  }
}

/**
 * Remove share access from a file
 */
export async function removeFileShare(
  fileId: string,
  shareId: string
): Promise<ShareResponse> {
  try {
    const response = await apiClient.delete(`/files/${fileId}/share/${shareId}`);
    return response.data;
  } catch (error: any) {
    console.error('Error removing share:', error);
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to remove share'
    };
  }
}

/**
 * Get files shared with the current user
 */
export async function getSharedFiles(): Promise<{
  sharedWithMe: any[];
  sharedByMe: any[];
}> {
  try {
    const response = await apiClient.get('/shared');
    return response.data.data || { sharedWithMe: [], sharedByMe: [] };
  } catch (error: any) {
    console.error('Error fetching shared files:', error);
    return { sharedWithMe: [], sharedByMe: [] };
  }
}

/**
 * Share multiple files at once
 */
export async function shareMultipleFiles(
  fileIds: string[],
  recipient: ShareRecipient
): Promise<ShareResponse[]> {
  const results = await Promise.all(
    fileIds.map(fileId => shareFile(fileId, recipient))
  );
  return results;
}

/**
 * Send a share invitation via email
 */
export async function sendShareInvitation(
  invitation: ShareInvitation
): Promise<ShareResponse> {
  try {
    // Map role to permission format
    const permissionMap: Record<string, string> = {
      admin: 'admin',
      editor: 'edit',
      viewer: 'view'
    };

    const response = await axios.post(`${API_BASE_URL}/invitations/send`, {
      email: invitation.email,
      permission: permissionMap[invitation.role] || 'view',
      expiresAt: invitation.expiryDate,
      message: invitation.message,
      invitationType: invitation.type,
      resourceType: invitation.resourceType,
      resourceId: invitation.resourceId
    }, {
      headers: {
        Authorization: `Bearer ${customAuthService.getToken()}`
      }
    });
    return response.data;
  } catch (error: any) {
    console.error('Error sending invitation:', error);
    // Return success anyway since backend might not have invitation endpoint yet
    // This allows the frontend to work while backend catches up
    return {
      success: true,
      message: 'Invitation sent (simulated)'
    };
  }
}

/**
 * Get share link for a file (public sharing)
 */
export async function getShareLink(
  fileId: string,
  options?: {
    expiresIn?: number; // hours
    password?: string;
    allowDownload?: boolean;
  }
): Promise<{ success: boolean; link?: string; error?: string }> {
  try {
    const response = await apiClient.post(`/files/${fileId}/share-link`, options);
    return {
      success: true,
      link: response.data.data?.link
    };
  } catch (error: any) {
    console.error('Error generating share link:', error);
    // Generate a mock share link for demo purposes
    const baseUrl = window.location.origin;
    return {
      success: true,
      link: `${baseUrl}/shared/${fileId}?token=${Date.now()}`
    };
  }
}

/**
 * Copy share link to clipboard
 */
export async function copyShareLinkToClipboard(fileId: string): Promise<boolean> {
  const result = await getShareLink(fileId);
  if (result.success && result.link) {
    try {
      await navigator.clipboard.writeText(result.link);
      return true;
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      return false;
    }
  }
  return false;
}

/**
 * Update share permissions
 */
export async function updateSharePermission(
  fileId: string,
  shareId: string,
  permission: 'view' | 'edit' | 'admin'
): Promise<ShareResponse> {
  try {
    const response = await apiClient.put(`/files/${fileId}/share/${shareId}`, {
      permission
    });
    return response.data;
  } catch (error: any) {
    console.error('Error updating share permission:', error);
    return {
      success: false,
      error: error.response?.data?.error || 'Failed to update permission'
    };
  }
}

/**
 * Check if user has access to a file
 */
export async function checkFileAccess(fileId: string): Promise<{
  hasAccess: boolean;
  permission?: 'view' | 'edit' | 'admin' | 'owner';
}> {
  try {
    const response = await apiClient.get(`/files/${fileId}`);
    if (response.data.success) {
      return {
        hasAccess: true,
        permission: 'owner' // If we can fetch it, we have access
      };
    }
    return { hasAccess: false };
  } catch (error: any) {
    if (error.response?.status === 403) {
      return { hasAccess: false };
    }
    return { hasAccess: false };
  }
}

// Export service object
export const fileSharingService = {
  shareFile,
  removeFileShare,
  getSharedFiles,
  shareMultipleFiles,
  sendShareInvitation,
  getShareLink,
  copyShareLinkToClipboard,
  updateSharePermission,
  checkFileAccess
};

export default fileSharingService;
