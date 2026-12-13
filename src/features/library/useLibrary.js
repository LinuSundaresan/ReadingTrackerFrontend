import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import { fetchWithOfflineSnapshot } from '../../services/offlineSync.js';
import { getAccessToken } from '../../services/tokenMemory.js';

export const STATUS_LABELS = {
  want_to_read: 'Want to Read',
  reading: 'Currently Reading',
  completed: 'Completed',
  paused: 'Paused',
  dnf: 'Did Not Finish',
};

export const STATUS_OPTIONS = Object.entries(STATUS_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function useMyBooksQuery({
  status = '',
  shelfId = '',
  favourite = '',
  tag = '',
  q = '',
  includeArchived = false,
  sort = 'updatedAt',
  page = 1,
  limit = 24,
} = {}) {
  const queryClient = useQueryClient();
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (shelfId) params.set('shelfId', shelfId);
  if (favourite) params.set('favourite', favourite);
  if (tag) params.set('tag', tag);
  if (q) params.set('q', q);
  if (includeArchived) params.set('includeArchived', 'true');
  if (sort) params.set('sort', sort);
  params.set('page', String(page));
  params.set('limit', String(limit));

  const isDefaultView = !status && !shelfId && !favourite && !tag && !q && !includeArchived && page === 1;

  return useQuery({
    queryKey: [
      'library',
      'books',
      { status, shelfId, favourite, tag, q, includeArchived, sort, page, limit },
    ],
    queryFn: () => {
      const userId = queryClient.getQueryData(['auth', 'me'])?.data?.user?.id || null;
      return fetchWithOfflineSnapshot({
        userId,
        snapshotKind: 'library:books',
        saveSnapshot: isDefaultView,
        fetcher: () => apiRequest(`/me/books?${params.toString()}`),
      });
    },
    retry: false,
  });
}

export function useMyShelvesQuery() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['library', 'shelves'],
    queryFn: () => {
      const userId = queryClient.getQueryData(['auth', 'me'])?.data?.user?.id || null;
      return fetchWithOfflineSnapshot({
        userId,
        snapshotKind: 'library:shelves',
        fetcher: () => apiRequest('/shelves'),
      });
    },
    retry: false,
  });
}

export function useAddMyBookMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/me/books', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useUpdateMyBookMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/me/books/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useArchiveMyBookMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/me/books/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useCreateShelfMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/shelves', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useUpdateShelfMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/shelves/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useDeleteShelfMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/shelves/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useAddBookToShelfMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ shelfId, userBookId }) =>
      apiRequest(`/shelves/${shelfId}/books`, {
        method: 'POST',
        body: JSON.stringify({ userBookId }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useRemoveBookFromShelfMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ shelfId, userBookId }) =>
      apiRequest(`/shelves/${shelfId}/books/${userBookId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useReorderShelfBooksMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ shelfId, userBookIds }) =>
      apiRequest(`/shelves/${shelfId}/books`, {
        method: 'PATCH',
        body: JSON.stringify({ userBookIds }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });
}

export function useImportBooksMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ csvContent, mode }) =>
      apiRequest('/imports/books', {
        method: 'POST',
        body: JSON.stringify({ csvContent, mode }),
      }),
    onSuccess: (_data, variables) => {
      if (variables.mode === 'commit') {
        queryClient.invalidateQueries({ queryKey: ['library'] });
        queryClient.invalidateQueries({ queryKey: ['catalogue'] });
      }
    },
  });
}

export async function downloadLibraryExport(format = 'csv') {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
  const token = getAccessToken();
  const response = await fetch(`${baseUrl}/exports/books?format=${encodeURIComponent(format)}`, {
    credentials: 'include',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) {
    throw new Error('Failed to export library.');
  }

  const content = await response.text();
  const blob = new Blob([content], {
    type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = format === 'json' ? 'readora-library.json' : 'readora-library.csv';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
