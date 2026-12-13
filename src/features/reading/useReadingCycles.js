import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { getLastOfflineAuthHint, getUserSnapshot, saveUserSnapshot } from '../../services/offlineDb.js';
import { isNetworkError } from '../../services/offlineSync.js';

export const PROGRESS_UNIT_LABELS = {
  page: 'Pages',
  percentage: 'Percentage (%)',
  audio_seconds: 'Audiobook Time (seconds)',
};

export const PROGRESS_UNIT_OPTIONS = Object.entries(PROGRESS_UNIT_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

export const CYCLE_STATUS_LABELS = {
  active: 'Currently Reading',
  completed: 'Completed',
  abandoned: 'Abandoned (DNF)',
};

export function formatDurationSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatCycleProgress(cycle) {
  if (!cycle) return '';
  const pos = Number(cycle.currentPosition ?? 0);
  const total = cycle.total;
  const pct =
    cycle.percentComplete !== null && cycle.percentComplete !== undefined
      ? ` (${cycle.percentComplete}%)`
      : '';

  if (cycle.unit === 'percentage') {
    return `${pos}%`;
  }
  if (cycle.unit === 'audio_seconds') {
    if (total) {
      return `${formatDurationSeconds(pos)} / ${formatDurationSeconds(total)}${pct}`;
    }
    return `${formatDurationSeconds(pos)} (total duration unknown)`;
  }
  if (total) {
    return `Page ${pos} of ${total}${pct}`;
  }
  return `Page ${pos} (total pages unknown)`;
}

export function useReadingCyclesQuery({
  status = '',
  userBookId = '',
  bookId = '',
  page = 1,
  limit = 24,
  enabled = true,
} = {}) {
  const queryClient = useQueryClient();
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (userBookId) params.set('userBookId', userBookId);
  if (bookId) params.set('bookId', bookId);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['readingCycles', { status, userBookId, bookId, page, limit }],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;
      const snapKind = `cycles:${status || 'all'}:${userBookId || 'all'}:${bookId || 'all'}:${page}`;
      try {
        const res = await apiRequest(`/reading/cycles?${params.toString()}`);
        if (userId && res?.data) {
          saveUserSnapshot(userId, snapKind, res).catch(() => {});
          if (status === 'active' && !userBookId && !bookId && page === 1) {
            saveUserSnapshot(userId, 'active_cycles', res).catch(() => {});
          }
        }
        return res;
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached =
            (await getUserSnapshot(userId, snapKind)) ||
            (status === 'active' ? await getUserSnapshot(userId, 'active_cycles') : null);
          if (cached) return cached;
        }
        throw err;
      }
    },
    enabled,
    retry: false,
  });
}

export function useStartCycleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/reading/cycles', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingCycles'] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateCycleProgressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/reading/cycles/${id}/progress`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingCycles'] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useFinishCycleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/cycles/${id}/finish`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingCycles'] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useAbandonCycleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/cycles/${id}/abandon`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingCycles'] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}
