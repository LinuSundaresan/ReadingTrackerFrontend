import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export const MOOD_OPTIONS = [
  { value: 'cozy', label: 'Cozy & Comforting' },
  { value: 'reflective', label: 'Reflective & Literary' },
  { value: 'adventurous', label: 'Adventurous & Expansive' },
  { value: 'suspenseful', label: 'Suspenseful & Gripping' },
  { value: 'inspiring', label: 'Inspiring & Uplifting' },
  { value: 'scholarly', label: 'Scholarly & Deep Dive' },
];

export function useDiscoveryFeedQuery({
  mood = '',
  genre = '',
  language = '',
  limit = 12,
  enabled = true,
} = {}) {
  const params = new URLSearchParams();
  if (mood) params.set('mood', mood);
  if (genre) params.set('genre', genre);
  if (language) params.set('language', language);
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['discovery', 'feed', { mood, genre, language, limit }],
    queryFn: () => apiRequest(`/discovery/feed?${params.toString()}`),
    enabled,
    retry: false,
  });
}

export function useSimilarBooksQuery(bookId, { mood = '', limit = 6, enabled = true } = {}) {
  const params = new URLSearchParams();
  if (mood) params.set('mood', mood);
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['discovery', 'similar', bookId, { mood, limit }],
    queryFn: () => apiRequest(`/discovery/similar/${bookId}?${params.toString()}`),
    enabled: Boolean(bookId && enabled),
    retry: false,
  });
}

export function useSpinUnreadRouletteMutation() {
  return useMutation({
    mutationFn: ({ mood = '', genre = '', language = '', excludeUserBookId = '' } = {}) => {
      const params = new URLSearchParams();
      if (mood) params.set('mood', mood);
      if (genre) params.set('genre', genre);
      if (language) params.set('language', language);
      if (excludeUserBookId) params.set('excludeUserBookId', excludeUserBookId);
      const suffix = params.toString() ? `?${params.toString()}` : '';
      return apiRequest(`/discovery/roulette${suffix}`);
    },
  });
}

export function useReadingPassportQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['discovery', 'passport'],
    queryFn: () => apiRequest('/discovery/passport'),
    enabled,
    retry: false,
  });
}

export function useAddBookExclusionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookId) =>
      apiRequest('/discovery/exclusions', {
        method: 'POST',
        body: JSON.stringify({ bookId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery'] });
    },
  });
}

export function useRemoveBookExclusionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (bookId) =>
      apiRequest(`/discovery/exclusions/${bookId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery'] });
    },
  });
}

export function useUpdateDiscoveryPreferencesMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/discovery/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['discovery'] });
      queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['preferences'] });
    },
  });
}
