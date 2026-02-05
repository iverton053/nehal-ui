import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useCustomAuthStore } from './customAuthStore';
import { getAuthToken } from '../utils/authStorage';
import { 
  TimeSeriesData, 
  HistoryEntry, 
  AnalyticsMetric, 
  UsageAnalytics, 
  ReportConfig,
  GeneratedReport,
  Alert,
  KPIDefinition,
  DataExportOptions,
  HistoryStorageKeys
} from '../types';
import { dataTrackingService } from '../services/dataTracking';
import { dataExportService } from '../services/dataExport';
import { reportsService } from '../services/reportsService';
import { subDays, subWeeks, subMonths } from 'date-fns';

interface HistoryState {
  // Data state
  timeSeriesData: Record<string, TimeSeriesData>;
  analyticsMetrics: AnalyticsMetric[];
  usageAnalytics: UsageAnalytics[];
  historyEntries: HistoryEntry[];
  
  // Reports
  reportConfigs: ReportConfig[];
  generatedReports: GeneratedReport[];
  
  // Alerts and KPIs
  alerts: Alert[];
  kpiDefinitions: KPIDefinition[];
  
  // UI state
  isLoading: boolean;
  error: string | null;
  selectedDateRange: { start: number; end: number };
  selectedMetrics: string[];
  
  // Actions
  loadHistoryData: (timeRange: { start: number; end: number }) => Promise<void>;
  refreshAnalytics: () => Promise<void>;
  
  // Time series actions
  getTimeSeriesData: (metric: string, timeRange?: { start: number; end: number }) => TimeSeriesData | null;
  updateTimeSeriesData: (metric: string, data: TimeSeriesData) => void;
  
  // Analytics actions
  getAnalyticsMetrics: (timeRange?: { start: number; end: number }) => AnalyticsMetric[];
  addAnalyticsMetric: (metric: AnalyticsMetric) => void;
  
  // Usage analytics
  getCurrentSessionAnalytics: () => UsageAnalytics;
  addUsageAnalytics: (analytics: UsageAnalytics) => void;
  
  // Export actions
  exportData: (options: DataExportOptions) => Promise<void>;
  
  // Report actions
  createReportConfig: (config: Omit<ReportConfig, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateReportConfig: (id: string, updates: Partial<ReportConfig>) => void;
  deleteReportConfig: (id: string) => void;
  generateReport: (configId: string) => Promise<GeneratedReport>;
  
  // Alert actions
  createAlert: (alert: Omit<Alert, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateAlert: (id: string, updates: Partial<Alert>) => void;
  deleteAlert: (id: string) => void;
  checkAlerts: () => void;
  
  // KPI actions
  createKPI: (kpi: Omit<KPIDefinition, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateKPI: (id: string, updates: Partial<KPIDefinition>) => void;
  deleteKPI: (id: string) => void;
  calculateKPIs: () => Record<string, number>;
  
  // Utility actions
  setDateRange: (start: number, end: number) => void;
  setQuickDateRange: (range: '1h' | '24h' | '7d' | '30d' | '90d' | '1y') => void;
  setSelectedMetrics: (metrics: string[]) => void;
  clearError: () => void;
  generateSampleData: () => void;
  cleanupOldData: (retentionDays?: number) => void;

  // Backend sync methods
  syncHistoryToBackend: () => Promise<void>;
  fetchHistoryFromBackend: (options?: { type?: string; startDate?: number; endDate?: number }) => Promise<void>;
  getHistorySummary: () => Promise<any>;
  isSyncing: boolean;
  lastSyncTime: number | null;

  // New comprehensive tracking methods
  trackAutomationEvent: (event: {
    workflowId?: string;
    action: string;
    status?: string;
    category?: string;
    title?: string;
    description?: string;
    userId?: string;
    userName?: string;
    userEmail?: string;
    sessionId?: string;
    ipAddress?: string;
    userAgent?: string;
    deviceType?: string;
    browser?: string;
    os?: string;
    resource?: { type: string; id: string; name: string };
    changes?: Array<{ field: string; oldValue: any; newValue: any; operation?: string }>;
    impact?: string;
    duration?: number;
    tags?: string[];
    metadata?: any;
  }) => void;
  trackClientActivity: (event: {
    clientId?: string;
    action: string;
    category?: string;
    title?: string;
    description?: string;
    userId?: string;
    userName?: string;
    userEmail?: string;
    sessionId?: string;
    resource?: { type: string; id: string; name: string };
    changes?: Array<{ field: string; oldValue: any; newValue: any; operation?: string }>;
    status?: string;
    impact?: string;
    tags?: string[];
    metadata?: any;
  }) => void;
  trackAIGeneration: (event: {
    type?: string;
    count?: number;
    action?: string;
    category?: string;
    title?: string;
    description?: string;
    userId?: string;
    userName?: string;
    sessionId?: string;
    resource?: { type: string; id: string; name: string };
    status?: string;
    impact?: string;
    duration?: number;
    tags?: string[];
    metadata?: any;
  }) => void;
  trackUserAction: (event: {
    action: string;
    section?: string;
    category?: string;
    title?: string;
    description?: string;
    userId?: string;
    userName?: string;
    userEmail?: string;
    sessionId?: string;
    ipAddress?: string;
    userAgent?: string;
    deviceType?: string;
    browser?: string;
    os?: string;
    resource?: { type: string; id: string; name: string };
    changes?: Array<{ field: string; oldValue: any; newValue: any; operation: string }>;
    status?: string;
    impact?: string;
    tags?: string[];
    metadata?: any;
  }) => void;
  trackNoteActivity: (event: { noteId: string; action: string; metadata?: any }) => void;
  getComprehensiveMetrics: () => Record<string, any>;
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set, get) => ({
      // Initial state
      timeSeriesData: {},
      analyticsMetrics: [],
      usageAnalytics: [],
      historyEntries: [],
      reportConfigs: [],
      generatedReports: [],
      alerts: [],
      kpiDefinitions: [],
      isLoading: false,
      error: null,
      selectedDateRange: {
        start: subDays(new Date(), 30).getTime(),
        end: new Date().getTime()
      },
      selectedMetrics: ['widget_interactions', 'active_sessions'],
      isSyncing: false,
      lastSyncTime: null,

      // Load history data
      loadHistoryData: async (timeRange) => {
        set({ isLoading: true, error: null });
        
        try {
          // Load time series data for selected metrics
          const timeSeriesData: Record<string, TimeSeriesData> = {};
          const selectedMetrics = get().selectedMetrics;
          
          for (const metric of selectedMetrics) {
            const data = dataTrackingService.getTimeSeriesData(metric, timeRange, 'day');
            timeSeriesData[metric] = data;
          }
          
          // Load analytics metrics
          const analyticsMetrics = dataTrackingService.getAnalyticsMetrics(timeRange);
          
          // Load usage analytics (current session)
          const currentSession = dataTrackingService.getCurrentSessionAnalytics();
          
          set({
            timeSeriesData,
            analyticsMetrics,
            usageAnalytics: [currentSession],
            selectedDateRange: timeRange,
            isLoading: false
          });
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Failed to load history data',
            isLoading: false 
          });
        }
      },

      // Refresh analytics
      refreshAnalytics: async () => {
        const { selectedDateRange } = get();
        await get().loadHistoryData(selectedDateRange);
      },

      // Time series actions
      getTimeSeriesData: (metric, timeRange) => {
        const data = get().timeSeriesData[metric];
        if (!data || !timeRange) return data || null;
        
        // Filter data by time range if provided
        const filteredData = {
          ...data,
          data: data.data.filter(
            point => point.timestamp >= timeRange.start && point.timestamp <= timeRange.end
          )
        };
        
        return filteredData;
      },

      updateTimeSeriesData: (metric, data) => {
        set(state => ({
          timeSeriesData: {
            ...state.timeSeriesData,
            [metric]: data
          }
        }));
      },

      // Analytics actions
      getAnalyticsMetrics: (timeRange) => {
        const metrics = get().analyticsMetrics;
        if (!timeRange) return metrics;
        
        return metrics.filter(
          metric => metric.timestamp >= timeRange.start && metric.timestamp <= timeRange.end
        );
      },

      addAnalyticsMetric: (metric) => {
        set(state => ({
          analyticsMetrics: [...state.analyticsMetrics, metric]
        }));
      },

      // Usage analytics
      getCurrentSessionAnalytics: () => {
        return dataTrackingService.getCurrentSessionAnalytics();
      },

      addUsageAnalytics: (analytics) => {
        set(state => ({
          usageAnalytics: [...state.usageAnalytics, analytics]
        }));
      },

      // Export actions
      exportData: async (options) => {
        set({ isLoading: true, error: null });
        
        try {
          await dataExportService.exportData(options);
          set({ isLoading: false });
        } catch (error) {
          set({ 
            error: error instanceof Error ? error.message : 'Export failed',
            isLoading: false 
          });
        }
      },

      // Report actions
      createReportConfig: (config) => {
        const newConfig: ReportConfig = {
          ...config,
          id: `report_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        
        set(state => ({
          reportConfigs: [...state.reportConfigs, newConfig]
        }));
      },

      updateReportConfig: (id, updates) => {
        set(state => ({
          reportConfigs: state.reportConfigs.map(config =>
            config.id === id 
              ? { ...config, ...updates, updatedAt: Date.now() }
              : config
          )
        }));
      },

      deleteReportConfig: (id) => {
        set(state => ({
          reportConfigs: state.reportConfigs.filter(config => config.id !== id)
        }));
      },

      generateReport: async (configId) => {
        set({ isLoading: true, error: null });

        try {
          const config = get().reportConfigs.find(c => c.id === configId);
          if (!config) {
            throw new Error('Report configuration not found');
          }

          // Get user ID from auth store
          const userId = useCustomAuthStore.getState().user?.id;
          if (!userId) {
            throw new Error('User not authenticated');
          }

          // Map frontend format to backend format
          const formatMap: Record<string, 'pdf' | 'excel' | 'csv' | 'json'> = {
            'pdf': 'pdf',
            'csv': 'csv',
            'json': 'json',
            'html': 'pdf', // HTML maps to PDF for backend
            'excel': 'excel',
            'xlsx': 'excel'
          };

          // Call backend API to generate report
          const response = await reportsService.generateReport({
            userId,
            reportType: config.name.toLowerCase().includes('weekly') ? 'performance' :
                       config.name.toLowerCase().includes('monthly') ? 'executive' :
                       config.name.toLowerCase().includes('export') ? 'custom' : 'performance',
            reportName: config.name,
            config: {
              dateRange: config.filters.dateRange || get().selectedDateRange,
              metrics: config.filters.metrics,
              includeCharts: true,
              includeTables: true,
              includeInsights: true
            },
            format: formatMap[config.format] || 'pdf'
          });

          // Create GeneratedReport object from backend response
          const report: GeneratedReport = {
            id: response.reportId,
            configId: configId,
            name: config.name,
            format: config.format,
            size: 0, // Will be updated when available
            generatedAt: Date.now(),
            downloadUrl: response.downloadUrl || response.fileUrl || `/api/reports/${response.reportId}/download`,
            downloadCount: 0
          };

          set(state => ({
            generatedReports: [report, ...state.generatedReports],
            isLoading: false
          }));

          // Update last generated timestamp
          get().updateReportConfig(configId, { lastGenerated: Date.now() });

          return report;
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Report generation failed',
            isLoading: false
          });
          throw error;
        }
      },

      // Alert actions
      createAlert: (alert) => {
        const newAlert: Alert = {
          ...alert,
          id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        
        set(state => ({
          alerts: [...state.alerts, newAlert]
        }));
      },

      updateAlert: (id, updates) => {
        set(state => ({
          alerts: state.alerts.map(alert =>
            alert.id === id 
              ? { ...alert, ...updates, updatedAt: Date.now() }
              : alert
          )
        }));
      },

      deleteAlert: (id) => {
        set(state => ({
          alerts: state.alerts.filter(alert => alert.id !== id)
        }));
      },

      checkAlerts: () => {
        const { alerts, analyticsMetrics } = get();
        const activeAlerts = alerts.filter(alert => alert.isActive);

        activeAlerts.forEach(alert => {
          const metric = analyticsMetrics.find(m => m.id === alert.metric);
          if (!metric) return;

          const shouldTrigger = evaluateAlertCondition(metric, alert.condition);

          if (shouldTrigger) {
            // Trigger alert (would send notifications in real implementation)
            console.log(`Alert triggered: ${alert.name}`);
            get().updateAlert(alert.id, { lastTriggered: Date.now() });
          }
        });
      },

      // KPI actions
      createKPI: (kpi) => {
        const newKPI: KPIDefinition = {
          ...kpi,
          id: `kpi_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        
        set(state => ({
          kpiDefinitions: [...state.kpiDefinitions, newKPI]
        }));
      },

      updateKPI: (id, updates) => {
        set(state => ({
          kpiDefinitions: state.kpiDefinitions.map(kpi =>
            kpi.id === id 
              ? { ...kpi, ...updates, updatedAt: Date.now() }
              : kpi
          )
        }));
      },

      deleteKPI: (id) => {
        set(state => ({
          kpiDefinitions: state.kpiDefinitions.filter(kpi => kpi.id !== id)
        }));
      },

      calculateKPIs: () => {
        const { kpiDefinitions, analyticsMetrics } = get();
        const kpiValues: Record<string, number> = {};

        kpiDefinitions.filter(kpi => kpi.isActive).forEach(kpi => {
          try {
            // Simple formula evaluation (in production, use a proper expression parser)
            const value = evaluateKPIFormula(kpi.formula, analyticsMetrics);
            kpiValues[kpi.id] = value;
          } catch (error) {
            console.warn(`Failed to calculate KPI ${kpi.name}:`, error);
            kpiValues[kpi.id] = 0;
          }
        });

        return kpiValues;
      },

      // Utility actions
      setDateRange: (start, end) => {
        set({ selectedDateRange: { start, end } });
      },

      setQuickDateRange: (range) => {
        const end = new Date().getTime();
        let start: number;

        switch (range) {
          case '1h':
            start = end - 3600000; // 1 hour in milliseconds
            break;
          case '24h':
            start = end - 86400000; // 24 hours in milliseconds
            break;
          case '7d':
            start = subDays(new Date(), 7).getTime();
            break;
          case '30d':
            start = subDays(new Date(), 30).getTime();
            break;
          case '90d':
            start = subDays(new Date(), 90).getTime();
            break;
          case '1y':
            start = subDays(new Date(), 365).getTime();
            break;
          default:
            start = subDays(new Date(), 30).getTime();
        }

        set({ selectedDateRange: { start, end } });
      },

      setSelectedMetrics: (metrics) => {
        set({ selectedMetrics: metrics });
      },

      clearError: () => {
        set({ error: null });
      },

      generateSampleData: () => {
        dataTrackingService.generateSampleData(30);
        get().refreshAnalytics();
      },

      cleanupOldData: (retentionDays = 90) => {
        dataTrackingService.cleanupOldData(retentionDays);
        get().refreshAnalytics();
      },

      // Backend sync methods
      syncHistoryToBackend: async () => {
        const state = get();
        if (state.isSyncing) return;

        set({ isSyncing: true, error: null });

        try {
          const token = getAuthToken();
          if (!token) {
            throw new Error('Not authenticated');
          }

          const API_BASE_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

          // Get unsent entries (entries created since last sync)
          const lastSync = state.lastSyncTime || 0;
          const entriesToSync = state.historyEntries.filter(
            entry => entry.timestamp > lastSync
          );

          if (entriesToSync.length > 0) {
            const response = await fetch(`${API_BASE_URL}/history/batch`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({ entries: entriesToSync })
            });

            if (!response.ok) {
              throw new Error('Failed to sync history to backend');
            }
          }

          set({
            isSyncing: false,
            lastSyncTime: Date.now()
          });

          console.log(`✅ Synced ${entriesToSync.length} history entries to backend`);
        } catch (error) {
          set({
            isSyncing: false,
            error: error instanceof Error ? error.message : 'Sync failed'
          });
          console.error('History sync failed:', error);
        }
      },

      fetchHistoryFromBackend: async (options = {}) => {
        set({ isLoading: true, error: null });

        try {
          const token = getAuthToken();
          if (!token) {
            throw new Error('Not authenticated');
          }

          const API_BASE_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');

          const params = new URLSearchParams();
          if (options.type) params.append('type', options.type);
          if (options.startDate) params.append('startDate', new Date(options.startDate).toISOString());
          if (options.endDate) params.append('endDate', new Date(options.endDate).toISOString());

          const response = await fetch(`${API_BASE_URL}/history?${params}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (!response.ok) {
            throw new Error('Failed to fetch history from backend');
          }

          const result = await response.json();

          if (result.success && result.data?.entries) {
            // Convert backend entries to local format
            const entries: HistoryEntry[] = result.data.entries.map((entry: any) => ({
              id: entry._id || entry.id,
              timestamp: new Date(entry.timestamp).getTime(),
              type: entry.type,
              action: entry.action,
              data: entry.data || {},
              userId: entry.userId,
              sessionId: entry.sessionId
            }));

            set(state => ({
              historyEntries: [...entries, ...state.historyEntries.filter(
                e => !entries.some(ne => ne.id === e.id)
              )],
              isLoading: false
            }));

            console.log(`✅ Fetched ${entries.length} history entries from backend`);
          }
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : 'Fetch failed'
          });
          console.error('Failed to fetch history:', error);
        }
      },

      getHistorySummary: async () => {
        try {
          const token = getAuthToken();
          if (!token) {
            throw new Error('Not authenticated');
          }

          const API_BASE_URL = import.meta.env.PROD ? '' : (import.meta.env.VITE_API_URL || 'http://localhost:3001');
          const { selectedDateRange } = get();

          const params = new URLSearchParams();
          if (selectedDateRange.start) params.append('startDate', new Date(selectedDateRange.start).toISOString());
          if (selectedDateRange.end) params.append('endDate', new Date(selectedDateRange.end).toISOString());

          const response = await fetch(`${API_BASE_URL}/history/summary?${params}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });

          if (!response.ok) {
            throw new Error('Failed to fetch history summary');
          }

          const result = await response.json();
          return result.data;
        } catch (error) {
          console.error('Failed to get history summary:', error);
          return null;
        }
      },

      // New comprehensive tracking methods
      trackAutomationEvent: (event) => {
        const historyEntry: HistoryEntry = {
          id: `automation-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          type: 'automation',
          action: event.action,
          data: {
            workflowId: event.workflowId || event.resource?.id,
            status: event.status,
            title: event.title,
            description: event.description,
            category: event.category,
            resource: event.resource,
            changes: event.changes,
            impact: event.impact,
            duration: event.duration,
            tags: event.tags,
            deviceType: event.deviceType,
            browser: event.browser,
            os: event.os,
            ipAddress: event.ipAddress,
            ...event.metadata
          },
          userId: event.userId || useCustomAuthStore.getState().user?.id || 'anonymous',
          sessionId: event.sessionId || dataTrackingService.getSessionId()
        };

        set(state => ({
          historyEntries: [historyEntry, ...state.historyEntries]
        }));

        // Track as user action
        dataTrackingService.trackUserAction(event.action, event.category || 'automation', event.metadata);
      },

      trackClientActivity: (event) => {
        const historyEntry: HistoryEntry = {
          id: `client-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          type: 'client_activity',
          action: event.action,
          data: {
            clientId: event.clientId || event.resource?.id,
            title: event.title,
            description: event.description,
            category: event.category,
            resource: event.resource,
            changes: event.changes,
            status: event.status,
            impact: event.impact,
            tags: event.tags,
            ...event.metadata
          },
          userId: event.userId || useCustomAuthStore.getState().user?.id || 'anonymous',
          sessionId: event.sessionId || dataTrackingService.getSessionId()
        };

        set(state => ({
          historyEntries: [historyEntry, ...state.historyEntries]
        }));

        dataTrackingService.trackUserAction(event.action, event.category || 'client', event.metadata);
      },

      trackAIGeneration: (event) => {
        const historyEntry: HistoryEntry = {
          id: `ai-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          type: 'ai_generation',
          action: event.action || 'generate_content',
          data: {
            contentType: event.type,
            count: event.count,
            title: event.title,
            description: event.description,
            category: event.category,
            resource: event.resource,
            status: event.status,
            impact: event.impact,
            duration: event.duration,
            tags: event.tags,
            ...event.metadata
          },
          userId: event.userId || useCustomAuthStore.getState().user?.id || 'anonymous',
          sessionId: event.sessionId || dataTrackingService.getSessionId()
        };

        set(state => ({
          historyEntries: [historyEntry, ...state.historyEntries]
        }));

        dataTrackingService.trackUserAction(event.action || 'ai_generation', event.category || 'ai', {
          type: event.type,
          count: event.count,
          ...event.metadata
        });
      },

      trackUserAction: (event) => {
        const historyEntry: HistoryEntry = {
          id: `user-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          type: 'user_action',
          action: event.action,
          data: {
            section: event.section || event.category,
            title: event.title,
            description: event.description,
            resource: event.resource,
            changes: event.changes,
            status: event.status,
            impact: event.impact,
            tags: event.tags,
            deviceType: event.deviceType,
            browser: event.browser,
            os: event.os,
            ipAddress: event.ipAddress,
            ...event.metadata
          },
          userId: event.userId || useCustomAuthStore.getState().user?.id || 'anonymous',
          sessionId: event.sessionId || dataTrackingService.getSessionId()
        };

        set(state => ({
          historyEntries: [historyEntry, ...state.historyEntries]
        }));

        dataTrackingService.trackUserAction(event.action, event.section || event.category || 'general', event.metadata);
      },

      trackNoteActivity: (event) => {
        const historyEntry: HistoryEntry = {
          id: `note-${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          type: 'note_activity',
          action: event.action,
          data: {
            noteId: event.noteId,
            ...event.metadata
          },
          userId: useCustomAuthStore.getState().user?.id || 'anonymous',
          sessionId: dataTrackingService.getSessionId()
        };

        set(state => ({
          historyEntries: [historyEntry, ...state.historyEntries]
        }));

        dataTrackingService.trackUserAction(event.action, 'notes', event.metadata);
      },

      getComprehensiveMetrics: () => {
        const state = get();
        const now = Date.now();
        const dayAgo = now - 86400000;
        const weekAgo = now - 604800000;

        const recentEntries = state.historyEntries.filter(entry => entry.timestamp > weekAgo);
        const todayEntries = state.historyEntries.filter(entry => entry.timestamp > dayAgo);

        return {
          totalActivities: recentEntries.length,
          todayActivities: todayEntries.length,
          automationEvents: recentEntries.filter(e => e.type === 'automation').length,
          aiGenerations: recentEntries.filter(e => e.type === 'ai_generation').length,
          clientActivities: recentEntries.filter(e => e.type === 'client_activity').length,
          noteActivities: recentEntries.filter(e => e.type === 'note_activity').length,
          userActions: recentEntries.filter(e => e.type === 'user_action').length,
          activityTrend: todayEntries.length > 0 ? 'increasing' : 'stable',
          mostActiveSection: (() => {
            const sections: Record<string, number> = {};
            recentEntries.forEach(entry => {
              const section = entry.data.section || entry.type;
              sections[section] = (sections[section] || 0) + 1;
            });
            return Object.keys(sections).reduce((a, b) =>
              sections[a] > sections[b] ? a : b, 'dashboard'
            );
          })()
        };
      }
    }),
    {
      name: HistoryStorageKeys.ANALYTICS_CACHE,
      partialize: (state) => ({
        historyEntries: state.historyEntries.slice(-500), // Keep last 500 entries for persistence
        reportConfigs: state.reportConfigs,
        alerts: state.alerts,
        kpiDefinitions: state.kpiDefinitions,
        selectedDateRange: state.selectedDateRange,
        selectedMetrics: state.selectedMetrics,
        lastSyncTime: state.lastSyncTime
      }),
    }
  )
);

// Helper functions (would be moved to utils in production)
function evaluateAlertCondition(metric: AnalyticsMetric, condition: Alert['condition']): boolean {
  switch (condition.operator) {
    case 'gt':
      return metric.value > condition.value;
    case 'lt':
      return metric.value < condition.value;
    case 'eq':
      return metric.value === condition.value;
    case 'gte':
      return metric.value >= condition.value;
    case 'lte':
      return metric.value <= condition.value;
    case 'change_percent':
      return Math.abs(metric.change || 0) > condition.value;
    default:
      return false;
  }
}

function evaluateKPIFormula(formula: string, metrics: AnalyticsMetric[]): number {
  // Safe mathematical expression evaluator
  // Replace metric names with values
  let expression = formula;
  metrics.forEach(metric => {
    const regex = new RegExp(metric.id, 'g');
    expression = expression.replace(regex, metric.value.toString());
  });
  
  // Basic safety check - only allow numbers and basic operators
  if (!/^[0-9+\-*/().\s]+$/.test(expression)) {
    throw new Error('Invalid formula');
  }
  
  // Safe mathematical expression evaluation using Function constructor
  try {
    return new Function(`"use strict"; return (${expression})`)();
  } catch (error) {
    throw new Error('Formula evaluation failed');
  }
}