import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

/**
 * Fetch API liveness status from `/api/v1/health`.
 */
export function useHealthQuery() {
  return useQuery({
    queryKey: ['system', 'health'],
    queryFn: () => apiRequest('/health'),
    retry: false,
  });
}

/**
 * Fetch API + MongoDB readiness status from `/api/v1/ready`.
 */
export function useReadinessQuery() {
  return useQuery({
    queryKey: ['system', 'ready'],
    queryFn: () => apiRequest('/ready'),
    retry: false,
  });
}
