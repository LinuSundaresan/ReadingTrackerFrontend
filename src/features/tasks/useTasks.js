import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export const TASK_DIFFICULTY_OPTIONS = [
  { value: 'easy', label: 'Easy' },
  { value: 'standard', label: 'Standard' },
  { value: 'intense', label: 'Intense' },
];

export const WEEKDAY_OPTIONS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export const TASK_CRITERION_LABELS = {
  minutes: 'Minutes',
  pages: 'Pages',
  sessions: 'Sessions',
  finished_books: 'Books Finished',
  genres_explored: 'New Genres',
  notes: 'Reading Notes',
};

export function useTasksTodayQuery({ timezone = '', enabled = true } = {}) {
  const qs = timezone ? `?timezone=${encodeURIComponent(timezone)}` : '';
  return useQuery({
    queryKey: ['tasks', 'today', { timezone }],
    queryFn: () => apiRequest(`/tasks/today${qs}`),
    enabled,
    retry: false,
  });
}

export function useTasksHistoryQuery({
  period = '',
  status = '',
  page = 1,
  limit = 20,
  enabled = true,
} = {}) {
  const params = new URLSearchParams();
  if (period) params.set('period', period);
  if (status) params.set('status', status);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['tasks', 'history', { period, status, page, limit }],
    queryFn: () => apiRequest(`/tasks/history?${params.toString()}`),
    enabled,
    retry: false,
  });
}

export function useUpdateTaskPreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id = 'global', ...payload }) =>
      apiRequest(`/tasks/${id}/preferences`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}
