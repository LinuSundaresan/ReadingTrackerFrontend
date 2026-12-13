import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const notificationKeys = {
  all: ['notifications'],
  list: (filters) => ['notifications', 'list', filters],
  devices: ['notifications', 'devices'],
  preferences: ['notifications', 'preferences'],
};

export function useNotificationsQuery({
  category = '',
  unreadOnly = false,
  page = 1,
  limit = 20,
} = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...notificationKeys.list({ category, unreadOnly, page, limit }), authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams({
        unreadOnly: unreadOnly ? 'true' : 'false',
        page: String(page),
        limit: String(limit),
      });
      if (category) params.set('category', category);
      return apiRequest(`/notifications?${params.toString()}`);
    },
  });
}

export function useDispatchRemindersMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest('/notifications/dispatch', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkNotificationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/notifications/${id}/read`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest('/notifications/read-all', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useDevicesQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...notificationKeys.devices, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/devices'),
  });
}

export function useRegisterDeviceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/devices', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.devices });
    },
  });
}

export function useRemoveDeviceMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (deviceId) =>
      apiRequest(`/devices/${deviceId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.devices });
    },
  });
}

export function useNotificationPreferencesQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...notificationKeys.preferences, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/me/notification-preferences'),
  });
}

export function useUpdateNotificationPreferencesMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates) =>
      apiRequest('/me/notification-preferences', {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: notificationKeys.preferences });
    },
  });
}
