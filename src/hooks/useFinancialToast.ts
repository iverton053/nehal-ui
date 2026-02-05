import { useEffect, useRef } from 'react';
import { useFinancialStore } from '../stores/financialStoreNew';
import { useToast } from '../contexts/ToastContext';

/**
 * Hook that automatically shows toast notifications for financial store errors.
 * Should be used once at the Financial section root component.
 */
export const useFinancialToast = () => {
  const { error, clearError } = useFinancialStore();
  const toast = useToast();
  const lastErrorTimestamp = useRef<number | null>(null);

  useEffect(() => {
    // Only show toast if there's a new error (different timestamp)
    if (error.message && error.timestamp && error.timestamp !== lastErrorTimestamp.current) {
      lastErrorTimestamp.current = error.timestamp;

      switch (error.type) {
        case 'error':
          toast.error('Error', error.message);
          break;
        case 'warning':
          toast.warning('Warning', error.message);
          break;
        case 'info':
          toast.info('Info', error.message);
          break;
        default:
          toast.error('Error', error.message);
      }

      // Clear the error after showing toast
      setTimeout(() => {
        clearError();
      }, 100);
    }
  }, [error.message, error.timestamp, error.type, clearError, toast]);

  return { error, clearError };
};

/**
 * Helper hook for showing success toasts manually in components.
 * Use this after successful operations like create, update, delete.
 */
export const useFinancialSuccess = () => {
  const toast = useToast();

  return {
    showSuccess: (title: string, message?: string) => {
      toast.success(title, message);
    },
    showInfo: (title: string, message?: string) => {
      toast.info(title, message);
    },
  };
};

export default useFinancialToast;
