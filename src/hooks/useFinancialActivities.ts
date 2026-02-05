/**
 * useFinancialActivities Hook
 *
 * Fetches and manages financial activities for a CRM contact.
 * Used by FinancialActivityTimeline and other components.
 */

import { useState, useEffect, useCallback } from 'react';
import { communicationCrmSyncService, CRMContactContext } from '../services/communicationCrmSyncService';

type FinancialActivity = NonNullable<CRMContactContext['recentActivities']>[number];

interface UseFinancialActivitiesOptions {
  contactId?: string;
  clientId?: string;
  limit?: number;
  autoFetch?: boolean;
}

interface UseFinancialActivitiesResult {
  activities: FinancialActivity[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  totals: {
    totalReceived: number;
    totalPending: number;
    totalOverdue: number;
  };
}

export function useFinancialActivities(
  options: UseFinancialActivitiesOptions
): UseFinancialActivitiesResult {
  const { contactId, clientId, limit = 20, autoFetch = true } = options;

  const [activities, setActivities] = useState<FinancialActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async () => {
    if (!contactId && !clientId) {
      setActivities([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await communicationCrmSyncService.getFinancialActivities({
        contactId,
        clientId,
        limit
      });

      setActivities(result || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch activities');
      setActivities([]);
    } finally {
      setLoading(false);
    }
  }, [contactId, clientId, limit]);

  // Auto-fetch on mount and when dependencies change
  useEffect(() => {
    if (autoFetch) {
      fetchActivities();
    }
  }, [fetchActivities, autoFetch]);

  // Calculate totals
  const totals = {
    totalReceived: activities
      .filter(a => ['invoice_paid', 'payment_received'].includes(a.metadata?.financialEventType || ''))
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0),
    totalPending: activities
      .filter(a => a.metadata?.financialEventType === 'invoice_sent')
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0),
    totalOverdue: activities
      .filter(a => a.metadata?.financialEventType === 'invoice_overdue')
      .reduce((sum, a) => sum + (a.metadata?.amount || 0), 0)
  };

  return {
    activities,
    loading,
    error,
    refresh: fetchActivities,
    totals
  };
}

export default useFinancialActivities;
