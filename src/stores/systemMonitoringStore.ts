/**
 * System Monitoring Store
 *
 * Zustand store for managing system monitoring state.
 */

import { create } from 'zustand';
import {
  systemMonitoringService,
  SystemHealth,
  SystemLog,
  Backup,
  SystemMetrics,
  MonitoringHealthSummary,
  MonitoringMetrics,
  MonitoringAlert,
  HealthCheck
} from '../services/systemMonitoringService';

interface SystemMonitoringState {
  // System data
  systemHealth: SystemHealth | null;
  systemLogs: SystemLog[];
  backups: Backup[];
  systemMetrics: SystemMetrics | null;

  // Monitoring data
  monitoringHealth: MonitoringHealthSummary | null;
  monitoringMetrics: MonitoringMetrics | null;
  metricsHistory: MonitoringMetrics[];
  monitoringAlerts: MonitoringAlert[];

  // Health check
  healthCheck: HealthCheck | null;

  // Log filters
  logLevel: string;
  logLimit: number;

  // Loading states
  loading: {
    systemHealth: boolean;
    logs: boolean;
    backups: boolean;
    metrics: boolean;
    monitoring: boolean;
    history: boolean;
    alerts: boolean;
    healthCheck: boolean;
    action: boolean;
  };

  // Error
  error: string | null;

  // Active tab
  activeTab: 'overview' | 'metrics' | 'logs' | 'backups' | 'services' | 'health';

  // Polling
  pollingInterval: NodeJS.Timeout | null;

  // Actions
  setActiveTab: (tab: SystemMonitoringState['activeTab']) => void;
  setLogFilters: (level: string, limit?: number) => void;
  fetchSystemHealth: () => Promise<void>;
  fetchSystemLogs: () => Promise<void>;
  fetchBackups: () => Promise<void>;
  fetchSystemMetrics: () => Promise<void>;
  fetchMonitoringHealth: () => Promise<void>;
  fetchMonitoringMetrics: () => Promise<void>;
  fetchMetricsHistory: () => Promise<void>;
  fetchMonitoringAlerts: () => Promise<void>;
  fetchHealthCheck: (verbose?: boolean) => Promise<void>;
  triggerBackup: () => Promise<void>;
  restoreBackup: (backupId: string) => Promise<void>;
  deleteBackup: (backupId: string) => Promise<void>;
  acknowledgeAlert: (type: string) => Promise<void>;
  fetchAll: () => Promise<void>;
  startPolling: (intervalMs?: number) => void;
  stopPolling: () => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  systemHealth: null,
  systemLogs: [],
  backups: [],
  systemMetrics: null,
  monitoringHealth: null,
  monitoringMetrics: null,
  metricsHistory: [],
  monitoringAlerts: [],
  healthCheck: null,
  logLevel: 'all',
  logLimit: 100,
  loading: {
    systemHealth: false,
    logs: false,
    backups: false,
    metrics: false,
    monitoring: false,
    history: false,
    alerts: false,
    healthCheck: false,
    action: false
  },
  error: null,
  activeTab: 'overview' as const,
  pollingInterval: null
};

export const useSystemMonitoringStore = create<SystemMonitoringState>((set, get) => ({
  ...initialState,

  setActiveTab: (tab) => set({ activeTab: tab }),

  setLogFilters: (level, limit) => {
    set({ logLevel: level, logLimit: limit || get().logLimit });
    get().fetchSystemLogs();
  },

  fetchSystemHealth: async () => {
    set(state => ({ loading: { ...state.loading, systemHealth: true }, error: null }));
    try {
      const result = await systemMonitoringService.getSystemHealth();
      set(state => ({
        systemHealth: result,
        loading: { ...state.loading, systemHealth: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch system health',
        loading: { ...state.loading, systemHealth: false }
      }));
    }
  },

  fetchSystemLogs: async () => {
    set(state => ({ loading: { ...state.loading, logs: true }, error: null }));
    try {
      const { logLevel, logLimit } = get();
      const result = await systemMonitoringService.getSystemLogs(
        logLevel !== 'all' ? logLevel : undefined,
        logLimit
      );
      set(state => ({
        systemLogs: result.logs,
        loading: { ...state.loading, logs: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch system logs',
        loading: { ...state.loading, logs: false }
      }));
    }
  },

  fetchBackups: async () => {
    set(state => ({ loading: { ...state.loading, backups: true }, error: null }));
    try {
      const result = await systemMonitoringService.getBackups();
      set(state => ({
        backups: result.backups,
        loading: { ...state.loading, backups: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch backups',
        loading: { ...state.loading, backups: false }
      }));
    }
  },

  fetchSystemMetrics: async () => {
    set(state => ({ loading: { ...state.loading, metrics: true }, error: null }));
    try {
      const result = await systemMonitoringService.getSystemMetrics();
      set(state => ({
        systemMetrics: result,
        loading: { ...state.loading, metrics: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch system metrics',
        loading: { ...state.loading, metrics: false }
      }));
    }
  },

  fetchMonitoringHealth: async () => {
    set(state => ({ loading: { ...state.loading, monitoring: true }, error: null }));
    try {
      const result = await systemMonitoringService.getMonitoringHealth();
      set(state => ({
        monitoringHealth: result,
        loading: { ...state.loading, monitoring: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch monitoring health',
        loading: { ...state.loading, monitoring: false }
      }));
    }
  },

  fetchMonitoringMetrics: async () => {
    set(state => ({ loading: { ...state.loading, metrics: true }, error: null }));
    try {
      const result = await systemMonitoringService.getMonitoringMetrics();
      set(state => ({
        monitoringMetrics: result,
        loading: { ...state.loading, metrics: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch monitoring metrics',
        loading: { ...state.loading, metrics: false }
      }));
    }
  },

  fetchMetricsHistory: async () => {
    set(state => ({ loading: { ...state.loading, history: true }, error: null }));
    try {
      const result = await systemMonitoringService.getMetricsHistory();
      set(state => ({
        metricsHistory: result,
        loading: { ...state.loading, history: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch metrics history',
        loading: { ...state.loading, history: false }
      }));
    }
  },

  fetchMonitoringAlerts: async () => {
    set(state => ({ loading: { ...state.loading, alerts: true }, error: null }));
    try {
      const result = await systemMonitoringService.getMonitoringAlerts();
      set(state => ({
        monitoringAlerts: result,
        loading: { ...state.loading, alerts: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch monitoring alerts',
        loading: { ...state.loading, alerts: false }
      }));
    }
  },

  fetchHealthCheck: async (verbose = false) => {
    set(state => ({ loading: { ...state.loading, healthCheck: true }, error: null }));
    try {
      const result = await systemMonitoringService.getHealthCheck(verbose);
      set(state => ({
        healthCheck: result,
        loading: { ...state.loading, healthCheck: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch health check',
        loading: { ...state.loading, healthCheck: false }
      }));
    }
  },

  triggerBackup: async () => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await systemMonitoringService.triggerBackup();
      await get().fetchBackups();
      set(state => ({ loading: { ...state.loading, action: false } }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to trigger backup',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  restoreBackup: async (backupId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await systemMonitoringService.restoreBackup(backupId);
      set(state => ({ loading: { ...state.loading, action: false } }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to restore backup',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  deleteBackup: async (backupId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await systemMonitoringService.deleteBackup(backupId);
      set(state => ({
        backups: state.backups.filter(b => b.id !== backupId),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to delete backup',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  acknowledgeAlert: async (type) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await systemMonitoringService.acknowledgeMonitoringAlert(type);
      set(state => ({
        monitoringAlerts: state.monitoringAlerts.map(a =>
          a.type === type ? { ...a, acknowledged: true } : a
        ),
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to acknowledge alert',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchAll: async () => {
    await Promise.all([
      get().fetchSystemHealth(),
      get().fetchSystemMetrics(),
      get().fetchMonitoringHealth(),
      get().fetchMonitoringAlerts(),
      get().fetchHealthCheck(true),
      get().fetchBackups()
    ]);
  },

  startPolling: (intervalMs = 30000) => {
    const { pollingInterval } = get();
    if (pollingInterval) {
      clearInterval(pollingInterval);
    }

    const interval = setInterval(() => {
      get().fetchSystemHealth();
      get().fetchMonitoringMetrics();
      get().fetchMonitoringAlerts();
    }, intervalMs);

    set({ pollingInterval: interval });
  },

  stopPolling: () => {
    const { pollingInterval } = get();
    if (pollingInterval) {
      clearInterval(pollingInterval);
      set({ pollingInterval: null });
    }
  },

  clearError: () => set({ error: null }),

  reset: () => {
    const { pollingInterval } = get();
    if (pollingInterval) {
      clearInterval(pollingInterval);
    }
    set({ ...initialState });
  }
}));

export default useSystemMonitoringStore;
