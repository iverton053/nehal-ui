import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

/**
 * Form Persistence Store
 *
 * Persists form data across section switches in the dashboard.
 * Uses sessionStorage so drafts don't persist across browser sessions.
 *
 * Each form is identified by a unique formKey (e.g., 'ai-script-generator', 'blog-post-generator')
 */

interface FormDraft {
  data: Record<string, any>;
  timestamp: number;
  isDirty: boolean;
}

interface FormPersistenceState {
  drafts: Record<string, FormDraft>;

  // Actions
  saveDraft: (formKey: string, data: Record<string, any>) => void;
  getDraft: (formKey: string) => Record<string, any> | null;
  clearDraft: (formKey: string) => void;
  clearAllDrafts: () => void;
  hasDraft: (formKey: string) => boolean;
  markClean: (formKey: string) => void;
  isDirty: (formKey: string) => boolean;

  // Persistence
  loadFromStorage: () => void;
  saveToStorage: () => void;
}

const STORAGE_KEY = 'iverton_form_drafts';
const DRAFT_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

// Helper to check if draft is expired
const isDraftExpired = (timestamp: number): boolean => {
  return Date.now() - timestamp > DRAFT_EXPIRY_MS;
};

export const useFormPersistenceStore = create<FormPersistenceState>()(
  subscribeWithSelector((set, get) => ({
    drafts: {},

    saveDraft: (formKey: string, data: Record<string, any>) => {
      const { drafts } = get();
      const newDrafts = {
        ...drafts,
        [formKey]: {
          data,
          timestamp: Date.now(),
          isDirty: true,
        },
      };
      set({ drafts: newDrafts });
      get().saveToStorage();
    },

    getDraft: (formKey: string) => {
      const { drafts } = get();
      const draft = drafts[formKey];

      if (!draft) return null;

      // Check if draft is expired
      if (isDraftExpired(draft.timestamp)) {
        get().clearDraft(formKey);
        return null;
      }

      return draft.data;
    },

    clearDraft: (formKey: string) => {
      const { drafts } = get();
      const newDrafts = { ...drafts };
      delete newDrafts[formKey];
      set({ drafts: newDrafts });
      get().saveToStorage();
    },

    clearAllDrafts: () => {
      set({ drafts: {} });
      try {
        sessionStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        console.warn('Failed to clear form drafts from storage:', error);
      }
    },

    hasDraft: (formKey: string) => {
      const { drafts } = get();
      const draft = drafts[formKey];
      return draft !== undefined && !isDraftExpired(draft.timestamp);
    },

    markClean: (formKey: string) => {
      const { drafts } = get();
      if (drafts[formKey]) {
        const newDrafts = {
          ...drafts,
          [formKey]: {
            ...drafts[formKey],
            isDirty: false,
          },
        };
        set({ drafts: newDrafts });
        get().saveToStorage();
      }
    },

    isDirty: (formKey: string) => {
      const { drafts } = get();
      return drafts[formKey]?.isDirty ?? false;
    },

    loadFromStorage: () => {
      try {
        const stored = sessionStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as Record<string, FormDraft>;

          // Filter out expired drafts
          const validDrafts: Record<string, FormDraft> = {};
          for (const [key, draft] of Object.entries(parsed)) {
            if (!isDraftExpired(draft.timestamp)) {
              validDrafts[key] = draft;
            }
          }

          set({ drafts: validDrafts });
        }
      } catch (error) {
        console.warn('Failed to load form drafts from storage:', error);
      }
    },

    saveToStorage: () => {
      try {
        const { drafts } = get();
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
      } catch (error) {
        console.warn('Failed to save form drafts to storage:', error);
      }
    },
  }))
);

// Load drafts from storage on store creation
useFormPersistenceStore.getState().loadFromStorage();

// Auto-save on draft changes (debounced via subscribeWithSelector)
useFormPersistenceStore.subscribe(
  (state) => state.drafts,
  () => {
    useFormPersistenceStore.getState().saveToStorage();
  },
  { fireImmediately: false }
);
