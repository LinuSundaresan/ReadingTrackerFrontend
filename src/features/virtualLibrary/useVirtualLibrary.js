import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../../services/apiClient.js';
import {
  getLastOfflineAuthHint,
  getUserSnapshot,
  listUserOperations,
  saveUserSnapshot,
} from '../../services/offlineDb.js';
import { isNetworkError } from '../../services/offlineSync.js';

export { computeShelfLayout, getBookColorPalette, getSlotDimensions } from './layoutHelpers.js';

async function overlayOfflineLayoutDraft(userId, response) {
  const libId = response?.data?.library?.id;
  if (!userId || !libId) return response;
  try {
    const ops = await listUserOperations(userId);
    const pendingOp = [...ops]
      .reverse()
      .find(
        (op) =>
          op.type === 'layout_save' &&
          op.payload?.libraryId === libId &&
          (op.status === 'pending' || op.status === 'conflict'),
      );
    if (!pendingOp?.payload?.draftSnapshot) return response;
    return {
      ...response,
      data: {
        ...response.data,
        ...pendingOp.payload.draftSnapshot,
        library: {
          ...response.data.library,
          decorations:
            pendingOp.payload.draftSnapshot.decorations || response.data.library.decorations,
        },
        offlineDraftPending: true,
        offlineConflict: pendingOp.status === 'conflict' ? pendingOp : null,
      },
    };
  } catch {
    return response;
  }
}

export function useVirtualLibraryQuery({ q = '', enabled = true } = {}) {
  const queryClient = useQueryClient();
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  const suffix = params.toString() ? `?${params.toString()}` : '';

  return useQuery({
    queryKey: ['virtualLibrary', 'default', { q: q.trim() }],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;
      try {
        const res = await apiRequest(`/virtual-library${suffix}`);
        if (userId && !q.trim() && res?.data?.library) {
          saveUserSnapshot(userId, 'virtual_library:default', res).catch(() => {});
          saveUserSnapshot(userId, `virtual_library:${res.data.library.id}`, res).catch(() => {});
        }
        return overlayOfflineLayoutDraft(userId, res);
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached = await getUserSnapshot(userId, 'virtual_library:default');
          if (cached) return overlayOfflineLayoutDraft(userId, cached);
        }
        throw err;
      }
    },
    enabled,
    retry: false,
  });
}

export function useLibrariesListQuery({ enabled = true } = {}) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['virtualLibrary', 'rooms'],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;
      try {
        const res = await apiRequest('/libraries');
        if (userId && res?.data) {
          saveUserSnapshot(userId, 'virtual_library:rooms', res).catch(() => {});
        }
        return res;
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached = await getUserSnapshot(userId, 'virtual_library:rooms');
          if (cached) return cached;
        }
        throw err;
      }
    },
    enabled,
    retry: false,
  });
}

export function useLibraryLayoutQuery(libraryId, { q = '', enabled = true } = {}) {
  const queryClient = useQueryClient();
  const params = new URLSearchParams();
  if (q && q.trim()) params.set('q', q.trim());
  const suffix = params.toString() ? `?${params.toString()}` : '';

  return useQuery({
    queryKey: ['virtualLibrary', 'layout', libraryId, { q: q.trim() }],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;
      try {
        const res = await apiRequest(`/libraries/${libraryId}/layout${suffix}`);
        if (userId && !q.trim() && res?.data?.library) {
          saveUserSnapshot(userId, `virtual_library:${libraryId}`, res).catch(() => {});
          if (res.data.library.isDefault) {
            saveUserSnapshot(userId, 'virtual_library:default', res).catch(() => {});
          }
        }
        return overlayOfflineLayoutDraft(userId, res);
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached = await getUserSnapshot(userId, `virtual_library:${libraryId}`);
          if (cached) return overlayOfflineLayoutDraft(userId, cached);
        }
        throw err;
      }
    },
    enabled: Boolean(libraryId && enabled),
    retry: false,
  });
}

export function useCreateLibraryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/libraries', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['virtualLibrary'] });
    },
  });
}

export function useUpdateLibraryMetaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/libraries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['virtualLibrary'] });
    },
  });
}

export function useSaveLibraryLayoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...layoutPayload }) =>
      apiRequest(`/libraries/${id}/layout`, {
        method: 'PUT',
        body: JSON.stringify(layoutPayload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['virtualLibrary'] });
    },
  });
}
