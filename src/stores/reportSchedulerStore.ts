/**
 * Report Scheduler Store
 *
 * Zustand store for managing report generation and scheduling state.
 */

import { create } from 'zustand';
import {
  reportSchedulerService,
  ReportTemplate,
  Report,
  ScheduledReport,
  CreateScheduledReportData,
  GenerateReportData
} from '../services/reportSchedulerService';

interface ReportSchedulerState {
  // Templates
  templates: ReportTemplate[];

  // Reports
  reports: Report[];
  selectedReport: Report | null;

  // Scheduled Reports
  scheduledReports: ScheduledReport[];
  selectedScheduledReport: ScheduledReport | null;

  // Loading states
  loading: {
    templates: boolean;
    reports: boolean;
    scheduled: boolean;
    action: boolean;
    generating: boolean;
  };

  // Error
  error: string | null;

  // Active tab
  activeTab: 'overview' | 'generate' | 'history' | 'scheduled';

  // Actions
  setActiveTab: (tab: ReportSchedulerState['activeTab']) => void;
  fetchTemplates: () => Promise<void>;
  fetchReports: (userId: string) => Promise<void>;
  fetchReport: (reportId: string) => Promise<void>;
  generateReport: (userId: string, data: GenerateReportData) => Promise<string | null>;
  deleteReport: (reportId: string) => Promise<void>;
  downloadReport: (reportId: string, filename: string) => Promise<void>;
  fetchScheduledReports: () => Promise<void>;
  fetchScheduledReport: (reportId: string) => Promise<void>;
  createScheduledReport: (data: CreateScheduledReportData) => Promise<void>;
  updateScheduledReport: (reportId: string, updates: Partial<CreateScheduledReportData & { isActive: boolean }>) => Promise<void>;
  deleteScheduledReport: (reportId: string) => Promise<void>;
  sendScheduledReportNow: (reportId: string) => Promise<void>;
  fetchAll: (userId: string) => Promise<void>;
  clearSelectedReport: () => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  templates: [],
  reports: [],
  selectedReport: null,
  scheduledReports: [],
  selectedScheduledReport: null,
  loading: {
    templates: false,
    reports: false,
    scheduled: false,
    action: false,
    generating: false
  },
  error: null,
  activeTab: 'overview' as const
};

export const useReportSchedulerStore = create<ReportSchedulerState>((set, get) => ({
  ...initialState,

  setActiveTab: (tab) => set({ activeTab: tab }),

  fetchTemplates: async () => {
    set(state => ({ loading: { ...state.loading, templates: true }, error: null }));
    try {
      const result = await reportSchedulerService.getTemplates();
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

  fetchReports: async (userId) => {
    set(state => ({ loading: { ...state.loading, reports: true }, error: null }));
    try {
      const result = await reportSchedulerService.getReports(userId);
      set(state => ({
        reports: result,
        loading: { ...state.loading, reports: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch reports',
        loading: { ...state.loading, reports: false }
      }));
    }
  },

  fetchReport: async (reportId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await reportSchedulerService.getReport(reportId);
      set(state => ({
        selectedReport: result,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  generateReport: async (userId, data) => {
    set(state => ({ loading: { ...state.loading, generating: true }, error: null }));
    try {
      const result = await reportSchedulerService.generateReport(userId, data);
      set(state => ({ loading: { ...state.loading, generating: false } }));
      // Refresh reports list
      get().fetchReports(userId);
      return result.reportId;
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to generate report',
        loading: { ...state.loading, generating: false }
      }));
      return null;
    }
  },

  deleteReport: async (reportId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await reportSchedulerService.deleteReport(reportId);
      set(state => ({
        reports: state.reports.filter(r => r._id !== reportId),
        selectedReport: state.selectedReport?._id === reportId ? null : state.selectedReport,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to delete report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  downloadReport: async (reportId, filename) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const blob = await reportSchedulerService.downloadReport(reportId);

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      set(state => ({ loading: { ...state.loading, action: false } }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to download report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchScheduledReports: async () => {
    set(state => ({ loading: { ...state.loading, scheduled: true }, error: null }));
    try {
      const result = await reportSchedulerService.getScheduledReports();
      set(state => ({
        scheduledReports: result,
        loading: { ...state.loading, scheduled: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch scheduled reports',
        loading: { ...state.loading, scheduled: false }
      }));
    }
  },

  fetchScheduledReport: async (reportId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await reportSchedulerService.getScheduledReport(reportId);
      set(state => ({
        selectedScheduledReport: result,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to fetch scheduled report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  createScheduledReport: async (data) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await reportSchedulerService.createScheduledReport(data);
      set(state => ({
        scheduledReports: [result, ...state.scheduledReports],
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to create scheduled report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  updateScheduledReport: async (reportId, updates) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      const result = await reportSchedulerService.updateScheduledReport(reportId, updates);
      set(state => ({
        scheduledReports: state.scheduledReports.map(r => r._id === reportId ? result : r),
        selectedScheduledReport: state.selectedScheduledReport?._id === reportId ? result : state.selectedScheduledReport,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to update scheduled report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  deleteScheduledReport: async (reportId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await reportSchedulerService.deleteScheduledReport(reportId);
      set(state => ({
        scheduledReports: state.scheduledReports.filter(r => r._id !== reportId),
        selectedScheduledReport: state.selectedScheduledReport?._id === reportId ? null : state.selectedScheduledReport,
        loading: { ...state.loading, action: false }
      }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to delete scheduled report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  sendScheduledReportNow: async (reportId) => {
    set(state => ({ loading: { ...state.loading, action: true }, error: null }));
    try {
      await reportSchedulerService.sendScheduledReportNow(reportId);
      // Refresh to get updated lastSent
      get().fetchScheduledReports();
      set(state => ({ loading: { ...state.loading, action: false } }));
    } catch (error) {
      set(state => ({
        error: error instanceof Error ? error.message : 'Failed to send report',
        loading: { ...state.loading, action: false }
      }));
    }
  },

  fetchAll: async (userId) => {
    await Promise.all([
      get().fetchTemplates(),
      get().fetchReports(userId),
      get().fetchScheduledReports()
    ]);
  },

  clearSelectedReport: () => set({ selectedReport: null, selectedScheduledReport: null }),

  clearError: () => set({ error: null }),

  reset: () => set(initialState)
}));

export default useReportSchedulerStore;
