/**
 * ==================================================================================
 * MIGRATED TO MONGODB - 2026-01-23
 * ==================================================================================
 *
 * This hook now uses the backend API (MongoDB) instead of Supabase.
 * Backend routes: /api/portal-webhooks/:portalId
 *
 * ==================================================================================
 */

import { useState, useCallback, useEffect } from 'react';
import api from '../services/api';

interface WebhookEndpoint {
  id: string;
  _id?: string;
  name: string;
  url: string;
  events: string[];
  secret: string;
  enabled: boolean;
  headers?: Record<string, string>;
  created_at?: string;
  createdAt?: string;
  last_triggered_at?: string;
  lastTriggeredAt?: string;
  success_count: number;
  failure_count: number;
  retry_count: number;
}

interface WebhookPayload {
  event: string;
  data: Record<string, any>;
  portal_id: string;
  timestamp: string;
}

interface UseWebhooksOptions {
  portalId: string;
  enabled?: boolean;
}

export const useWebhooks = ({ portalId, enabled = true }: UseWebhooksOptions) => {
  const [webhooks, setWebhooks] = useState<WebhookEndpoint[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Normalize webhook data from backend
  const normalizeWebhook = (webhook: any): WebhookEndpoint => ({
    id: webhook._id || webhook.id,
    name: webhook.name,
    url: webhook.url,
    events: webhook.events || [],
    secret: webhook.secret,
    enabled: webhook.enabled ?? true,
    headers: webhook.headers || {},
    created_at: webhook.createdAt || webhook.created_at,
    last_triggered_at: webhook.lastTriggeredAt || webhook.last_triggered_at,
    success_count: webhook.success_count || webhook.successCount || 0,
    failure_count: webhook.failure_count || webhook.failureCount || 0,
    retry_count: webhook.retry_count || webhook.retryCount || 0,
  });

  // Load webhooks from backend API
  const loadWebhooks = useCallback(async () => {
    if (!enabled || !portalId) return;

    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/portal-webhooks/${portalId}`);

      if (response.data.success) {
        const normalizedWebhooks = (response.data.webhooks || []).map(normalizeWebhook);
        setWebhooks(normalizedWebhooks);
      } else {
        throw new Error(response.data.error || 'Failed to load webhooks');
      }
    } catch (err) {
      console.error('Error loading webhooks:', err);
      setError(err instanceof Error ? err.message : 'Failed to load webhooks');
    } finally {
      setLoading(false);
    }
  }, [portalId, enabled]);

  // Save webhook
  const saveWebhook = useCallback(async (webhookData: Omit<WebhookEndpoint, 'id' | 'created_at' | 'success_count' | 'failure_count' | 'retry_count'>) => {
    try {
      setError(null);

      const response = await api.post(`/portal-webhooks/${portalId}`, webhookData);

      if (response.data.success) {
        const newWebhook = normalizeWebhook(response.data.webhook);
        setWebhooks(prev => [newWebhook, ...prev]);
        return newWebhook;
      } else {
        throw new Error(response.data.error || 'Failed to save webhook');
      }
    } catch (err) {
      console.error('Error saving webhook:', err);
      setError(err instanceof Error ? err.message : 'Failed to save webhook');
      throw err;
    }
  }, [portalId]);

  // Update webhook
  const updateWebhook = useCallback(async (id: string, updates: Partial<WebhookEndpoint>) => {
    try {
      setError(null);

      const response = await api.put(`/portal-webhooks/${portalId}/${id}`, updates);

      if (response.data.success) {
        const updatedWebhook = normalizeWebhook(response.data.webhook);
        setWebhooks(prev => prev.map(webhook => webhook.id === id ? updatedWebhook : webhook));
        return updatedWebhook;
      } else {
        throw new Error(response.data.error || 'Failed to update webhook');
      }
    } catch (err) {
      console.error('Error updating webhook:', err);
      setError(err instanceof Error ? err.message : 'Failed to update webhook');
      throw err;
    }
  }, [portalId]);

  // Delete webhook
  const deleteWebhook = useCallback(async (id: string) => {
    try {
      setError(null);

      const response = await api.delete(`/portal-webhooks/${portalId}/${id}`);

      if (response.data.success) {
        setWebhooks(prev => prev.filter(webhook => webhook.id !== id));
      } else {
        throw new Error(response.data.error || 'Failed to delete webhook');
      }
    } catch (err) {
      console.error('Error deleting webhook:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete webhook');
      throw err;
    }
  }, [portalId]);

  // Toggle webhook enabled status
  const toggleWebhook = useCallback(async (id: string) => {
    const webhook = webhooks.find(w => w.id === id);
    if (!webhook) return;

    return updateWebhook(id, { enabled: !webhook.enabled });
  }, [webhooks, updateWebhook]);

  // Generate webhook signature
  const generateSignature = useCallback((payload: string, secret: string): string => {
    // In a real implementation, use crypto to generate HMAC-SHA256 signature
    // For now, return a mock signature (actual signing should be done server-side)
    return `sha256=${btoa(payload + secret).slice(0, 32)}`;
  }, []);

  // Send webhook via backend
  const sendWebhook = useCallback(async (webhookId: string, payload: WebhookPayload) => {
    const webhook = webhooks.find(w => w.id === webhookId);
    if (!webhook || !webhook.enabled) return { success: false, error: 'Webhook not found or disabled' };

    try {
      // Trigger webhook via backend API
      const response = await api.post(`/portal-webhooks/${portalId}/${webhookId}/trigger`, payload);

      if (response.data.success) {
        // Update local state with new counts
        setWebhooks(prev => prev.map(w =>
          w.id === webhookId
            ? { ...w, success_count: w.success_count + 1, last_triggered_at: new Date().toISOString() }
            : w
        ));
        return { success: true, response: response.data };
      } else {
        throw new Error(response.data.error || 'Webhook delivery failed');
      }
    } catch (err) {
      console.error(`Webhook ${webhookId} failed:`, err);

      // Update failure count locally
      setWebhooks(prev => prev.map(w =>
        w.id === webhookId
          ? { ...w, failure_count: w.failure_count + 1, last_triggered_at: new Date().toISOString() }
          : w
      ));

      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }, [webhooks, portalId]);

  // Trigger webhook for specific event
  const triggerWebhooks = useCallback(async (event: string, data: Record<string, any>) => {
    if (!enabled) return;

    const activeWebhooks = webhooks.filter(webhook =>
      webhook.enabled && webhook.events.includes(event)
    );

    const payload: WebhookPayload = {
      event,
      data,
      portal_id: portalId,
      timestamp: new Date().toISOString()
    };

    const results = await Promise.allSettled(
      activeWebhooks.map(webhook => sendWebhook(webhook.id, payload))
    );

    const successCount = results.filter(result =>
      result.status === 'fulfilled' && (result.value as any).success
    ).length;

    const failureCount = results.length - successCount;

    return {
      triggered: results.length,
      successful: successCount,
      failed: failureCount
    };
  }, [webhooks, enabled, portalId, sendWebhook]);

  // Test webhook
  const testWebhook = useCallback(async (webhookId: string) => {
    const payload: WebhookPayload = {
      event: 'webhook.test',
      data: {
        message: 'This is a test webhook from Client Portal',
        test: true
      },
      portal_id: portalId,
      timestamp: new Date().toISOString()
    };

    return sendWebhook(webhookId, payload);
  }, [portalId, sendWebhook]);

  // Load webhooks on mount
  useEffect(() => {
    loadWebhooks();
  }, [loadWebhooks]);

  // Webhook delivery retry logic
  const retryFailedWebhook = useCallback(async (webhookId: string, payload: WebhookPayload, maxRetries = 3) => {
    let retries = 0;
    let lastError: string | null = null;

    while (retries < maxRetries) {
      const result = await sendWebhook(webhookId, payload);

      if (result.success) {
        return result;
      }

      lastError = result.error || null;
      retries++;

      // Exponential backoff: 1s, 2s, 4s
      if (retries < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retries) * 1000));
      }
    }

    // Update retry count
    const webhook = webhooks.find(w => w.id === webhookId);
    if (webhook) {
      setWebhooks(prev => prev.map(w =>
        w.id === webhookId
          ? { ...w, retry_count: w.retry_count + retries }
          : w
      ));
    }

    return { success: false, error: lastError };
  }, [sendWebhook, webhooks]);

  return {
    webhooks,
    loading,
    error,
    loadWebhooks,
    saveWebhook,
    updateWebhook,
    deleteWebhook,
    toggleWebhook,
    testWebhook,
    triggerWebhooks,
    retryFailedWebhook
  };
};

// Webhook event constants
export const WEBHOOK_EVENTS = {
  // User events
  USER_CREATED: 'user.created',
  USER_UPDATED: 'user.updated',
  USER_DELETED: 'user.deleted',

  // Portal events
  PORTAL_UPDATED: 'portal.updated',

  // Widget events
  WIDGET_VIEWED: 'widget.viewed',
  WIDGET_INTERACTED: 'widget.interacted',

  // File events
  FILE_UPLOADED: 'file.uploaded',
  FILE_DOWNLOADED: 'file.downloaded',

  // Session events
  SESSION_STARTED: 'session.started',
  SESSION_ENDED: 'session.ended',

  // Analytics events
  ANALYTICS_MILESTONE: 'analytics.milestone',

  // Notification events
  NOTIFICATION_SENT: 'notification.sent',

  // Test event
  WEBHOOK_TEST: 'webhook.test'
} as const;

// Helper functions for common webhook patterns
export const webhookUtils = {
  // Create standardized payload
  createPayload: (event: string, data: Record<string, any>, portalId: string): WebhookPayload => ({
    event,
    data,
    portal_id: portalId,
    timestamp: new Date().toISOString()
  }),

  // Validate webhook URL
  validateUrl: (url: string): boolean => {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.protocol === 'https:' && parsedUrl.hostname !== 'localhost';
    } catch {
      return false;
    }
  },

  // Generate secure webhook secret
  generateSecret: (): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let secret = 'whsec_';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  },

  // Format webhook for display
  formatWebhook: (webhook: WebhookEndpoint) => ({
    ...webhook,
    maskedUrl: webhook.url.replace(/\/\/.*@/, '//***@'), // Mask credentials in URL
    successRate: webhook.success_count + webhook.failure_count > 0
      ? Math.round((webhook.success_count / (webhook.success_count + webhook.failure_count)) * 100)
      : 0
  })
};
