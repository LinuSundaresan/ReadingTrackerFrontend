import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { getAccessToken } from '../../services/tokenMemory.js';

export const NOTE_TYPE_LABELS = {
  note: 'Note',
  reflection: 'Reflection',
  summary: 'Summary',
};

export const NOTE_TYPE_COLORS = {
  note: 'default',
  reflection: 'green',
  summary: 'gold',
};

export const QUOTE_CARD_THEMES = {
  cozy_plaster: {
    key: 'cozy_plaster',
    label: 'Cozy Plaster',
    bg: '#F6F3EB',
    surface: '#FCFAF4',
    text: '#263D30',
    muted: '#5C6F63',
    accent: '#8C6239',
    border: '#D8C18A',
  },
  forest_ink: {
    key: 'forest_ink',
    label: 'Forest Ink',
    bg: '#2D5140',
    surface: '#244134',
    text: '#F6F3EB',
    muted: '#D5E0D9',
    accent: '#D8C18A',
    border: '#D8C18A',
  },
  warm_oak: {
    key: 'warm_oak',
    label: 'Warm Oak',
    bg: '#FBF4E6',
    surface: '#F5E8CE',
    text: '#4E341D',
    muted: '#7B5836',
    accent: '#8C6239',
    border: '#C69D6B',
  },
  midnight_calm: {
    key: 'midnight_calm',
    label: 'Midnight Calm',
    bg: '#16201B',
    surface: '#1E2B24',
    text: '#F4EFE4',
    muted: '#B8C5BD',
    accent: '#D8C18A',
    border: '#3B5C4B',
  },
};

export function useNotesQuery(filters = {}) {
  const params = new URLSearchParams();
  if (filters.userBookId) params.set('userBookId', filters.userBookId);
  if (filters.bookId) params.set('bookId', filters.bookId);
  if (filters.readingCycleId) params.set('readingCycleId', filters.readingCycleId);
  if (filters.readingSessionId) params.set('readingSessionId', filters.readingSessionId);
  if (filters.noteType) params.set('noteType', filters.noteType);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.visibility) params.set('visibility', filters.visibility);
  if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  const suffix = params.toString() ? `?${params.toString()}` : '';

  return useQuery({
    queryKey: ['journal', 'notes', filters],
    queryFn: () => apiRequest(`/notes${suffix}`),
    enabled: filters.enabled !== false,
  });
}

export function useCreateNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/notes', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/notes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useDeleteNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/notes/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useQuotesQuery(filters = {}) {
  const params = new URLSearchParams();
  if (filters.userBookId) params.set('userBookId', filters.userBookId);
  if (filters.bookId) params.set('bookId', filters.bookId);
  if (filters.readingCycleId) params.set('readingCycleId', filters.readingCycleId);
  if (filters.readingSessionId) params.set('readingSessionId', filters.readingSessionId);
  if (filters.tag) params.set('tag', filters.tag);
  if (filters.visibility) params.set('visibility', filters.visibility);
  if (filters.q && filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.page) params.set('page', String(filters.page));
  if (filters.limit) params.set('limit', String(filters.limit));
  const suffix = params.toString() ? `?${params.toString()}` : '';

  return useQuery({
    queryKey: ['journal', 'quotes', filters],
    queryFn: () => apiRequest(`/quotes${suffix}`),
    enabled: filters.enabled !== false,
  });
}

export function useCreateQuoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/quotes', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateQuoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/quotes/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useDeleteQuoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/quotes/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['journal'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export async function downloadJournalExport({
  format = 'csv',
  include = 'all',
  userBookId = '',
} = {}) {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
  const token = getAccessToken();
  const params = new URLSearchParams({ format, include });
  if (userBookId) params.set('userBookId', userBookId);

  const response = await fetch(`${baseUrl}/exports/journal?${params.toString()}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error('Failed to export reading journal.');
  }

  const content = await response.text();
  const blob = new Blob([content], {
    type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = format === 'json' ? 'readora-journal.json' : 'readora-journal.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
