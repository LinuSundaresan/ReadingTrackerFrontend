import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { apiRequest } from '../../services/apiClient.js';
import { fetchWithOfflineSnapshot } from '../../services/offlineSync.js';
import { hydrateAppearancePreferences } from '../../store/uiSlice.js';
import { ME_QUERY_KEY, useAuthStatus } from '../auth/useAuth.js';

export const PREFERENCES_QUERY_KEY = ['me', 'preferences'];

export function usePreferencesQuery() {
  const authStatus = useAuthStatus();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: PREFERENCES_QUERY_KEY,
    queryFn: () => {
      const userId = queryClient.getQueryData(ME_QUERY_KEY)?.data?.user?.id || null;
      return fetchWithOfflineSnapshot({
        userId,
        snapshotKind: 'preferences',
        fetcher: () => apiRequest('/me/preferences'),
      });
    },
    enabled: authStatus === 'authenticated',
    retry: false,
  });

  useEffect(() => {
    const appearance = query.data?.data?.preferences?.appearance;
    if (appearance) {
      dispatch(hydrateAppearancePreferences(appearance));
    }
  }, [dispatch, query.data]);

  return query;
}

export function useUpdatePreferencesMutation() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (response) => {
      queryClient.setQueryData(PREFERENCES_QUERY_KEY, response);
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
      const appearance = response?.data?.preferences?.appearance;
      if (appearance) {
        dispatch(hydrateAppearancePreferences(appearance));
      }
    },
  });
}

export function useSkipOnboardingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest('/me/onboarding/skip', {
        method: 'POST',
      }),
    onSuccess: (response) => {
      queryClient.setQueryData(PREFERENCES_QUERY_KEY, response);
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}
