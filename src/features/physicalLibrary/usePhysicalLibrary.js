import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export const OWNERSHIP_LABELS = {
  owned: 'Owned',
  borrowed: 'Borrowed Copy',
  wishlist: 'Wishlist',
};

export const OWNERSHIP_OPTIONS = Object.entries(OWNERSHIP_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export const CONDITION_LABELS = {
  new: 'New',
  like_new: 'Like New',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
};

export const CONDITION_OPTIONS = Object.entries(CONDITION_LABELS).map(([value, label]) => ({
  value,
  label,
}));

export function useLibraryItemsQuery({
  q = '',
  ownershipType = '',
  condition = '',
  onLoan = '',
  editionId = '',
  page = 1,
  limit = 24,
} = {}) {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (ownershipType) params.set('ownershipType', ownershipType);
  if (condition) params.set('condition', condition);
  if (onLoan) params.set('onLoan', onLoan);
  if (editionId) params.set('editionId', editionId);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: [
      'physicalLibrary',
      'items',
      { q, ownershipType, condition, onLoan, editionId, page, limit },
    ],
    queryFn: () => apiRequest(`/library/items?${params.toString()}`),
    retry: false,
  });
}

export function useCreateLibraryItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/library/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateLibraryItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/library/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useDeleteLibraryItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/library/items/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useLoansQuery({ status = '', libraryItemId = '', page = 1, limit = 24 } = {}) {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (libraryItemId) params.set('libraryItemId', libraryItemId);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['physicalLibrary', 'loans', { status, libraryItemId, page, limit }],
    queryFn: () => apiRequest(`/library/loans?${params.toString()}`),
    retry: false,
  });
}

export function useLoanDetailQuery(loanId, { enabled = false } = {}) {
  return useQuery({
    queryKey: ['physicalLibrary', 'loan', loanId],
    queryFn: () => apiRequest(`/library/loans/${loanId}`),
    enabled: Boolean(loanId && enabled),
    retry: false,
  });
}

export function useCreateLoanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/library/loans', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateLoanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/library/loans/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useReturnLoanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) =>
      apiRequest(`/library/loans/${id}/return`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['physicalLibrary'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}
