import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { N8N_CONFIG } from '../config/integrations';
import { getAuthToken } from '../utils/authStorage';

export interface AutomationResult {
  id: string;
  type: string;
  name: string;
  data: any;
  timestamp: Date;
  status: 'fresh' | 'stale' | 'loading' | 'error';
  refreshInterval: number; // in minutes
  icon: string;
  color: string;
  lastError?: string;
  
  // Enhanced widget integration fields
  widgetType?: string;
  category: string;
  description: string;
  features: string[];
  webhookEndpoint: string;
  executionCount: number;
  successRate: number;
  averageExecutionTime: number;
  lastExecution?: Date;
  isWidgetLinked: boolean;
  
  // Advanced analytics
  insights?: {
    trend: 'improving' | 'declining' | 'stable';
    score: number;
    recommendations: string[];
    alerts: string[];
  };
  
  // Scheduling and automation
  schedule?: {
    enabled: boolean;
    frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
    nextRun?: Date;
  };
}

export interface UserProfile {
  defaultDomain: string;
  companyName: string;
  industry: string;
  competitors: string[];
  keywords: string[];
  socialAccounts: {
    platform: string;
    handle: string;
  }[];
  lastUpdated: Date;
  isSetupComplete: boolean;
}

export interface AutomationHubState {
  userProfile: UserProfile;
  automationResults: Record<string, AutomationResult>;
  isHubOpen: boolean;
  isSetupOpen: boolean;
  lastGlobalRefresh: Date | null;
  
  // Enhanced state
  activeAutomationView: 'grid' | 'list' | 'categories';
  selectedCategory: string | null;
  automationMetrics: {
    totalExecutions: number;
    successfulExecutions: number;
    failedExecutions: number;
    averageExecutionTime: number;
    timeSaved: number;
  };
  
  // Actions
  setUserProfile: (profile: Partial<UserProfile>) => void;
  completeSetup: () => void;
  updateAutomationResult: (result: AutomationResult) => void;
  refreshAutomation: (automationId: string) => void;
  refreshAllAutomations: () => void;
  markAsStale: (automationId: string) => void;
  toggleHub: (isOpen?: boolean) => void;
  toggleSetup: (isOpen?: boolean) => void;
  getStaleAutomations: () => AutomationResult[];
  getFreshData: (automationType: string) => AutomationResult | null;
  
  // Enhanced actions
  setActiveView: (view: 'grid' | 'list' | 'categories') => void;
  setSelectedCategory: (category: string | null) => void;
  linkWidgetData: (automationId: string, widgetData: any) => void;
  scheduleAutomation: (automationId: string, schedule: AutomationResult['schedule']) => void;
  getAutomationsByCategory: (category: string) => AutomationResult[];
  getAutomationInsights: () => any;
  updateMetrics: () => void;
}

const defaultUserProfile: UserProfile = {
  defaultDomain: '',
  companyName: '',
  industry: '',
  competitors: [],
  keywords: [],
  socialAccounts: [],
  lastUpdated: new Date(),
  isSetupComplete: false,
};

// Enhanced automation types integrating widgets and workflows
// Webhook endpoints map to keys in N8N_CONFIG.webhooks
const AUTOMATION_CONFIGS = {
  'seo-analysis': {
    name: 'SEO Ranking Tracker',
    icon: 'TrendingUp',
    color: 'from-green-500 to-green-700',
    refreshInterval: 60,
    widgetType: 'SEORankingWidget',
    category: 'SEO',
    description: 'Track keyword rankings, SERP features, and competitor positions',
    features: ['Keyword tracking', 'SERP analysis', 'Competitor monitoring', 'Position trends'],
    webhookEndpoint: N8N_CONFIG.webhooks.keywordRankTracker
  },
  'keyword-research': {
    name: 'Keyword Research Analysis',
    icon: 'Search',
    color: 'from-blue-500 to-blue-700',
    refreshInterval: 180,
    widgetType: 'KeywordResearchWidget',
    category: 'SEO',
    description: 'AI-powered keyword opportunities and search intent analysis',
    features: ['Keyword discovery', 'Intent analysis', 'Difficulty scoring', 'Opportunity mapping'],
    webhookEndpoint: N8N_CONFIG.webhooks.keywordResearchSerp
  },
  'content-gap-analysis': {
    name: 'Content Gap Analysis',
    icon: 'FileText',
    color: 'from-purple-500 to-purple-700',
    refreshInterval: 240,
    widgetType: 'ContentGapAnalysisWidget',
    category: 'Content',
    description: 'Identify content opportunities vs competitors',
    features: ['Gap identification', 'Topic suggestions', 'Competitor analysis', 'Content scoring'],
    webhookEndpoint: N8N_CONFIG.webhooks.contentGapAnalyzer
  },
  'backlink-analysis': {
    name: 'Backlink Analysis',
    icon: 'Link',
    color: 'from-teal-500 to-teal-700',
    refreshInterval: 360,
    widgetType: 'BacklinkAnalysisWidget',
    category: 'SEO',
    description: 'Monitor backlink profiles and link-building opportunities',
    features: ['Link monitoring', 'Quality assessment', 'Competitor links', 'Outreach targets'],
    webhookEndpoint: N8N_CONFIG.webhooks.backlinkAnalysis
  },
  'tech-stack-analysis': {
    name: 'Tech Stack Intelligence',
    icon: 'Cpu',
    color: 'from-indigo-500 to-indigo-700',
    refreshInterval: 720,
    widgetType: 'TechStackAnalyzerWidget',
    category: 'Intelligence',
    description: 'Analyze competitor technology stacks and trends',
    features: ['Technology detection', 'Stack comparison', 'Trend analysis', 'Migration tracking'],
    webhookEndpoint: N8N_CONFIG.webhooks.competitorTechStack
  },
  'social-media-trends': {
    name: 'Social Media Trends',
    icon: 'Hash',
    color: 'from-pink-500 to-pink-700',
    refreshInterval: 30,
    widgetType: 'TrendingHashtagsWidget',
    category: 'Social Media',
    description: 'Track trending hashtags and social media performance',
    features: ['Hashtag tracking', 'Trend analysis', 'Engagement metrics', 'Viral content detection'],
    webhookEndpoint: N8N_CONFIG.webhooks.hashtagAnalyzer
  },
  'market-intelligence': {
    name: 'Market Intelligence',
    icon: 'BarChart3',
    color: 'from-orange-500 to-orange-700',
    refreshInterval: 480,
    widgetType: 'MarketTrendWidget',
    category: 'Intelligence',
    description: 'Market trends and competitive intelligence analysis',
    features: ['Market analysis', 'Trend forecasting', 'Competitive landscape', 'Opportunity scoring'],
    webhookEndpoint: N8N_CONFIG.webhooks.marketTrendGlobal
  },
  'automation-workflows': {
    name: 'Workflow Automation',
    icon: 'Zap',
    color: 'from-yellow-500 to-yellow-700',
    refreshInterval: 60,
    widgetType: 'AutomationWidget',
    category: 'Automation',
    description: 'Manage and monitor n8n workflow automations',
    features: ['Workflow management', 'Execution monitoring', 'Performance tracking', 'Error handling'],
    webhookEndpoint: N8N_CONFIG.webhooks.performanceAnalytics
  }
};

export const useAutomationHubStore = create<AutomationHubState>()(
  persist(
    (set, get) => ({
      userProfile: defaultUserProfile,
      automationResults: {},
      isHubOpen: false,
      isSetupOpen: false,
      lastGlobalRefresh: null,
      
      // Enhanced state initialization
      activeAutomationView: 'grid',
      selectedCategory: null,
      automationMetrics: {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        averageExecutionTime: 0,
        timeSaved: 0,
      },

      setUserProfile: (profile) => {
        set((state) => ({
          userProfile: {
            ...state.userProfile,
            ...profile,
            lastUpdated: new Date(),
          },
        }));
      },

      completeSetup: () => {
        set((state) => ({
          userProfile: {
            ...state.userProfile,
            isSetupComplete: true,
            lastUpdated: new Date(),
          },
          isSetupOpen: false,
        }));
      },

      updateAutomationResult: (result) => {
        set((state) => ({
          automationResults: {
            ...state.automationResults,
            [result.id]: {
              ...result,
              timestamp: new Date(result.timestamp),
            },
          },
        }));
      },

      refreshAutomation: async (automationId) => {
        const state = get();
        const automation = state.automationResults[automationId];

        if (!automation) return;

        // Set loading status
        set((state) => ({
          automationResults: {
            ...state.automationResults,
            [automationId]: {
              ...automation,
              status: 'loading',
            },
          },
        }));

        try {
          // Call actual backend API which proxies to n8n
          const API_URL = '';
          const token = getAuthToken();

          const response = await fetch(`${API_URL}/api/automations/${automation.type}/execute`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': token ? `Bearer ${token}` : '',
            },
            body: JSON.stringify({
              domain: state.userProfile.defaultDomain,
              competitors: state.userProfile.competitors,
              keywords: state.userProfile.keywords,
            }),
          });

          if (!response.ok) {
            throw new Error(`API call failed: ${response.status}`);
          }

          const result = await response.json();

          set((state) => ({
            automationResults: {
              ...state.automationResults,
              [automationId]: {
                ...automation,
                data: result.data || null,
                timestamp: new Date(),
                status: 'fresh',
                lastError: undefined,
                executionCount: (automation.executionCount || 0) + 1,
                lastExecution: new Date(),
              },
            },
          }));
        } catch (error) {
          set((state) => ({
            automationResults: {
              ...state.automationResults,
              [automationId]: {
                ...automation,
                status: 'error',
                lastError: error instanceof Error ? error.message : 'Unknown error',
              },
            },
          }));
        }
      },

      refreshAllAutomations: async () => {
        const state = get();
        const automations = Object.values(state.automationResults);
        
        set({ lastGlobalRefresh: new Date() });
        
        // Refresh all automations in parallel
        await Promise.all(
          automations.map(automation => state.refreshAutomation(automation.id))
        );
      },

      markAsStale: (automationId) => {
        set((state) => {
          const automation = state.automationResults[automationId];
          if (!automation) return state;

          return {
            automationResults: {
              ...state.automationResults,
              [automationId]: {
                ...automation,
                status: 'stale',
              },
            },
          };
        });
      },

      toggleHub: (isOpen) => {
        set((state) => ({
          isHubOpen: isOpen !== undefined ? isOpen : !state.isHubOpen,
        }));
      },

      toggleSetup: (isOpen) => {
        set((state) => ({
          isSetupOpen: isOpen !== undefined ? isOpen : !state.isSetupOpen,
        }));
      },

      getStaleAutomations: () => {
        const state = get();
        return Object.values(state.automationResults).filter(
          automation => automation.status === 'stale' || isDataStale(automation)
        );
      },

      getFreshData: (automationType) => {
        const state = get();
        return Object.values(state.automationResults).find(
          automation => automation.type === automationType && automation.status === 'fresh'
        ) || null;
      },

      // Enhanced action implementations
      setActiveView: (view) => {
        set({ activeAutomationView: view });
      },

      setSelectedCategory: (category) => {
        set({ selectedCategory: category });
      },

      linkWidgetData: (automationId, widgetData) => {
        set((state) => {
          const automation = state.automationResults[automationId];
          if (!automation) return state;

          return {
            automationResults: {
              ...state.automationResults,
              [automationId]: {
                ...automation,
                data: { ...automation.data, ...widgetData },
                isWidgetLinked: true,
                timestamp: new Date(),
                status: 'fresh' as const,
              },
            },
          };
        });
      },

      scheduleAutomation: (automationId, schedule) => {
        set((state) => {
          const automation = state.automationResults[automationId];
          if (!automation) return state;

          return {
            automationResults: {
              ...state.automationResults,
              [automationId]: {
                ...automation,
                schedule,
              },
            },
          };
        });
      },

      getAutomationsByCategory: (category) => {
        const state = get();
        return Object.values(state.automationResults).filter(
          automation => automation.category === category
        );
      },

      getAutomationInsights: () => {
        const state = get();
        const automations = Object.values(state.automationResults);
        
        return {
          totalAutomations: automations.length,
          activeAutomations: automations.filter(a => a.status === 'fresh').length,
          categories: [...new Set(automations.map(a => a.category))],
          topPerformers: automations
            .filter(a => a.successRate > 90)
            .sort((a, b) => b.successRate - a.successRate)
            .slice(0, 5),
          needsAttention: automations
            .filter(a => a.status === 'error' || a.successRate < 70)
            .length,
        };
      },

      updateMetrics: () => {
        try {
          const state = get();
          const automations = Object.values(state.automationResults);
          
          if (automations.length === 0) {
            console.log('No automations to calculate metrics for');
            return;
          }
          
          const totalExecutions = automations.reduce((sum, a) => sum + (a.executionCount || 0), 0);
          const successfulExecutions = automations.reduce((sum, a) => {
            const execCount = a.executionCount || 0;
            const successRate = a.successRate || 0;
            return sum + Math.floor(execCount * (successRate / 100));
          }, 0);
          const averageExecutionTime = automations.length > 0 
            ? automations.reduce((sum, a) => sum + (a.averageExecutionTime || 0), 0) / automations.length 
            : 0;
          
          set({
            automationMetrics: {
              totalExecutions,
              successfulExecutions,
              failedExecutions: totalExecutions - successfulExecutions,
              averageExecutionTime,
              timeSaved: Math.floor(totalExecutions * 15 / 60), // Assume 15 minutes saved per execution
            }
          });
          
          console.log('Metrics updated:', { totalExecutions, successfulExecutions, averageExecutionTime });
        } catch (error) {
          console.error('Error updating metrics:', error);
        }
      },
    }),
    {
      name: 'automation-hub-storage',
      partialize: (state) => ({
        userProfile: state.userProfile,
        automationResults: state.automationResults,
        lastGlobalRefresh: state.lastGlobalRefresh,
      }),
    }
  )
);

// Helper function to check if data is stale
function isDataStale(automation: AutomationResult): boolean {
  const now = new Date();
  const dataAge = (now.getTime() - new Date(automation.timestamp).getTime()) / (1000 * 60); // in minutes
  return dataAge > automation.refreshInterval;
}


// Initialize default automations - no mock data, just structure
export const initializeDefaultAutomations = () => {
  try {
    const store = useAutomationHubStore.getState();

    Object.entries(AUTOMATION_CONFIGS).forEach(([type, config]) => {
      const automationId = `${type}-default`;

      if (!store.automationResults[automationId]) {
        store.updateAutomationResult({
          id: automationId,
          type,
          name: config.name,
          data: null,
          timestamp: new Date(),
          status: 'stale',
          refreshInterval: config.refreshInterval,
          icon: config.icon,
          color: config.color,
          widgetType: config.widgetType,
          category: config.category,
          description: config.description,
          features: config.features,
          webhookEndpoint: config.webhookEndpoint,
          executionCount: 0,
          successRate: 0,
          averageExecutionTime: 0,
          lastExecution: undefined,
          isWidgetLinked: false,
          insights: {
            trend: 'stable',
            score: 0,
            recommendations: [],
            alerts: [],
          },
          schedule: {
            enabled: false,
            frequency: 'daily',
            nextRun: undefined,
          },
        });
      }
    });

    store.updateMetrics();
  } catch (error) {
    console.error('Error initializing default automations:', error);
  }
};