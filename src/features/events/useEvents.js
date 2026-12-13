import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const eventKeys = {
  all: ['events'],
  list: (filters) => ['events', 'list', filters],
  detail: (id) => ['events', 'detail', id],
  progress: (id) => ['events', 'progress', id],
  leaderboard: (id) => ['events', 'leaderboard', id],
};

export function useEventsQuery({ scope = 'all', category = '', page = 1, limit = 20 } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...eventKeys.list({ scope, category, page, limit }), authStatus],
    enabled: authStatus !== 'checking',
    queryFn: () => {
      const params = new URLSearchParams({
        scope,
        page: String(page),
        limit: String(limit),
      });
      if (category) params.set('category', category);
      return apiRequest(`/events?${params.toString()}`);
    },
  });
}

export function useEventDetailQuery(eventId) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...eventKeys.detail(eventId), authStatus],
    enabled: Boolean(eventId) && authStatus !== 'checking',
    retry: false,
    queryFn: () => apiRequest(`/events/${eventId}`),
  });
}

export function useEventProgressQuery(eventId, { enabled = false } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...eventKeys.progress(eventId), authStatus],
    enabled: Boolean(eventId) && enabled && authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest(`/events/${eventId}/progress`),
  });
}

export function useEventLeaderboardQuery(eventId, { enabled = true } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...eventKeys.leaderboard(eventId), authStatus],
    enabled: Boolean(eventId) && enabled && authStatus !== 'checking',
    retry: false,
    queryFn: () => apiRequest(`/events/${eventId}/leaderboard`),
  });
}

export function useCreateEventMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/events', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useCancelEventMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, reason }) =>
      apiRequest(`/events/${eventId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}

export function useJoinEventMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, leaderboardOptIn = false, reminderSettings }) =>
      apiRequest(`/events/${eventId}/join`, {
        method: 'POST',
        body: JSON.stringify({ leaderboardOptIn, reminderSettings }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: eventKeys.all });
      qc.invalidateQueries({ queryKey: eventKeys.detail(vars.eventId) });
      qc.invalidateQueries({ queryKey: eventKeys.progress(vars.eventId) });
      qc.invalidateQueries({ queryKey: eventKeys.leaderboard(vars.eventId) });
    },
  });
}

export function useLeaveEventMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (eventId) =>
      apiRequest(`/events/${eventId}/leave`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: (_res, eventId) => {
      qc.invalidateQueries({ queryKey: eventKeys.all });
      qc.invalidateQueries({ queryKey: eventKeys.detail(eventId) });
      qc.invalidateQueries({ queryKey: eventKeys.progress(eventId) });
      qc.invalidateQueries({ queryKey: eventKeys.leaderboard(eventId) });
    },
  });
}

export function useUpdateParticipationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ eventId, leaderboardOptIn, reminderSettings }) =>
      apiRequest(`/events/${eventId}/participation`, {
        method: 'PATCH',
        body: JSON.stringify({ leaderboardOptIn, reminderSettings }),
      }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: eventKeys.all });
      qc.invalidateQueries({ queryKey: eventKeys.detail(vars.eventId) });
      qc.invalidateQueries({ queryKey: eventKeys.leaderboard(vars.eventId) });
    },
  });
}
