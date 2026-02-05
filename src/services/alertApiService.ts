/**
 * Alert API Service
 *
 * Frontend service for Alert and Notification backend API endpoints.
 * Works alongside alertService.ts (WebSocket-based real-time alerts).
 */

import { API_BASE_URL, getAuthHeaders } from '../config/api';

// Alert Types
export interface Alert {
  _id: string;
  type: 'budget' | 'performance' | 'anomaly' | 'automation' | 'system' | 'custom';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  source: string;
  entityId?: string;
  entityType?: string;
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface AlertStats {
  total: number;
  active: number;
  acknowledged: number;
  resolved: number;
  dismissed: number;
  bySeverity: Record<string, number>;
  byType: Record<string, number>;
}

export interface AlertFilters {
  type?: string;
  severity?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

// Notification Types
export interface NotificationTemplate {
  _id: string;
  name: string;
  type: 'email' | 'slack' | 'webhook' | 'sms';
  subject?: string;
  body: string;
  variables: string[];
  isActive: boolean;
  createdAt: string;
}

export interface NotificationRule {
  _id: string;
  name: string;
  alertType: string;
  severityThreshold: string;
  channels: Array<{
    type: string;
    templateId: string;
    recipients: string[];
  }>;
  isActive: boolean;
  createdAt: string;
}

export interface NotificationMetrics {
  totalSent: number;
  byChannel: Record<string, number>;
  successRate: number;
  failedCount: number;
  recentNotifications: Array<{
    id: string;
    type: string;
    status: string;
    sentAt: string;
  }>;
}

class AlertApiService {
  private static instance: AlertApiService;

  public static getInstance(): AlertApiService {
    if (!AlertApiService.instance) {
      AlertApiService.instance = new AlertApiService();
    }
    return AlertApiService.instance;
  }

  // ==================== ALERTS ====================

  // Get all alerts
  async getAlerts(filters?: AlertFilters): Promise<{
    alerts: Alert[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (filters) {
        Object.entries(filters).forEach(([key, value]) => {
          if (value !== undefined) queryParams.append(key, String(value));
        });
      }

      const response = await fetch(
        `${API_BASE_URL}/alerts?${queryParams.toString()}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch alerts');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching alerts:', error);
      throw error;
    }
  }

  // Get single alert
  async getAlert(alertId: string): Promise<Alert> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/${alertId}`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch alert');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching alert:', error);
      throw error;
    }
  }

  // Create alert
  async createAlert(alertData: Partial<Alert>): Promise<Alert> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(alertData)
        }
      );

      if (!response.ok) throw new Error('Failed to create alert');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error creating alert:', error);
      throw error;
    }
  }

  // Acknowledge alert
  async acknowledgeAlert(alertId: string): Promise<Alert> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/${alertId}/acknowledge`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to acknowledge alert');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      throw error;
    }
  }

  // Resolve alert
  async resolveAlert(alertId: string): Promise<Alert> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/${alertId}/resolve`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to resolve alert');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error resolving alert:', error);
      throw error;
    }
  }

  // Dismiss alert
  async dismissAlert(alertId: string): Promise<Alert> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/${alertId}/dismiss`,
        {
          method: 'PUT',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to dismiss alert');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error dismissing alert:', error);
      throw error;
    }
  }

  // Bulk acknowledge alerts
  async bulkAcknowledgeAlerts(alertIds: string[]): Promise<{ acknowledged: number }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/bulk-acknowledge`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ alertIds })
        }
      );

      if (!response.ok) throw new Error('Failed to bulk acknowledge alerts');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error bulk acknowledging alerts:', error);
      throw error;
    }
  }

  // Get alert statistics
  async getAlertStats(): Promise<AlertStats> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/alerts/stats`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch alert stats');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching alert stats:', error);
      throw error;
    }
  }

  // ==================== NOTIFICATIONS ====================

  // Send notification
  async sendNotification(notificationData: {
    type: string;
    templateId?: string;
    recipients: string[];
    subject?: string;
    body?: string;
    variables?: Record<string, any>;
  }): Promise<{ success: boolean; messageId?: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/send`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(notificationData)
        }
      );

      if (!response.ok) throw new Error('Failed to send notification');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error sending notification:', error);
      throw error;
    }
  }

  // Get notification templates
  async getNotificationTemplates(): Promise<NotificationTemplate[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/templates`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch notification templates');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching notification templates:', error);
      throw error;
    }
  }

  // Create notification template
  async createNotificationTemplate(templateData: Partial<NotificationTemplate>): Promise<NotificationTemplate> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/templates`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(templateData)
        }
      );

      if (!response.ok) throw new Error('Failed to create notification template');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error creating notification template:', error);
      throw error;
    }
  }

  // Update notification template
  async updateNotificationTemplate(templateId: string, updates: Partial<NotificationTemplate>): Promise<NotificationTemplate> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/templates/${templateId}`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error('Failed to update notification template');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating notification template:', error);
      throw error;
    }
  }

  // Delete notification template
  async deleteNotificationTemplate(templateId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/templates/${templateId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete notification template');
    } catch (error) {
      console.error('Error deleting notification template:', error);
      throw error;
    }
  }

  // Get notification rules
  async getNotificationRules(): Promise<NotificationRule[]> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/rules`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch notification rules');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching notification rules:', error);
      throw error;
    }
  }

  // Create notification rule
  async createNotificationRule(ruleData: Partial<NotificationRule>): Promise<NotificationRule> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/rules`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(ruleData)
        }
      );

      if (!response.ok) throw new Error('Failed to create notification rule');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error creating notification rule:', error);
      throw error;
    }
  }

  // Update notification rule
  async updateNotificationRule(ruleId: string, updates: Partial<NotificationRule>): Promise<NotificationRule> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/rules/${ruleId}`,
        {
          method: 'PUT',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error('Failed to update notification rule');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating notification rule:', error);
      throw error;
    }
  }

  // Delete notification rule
  async deleteNotificationRule(ruleId: string): Promise<void> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/rules/${ruleId}`,
        {
          method: 'DELETE',
          headers: getAuthHeaders(),
          credentials: 'include'
        }
      );

      if (!response.ok) throw new Error('Failed to delete notification rule');
    } catch (error) {
      console.error('Error deleting notification rule:', error);
      throw error;
    }
  }

  // Get notification metrics
  async getNotificationMetrics(): Promise<NotificationMetrics> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/metrics`,
        { headers: getAuthHeaders(), credentials: 'include' }
      );

      if (!response.ok) throw new Error('Failed to fetch notification metrics');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching notification metrics:', error);
      throw error;
    }
  }

  // Test notification
  async testNotification(testData: {
    type: string;
    recipient: string;
    templateId?: string;
  }): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/test`,
        {
          method: 'POST',
          headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(testData)
        }
      );

      if (!response.ok) throw new Error('Failed to send test notification');
      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error sending test notification:', error);
      throw error;
    }
  }
}

export const alertApiService = AlertApiService.getInstance();
export default alertApiService;
