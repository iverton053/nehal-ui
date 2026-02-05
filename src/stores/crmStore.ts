import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { Contact, Activity, CRMAnalytics, CRMInsights, CRMStats } from '../types/crm';
import { crmService } from '../services/crmService';
import { useComprehensiveClientStore } from './comprehensiveClientStore';

// Deals are now managed in external CRMs (HubSpot, Zoho, Salesforce)
// Use the CRM Connections tab to connect and sync deal data

interface CRMStore {
  // State
  contacts: Contact[];
  activities: Activity[];
  analytics: CRMAnalytics | null;
  insights: CRMInsights | null;
  stats: CRMStats | null;
  selectedContact: Contact | null;
  isLoading: boolean;
  error: string | null;
  _updateInterval?: ReturnType<typeof setInterval>;

  // Filters
  contactFilters: {
    status?: string;
    source?: string;
    search?: string;
  };

  // Actions
  loadContacts: () => Promise<void>;
  loadActivities: () => Promise<void>;
  loadAnalytics: () => Promise<void>;
  loadInsights: () => Promise<void>;
  loadStats: () => Promise<void>;

  createContact: (contact: Omit<Contact, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  updateContact: (id: string, updates: Partial<Contact>) => Promise<void>;
  deleteContact: (id: string) => Promise<void>;

  createActivity: (activity: Omit<Activity, 'id' | 'created_at'>) => Promise<void>;
  completeActivity: (id: string) => Promise<void>;

  setSelectedContact: (contact: Contact | null) => void;
  setContactFilters: (filters: Partial<CRMStore['contactFilters']>) => void;
  clearError: () => void;

  // Real-time updates
  startRealTimeUpdates: () => void;
  stopRealTimeUpdates: () => void;
}

export const useCRMStore = create<CRMStore>()(
  subscribeWithSelector((set, get) => ({
    // Initial state
    // Note: Deals are now managed in external CRMs (HubSpot, Zoho, Salesforce)
    contacts: [],
    activities: [],
    analytics: null,
    insights: null,
    stats: null,
    selectedContact: null,
    isLoading: false,
    error: null,
    contactFilters: {},

    // Load data actions
    // SECURITY: Include clientId for multi-tenant isolation
    loadContacts: async () => {
      set({ isLoading: true, error: null });
      try {
        const clientId = useComprehensiveClientStore.getState().selectedClientId;
        const filters = { ...get().contactFilters, clientId: clientId || undefined };
        const contacts = await crmService.getContacts(filters);
        set({ contacts, isLoading: false });
      } catch (error) {
        set({ error: 'Failed to load contacts', isLoading: false });
        console.error('Error loading contacts:', error);
      }
    },

    loadActivities: async () => {
      set({ isLoading: true, error: null });
      try {
        const activities = await crmService.getActivities();
        set({ activities, isLoading: false });
      } catch (error) {
        set({ error: 'Failed to load activities', isLoading: false });
        console.error('Error loading activities:', error);
      }
    },

    loadAnalytics: async () => {
      try {
        const analytics = await crmService.getCRMAnalytics();
        set({ analytics });
      } catch (error) {
        console.error('Error loading analytics:', error);
      }
    },

    loadInsights: async () => {
      try {
        const insights = await crmService.getCRMInsights();
        set({ insights });
      } catch (error) {
        console.error('Error loading insights:', error);
      }
    },

    loadStats: async () => {
      try {
        const stats = await crmService.getCRMStats();
        set({ stats });
      } catch (error) {
        console.error('Error loading stats:', error);
      }
    },

    // Contact actions
    createContact: async (contactData) => {
      set({ isLoading: true, error: null });
      try {
        const contact = await crmService.createContact(contactData);
        set(state => ({
          contacts: [contact, ...state.contacts],
          isLoading: false
        }));
      } catch (error) {
        set({ error: 'Failed to create contact', isLoading: false });
        throw error;
      }
    },

    updateContact: async (id, updates) => {
      set({ isLoading: true, error: null });
      try {
        const updatedContact = await crmService.updateContact(id, updates);
        set(state => ({
          contacts: state.contacts.map(c => c.id === id ? updatedContact : c),
          selectedContact: state.selectedContact?.id === id ? updatedContact : state.selectedContact,
          isLoading: false
        }));
      } catch (error) {
        set({ error: 'Failed to update contact', isLoading: false });
        throw error;
      }
    },

    deleteContact: async (id) => {
      set({ isLoading: true, error: null });
      try {
        await crmService.deleteContact(id);
        set(state => ({
          contacts: state.contacts.filter(c => c.id !== id),
          selectedContact: state.selectedContact?.id === id ? null : state.selectedContact,
          isLoading: false
        }));
      } catch (error) {
        set({ error: 'Failed to delete contact', isLoading: false });
        throw error;
      }
    },

    // Activity actions
    createActivity: async (activityData) => {
      set({ isLoading: true, error: null });
      try {
        const activity = await crmService.createActivity(activityData);
        set(state => ({
          activities: [activity, ...state.activities],
          isLoading: false
        }));
      } catch (error) {
        set({ error: 'Failed to create activity', isLoading: false });
        throw error;
      }
    },

    completeActivity: async (id) => {
      set({ isLoading: true, error: null });
      try {
        const completedActivity = await crmService.completeActivity(id);
        set(state => ({
          activities: state.activities.map(a =>
            a.id === id ? completedActivity : a
          ),
          isLoading: false
        }));
      } catch (error) {
        set({ error: 'Failed to complete activity', isLoading: false });
        throw error;
      }
    },

    // Selection actions
    setSelectedContact: (contact) => set({ selectedContact: contact }),

    // Filter actions
    setContactFilters: (filters) => {
      set(state => ({ contactFilters: { ...state.contactFilters, ...filters } }));
      get().loadContacts();
    },

    clearError: () => set({ error: null }),

    // Real-time updates - properly managed interval
    startRealTimeUpdates: () => {
      // Clear any existing interval first to prevent duplicates
      get().stopRealTimeUpdates();

      // Set up periodic updates
      const interval = setInterval(() => {
        get().loadStats();
        get().loadInsights();
      }, 30000); // Update every 30 seconds

      // Store interval ID for cleanup
      set({ _updateInterval: interval });
    },

    stopRealTimeUpdates: () => {
      const state = get();
      if (state._updateInterval) {
        clearInterval(state._updateInterval);
        set({ _updateInterval: undefined });
      }
    }
  }))
);

// Cleanup function to be called when app unmounts
export const cleanupCRMStore = () => {
  const store = useCRMStore.getState();
  store.stopRealTimeUpdates();
};

// Auto-load initial data when store is first used
// DISABLED: This was causing cascading API calls on dashboard load
// Data should be loaded explicitly when the CRM page is visited
// useCRMStore.subscribe(
//   (state) => state.contacts.length === 0 && !state.isLoading,
//   (shouldLoad) => {
//     if (shouldLoad) {
//       const store = useCRMStore.getState();
//       store.loadContacts();
//       store.loadActivities();
//       store.loadAnalytics();
//       store.loadInsights();
//       store.loadStats();
//       store.startRealTimeUpdates();
//     }
//   },
//   { fireImmediately: true }
// );

// SECURITY: Auto-refresh CRM data when selected client changes for tenant isolation
// MODIFIED: Defer loading to prevent blocking during dashboard initialization
let clientChangeTimeout: NodeJS.Timeout | null = null;
useComprehensiveClientStore.subscribe(
  (state) => state.selectedClientId,
  (selectedClientId, previousClientId) => {
    // Only refresh if client actually changed (not initial load)
    if (previousClientId !== undefined && selectedClientId !== previousClientId) {
      console.log('[CRMStore] Client changed, will refresh CRM data for tenant isolation');

      // Clear any pending refresh
      if (clientChangeTimeout) {
        clearTimeout(clientChangeTimeout);
      }

      // Defer the refresh to avoid blocking the UI
      clientChangeTimeout = setTimeout(() => {
        const store = useCRMStore.getState();
        // Only load if CRM page is likely being viewed (has existing data)
        if (store.contacts.length > 0) {
          store.loadContacts();
          store.loadActivities();
          store.loadAnalytics();
          store.loadInsights();
          store.loadStats();
        }
      }, 1000);
    }
  }
);