import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const adminKeys = {
  all: ['admin'],
  metrics: ['admin', 'metrics'],
  users: (filters) => ['admin', 'users', filters],
  reports: (filters) => ['admin', 'reports', filters],
  catalogs: ['admin', 'catalogs'],
  campaigns: ['admin', 'campaigns'],
  auditLogs: (filters) => ['admin', 'auditLogs', filters],
};

export function useAdminMetricsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.metrics, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/admin/metrics'),
  });
}

export function useAdminUsersQuery({ q = '', restrictionStatus = 'all', page = 1 } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.users({ q, restrictionStatus, page }), authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams({
        restrictionStatus,
        page: String(page),
        limit: '20',
      });
      if (q) params.set('q', q);
      return apiRequest(`/admin/users?${params.toString()}`);
    },
  });
}

export function useUpdateUserRestrictionMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status, reason }) =>
      apiRequest(`/admin/users/${userId}/restriction`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useCatalogueMergeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceBookId, targetBookId, dryRun }) =>
      apiRequest('/admin/catalogue/merge', {
        method: 'POST',
        body: JSON.stringify({ sourceBookId, targetBookId, dryRun }),
      }),
    onSuccess: (_res, vars) => {
      if (!vars.dryRun) {
        qc.invalidateQueries({ queryKey: adminKeys.all });
        qc.invalidateQueries({ queryKey: ['catalogue'] });
      }
    },
  });
}

export function useAdminReportsQuery({ type = 'all', page = 1 } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.reports({ type, page }), authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams({ type, page: String(page), limit: '25' });
      return apiRequest(`/admin/reports?${params.toString()}`);
    },
  });
}

export function useModerateTargetMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ targetType, targetId, action, reason }) =>
      apiRequest('/admin/moderate', {
        method: 'POST',
        body: JSON.stringify({ targetType, targetId, action, reason }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useAdminCatalogsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.catalogs, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/admin/catalogs'),
  });
}

export function useUpdateAdminTaskMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/tasks/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useUpdateAdminAchievementMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/achievements/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useUpdateAdminRewardRuleMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/reward-rules/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useUpdateAdminThemeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/themes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useCreateAdminDecorationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/admin/decorations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useUpdateAdminDecorationMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/decorations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
      qc.invalidateQueries({ queryKey: ['store'] });
    },
  });
}

export function useUpdateAdminEventMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/admin/events/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useAdminCampaignsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.campaigns, authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => apiRequest('/admin/campaigns'),
  });
}

export function useCreateCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/admin/campaigns', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function usePreviewCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/admin/campaigns/${id}/preview`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useApproveCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/admin/campaigns/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useDispatchCampaignMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/admin/campaigns/${id}/dispatch`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: adminKeys.all });
    },
  });
}

export function useAdminAuditLogsQuery({ action = '', targetType = '', page = 1 } = {}) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...adminKeys.auditLogs({ action, targetType, page }), authStatus],
    enabled: authStatus === 'authenticated',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '25' });
      if (action) params.set('action', action);
      if (targetType) params.set('targetType', targetType);
      return apiRequest(`/admin/audit-logs?${params.toString()}`);
    },
  });
}
