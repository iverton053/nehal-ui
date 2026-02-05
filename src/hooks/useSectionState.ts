import { useState, useEffect, useCallback, useRef } from 'react';
import { useSectionStateStore } from '../stores/sectionStateStore';

/**
 * useSectionState Hook
 *
 * A drop-in replacement for useState that persists state across section switches.
 * When a component unmounts due to section navigation, its state is saved.
 * When the component remounts, the state is restored.
 *
 * @param sectionKey - Unique key for this state (e.g., 'seo-audit-tool', 'analytics-dashboard')
 * @param initialState - Initial state value or function returning initial state
 * @param options - Configuration options
 * @returns [state, setState, clearPersistedState] - Same as useState but with clear function
 *
 * @example
 * // Simple usage
 * const [result, setResult] = useSectionState('seo-audit-result', null);
 *
 * // With options
 * const [formData, setFormData] = useSectionState('my-form-data', { name: '' }, {
 *   ttl: 60 * 60 * 1000, // 1 hour
 *   saveOnUnmount: true,
 * });
 */

interface UseSectionStateOptions {
  // Time-to-live in milliseconds (default: 30 minutes)
  ttl?: number;
  // Whether to save state when component unmounts (default: true)
  saveOnUnmount?: boolean;
  // Whether to save state on every change (default: true for objects, false for primitives)
  saveOnChange?: boolean;
  // Debounce delay for saving on change in ms (default: 500ms)
  debounceDelay?: number;
}

type SetStateAction<T> = T | ((prevState: T) => T);

export function useSectionState<T>(
  sectionKey: string,
  initialState: T | (() => T),
  options: UseSectionStateOptions = {}
): [T, (value: SetStateAction<T>) => void, () => void] {
  const {
    ttl = 30 * 60 * 1000, // 30 minutes default
    saveOnUnmount = true,
    saveOnChange = true,
    debounceDelay = 500,
  } = options;

  const { saveState, getState, clearState, hasState } = useSectionStateStore();

  // Get initial state - either from persisted storage or from initialState
  const getInitialState = useCallback((): T => {
    const persistedState = getState<T>(sectionKey);
    if (persistedState !== null) {
      return persistedState;
    }
    return typeof initialState === 'function'
      ? (initialState as () => T)()
      : initialState;
  }, [sectionKey, getState, initialState]);

  const [state, setStateInternal] = useState<T>(getInitialState);

  // Track if this is the first render
  const isFirstRender = useRef(true);
  const stateRef = useRef(state);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Keep stateRef updated
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Restore persisted state on mount (handles case where initialState is used first)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      const persistedState = getState<T>(sectionKey);
      if (persistedState !== null) {
        setStateInternal(persistedState);
      }
    }
  }, [sectionKey, getState]);

  // Save state on change (debounced)
  useEffect(() => {
    if (isFirstRender.current || !saveOnChange) {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      saveState(sectionKey, state, ttl);
    }, debounceDelay);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [state, sectionKey, saveState, ttl, saveOnChange, debounceDelay]);

  // Save state on unmount
  useEffect(() => {
    return () => {
      if (saveOnUnmount) {
        // Clear any pending debounced save
        if (debounceTimerRef.current) {
          clearTimeout(debounceTimerRef.current);
        }
        // Save immediately on unmount
        saveState(sectionKey, stateRef.current, ttl);
      }
    };
  }, [sectionKey, saveState, ttl, saveOnUnmount]);

  // Custom setState that works like regular setState
  const setState = useCallback((value: SetStateAction<T>) => {
    setStateInternal((prevState) => {
      const newState = typeof value === 'function'
        ? (value as (prev: T) => T)(prevState)
        : value;
      return newState;
    });
  }, []);

  // Clear persisted state
  const clearPersistedState = useCallback(() => {
    clearState(sectionKey);
  }, [sectionKey, clearState]);

  return [state, setState, clearPersistedState];
}

/**
 * usePersistedState Hook
 *
 * Similar to useSectionState but designed for multiple related state values.
 * Useful for components with many state variables.
 *
 * @example
 * const { state, setState, clearState } = usePersistedState('seo-audit', {
 *   websiteUrl: '',
 *   result: null,
 *   isLoading: false,
 *   expandedSections: { coreWebVitals: true },
 * });
 *
 * setState({ websiteUrl: 'https://example.com' }); // Partial update
 * setState(prev => ({ ...prev, result: newResult })); // Function update
 */

interface UsePersistedStateReturn<T extends object> {
  state: T;
  setState: (updates: Partial<T> | ((prev: T) => Partial<T>)) => void;
  resetState: () => void;
  clearState: () => void;
}

export function usePersistedState<T extends object>(
  sectionKey: string,
  initialState: T,
  options: UseSectionStateOptions = {}
): UsePersistedStateReturn<T> {
  const [state, setFullState, clearPersistedState] = useSectionState<T>(
    sectionKey,
    initialState,
    options
  );

  const setState = useCallback(
    (updates: Partial<T> | ((prev: T) => Partial<T>)) => {
      setFullState((prevState) => {
        const partialUpdates =
          typeof updates === 'function' ? updates(prevState) : updates;
        return { ...prevState, ...partialUpdates };
      });
    },
    [setFullState]
  );

  const resetState = useCallback(() => {
    setFullState(initialState);
  }, [setFullState, initialState]);

  return {
    state,
    setState,
    resetState,
    clearState: clearPersistedState,
  };
}

/**
 * useTabState Hook
 *
 * Specialized hook for persisting tab/section selection within a component.
 *
 * @example
 * const [activeTab, setActiveTab] = useTabState('seo-dashboard-tab', 'overview');
 */
export function useTabState<T extends string>(
  sectionKey: string,
  defaultTab: T
): [T, (tab: T) => void] {
  const [tab, setTab] = useSectionState<T>(`${sectionKey}-active-tab`, defaultTab, {
    ttl: 60 * 60 * 1000, // 1 hour for tab persistence
    debounceDelay: 0, // Save immediately on tab change
  });

  return [tab, setTab];
}

export default useSectionState;
