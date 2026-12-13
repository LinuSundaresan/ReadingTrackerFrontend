import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { useAuthStatus } from '../auth/useAuth.js';

export const socialKeys = {
  all: ['social'],
  feed: (scope) => ['social', 'feed', scope],
  comments: (postId) => ['social', 'comments', postId],
  readers: (q) => ['social', 'readers', q || ''],
  followRequests: () => ['social', 'followRequests'],
  followers: (userId) => ['social', 'followers', userId],
  following: (userId) => ['social', 'following', userId],
  mutes: () => ['social', 'mutes'],
  publicLibrary: (userId, libraryId) => ['social', 'publicLibrary', userId, libraryId || 'default'],
};

export function useFeedInfiniteQuery(scope = 'following', { limit = 10 } = {}) {
  return useInfiniteQuery({
    queryKey: socialKeys.feed(scope),
    initialPageParam: null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ scope, limit: String(limit) });
      if (pageParam) params.set('cursor', pageParam);
      return apiRequest(`/feed?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.meta?.pagination;
      return pagination?.hasMore ? pagination.nextCursor : undefined;
    },
  });
}

export function useCreatePostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/posts', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function useDeletePostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (postId) =>
      apiRequest(`/posts/${postId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function usePostCommentsInfiniteQuery(postId, { enabled = false, limit = 20 } = {}) {
  return useInfiniteQuery({
    queryKey: socialKeys.comments(postId),
    enabled: Boolean(postId) && enabled,
    initialPageParam: null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (pageParam) params.set('cursor', pageParam);
      return apiRequest(`/posts/${postId}/comments?${params.toString()}`);
    },
    getNextPageParam: (lastPage) => {
      const pagination = lastPage?.meta?.pagination;
      return pagination?.hasMore ? pagination.nextCursor : undefined;
    },
  });
}

export function useCreateCommentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, text }) =>
      apiRequest(`/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text }),
      }),
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: socialKeys.comments(variables.postId) });
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function useDeleteCommentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ commentId }) =>
      apiRequest(`/comments/${commentId}`, {
        method: 'DELETE',
      }),
    onSuccess: (_data, variables) => {
      if (variables.postId) {
        qc.invalidateQueries({ queryKey: socialKeys.comments(variables.postId) });
      }
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function useReactPostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, type, remove }) =>
      remove
        ? apiRequest(`/posts/${postId}/reactions`, { method: 'DELETE' })
        : apiRequest(`/posts/${postId}/reactions`, {
            method: 'POST',
            body: JSON.stringify({ type }),
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function useSavePostMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ postId, save }) =>
      save
        ? apiRequest(`/posts/${postId}/save`, {
            method: 'POST',
            body: JSON.stringify({}),
          })
        : apiRequest(`/posts/${postId}/save`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
    },
  });
}

export function useReportSocialMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ targetType, targetId, reason, details }) =>
      apiRequest(
        targetType === 'comment'
          ? `/comments/${targetId}/report`
          : `/posts/${targetId}/report`,
        {
          method: 'POST',
          body: JSON.stringify({ reason, details }),
        },
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'feed'] });
      qc.invalidateQueries({ queryKey: ['social', 'comments'] });
    },
  });
}

export function useDiscoverReadersQuery(q = '') {
  return useQuery({
    queryKey: socialKeys.readers(q),
    queryFn: () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      return apiRequest(`/social/readers?${params.toString()}`);
    },
  });
}

export function useFollowUserMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) =>
      apiRequest(`/users/${userId}/follow`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social'] });
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

export function useUnfollowUserMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) =>
      apiRequest(`/users/${userId}/follow`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social'] });
      qc.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

export function useFollowRequestsQuery() {
  return useQuery({
    queryKey: socialKeys.followRequests(),
    queryFn: () => apiRequest('/follow-requests'),
  });
}

export function useRespondFollowRequestMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, action }) =>
      apiRequest(`/follow-requests/${requestId}/${action}`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social'] });
    },
  });
}

export function useMutesQuery() {
  return useQuery({
    queryKey: socialKeys.mutes(),
    queryFn: () => apiRequest('/mutes'),
  });
}

export function useMuteUserMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (mutedUserId) =>
      apiRequest('/mutes', {
        method: 'POST',
        body: JSON.stringify({ mutedUserId }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social'] });
    },
  });
}

export function useUnmuteUserMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) =>
      apiRequest(`/mutes/${userId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social'] });
    },
  });
}

export function usePublicLibraryQuery(userId, libraryId = null) {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: [...socialKeys.publicLibrary(userId, libraryId), authStatus],
    enabled: Boolean(userId) && authStatus !== 'checking',
    retry: false,
    queryFn: () => {
      const params = new URLSearchParams();
      if (libraryId) params.set('libraryId', libraryId);
      const qs = params.toString();
      return apiRequest(`/users/${userId}/library${qs ? `?${qs}` : ''}`);
    },
  });
}

export function useToggleLibraryLikeMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ libraryId, unlike }) =>
      unlike
        ? apiRequest(`/libraries/${libraryId}/like`, { method: 'DELETE' })
        : apiRequest(`/libraries/${libraryId}/like`, {
            method: 'POST',
            body: JSON.stringify({}),
          }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social', 'publicLibrary'] });
    },
  });
}
