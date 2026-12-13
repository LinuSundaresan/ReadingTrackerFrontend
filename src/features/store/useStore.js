import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';

export function useLibraryThemesQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['store', 'themes'],
    queryFn: () => apiRequest('/library-themes?includeStudio=true'),
    enabled,
    retry: false,
  });
}

export function useStoreDecorationsQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['store', 'decorations'],
    queryFn: () => apiRequest('/store/decorations'),
    enabled,
    retry: false,
  });
}

export function useInventoryMeQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['inventory', 'me'],
    queryFn: () => apiRequest('/inventory/me'),
    enabled,
    retry: false,
  });
}

export function useWalletBalanceQuery({ enabled = true } = {}) {
  return useQuery({
    queryKey: ['wallet', 'balance'],
    queryFn: () => apiRequest('/wallet/balance'),
    enabled,
    retry: false,
  });
}

export function useWalletTransactionsQuery({ page = 1, limit = 15, type = '', enabled = true } = {}) {
  const params = new URLSearchParams();
  params.set('page', String(page));
  params.set('limit', String(limit));
  if (type) params.set('type', type);

  return useQuery({
    queryKey: ['wallet', 'transactions', { page, limit, type }],
    queryFn: () => apiRequest(`/wallet/transactions?${params.toString()}`),
    enabled,
    retry: false,
  });
}

export function usePurchaseStoreItemMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/store/purchase', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['virtualLibrary'] });
    },
  });
}
