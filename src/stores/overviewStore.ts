import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

// Data freshness status
export type DataFreshness = 'fresh' | 'stale' | 'loading' | 'error' | 'no-data';

// Types for the overview metrics
export interface OverviewMetrics {
  // Communication metrics
  communication: {
    unreadMessages: number;
    totalConversations: number;
    upcomingMeetings: number;
    completedMeetings: number;
    activeCheckIns: number;
    checkInResponseRate: number;
  };
  
  // Marketing metrics
  marketing: {
    activeCampaigns: number;
    emailCampaigns: number;
    socialPosts: number;
    adCampaigns: number;
    emailOpenRate: number;
    socialEngagement: number;
    adSpend: number;
    adImpressions: number;
  };
  
  // Business metrics
  business: {
    totalClients: number;
    activeClients: number;
    newClientsThisMonth: number;
    clientRetentionRate: number;
    revenue: number;
    revenueGrowth: number;
    monthlyRecurringRevenue: number;
  };
  
  // Analytics metrics
  analytics: {
    websiteVisitors: number;
    pageViews: number;
    conversionRate: number;
    averageSessionDuration: number;
    bounceRate: number;
    totalLeads: number;
    qualifiedLeads: number;
  };
  
  // Operations metrics
  operations: {
    activeAutomations: number;
    completedAutomations: number;
    failedAutomations: number;
    totalIntegrations: number;
    activeIntegrations: number;
    systemUptime: number;
  };
  
  // Team metrics
  team: {
    totalMembers: number;
    activeMembers: number;
    tasksCompleted: number;
    averageProductivity: number;
  };
  
  // Last updated timestamp
  lastUpdated: Date;
}

export interface DataStatus {
  freshness: DataFreshness;
  lastFetched: Date | null;
  error: string | null;
}

export interface OverviewStore extends OverviewMetrics {
  // Data status for each section
  dataStatus: {
    communication: DataStatus;
    marketing: DataStatus;
    business: DataStatus;
    analytics: DataStatus;
    operations: DataStatus;
    team: DataStatus;
  };

  // Loading states
  isLoading: boolean;
  isFetching: {
    communication: boolean;
    marketing: boolean;
    business: boolean;
    analytics: boolean;
    operations: boolean;
    team: boolean;
  };

  // Actions to update metrics
  updateCommunication: (metrics: Partial<OverviewMetrics['communication']>) => void;
  updateMarketing: (metrics: Partial<OverviewMetrics['marketing']>) => void;
  updateBusiness: (metrics: Partial<OverviewMetrics['business']>) => void;
  updateAnalytics: (metrics: Partial<OverviewMetrics['analytics']>) => void;
  updateOperations: (metrics: Partial<OverviewMetrics['operations']>) => void;
  updateTeam: (metrics: Partial<OverviewMetrics['team']>) => void;

  // Fetch real data from API
  fetchOverviewData: () => Promise<void>;
  fetchCommunicationData: () => Promise<void>;
  fetchMarketingData: () => Promise<void>;
  fetchBusinessData: () => Promise<void>;
  fetchAnalyticsData: () => Promise<void>;
  fetchOperationsData: () => Promise<void>;
  fetchTeamData: () => Promise<void>;

  // Initialize with mock data (for development/demo)
  initializeMockData: () => void;

  // Refresh all data
  refreshAll: () => Promise<void>;

  // Check data freshness
  getDataFreshness: (section: keyof OverviewStore['dataStatus']) => DataFreshness;
  isDataStale: (section: keyof OverviewStore['dataStatus']) => boolean;

  // Get computed metrics
  getTotalActivities: () => number;
  getOverallHealth: () => 'excellent' | 'good' | 'needs-attention' | 'critical';
  getGrowthTrend: () => 'up' | 'down' | 'stable';
  hasAnyData: () => boolean;
}

// Data freshness threshold (5 minutes)
const STALE_THRESHOLD_MS = 5 * 60 * 1000;

const defaultDataStatus: DataStatus = {
  freshness: 'no-data',
  lastFetched: null,
  error: null,
};

export const useOverviewStore = create<OverviewStore>()(
  devtools(
    (set, get) => ({
      // Initial state
      communication: {
        unreadMessages: 0,
        totalConversations: 0,
        upcomingMeetings: 0,
        completedMeetings: 0,
        activeCheckIns: 0,
        checkInResponseRate: 0,
      },
      marketing: {
        activeCampaigns: 0,
        emailCampaigns: 0,
        socialPosts: 0,
        adCampaigns: 0,
        emailOpenRate: 0,
        socialEngagement: 0,
        adSpend: 0,
        adImpressions: 0,
      },
      business: {
        totalClients: 0,
        activeClients: 0,
        newClientsThisMonth: 0,
        clientRetentionRate: 0,
        revenue: 0,
        revenueGrowth: 0,
        monthlyRecurringRevenue: 0,
      },
      analytics: {
        websiteVisitors: 0,
        pageViews: 0,
        conversionRate: 0,
        averageSessionDuration: 0,
        bounceRate: 0,
        totalLeads: 0,
        qualifiedLeads: 0,
      },
      operations: {
        activeAutomations: 0,
        completedAutomations: 0,
        failedAutomations: 0,
        totalIntegrations: 0,
        activeIntegrations: 0,
        systemUptime: 99.9,
      },
      team: {
        totalMembers: 0,
        activeMembers: 0,
        tasksCompleted: 0,
        averageProductivity: 0,
      },
      lastUpdated: new Date(),

      // Data status
      dataStatus: {
        communication: { ...defaultDataStatus },
        marketing: { ...defaultDataStatus },
        business: { ...defaultDataStatus },
        analytics: { ...defaultDataStatus },
        operations: { ...defaultDataStatus },
        team: { ...defaultDataStatus },
      },

      // Loading states
      isLoading: false,
      isFetching: {
        communication: false,
        marketing: false,
        business: false,
        analytics: false,
        operations: false,
        team: false,
      },

      // Actions
      updateCommunication: (metrics) =>
        set((state) => ({
          communication: { ...state.communication, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            communication: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      updateMarketing: (metrics) =>
        set((state) => ({
          marketing: { ...state.marketing, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            marketing: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      updateBusiness: (metrics) =>
        set((state) => ({
          business: { ...state.business, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            business: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      updateAnalytics: (metrics) =>
        set((state) => ({
          analytics: { ...state.analytics, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            analytics: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      updateOperations: (metrics) =>
        set((state) => ({
          operations: { ...state.operations, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            operations: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      updateTeam: (metrics) =>
        set((state) => ({
          team: { ...state.team, ...metrics },
          lastUpdated: new Date(),
          dataStatus: {
            ...state.dataStatus,
            team: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        })),

      // Fetch all overview data from API
      fetchOverviewData: async () => {
        set({ isLoading: true });
        try {
          const response = await fetch('/api/overview/metrics');
          if (!response.ok) throw new Error('Failed to fetch overview data');

          const data = await response.json();

          if (data.success && data.data) {
            const metrics = data.data;
            set({
              communication: metrics.communication || get().communication,
              marketing: metrics.marketing || get().marketing,
              business: metrics.business || get().business,
              analytics: metrics.analytics || get().analytics,
              operations: metrics.operations || get().operations,
              team: metrics.team || get().team,
              lastUpdated: new Date(),
              dataStatus: {
                communication: { freshness: 'fresh', lastFetched: new Date(), error: null },
                marketing: { freshness: 'fresh', lastFetched: new Date(), error: null },
                business: { freshness: 'fresh', lastFetched: new Date(), error: null },
                analytics: { freshness: 'fresh', lastFetched: new Date(), error: null },
                operations: { freshness: 'fresh', lastFetched: new Date(), error: null },
                team: { freshness: 'fresh', lastFetched: new Date(), error: null },
              },
            });
          }
        } catch (error: any) {
          console.error('Failed to fetch overview data:', error);
          // Keep existing data but mark as error
        } finally {
          set({ isLoading: false });
        }
      },

      fetchCommunicationData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, communication: true },
          dataStatus: {
            ...state.dataStatus,
            communication: { ...state.dataStatus.communication, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/communication');
          if (!response.ok) throw new Error('Failed to fetch communication data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateCommunication(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              communication: { freshness: 'error', lastFetched: state.dataStatus.communication.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, communication: false } }));
        }
      },

      fetchMarketingData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, marketing: true },
          dataStatus: {
            ...state.dataStatus,
            marketing: { ...state.dataStatus.marketing, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/marketing');
          if (!response.ok) throw new Error('Failed to fetch marketing data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateMarketing(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              marketing: { freshness: 'error', lastFetched: state.dataStatus.marketing.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, marketing: false } }));
        }
      },

      fetchBusinessData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, business: true },
          dataStatus: {
            ...state.dataStatus,
            business: { ...state.dataStatus.business, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/business');
          if (!response.ok) throw new Error('Failed to fetch business data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateBusiness(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              business: { freshness: 'error', lastFetched: state.dataStatus.business.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, business: false } }));
        }
      },

      fetchAnalyticsData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, analytics: true },
          dataStatus: {
            ...state.dataStatus,
            analytics: { ...state.dataStatus.analytics, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/analytics');
          if (!response.ok) throw new Error('Failed to fetch analytics data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateAnalytics(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              analytics: { freshness: 'error', lastFetched: state.dataStatus.analytics.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, analytics: false } }));
        }
      },

      fetchOperationsData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, operations: true },
          dataStatus: {
            ...state.dataStatus,
            operations: { ...state.dataStatus.operations, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/operations');
          if (!response.ok) throw new Error('Failed to fetch operations data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateOperations(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              operations: { freshness: 'error', lastFetched: state.dataStatus.operations.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, operations: false } }));
        }
      },

      fetchTeamData: async () => {
        set((state) => ({
          isFetching: { ...state.isFetching, team: true },
          dataStatus: {
            ...state.dataStatus,
            team: { ...state.dataStatus.team, freshness: 'loading' },
          },
        }));

        try {
          const response = await fetch('/api/overview/team');
          if (!response.ok) throw new Error('Failed to fetch team data');

          const data = await response.json();
          if (data.success && data.data) {
            get().updateTeam(data.data);
          }
        } catch (error: any) {
          set((state) => ({
            dataStatus: {
              ...state.dataStatus,
              team: { freshness: 'error', lastFetched: state.dataStatus.team.lastFetched, error: error.message },
            },
          }));
        } finally {
          set((state) => ({ isFetching: { ...state.isFetching, team: false } }));
        }
      },

      // Initialize with mock data (for development/demo only)
      initializeMockData: () =>
        set({
          communication: {
            unreadMessages: 7,
            totalConversations: 24,
            upcomingMeetings: 3,
            completedMeetings: 8,
            activeCheckIns: 5,
            checkInResponseRate: 84.2,
          },
          marketing: {
            activeCampaigns: 12,
            emailCampaigns: 5,
            socialPosts: 4,
            adCampaigns: 3,
            emailOpenRate: 28.5,
            socialEngagement: 1847,
            adSpend: 3240,
            adImpressions: 45678,
          },
          business: {
            totalClients: 156,
            activeClients: 134,
            newClientsThisMonth: 12,
            clientRetentionRate: 94.2,
            revenue: 52840,
            revenueGrowth: 8.3,
            monthlyRecurringRevenue: 38200,
          },
          analytics: {
            websiteVisitors: 12845,
            pageViews: 38567,
            conversionRate: 14.7,
            averageSessionDuration: 245,
            bounceRate: 32.4,
            totalLeads: 342,
            qualifiedLeads: 156,
          },
          operations: {
            activeAutomations: 23,
            completedAutomations: 145,
            failedAutomations: 3,
            totalIntegrations: 8,
            activeIntegrations: 7,
            systemUptime: 99.9,
          },
          team: {
            totalMembers: 12,
            activeMembers: 9,
            tasksCompleted: 87,
            averageProductivity: 92.5,
          },
          lastUpdated: new Date(),
          dataStatus: {
            communication: { freshness: 'fresh', lastFetched: new Date(), error: null },
            marketing: { freshness: 'fresh', lastFetched: new Date(), error: null },
            business: { freshness: 'fresh', lastFetched: new Date(), error: null },
            analytics: { freshness: 'fresh', lastFetched: new Date(), error: null },
            operations: { freshness: 'fresh', lastFetched: new Date(), error: null },
            team: { freshness: 'fresh', lastFetched: new Date(), error: null },
          },
        }),

      refreshAll: async () => {
        await get().fetchOverviewData();
      },

      // Check data freshness
      getDataFreshness: (section) => {
        const status = get().dataStatus[section];
        if (!status.lastFetched) return 'no-data';
        if (status.error) return 'error';

        const timeSinceFetch = Date.now() - status.lastFetched.getTime();
        if (timeSinceFetch > STALE_THRESHOLD_MS) return 'stale';
        return 'fresh';
      },

      isDataStale: (section) => {
        const freshness = get().getDataFreshness(section);
        return freshness === 'stale' || freshness === 'no-data';
      },

      // Computed getters
      getTotalActivities: () => {
        const state = get();
        return (
          state.communication.unreadMessages +
          state.communication.upcomingMeetings +
          state.marketing.activeCampaigns +
          state.operations.activeAutomations
        );
      },

      getOverallHealth: () => {
        const state = get();
        const healthScore =
          (state.business.clientRetentionRate +
            state.analytics.conversionRate * 5 +
            state.operations.systemUptime +
            state.team.averageProductivity) / 4;

        if (healthScore >= 90) return 'excellent';
        if (healthScore >= 75) return 'good';
        if (healthScore >= 60) return 'needs-attention';
        return 'critical';
      },

      getGrowthTrend: () => {
        const state = get();
        if (state.business.revenueGrowth > 5) return 'up';
        if (state.business.revenueGrowth < -2) return 'down';
        return 'stable';
      },

      hasAnyData: () => {
        const state = get();
        return Object.values(state.dataStatus).some(
          (status) => status.freshness === 'fresh' || status.lastFetched !== null
        );
      },
    }),
    {
      name: 'overview-store',
    }
  )
);

// Initialize store by fetching real data from API
const initializeStore = async () => {
  try {
    await useOverviewStore.getState().fetchOverviewData();
  } catch (error) {
    console.error('Failed to fetch overview data:', error);
    // Keep default zero values - no mock data fallback
  }
};

// Initialize store
initializeStore();