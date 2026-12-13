import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export const ENTRY_TYPE_LABELS = {
  session: 'Reading Session',
  cycle_finish: 'Book Finished',
  task: 'Task Reward',
  milestone: 'Milestone Badge',
  compensation: 'Correction / Adjustment',
};

export const TIER_COLORS = {
  bronze: 'orange',
  silver: 'default',
  gold: 'gold',
  platinum: 'purple',
};

export function useAchievementsMeQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['achievements', 'me'],
    queryFn: () => apiRequest('/achievements/me'),
    enabled,
    retry: false,
  });
}

export function useXpHistoryQuery({ entryType = '', page = 1, limit = 20, enabled = true } = {}) {
  const params = new URLSearchParams();
  if (entryType) params.set('entryType', entryType);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['xp', 'history', { entryType, page, limit }],
    queryFn: () => apiRequest(`/xp/history?${params.toString()}`),
    enabled,
    retry: false,
  });
}

export function useMyLevelQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['level', 'me'],
    queryFn: () => apiRequest('/me/level'),
    enabled,
    retry: false,
  });
}
