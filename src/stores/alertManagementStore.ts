/**
 * Alert Management Store
 *
 * Zustand store for managing alerts and notifications state.
 */

import { create } from 'zustand';
import {
  alertApiService,
  Alert,
  AlertStats,
  AlertFilters,
  NotificationTemplate,
  NotificationRule,
  NotificationMetrics
} from '../services/alertApiService';

interface AlertManagementState {
  // Alerts
  alerts: Alert[];
  selectedAlert: Alert | null;
  alertStats: AlertStats | null;
  alertFilters: AlertFilters;
  alertPagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };

  // Notifications
  templates: NotificationTemplate[];
  rules: NotificationRule[];
  notificationMetrics: NotificationMetrics | null;

  // Loading states
  loading: {
    alerts: boolean;
    stats: boolean;
    templates: boolean;
    rules: boolean;
    metrics: boolean;
    action: boolean;
  };

  // Error
  error: string | null;

  // Active tab
  activeTab: 'overview' | 'alerts' | 'rules' | 'templates' | 'metrics';

  // Actions
  setActiveTab: (tab: AlertManagementState['activeTab']) => void;
  setAlertFilters: (filters: Partial<AlertFilters>) => void;
  fetchAlerts: () => Promise<void>;
  fetchAlertStats: () => Promise<void>;
  fetchAlert: (alertId: string) => Promise<void>;
  acknowledgeAlert: (alertId: string) => Promise<void>;
  resolveAlert: (alertId: string) => Promise<void>;
  dismissAlert: (alertId: string) => Promise<void>;
  bulkAcknowledgeAlerts: (alertIds: string[]) => Promise<void>;
  fetchTemplates: () => Promise<void>;
  createTemplate: (templateData: Partial<NotificationTemplate>) => Promise<void>;
  updateTemplate: (templateId: string, updates: Partial<NotificationTemplate>) => Promise<void>;
  deleteTemplate: (templateId: string) => Promise<void>;
  fetchRules: () => Promise<void>;
  createRule: (ruleData: Partial<NotificationRule>) => Promise<void>;
  updateRule: (ruleId: string, updates: Partial<NotificationRule>) => Promise<void>;
  deleteRule: (ruleId: string) => Promise<void>;
  fetchNotificationMetrics: () => Promise<void>;
  testNotification: (type: string, recipient: string, templateId?: string) => Promise<{ success: boolean; message: string }>;
  fetchAll: () => Promise<void>;
  clearSelectedAlert: () => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  alerts: [],
  selectedAlert: null,
  alertStats: null,
  alertFilters: { page: 1, limit: 20 },
  alertPagination: { page: 1, limit: 20, total: 0, pages: 0 },
  templates: [],
  rules: [],
  notificationMetrics: null,
  loading: {
    alerts: false,
    stats: false,
    templates: false,
    rules: false,
    metrics: false,
    action: false
  },
  error: null,
  activeTab: 'overview' as const
};

export const useAlertManagementStore = create<AlertManagementState>((set, get) => ({
  ...initialState,

  setActiveTab: (tab) => set({ activeTab: tab }),

  setAlertFilters: (filters) => {
    set(state => ({
      alertFilters: { ...state.alertFilters, ...filters }
    }));
    get().fetchAlerts();
  },

  fetchAlerts: async () => {
    set(state => ({ loading: { ...state.loading, alerts: true }, error: null }));
    try {
      const result = await alertApiService.getAlerts(get().alertFilters);
      set(state => ({
        alerts: result.alerts,
        alertPagination: result.pagination,
        loading: { ...state.loading, alerts: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch alerts',
        loading: { ...state.loading, alerts: false }
      }));
    }
  },

  fetchAlertStats: async () => {
    set(state => ({ loading: { ...state.loading, stats: true }, error: null }));
    try {
      const result = await alertApiService.getAlertStats();
      set(state => ({
        alertStats: result,
        loading: { ...state.loading, stats: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch alert stats',
        loading: { ...state.loading, stats: false }
      }));
    }
  },

  fetchAlert: async (alertId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.getAlert(alertId);
      set(state => ({
        selectedAlert: result,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch alert',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  acknowledgeAlert: async (alertId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.acknowledgeAlert(alertId);
      set(state => ({
        alerts: state.alerts.map(a => a._id === alertId ? result : a),
        selectedAlert: state.selectedAlert?._id === alertId ? result : state.selectedAlert,
        loading: { ...state.loading, action: false }
      }));
      get().fetchAlertStats();
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to acknowledge alert',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  resolveAlert: async (alertId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.resolveAlert(alertId);
      set(state => ({
        alerts: state.alerts.map(a => a._id === alertId ? result : a),
        selectedAlert: state.selectedAlert?._id === alertId ? result : state.selectedAlert,
        loading: { ...state.loading, action: false }
      }));
      get().fetchAlertStats();
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to resolve alert',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  dismissAlert: async (alertId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await alertApiService.dismissAlert(alertId);
      set(state => ({
        alerts: state.alerts.filter(a => a._id !== alertId),
        selectedAlert: state.selectedAlert?._id === alertId ? null : state.selectedAlert,
        loading: { ...state.loading, action: false }
      }));
      get().fetchAlertStats();
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to dismiss alert',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  bulkAcknowledgeAlerts: async (alertIds) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await alertApiService.bulkAcknowledgeAlerts(alertIds);
      get().fetchAlerts();
      get().fetchAlertStats();
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to bulk acknowledge alerts',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchTemplates: async () => {
    set(state => ({ loading: { ...state.loading, templates: true }, error: null }));
    try {
      const result = await alertApiService.getNotificationTemplates();
      set(state => ({
        templates: result,
        loading: { ...state.loading, templates: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch templates',
        loading: { ...state.loading, templates: false }
      }));
    }
  },

  createTemplate: async (templateData) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.createNotificationTemplate(templateData);
      set(state => ({
        templates: [...state.templates, result],
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to create template',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  updateTemplate: async (templateId, updates) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.updateNotificationTemplate(templateId, updates);
      set(state => ({
        templates: state.templates.map(t => t._id === templateId ? result : t),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to update template',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  deleteTemplate: async (templateId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await alertApiService.deleteNotificationTemplate(templateId);
      set(state => ({
        templates: state.templates.filter(t => t._id !== templateId),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to delete template',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchRules: async () => {
    set(state => ({ loading: { ...state.loading, rules: true }, error: null }));
    try {
      const result = await alertApiService.getNotificationRules();
      set(state => ({
        rules: result,
        loading: { ...state.loading, rules: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch rules',
        loading: { ...state.loading, rules: false }
      }));
    }
  },

  createRule: async (ruleData) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.createNotificationRule(ruleData);
      set(state => ({
        rules: [...state.rules, result],
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to create rule',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  updateRule: async (ruleId, updates) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.updateNotificationRule(ruleId, updates);
      set(state => ({
        rules: state.rules.map(r => r._id === ruleId ? result : r),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to update rule',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  deleteRule: async (ruleId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await alertApiService.deleteNotificationRule(ruleId);
      set(state => ({
        rules: state.rules.filter(r => r._id !== ruleId),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to delete rule',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchNotificationMetrics: async () => {
    set(state => ({ loading: { ...state.loading, metrics: true }, error: null }));
    try {
      const result = await alertApiService.getNotificationMetrics();
      set(state => ({
        notificationMetrics: result,
        loading: { ...state.loading, metrics: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch metrics',
        loading: { ...state.loading, metrics: false }
      }));
    }
  },

  testNotification: async (type, recipient, templateId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await alertApiService.testNotification({ type, recipient, templateId });
      set(state => ({ loading: { ...state.loading, action: false } }));
      return result;
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to test notification',
        loading: { ...state.loading, action: false }
      }));
      throw error;
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchAlerts(),
      get().fetchAlertStats(),
      get().fetchTemplates(),
      get().fetchRules(),
      get().fetchNotificationMetrics()
    ]);
  },

  clearSelectedAlert: () => set({ selectedAlert: null }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useAlertManagementStore;
