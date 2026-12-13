import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ApiError,
  apiRequest,
  refreshSessionToken,
  registerUnauthorizedHandler,
} from '../../services/apiClient.js';
import {
  clearUserOfflineData,
  getLastOfflineAuthHint,
  loadLastOfflineAuthHint,
  setLastOfflineAuthHint,
} from '../../services/offlineDb.js';
import {
  isNetworkError,
  refreshSyncQueueState,
  syncPendingOperations,
} from '../../services/offlineSync.js';
import { clearAccessToken, setAccessToken } from '../../services/tokenMemory.js';
import {
  clearMailNotice,
  setAuthAuthenticated,
  setAuthUnauthenticated,
  setMailNotice,
} from '../../store/authSlice.js';
import { resetSyncState } from '../../store/syncSlice.js';

export const ME_QUERY_KEY = ['auth', 'me'];
export const SESSIONS_QUERY_KEY = ['auth', 'sessions'];

async function clearClientSessionArtifacts({ dispatch, queryClient }) {
  const uid =
    queryClient.getQueryData(ME_QUERY_KEY)?.data?.user?.id ||
    getLastOfflineAuthHint()?.id ||
    null;
  clearAccessToken();
  await clearUserOfflineData(uid);
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    } catch {
      // Ignore optional CacheStorage cleanup errors
    }
  }
  dispatch(resetSyncState());
  dispatch(clearMailNotice());
  dispatch(setAuthUnauthenticated());
  queryClient.clear();
}

/**
 * Bootstrap session once on app mount using HttpOnly refresh cookie.
 */
export function useAuthBootstrap() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  useEffect(() => {
    const clearSessionLocalState = async () => {
      const cachedUserId =
        queryClient.getQueryData(ME_QUERY_KEY)?.data?.user?.id ||
        (await loadLastOfflineAuthHint())?.id ||
        null;
      clearAccessToken();
      await clearUserOfflineData(cachedUserId);
      dispatch(resetSyncState());
      dispatch(setAuthUnauthenticated());
      queryClient.removeQueries({ queryKey: ME_QUERY_KEY });
      queryClient.removeQueries({ queryKey: SESSIONS_QUERY_KEY });
    };

    registerUnauthorizedHandler(() => {
      clearSessionLocalState();
    });

    let active = true;
    const bootstrapSession = async () => {
      try {
        const payload = await refreshSessionToken();
        if (!active) return;
        const user = payload?.data?.user;
        if (user) {
          setLastOfflineAuthHint(user);
          queryClient.setQueryData(ME_QUERY_KEY, {
            data: { user },
            meta: payload.meta,
          });
          await refreshSyncQueueState(user.id, dispatch);
          syncPendingOperations({ userId: user.id, dispatch, queryClient }).catch(() => {});
        }
        dispatch(setAuthAuthenticated());
      } catch (err) {
        if (!active) return;
        const hint = await loadLastOfflineAuthHint();
        if (isNetworkError(err) && hint) {
          queryClient.setQueryData(ME_QUERY_KEY, {
            data: { user: hint, offlineCached: true },
          });
          dispatch(setAuthAuthenticated());
          await refreshSyncQueueState(hint.id, dispatch);
          return;
        }
        clearAccessToken();
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          await clearUserOfflineData(hint?.id || null);
        }
        dispatch(resetSyncState());
        dispatch(setAuthUnauthenticated());
      }
    };

    bootstrapSession();

    const handleOnline = async () => {
      const currentUserId =
        queryClient.getQueryData(ME_QUERY_KEY)?.data?.user?.id ||
        (await loadLastOfflineAuthHint())?.id ||
        null;
      if (!currentUserId) return;

      try {
        const payload = await refreshSessionToken();
        if (!active) return;
        const user = payload?.data?.user;
        if (user) {
          setLastOfflineAuthHint(user);
          queryClient.setQueryData(ME_QUERY_KEY, {
            data: { user },
            meta: payload.meta,
          });
        }
        await syncPendingOperations({
          userId: user?.id || currentUserId,
          dispatch,
          queryClient,
        });
      } catch (err) {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          await clearSessionLocalState();
        }
      }
    };

    window.addEventListener('online', handleOnline);

    return () => {
      active = false;
      window.removeEventListener('online', handleOnline);
    };
  }, [dispatch, queryClient]);
}

export function useAuthStatus() {
  return useSelector((state) => state.auth.status);
}

export function useMailNotice() {
  return useSelector((state) => state.auth.mailNotice);
}

export function useMeQuery() {
  const authStatus = useAuthStatus();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ME_QUERY_KEY,
    queryFn: async () => {
      try {
        const res = await apiRequest('/me');
        if (res?.data?.user) {
          setLastOfflineAuthHint(res.data.user);
        }
        return res;
      } catch (err) {
        const cached = queryClient.getQueryData(ME_QUERY_KEY);
        if (isNetworkError(err) && cached?.data?.user) {
          return cached;
        }
        throw err;
      }
    },
    enabled: authStatus === 'authenticated',
    staleTime: 60000,
    retry: false,
  });
}

export function useMySessionsQuery() {
  const authStatus = useAuthStatus();
  return useQuery({
    queryKey: SESSIONS_QUERY_KEY,
    queryFn: () => apiRequest('/me/sessions'),
    enabled: authStatus === 'authenticated',
    retry: false,
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (sessionId) =>
      apiRequest(`/me/sessions/${sessionId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY });
    },
  });
}

export function useRevokeAllSessionsMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest('/me/sessions/revoke-all', {
        method: 'POST',
        body: JSON.stringify({}),
      }),
    onSuccess: async () => {
      await clearClientSessionArtifacts({ dispatch, queryClient });
    },
  });
}

export function useExportAccountMutation() {
  return useMutation({
    mutationFn: () => apiRequest('/me/export'),
  });
}

export function useDeleteAccountMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ password, confirmText }) =>
      apiRequest('/me', {
        method: 'DELETE',
        body: JSON.stringify({ password, confirmText }),
      }),
    onSuccess: async () => {
      await clearClientSessionArtifacts({ dispatch, queryClient });
    },
  });
}

export function useRegisterMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    onSuccess: (response) => {
      setAccessToken(response.data.accessToken);
      setLastOfflineAuthHint(response.data.user);
      queryClient.setQueryData(ME_QUERY_KEY, {
        data: { user: response.data.user },
        meta: response.meta,
      });
      refreshSyncQueueState(response.data.user?.id, dispatch).catch(() => {});
      if (response.data.mailDelivery?.blocked) {
        dispatch(setMailNotice(response.data.mailDelivery));
      } else {
        dispatch(clearMailNotice());
      }
      dispatch(setAuthAuthenticated());
    },
  });
}

export function useLoginMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    onSuccess: (response) => {
      setAccessToken(response.data.accessToken);
      setLastOfflineAuthHint(response.data.user);
      queryClient.setQueryData(ME_QUERY_KEY, {
        data: { user: response.data.user },
        meta: response.meta,
      });
      refreshSyncQueueState(response.data.user?.id, dispatch).catch(() => {});
      dispatch(clearMailNotice());
      dispatch(setAuthAuthenticated());
    },
  });
}

export function useLogoutMutation() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest('/auth/logout', {
        method: 'POST',
        skipAuth: true,
        retryOnUnauthorized: false,
      }),
    onSettled: async () => {
      await clearClientSessionArtifacts({ dispatch, queryClient });
    },
  });
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
  });
}

export function useVerifyEmailMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify(payload),
        skipAuth: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    },
  });
}
