import { useState, useEffect, useCallback, useRef } from 'react';
import { useFormPersistenceStore } from '../stores/formPersistenceStore';

/**
 * Custom hook for persisting form data across section switches.
 *
 * Usage:
 * ```tsx
 * const { formData, setFormData, clearDraft, hasDraft, isDirty } = useFormPersistence(
 *   'ai-script-generator',
 *   initialFormData
 * );
 * ```
 *
 * @param formKey - Unique identifier for the form (e.g., 'ai-script-generator')
 * @param initialData - Default form data to use when no draft exists
 * @param options - Optional configuration
 * @returns Form state and helper functions
 */

interface UseFormPersistenceOptions {
  /** Delay in ms before auto-saving (default: 300ms) */
  debounceMs?: number;
  /** Whether to auto-load draft on mount (default: true) */
  autoLoad?: boolean;
  /** Whether to auto-save on changes (default: true) */
  autoSave?: boolean;
  /** Callback when draft is restored */
  onDraftRestored?: (data: Record<string, any>) => void;
}

export function useFormPersistence<T extends Record<string, any>>(
  formKey: string,
  initialData: T,
  options: UseFormPersistenceOptions = {}
) {
  const {
    debounceMs = 300,
    autoLoad = true,
    autoSave = true,
    onDraftRestored,
  } = options;

  const { saveDraft, getDraft, clearDraft, hasDraft, markClean, isDirty } =
    useFormPersistenceStore();

  // Initialize form data from draft or initial data
  const [formData, setFormDataInternal] = useState<T>(() => {
    if (autoLoad) {
      const draft = getDraft(formKey);
      if (draft) {
        return { ...initialData, ...draft } as T;
      }
    }
    return initialData;
  });

  // Track if component has mounted
  const hasMounted = useRef(false);
  const debounceTimer = useRef<NodeJS.Timeout>();

  // Load draft on mount (for cases where initial state didn't catch it)
  useEffect(() => {
    if (!hasMounted.current && autoLoad) {
      const draft = getDraft(formKey);
      if (draft) {
        const mergedData = { ...initialData, ...draft } as T;
        setFormDataInternal(mergedData);
        onDraftRestored?.(mergedData);
      }
      hasMounted.current = true;
    }
  }, [formKey, autoLoad, getDraft, initialData, onDraftRestored]);

  // Auto-save form data when it changes (debounced)
  useEffect(() => {
    if (!autoSave || !hasMounted.current) return;

    // Clear existing timer
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    // Debounce the save
    debounceTimer.current = setTimeout(() => {
      saveDraft(formKey, formData);
    }, debounceMs);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [formData, formKey, autoSave, debounceMs, saveDraft]);

  // Wrapper for setFormData that also triggers save
  const setFormData = useCallback(
    (
      updater: T | ((prev: T) => T)
    ) => {
      setFormDataInternal((prev) => {
        const newData = typeof updater === 'function' ? updater(prev) : updater;
        return newData;
      });
    },
    []
  );

  // Update a single field
  const updateField = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
    },
    [setFormData]
  );

  // Clear draft and reset to initial data
  const resetForm = useCallback(() => {
    clearDraft(formKey);
    setFormDataInternal(initialData);
  }, [formKey, initialData, clearDraft]);

  // Mark the form as clean (after successful submission)
  const markFormClean = useCallback(() => {
    markClean(formKey);
  }, [formKey, markClean]);

  // Check if current form has unsaved changes
  const hasUnsavedChanges = useCallback(() => {
    return isDirty(formKey);
  }, [formKey, isDirty]);

  // Check if draft exists
  const hasSavedDraft = useCallback(() => {
    return hasDraft(formKey);
  }, [formKey, hasDraft]);

  // Force save immediately (useful before navigation)
  const forceSave = useCallback(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    saveDraft(formKey, formData);
  }, [formKey, formData, saveDraft]);

  return {
    formData,
    setFormData,
    updateField,
    resetForm,
    clearDraft: () => clearDraft(formKey),
    hasDraft: hasSavedDraft,
    isDirty: hasUnsavedChanges,
    markClean: markFormClean,
    forceSave,
  };
}

/**
 * Hook for persisting generated results/output data
 * Useful for keeping generated content when switching sections
 */
export function useResultPersistence<T>(
  resultKey: string,
  initialResult: T | null = null
) {
  const { saveDraft, getDraft, clearDraft, hasDraft } = useFormPersistenceStore();
  const fullKey = `result_${resultKey}`;

  const [result, setResultInternal] = useState<T | null>(() => {
    const draft = getDraft(fullKey);
    return draft ? (draft as T) : initialResult;
  });

  const setResult = useCallback(
    (newResult: T | null) => {
      setResultInternal(newResult);
      if (newResult) {
        saveDraft(fullKey, newResult as Record<string, any>);
      } else {
        clearDraft(fullKey);
      }
    },
    [fullKey, saveDraft, clearDraft]
  );

  const clearResult = useCallback(() => {
    setResultInternal(null);
    clearDraft(fullKey);
  }, [fullKey, clearDraft]);

  const hasResult = useCallback(() => {
    return result !== null || hasDraft(fullKey);
  }, [result, fullKey, hasDraft]);

  return {
    result,
    setResult,
    clearResult,
    hasResult,
  };
}

export default useFormPersistence;
