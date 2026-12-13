import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export function useBookSearchQuery({
  q = '',
  language = '',
  genre = '',
  mood = '',
  source = 'all',
  page = 1,
  limit = 12,
} = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (language) params.set('language', language);
  if (genre) params.set('genre', genre);
  if (mood) params.set('mood', mood);
  if (source) params.set('source', source);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['catalogue', 'search', { q, language, genre, mood, source, page, limit }],
    queryFn: () => apiRequest(`/books/search?${params.toString()}`),
    retry: false,
  });
}

export function useBookDetailQuery(bookId) {
  return useQuery({
    queryKey: ['catalogue', 'book', bookId],
    queryFn: () => apiRequest(`/books/${bookId}`),
    enabled: Boolean(bookId),
    retry: false,
  });
}

export function useBookEditionsQuery(bookId) {
  return useQuery({
    queryKey: ['catalogue', 'book-editions', bookId],
    queryFn: () => apiRequest(`/books/${bookId}/editions`),
    enabled: Boolean(bookId),
    retry: false,
  });
}

export function useAuthorQuery(authorId) {
  return useQuery({
    queryKey: ['catalogue', 'author', authorId],
    queryFn: () => apiRequest(`/authors/${authorId}`),
    enabled: Boolean(authorId),
    retry: false,
  });
}

export function useCreateBookMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/books', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalogue'] });
      queryClient.invalidateQueries({ queryKey: ['discovery'] });
    },
  });
}

export function useReviewBookMutation(bookId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest(`/books/${bookId}/review`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalogue'] });
      queryClient.invalidateQueries({ queryKey: ['discovery'] });
    },
  });
}
