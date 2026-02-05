// Export all stores
export { useUserStore } from './userStore';
export { useAppStore } from './appStore';
export { useFormPersistenceStore } from './formPersistenceStore';
export { useWidgetStore } from './widgetStore';
export { useHistoryStore } from './historyStore';
export { useSettingsStore } from './settingsStore';
export { useAutomationHubStore, initializeDefaultAutomations } from './automationHubStore';
export { useAgencyStore } from './agencyStore';
export { useClientPortalStore } from './clientPortalStore';
export { useFinancialStore } from './financialStoreNew';
// initializeFinancialStore is no longer needed - store initializes on first use
export { useOverviewStore } from './overviewStore';
export { useSectionStateStore } from './sectionStateStore';

// Export store types
export type { 
  UserData, 
  AppState, 
  WidgetConfig, 
  DashboardLayout,
  TimeSeriesData,
  AnalyticsMetric,
  ReportConfig,
  GeneratedReport,
  Alert,
  KPIDefinition
} from '../types';