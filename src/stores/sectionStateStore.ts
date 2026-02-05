import { create } from 'zustand';
import { subscribeWithSelector, persist } from 'zustand/middleware';

/**
 * Section State Store
 * Persists component state when they unmount due to section switching.
 * This solves the issue of losing analysis results, form data, tab selections,
 * and other component state when navigating between dashboard sections.
 */

interface SectionState {
  [sectionKey: string]: {
    data: any;
    timestamp: number;
    expiresAt?: number;
  };
}

interface SectionStateStore {
  // State storage
  states: SectionState;

  // Actions
  saveState: (sectionKey: string, data: any, ttl?: number) => void;
  getState: <T>(sectionKey: string) => T | null;
  clearState: (sectionKey: string) => void;
  clearAllStates: () => void;
  clearExpiredStates: () => void;

  // Utility
  hasState: (sectionKey: string) => boolean;
  getStateTimestamp: (sectionKey: string) => number | null;
}

// Default TTL: 30 minutes (in milliseconds)
const DEFAULT_TTL = 30 * 60 * 1000;

// Maximum TTL: 24 hours
const MAX_TTL = 24 * 60 * 60 * 1000;

export const useSectionStateStore = create<SectionStateStore>()(
  persist(
    subscribeWithSelector((set, get) => ({
      states: {},

      saveState: (sectionKey: string, data: any, ttl: number = DEFAULT_TTL) => {
        const now = Date.now();
        const effectiveTtl = Math.min(ttl, MAX_TTL);

        set((state) => ({
          states: {
            ...state.states,
            [sectionKey]: {
              data,
              timestamp: now,
              expiresAt: now + effectiveTtl,
            },
          },
        }));
      },

      getState: <T>(sectionKey: string): T | null => {
        const { states, clearState } = get();
        const stateEntry = states[sectionKey];

        if (!stateEntry) {
          return null;
        }

        // Check if state has expired
        if (stateEntry.expiresAt && Date.now() > stateEntry.expiresAt) {
          clearState(sectionKey);
          return null;
        }

        return stateEntry.data as T;
      },

      clearState: (sectionKey: string) => {
        set((state) => {
          const newStates = { ...state.states };
          delete newStates[sectionKey];
          return { states: newStates };
        });
      },

      clearAllStates: () => {
        set({ states: {} });
      },

      clearExpiredStates: () => {
        const now = Date.now();
        set((state) => {
          const newStates: SectionState = {};

          Object.entries(state.states).forEach(([key, value]) => {
            if (!value.expiresAt || now <= value.expiresAt) {
              newStates[key] = value;
            }
          });

          return { states: newStates };
        });
      },

      hasState: (sectionKey: string): boolean => {
        const { states } = get();
        const stateEntry = states[sectionKey];

        if (!stateEntry) {
          return false;
        }

        // Check if expired
        if (stateEntry.expiresAt && Date.now() > stateEntry.expiresAt) {
          return false;
        }

        return true;
      },

      getStateTimestamp: (sectionKey: string): number | null => {
        const { states } = get();
        return states[sectionKey]?.timestamp ?? null;
      },
    })),
    {
      name: 'iverton_section_state',
      // Only persist the states object
      partialize: (state) => ({ states: state.states }),
      // Clean up expired states on rehydration
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.clearExpiredStates();
        }
      },
    }
  )
);

// Auto-cleanup expired states every 5 minutes
if (typeof window !== 'undefined') {
  setInterval(() => {
    useSectionStateStore.getState().clearExpiredStates();
  }, 5 * 60 * 1000);
}

export default useSectionStateStore;
