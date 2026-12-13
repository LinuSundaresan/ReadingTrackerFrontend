import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const REPORT_REASON_OPTIONS = [
  { value: 'unmarked_spoiler', label: 'Unmarked spoiler' },
  { value: 'spam', label: 'Spam or promotional content' },
  { value: 'harassment', label: 'Harassment or abusive language' },
  { value: 'other', label: 'Other concern' },
];

export function useBookReviewsInfiniteQuery(bookId, { sort = 'newest', limit = 10, enabled = true } = {}) {
  return useInfiniteQuery({
    queryKey: ['reviews', 'book', bookId, { sort, limit }],
    initialPageParam: null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      params.set('sort', sort);
      params.set('limit', String(limit));
      if (pageParam) params.set('cursor', pageParam);
      return apiRequest(`/books/${bookId}/reviews?${params.toString()}`);
    },
    getNextPageParam: (lastPage) =>
      lastPage?.meta?.pagination?.hasMore ? lastPage.meta.pagination.nextCursor : undefined,
    enabled: Boolean(bookId && enabled),
    retry: false,
  });
}

export function useUserReviewsInfiniteQuery(userId, { limit = 12, enabled = true } = {}) {
  const authStatus = useAuthStatus();
  return useInfiniteQuery({
    queryKey: ['reviews', 'user', userId, { limit, authStatus }],
    initialPageParam: null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      params.set('limit', String(limit));
      if (pageParam) params.set('cursor', pageParam);
      return apiRequest(`/users/${userId}/reviews?${params.toString()}`);
    },
    getNextPageParam: (lastPage) =>
      lastPage?.meta?.pagination?.hasMore ? lastPage.meta.pagination.nextCursor : undefined,
    enabled: Boolean(userId && enabled && authStatus !== 'checking'),
    retry: false,
  });
}

export function useCreateReviewMutation(bookId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest(`/books/${bookId}/reviews`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['catalogue', 'book', bookId] });
    },
  });
}

export function useUpdateReviewMutation(bookId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, ...updates }) =>
      apiRequest(`/reviews/${reviewId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (bookId) {
        queryClient.invalidateQueries({ queryKey: ['catalogue', 'book', bookId] });
      }
    },
  });
}

export function useDeleteReviewMutation(bookId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reviewId) =>
      apiRequest(`/reviews/${reviewId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      if (bookId) {
        queryClient.invalidateQueries({ queryKey: ['catalogue', 'book', bookId] });
      }
    },
  });
}

export function useLikeReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, currentlyLiked }) =>
      apiRequest(`/reviews/${reviewId}/like`, {
        method: currentlyLiked ? 'DELETE' : 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

export function useReportReviewMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reviewId, reason, details }) =>
      apiRequest(`/reviews/${reviewId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason, details }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

export function useBlocksQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['blocks', 'list'],
    queryFn: () => apiRequest('/blocks'),
    enabled,
    retry: false,
  });
}

export function useBlockUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blockedUserId) =>
      apiRequest('/blocks', {
        method: 'POST',
        body: JSON.stringify({ blockedUserId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blocks'] });
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['social'] });
    },
  });
}

export function useUnblockUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId) =>
      apiRequest(`/blocks/${userId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blocks'] });
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['social'] });
    },
  });
}
