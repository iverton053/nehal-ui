import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface WidgetDefaults {
  // Company/Agency Info
  companyUrl: string;
  companyDomain: string;
  companyName: string;
  industry: string;

  // SEO Defaults
  targetKeywords: string[];
  location: string;

  // Competitor Info
  competitorUrls: string[];

  // Business Metrics
  monthlyRevenue: string;
  websiteVisits: string;
  conversionRate: string;
  customerRetention: string;

  // Social Media
  socialPlatforms: string[];
}

interface WidgetDefaultsStore {
  defaults: WidgetDefaults;
  isInitialized: boolean;
  setDefaults: (defaults: Partial<WidgetDefaults>) => void;
  getDefault: <K extends keyof WidgetDefaults>(key: K) => WidgetDefaults[K];
  initializeDefaults: () => void;
}

export const useWidgetDefaultsStore = create<WidgetDefaultsStore>()(
  persist(
    (set, get) => ({
      defaults: {
        companyUrl: '',
        companyDomain: '',
        companyName: '',
        industry: '',
        targetKeywords: [],
        location: '',
        competitorUrls: [],
        monthlyRevenue: '',
        websiteVisits: '',
        conversionRate: '',
        customerRetention: '',
        socialPlatforms: []
      },
      isInitialized: false,

      setDefaults: (newDefaults) => {
        set((state) => ({
          defaults: { ...state.defaults, ...newDefaults },
          isInitialized: true
        }));
      },

      getDefault: (key) => {
        return get().defaults[key];
      },

      initializeDefaults: () => {
        set({ isInitialized: true });
      }
    }),
    {
      name: 'widget-defaults-storage'
    }
  )
);
