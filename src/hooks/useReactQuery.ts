import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../services/api';

// Query keys for cache management
export const queryKeys = {
  analytics: (range: string) => ['analytics', range] as const,
  customers: ['customers'] as const,
  automations: ['automations'] as const,
  campaigns: ['campaigns'] as const,
  leads: ['leads'] as const,
  notifications: ['notifications'] as const,
  dashboard: ['dashboard'] as const,
};

// Generic fetch function
async function fetchData<T>(endpoint: string): Promise<T> {
  const response = await apiClient.get(endpoint);
  return response.data;
}

// Analytics hook with caching
export function useAnalyticsQuery(range: string = '24h') {
  return useQuery({
    queryKey: queryKeys.analytics(range),
    queryFn: () => fetchData(`/api/analytics?range=${range}`),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 2 * 60 * 1000, // Refetch every 2 minutes
  });
}

// Customers hook with caching
export function useCustomersQuery() {
  return useQuery({
    queryKey: queryKeys.customers,
    queryFn: () => fetchData('/api/customers'),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

// Automations hook with shorter cache
export function useAutomationsQuery() {
  return useQuery({
    queryKey: queryKeys.automations,
    queryFn: () => fetchData('/api/automations'),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 10 * 1000, // Refetch every 10 seconds
  });
}

// Campaigns hook
export function useCampaignsQuery() {
  return useQuery({
    queryKey: queryKeys.campaigns,
    queryFn: () => fetchData('/api/campaigns'),
    staleTime: 5 * 60 * 1000,
  });
}

// Leads hook
export function useLeadsQuery() {
  return useQuery({
    queryKey: queryKeys.leads,
    queryFn: () => fetchData('/api/leads'),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
}

// Dashboard data hook (combines multiple queries)
export function useDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: () => fetchData('/api/dashboard'),
    staleTime: 5 * 60 * 1000,
  });
}

// Mutation hook for creating/updating data
export function useCreateMutation<TData, TVariables>(
  endpoint: string,
  invalidateKeys: readonly unknown[][]
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: TVariables) =>
      apiClient.post(endpoint, variables).then((res) => res.data as TData),
    onSuccess: () => {
      // Invalidate related queries to refetch fresh data
      invalidateKeys.forEach((key) => {
        queryClient.invalidateQueries({ queryKey: key });
      });
    },
  });
}

// Hook to prefetch data
export function usePrefetch() {
  const queryClient = useQueryClient();

  return {
    prefetchAnalytics: (range: string) =>
      queryClient.prefetchQuery({
        queryKey: queryKeys.analytics(range),
        queryFn: () => fetchData(`/api/analytics?range=${range}`),
      }),
    prefetchCustomers: () =>
      queryClient.prefetchQuery({
        queryKey: queryKeys.customers,
        queryFn: () => fetchData('/api/customers'),
      }),
  };
}

// Hook to invalidate cache
export function useInvalidateCache() {
  const queryClient = useQueryClient();

  return {
    invalidateAnalytics: () =>
      queryClient.invalidateQueries({ queryKey: ['analytics'] }),
    invalidateCustomers: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.customers }),
    invalidateAll: () => queryClient.invalidateQueries(),
  };
}
