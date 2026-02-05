/**
 * CRM Integration Service
 *
 * Frontend service for managing external CRM connections (HubSpot, Zoho, Salesforce)
 * Handles OAuth flows, connection status, sync operations, and settings management
 */

import { API_BASE_URL, API_ENDPOINTS, getAuthHeaders } from '../config/api';

// ============ TYPES ============

export type CRMProvider = 'hubspot' | 'zoho' | 'salesforce';

export type ConnectionStatus = 'active' | 'inactive' | 'error' | 'expired';

export type SyncDirection = 'bidirectional' | 'crm_to_iverton' | 'iverton_to_crm';

export type ConflictResolution = 'crm_wins' | 'iverton_wins' | 'last_write_wins' | 'manual';

export interface SyncSettings {
  direction: SyncDirection;
  autoSync: boolean;
  syncIntervalMinutes: number;
  syncOnWebhook: boolean;
  conflictResolution: ConflictResolution;
}

export interface SyncStats {
  totalContacts: number;
  syncedContacts: number;
  lastSyncAt?: string;
  lastSyncResult?: 'success' | 'partial' | 'failed';
  syncErrors: number;
}

export interface FieldMapping {
  crmField: string;
  ivertonField: string;
  direction: SyncDirection;
  transform?: string;
  enabled: boolean;
}

export interface CRMConnection {
  id: string;
  provider: CRMProvider;
  status: ConnectionStatus;
  accountName?: string;
  accountEmail?: string;
  portalId?: string;
  region?: string;
  connectedAt?: string;
  lastRefreshedAt?: string;
  lastError?: string;
  lastErrorAt?: string;
  syncSettings?: SyncSettings;
  fieldMappings?: {
    standard: FieldMapping[];
    custom: FieldMapping[];
  };
  syncStats?: SyncStats;
}

export interface SyncHistoryEntry {
  id: string;
  syncId: string;
  entityType: 'contact' | 'deal';
  entityId: string;
  externalId?: string;
  direction: 'inbound' | 'outbound';
  operation: 'create' | 'update' | 'delete' | 'merge' | 'skip';
  success: boolean;
  error?: string;
  changes?: Record<string, { from: any; to: any }>;
  createdAt: string;
}

export interface SyncHistoryResponse {
  history: SyncHistoryEntry[];
  total: number;
  page: number;
  pages: number;
}

export interface SyncJobStatus {
  isRunning: boolean;
  lastRun?: string;
  nextRun?: string;
  intervalMinutes: number;
  stats?: {
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    avgDurationMs: number;
  };
}

// ============ PROVIDER METADATA ============

export const CRM_PROVIDERS: Record<CRMProvider, {
  name: string;
  icon: string;
  color: string;
  description: string;
  features: string[];
}> = {
  hubspot: {
    name: 'HubSpot',
    icon: '🟠',
    color: '#ff7a59',
    description: 'Connect to HubSpot CRM for contact sync and engagement tracking',
    features: ['Contact Sync', 'Deal Pipeline', 'Engagement History', 'Webhooks']
  },
  zoho: {
    name: 'Zoho CRM',
    icon: '🔴',
    color: '#e42527',
    description: 'Connect to Zoho CRM for contact and activity management',
    features: ['Contact Sync', 'Notes', 'Activities', 'Multi-region Support']
  },
  salesforce: {
    name: 'Salesforce (Coming Soon)',
    icon: '🔵',
    color: '#00a1e0',
    description: 'Enterprise CRM integration - Coming Soon',
    features: ['Contact Sync', 'Lead Management', 'Opportunity Tracking', 'Custom Objects']
  }
};

// Providers that are actively implemented
export const ACTIVE_PROVIDERS: CRMProvider[] = ['hubspot', 'zoho'];

// Providers coming soon (not yet implemented)
export const COMING_SOON_PROVIDERS: CRMProvider[] = ['salesforce'];

// ============ SERVICE CLASS ============

class CRMIntegrationService {
  private static instance: CRMIntegrationService;

  public static getInstance(): CRMIntegrationService {
    if (!CRMIntegrationService.instance) {
      CRMIntegrationService.instance = new CRMIntegrationService();
    }
    return CRMIntegrationService.instance;
  }

  /**
   * Get all CRM connections for the current user
   */
  async getConnections(): Promise<CRMConnection[]> {
    const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.connections}`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch CRM connections');
    }

    const data = await response.json();
    return data.data || [];
  }

  /**
   * Get a specific CRM connection
   */
  async getConnection(provider: CRMProvider): Promise<CRMConnection | null> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.connection(provider)}`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `Failed to fetch ${provider} connection`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get OAuth authorization URL for connecting a CRM
   */
  async getAuthUrl(provider: CRMProvider, redirectUri: string): Promise<string> {
    const params = new URLSearchParams({ redirectUri });

    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.auth(provider)}?${params}`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `Failed to get ${provider} auth URL`);
    }

    const data = await response.json();
    return data.data.authUrl;
  }

  /**
   * Complete OAuth callback and establish connection
   */
  async completeOAuthCallback(
    provider: CRMProvider,
    code: string,
    redirectUri: string,
    state?: string
  ): Promise<CRMConnection> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.callback(provider)}`,
      {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ code, redirectUri, state })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `Failed to complete ${provider} connection`);
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Disconnect a CRM integration
   */
  async disconnect(provider: CRMProvider): Promise<void> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.disconnect(provider)}`,
      {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `Failed to disconnect ${provider}`);
    }
  }

  /**
   * Update sync settings for a CRM connection
   */
  async updateSyncSettings(
    provider: CRMProvider,
    settings: Partial<SyncSettings>
  ): Promise<CRMConnection> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.settings(provider)}`,
      {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(settings)
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update sync settings');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Update field mappings for a CRM connection
   */
  async updateFieldMappings(
    provider: CRMProvider,
    mappings: { standard?: FieldMapping[]; custom?: FieldMapping[] }
  ): Promise<CRMConnection> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.fieldMappings(provider)}`,
      {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(mappings)
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update field mappings');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Trigger a manual sync
   */
  async triggerSync(options?: {
    provider?: CRMProvider;
    syncType?: 'full' | 'incremental';
    contactIds?: string[];
  }): Promise<{
    message: string;
    provider?: CRMProvider;
    syncType: string;
    contactCount?: number;
  }> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.triggerSync}`,
      {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(options || {})
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to trigger sync');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get sync job status
   */
  async getSyncStatus(): Promise<SyncJobStatus> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.syncStatus}`,
      {
        method: 'GET',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get sync status');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Get sync history for a provider
   */
  async getSyncHistory(
    provider: CRMProvider,
    options?: {
      page?: number;
      limit?: number;
      operation?: 'create' | 'update' | 'delete' | 'merge' | 'skip';
      success?: boolean;
      direction?: 'inbound' | 'outbound';
      contactId?: string;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<SyncHistoryResponse> {
    const params = new URLSearchParams();
    if (options) {
      Object.entries(options).forEach(([key, value]) => {
        if (value !== undefined) {
          params.append(key, String(value));
        }
      });
    }

    const url = `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.syncHistory(provider)}?${params}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include'
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get sync history');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Register webhooks for a CRM provider
   */
  async registerWebhooks(provider: CRMProvider): Promise<{ registered: number; webhooks: any[] }> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.webhookRegister(provider)}`,
      {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to register webhooks');
    }

    const data = await response.json();
    return data.data;
  }

  /**
   * Deregister webhooks for a CRM provider
   */
  async deregisterWebhooks(provider: CRMProvider): Promise<void> {
    const response = await fetch(
      `${API_BASE_URL}${API_ENDPOINTS.crmIntegrations.webhookDeregister(provider)}`,
      {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to deregister webhooks');
    }
  }

  /**
   * Open OAuth popup for connecting a CRM
   * Returns a promise that resolves when OAuth completes
   */
  async connectWithPopup(provider: CRMProvider): Promise<CRMConnection> {
    // Get the current origin for the redirect URI
    const redirectUri = `${window.location.origin}/oauth/callback/${provider}`;

    // Get the auth URL
    const authUrl = await this.getAuthUrl(provider, redirectUri);

    return new Promise((resolve, reject) => {
      // Open popup
      const popup = window.open(
        authUrl,
        `Connect ${provider}`,
        'width=600,height=700,menubar=no,toolbar=no'
      );

      if (!popup) {
        reject(new Error('Failed to open popup. Please enable popups for this site.'));
        return;
      }

      // Listen for OAuth callback message
      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;

        if (event.data?.type === 'oauth-callback' && event.data?.provider === provider) {
          window.removeEventListener('message', handleMessage);

          if (event.data.error) {
            reject(new Error(event.data.error));
            return;
          }

          try {
            const connection = await this.completeOAuthCallback(
              provider,
              event.data.code,
              redirectUri,
              event.data.state
            );
            resolve(connection);
          } catch (err) {
            reject(err);
          }
        }
      };

      window.addEventListener('message', handleMessage);

      // Check if popup was closed without completing OAuth
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', handleMessage);
          // Don't reject - user may have just closed the window
        }
      }, 500);
    });
  }
}

// Export singleton instance
export const crmIntegrationService = CRMIntegrationService.getInstance();
export default crmIntegrationService;
