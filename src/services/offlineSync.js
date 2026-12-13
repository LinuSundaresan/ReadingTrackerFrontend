import { ApiError, apiRequest } from './apiClient.js';
import {
  getLastOfflineAuthHint,
  getUserSnapshot,
  listUserOperations,
  removeOperation,
  saveUserSnapshot,
  updateOperation,
} from './offlineDb.js';
import { setSyncLastAt, setSyncOperations, setSyncRunning } from '../store/syncSlice.js';

let activeSyncPromise = null;
const inFlightOpIds = new Set();

export function isNetworkError(error) {
  if (!error) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return !(error instanceof ApiError) && !error.status;
}

/**
 * Fetch live API response while updating partitioned non-secret IndexedDB snapshot,
 * falling back to that partitioned snapshot on offline/network errors.
 */
export async function fetchWithOfflineSnapshot({ userId, snapshotKind, fetcher, saveSnapshot = true }) {
  const uid = userId || getLastOfflineAuthHint()?.id || null;
  try {
    const res = await fetcher();
    if (uid && saveSnapshot && res?.data) {
      saveUserSnapshot(uid, snapshotKind, res).catch(() => {});
    }
    return res;
  } catch (err) {
    if (uid && isNetworkError(err)) {
      const cached = await getUserSnapshot(uid, snapshotKind);
      if (cached) return cached;
    }
    throw err;
  }
}

export async function refreshSyncQueueState(userId, dispatch) {
  if (!userId) {
    dispatch?.(setSyncOperations([]));
    return [];
  }
  const ops = await listUserOperations(userId);
  dispatch?.(setSyncOperations(ops));
  return ops;
}

async function executeOperation(op, userId, queryClient) {
  if (op.type === 'session_offline_sync') {
    await apiRequest('/reading/sessions/offline-sync', {
      method: 'POST',
      body: JSON.stringify({
        ...op.payload,
        idempotencyKey: op.idempotencyKey || op.opId,
      }),
    });

    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      queryClient.invalidateQueries({ queryKey: ['readingCycles'] });
      queryClient.invalidateQueries({ queryKey: ['library'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['readingPlans'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    }
    return;
  }

  if (op.type === 'layout_save') {
    const { libraryId, layoutPayload } = op.payload;
    const response = await apiRequest(`/libraries/${libraryId}/layout`, {
      method: 'PUT',
      body: JSON.stringify(layoutPayload),
    });
    if (response?.data) {
      await saveUserSnapshot(userId, `virtual_library:${libraryId}`, response.data);
      if (response.data.library?.isDefault) {
        await saveUserSnapshot(userId, 'virtual_library:default', response.data);
      }
    }
    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: ['virtualLibrary'] });
    }
  }
}

/**
 * Flush pending offline operations sequentially with single-flight locking
 * and idempotent operation keys so reconnects or double clicks never duplicate work.
 */
export async function syncPendingOperations({
  userId,
  dispatch,
  queryClient,
  includeFailed = false,
} = {}) {
  if (!userId) return [];
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return refreshSyncQueueState(userId, dispatch);
  }

  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  activeSyncPromise = (async () => {
    dispatch?.(setSyncRunning(true));
    try {
      const ops = await listUserOperations(userId);
      const candidates = ops.filter(
        (op) =>
          (op.status === 'pending' || (includeFailed && op.status === 'failed')) &&
          !inFlightOpIds.has(op.opId),
      );

      let syncedAny = false;
      for (const op of candidates) {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) break;

        inFlightOpIds.add(op.opId);
        await updateOperation(op.opId, userId, { status: 'syncing' });
        await refreshSyncQueueState(userId, dispatch);

        try {
          await executeOperation(op, userId, queryClient);
          await removeOperation(op.opId, userId);
          syncedAny = true;
        } catch (err) {
          if (isNetworkError(err)) {
            await updateOperation(op.opId, userId, {
              status: 'pending',
              lastError: 'Waiting for internet connection.',
              errorCode: 'OFFLINE',
            });
            break;
          }

          if (err?.status === 409 || err?.code === 'REVISION_CONFLICT') {
            const serverRevision = err?.details?.[0]?.serverRevision ?? null;
            await updateOperation(op.opId, userId, (prev) => ({
              status: 'conflict',
              retryCount: (prev.retryCount || 0) + 1,
              lastError: err.message || 'Server version changed before sync.',
              errorCode: err.code || 'REVISION_CONFLICT',
              meta: {
                ...prev.meta,
                serverRevision,
              },
            }));
          } else {
            await updateOperation(op.opId, userId, (prev) => ({
              status: 'failed',
              retryCount: (prev.retryCount || 0) + 1,
              lastError: err?.message || 'Synchronization failed.',
              errorCode: err?.code || 'SYNC_FAILED',
            }));
          }
        } finally {
          inFlightOpIds.delete(op.opId);
        }
      }

      if (syncedAny) {
        dispatch?.(setSyncLastAt(new Date().toISOString()));
      }
      return await refreshSyncQueueState(userId, dispatch);
    } finally {
      dispatch?.(setSyncRunning(false));
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

export async function retrySyncOperation({ opId, userId, dispatch, queryClient }) {
  if (!opId || !userId) return [];
  await updateOperation(opId, userId, {
    status: 'pending',
    lastError: null,
    errorCode: null,
  });
  await refreshSyncQueueState(userId, dispatch);
  return syncPendingOperations({ userId, dispatch, queryClient, includeFailed: true });
}

export async function resolveLayoutConflict({
  opId,
  userId,
  resolution,
  dispatch,
  queryClient,
}) {
  if (!opId || !userId) return [];
  const ops = await listUserOperations(userId);
  const target = ops.find((op) => op.opId === opId && op.type === 'layout_save');
  if (!target) return ops;

  if (resolution === 'discard') {
    await removeOperation(opId, userId);
    queryClient?.invalidateQueries({ queryKey: ['virtualLibrary'] });
    return refreshSyncQueueState(userId, dispatch);
  }

  if (resolution === 'overwrite') {
    const libraryId = target.payload.libraryId;
    const latestRes = await apiRequest(`/libraries/${libraryId}/layout`);
    const latestRevision = latestRes?.data?.library?.revision;
    if (!latestRevision) {
      throw new Error('Unable to load current room revision for conflict resolution.');
    }

    await updateOperation(opId, userId, (prev) => ({
      status: 'pending',
      lastError: null,
      errorCode: null,
      payload: {
        ...prev.payload,
        layoutPayload: {
          ...prev.payload.layoutPayload,
          expectedRevision: latestRevision,
        },
      },
      meta: {
        ...prev.meta,
        expectedRevision: latestRevision,
        serverRevision: latestRevision,
      },
    }));
    await refreshSyncQueueState(userId, dispatch);
    return syncPendingOperations({ userId, dispatch, queryClient, includeFailed: true });
  }

  return ops;
}

export async function discardSyncOperation({ opId, userId, dispatch, queryClient }) {
  if (!opId || !userId) return [];
  await removeOperation(opId, userId);
  queryClient?.invalidateQueries({ queryKey: ['virtualLibrary'] });
  return refreshSyncQueueState(userId, dispatch);
}
