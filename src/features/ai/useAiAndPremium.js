import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const billingKeys = {
  all: ['billing'],
  me: ['billing', 'me'],
};

export const aiKeys = {
  all: ['ai'],
  status: ['ai', 'status'],
  insights: ['premium', 'insights'],
};

export function useBillingMeQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...billingKeys.me, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/billing/me'),
  });
}

export function useSandboxCheckoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ planKey, idempotencyKey }) =>
      apiRequest('/billing/sandbox/checkout', {
        method: 'POST',
        body: JSON.stringify({ planKey, ...(idempotencyKey ? { idempotencyKey } : {}) }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billingKeys.all });
      qc.invalidateQueries({ queryKey: aiKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useCancelSubscriptionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ immediate = true } = {}) =>
      apiRequest('/billing/cancel', {
        method: 'POST',
        body: JSON.stringify({ immediate }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billingKeys.all });
      qc.invalidateQueries({ queryKey: aiKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useRefundSubscriptionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ reason } = {}) =>
      apiRequest('/billing/refund', {
        method: 'POST',
        body: JSON.stringify({ reason: reason || null }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: billingKeys.all });
      qc.invalidateQueries({ queryKey: aiKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useAiStatusQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...aiKeys.status, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/ai/status'),
  });
}

export function useUpdateAiPreferencesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/ai/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: aiKeys.all });
      if (res?.data) {
        qc.setQueryData(aiKeys.status, res);
      }
    },
  });
}

export function useGenerateAiReadingPlanMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/ai/reading-plan', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: aiKeys.all });
    },
  });
}

export function useGenerateAiDiscussionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/ai/discussions', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: aiKeys.all });
    },
  });
}

export function usePremiumInsightsQuery({ enabled = false } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...aiKeys.insights, authStatus],
    enabled: authStatus === 'authenticated' && enabled,
    retry: false,
    queryFn: () => apiRequest('/premium/reports/insights'),
  });
}
