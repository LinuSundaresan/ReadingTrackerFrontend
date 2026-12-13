import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { apiRequest } from '../../services/apiClient.js';
import {
  createOperationId,
  enqueueOperation,
  getLastOfflineAuthHint,
  getUserSnapshot,
  removeUserSnapshot,
  saveUserSnapshot,
} from '../../services/offlineDb.js';
import { isNetworkError, refreshSyncQueueState } from '../../services/offlineSync.js';

export const AMBIENT_OPTIONS = [
  { value: 'none', label: 'No Ambient Sound' },
  { value: 'rain_soft', label: 'Soft Monsoon Rain (Synthesized)' },
  { value: 'library_hearth', label: 'Library Hearth Crackle (Synthesized)' },
  { value: 'forest_wind', label: 'Garden Breeze (Synthesized)' },
];

export const MOOD_OPTIONS = [
  { value: 'focused', label: 'Focused' },
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'inspired', label: 'Inspired' },
  { value: 'tired', label: 'Tired' },
  { value: 'neutral', label: 'Neutral' },
];

export function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function computeClientElapsedSeconds(session, nowMs = Date.now()) {
  if (!session) return 0;
  const base = Number(session.accumulatedActiveSeconds || 0);
  if (session.status !== 'active' || !session.activeSegmentStartedAt) {
    return Math.max(0, Math.floor(base));
  }
  const startMs = Date.parse(session.activeSegmentStartedAt);
  if (Number.isNaN(startMs)) {
    return Math.max(0, Math.floor(base));
  }
  const deltaSec = Math.max(0, (nowMs - startMs) / 1000);
  return Math.max(0, Math.floor(base + deltaSec));
}

export function broadcastTimerSync() {
  if (typeof window === 'undefined') return;
  try {
    if (typeof window.BroadcastChannel === 'function') {
      const ch = new window.BroadcastChannel('readora_timer_sync');
      ch.postMessage({ type: 'sync', at: Date.now() });
      ch.close();
    }
    window.localStorage.setItem('readora_timer_sync', String(Date.now()));
  } catch {
    // Ignore storage/broadcast restrictions in private environments
  }
}

export function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

export function useActiveSessionQuery() {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['readingSessions', 'active'],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;

      try {
        const res = await apiRequest('/reading/sessions/active');
        const localTimer = userId ? await getUserSnapshot(userId, 'active_timer') : null;

        if (res?.data?.session) {
          // Preserve offline timestamp edits if an online session was modified locally before reconnect
          if (
            localTimer &&
            localTimer.serverSessionId === res.data.session.id &&
            localTimer.locallyModifiedOffline
          ) {
            return { data: { session: localTimer } };
          }
          if (userId) {
            saveUserSnapshot(userId, 'active_timer', {
              ...res.data.session,
              serverSessionId: res.data.session.id,
            }).catch(() => {});
          }
          return res;
        }

        if (localTimer?.offlineOnly || localTimer?.locallyModifiedOffline) {
          return { data: { session: localTimer } };
        }
        if (userId) {
          removeUserSnapshot(userId, 'active_timer').catch(() => {});
        }
        return res;
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached = await getUserSnapshot(userId, 'active_timer');
          if (cached) {
            return { data: { session: cached } };
          }
          return { data: { session: null, offlineFallback: true } };
        }
        throw err;
      }
    },
    retry: false,
  });
}

export function useSessionsQuery({ cycleId = '', status = '', page = 1, limit = 20 } = {}) {
  const queryClient = useQueryClient();
  const params = new URLSearchParams();
  if (cycleId) params.set('cycleId', cycleId);
  if (status) params.set('status', status);
  params.set('page', String(page));
  params.set('limit', String(limit));

  return useQuery({
    queryKey: ['readingSessions', 'list', { cycleId, status, page, limit }],
    queryFn: async () => {
      const userId =
        queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
        getLastOfflineAuthHint()?.id ||
        null;
      const snapKind = `sessions:${cycleId || 'all'}:${status || 'all'}:${page}`;
      try {
        const res = await apiRequest(`/reading/sessions?${params.toString()}`);
        if (userId && res?.data) {
          saveUserSnapshot(userId, snapKind, res).catch(() => {});
        }
        return res;
      } catch (err) {
        if (userId && isNetworkError(err)) {
          const cached = await getUserSnapshot(userId, snapKind);
          if (cached) return cached;
        }
        throw err;
      }
    },
    retry: false,
  });
}

export function useOfflineTimerActions() {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  const getUserId = () =>
    queryClient.getQueryData(['auth', 'me'])?.data?.user?.id ||
    getLastOfflineAuthHint()?.id ||
    null;

  const setActiveCache = async (userId, nextSession) => {
    if (nextSession) {
      await saveUserSnapshot(userId, 'active_timer', nextSession);
    } else {
      await removeUserSnapshot(userId, 'active_timer');
    }
    queryClient.setQueryData(['readingSessions', 'active'], {
      data: { session: nextSession },
    });
    broadcastTimerSync();
  };

  const startOffline = async ({ cycle, mode = 'stopwatch', pomodoroConfig, ambientSound = 'none', isMuted = false, timezone = 'UTC' }) => {
    const userId = getUserId();
    if (!userId || !cycle) throw new Error('Select an active reading cycle first.');
    const nowIso = new Date().toISOString();
    const localSession = {
      id: createOperationId('off_sess'),
      offlineOnly: true,
      locallyModifiedOffline: true,
      serverSessionId: null,
      cycleId: cycle.id,
      book: cycle.book || null,
      cycle,
      status: 'active',
      mode,
      pomodoroConfig: pomodoroConfig || { focusMinutes: 25, breakMinutes: 5 },
      ambientSound,
      isMuted,
      timezone,
      startedAt: nowIso,
      activeSegmentStartedAt: nowIso,
      pausedAt: null,
      accumulatedActiveSeconds: 0,
      activeSegments: [],
      version: 1,
    };
    await setActiveCache(userId, localSession);
    return { data: { session: localSession } };
  };

  const pauseOffline = async (session, { isMuted } = {}) => {
    const userId = getUserId();
    if (!userId || !session) return null;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const nextSegments = [...(session.activeSegments || [])];
    let addedSec = 0;
    if (session.status === 'active' && session.activeSegmentStartedAt) {
      const startMs = Date.parse(session.activeSegmentStartedAt);
      if (!Number.isNaN(startMs) && nowMs >= startMs) {
        addedSec = (nowMs - startMs) / 1000;
        nextSegments.push({ startedAt: session.activeSegmentStartedAt, endedAt: nowIso });
      }
    }
    const nextSession = {
      ...session,
      status: 'paused',
      pausedAt: nowIso,
      activeSegmentStartedAt: null,
      accumulatedActiveSeconds: Number(session.accumulatedActiveSeconds || 0) + addedSec,
      activeSegments: nextSegments,
      isMuted: isMuted ?? session.isMuted,
      locallyModifiedOffline: true,
      version: Number(session.version || 1) + 1,
    };
    await setActiveCache(userId, nextSession);
    return { data: { session: nextSession } };
  };

  const resumeOffline = async (session, { isMuted } = {}) => {
    const userId = getUserId();
    if (!userId || !session) return null;
    const nowIso = new Date().toISOString();
    const nextSession = {
      ...session,
      status: 'active',
      pausedAt: null,
      activeSegmentStartedAt: nowIso,
      isMuted: isMuted ?? session.isMuted,
      locallyModifiedOffline: true,
      version: Number(session.version || 1) + 1,
    };
    await setActiveCache(userId, nextSession);
    return { data: { session: nextSession } };
  };

  const cancelOffline = async () => {
    const userId = getUserId();
    if (!userId) return;
    await setActiveCache(userId, null);
  };

  const queueOfflineFinish = async (session, finishPayload) => {
    const userId = getUserId();
    if (!userId || !session) throw new Error('No active session to finish.');
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const finalSegments = [...(session.activeSegments || [])];
    if (session.status === 'active' && session.activeSegmentStartedAt) {
      const startMs = Date.parse(session.activeSegmentStartedAt);
      const safeEnd = nowMs < startMs ? session.activeSegmentStartedAt : nowIso;
      finalSegments.push({ startedAt: session.activeSegmentStartedAt, endedAt: safeEnd });
    }
    if (finalSegments.length === 0) {
      finalSegments.push({ startedAt: session.startedAt || nowIso, endedAt: nowIso });
    }

    const totalSec = Math.max(
      0,
      Math.round(
        finalSegments.reduce(
          (sum, seg) => sum + Math.max(0, (Date.parse(seg.endedAt) - Date.parse(seg.startedAt)) / 1000),
          0,
        ),
      ),
    );

    const opId = finishPayload.idempotencyKey || createOperationId('sess');
    await enqueueOperation({
      opId,
      idempotencyKey: opId,
      userId,
      type: 'session_offline_sync',
      status: 'pending',
      payload: {
        idempotencyKey: opId,
        cycleId: session.cycleId,
        startedAt: session.startedAt || finalSegments[0].startedAt,
        endedAt: finalSegments[finalSegments.length - 1].endedAt,
        segments: finalSegments,
        mode: session.mode || 'stopwatch',
        pomodoroConfig: session.pomodoroConfig || { focusMinutes: 25, breakMinutes: 5 },
        ambientSound: finishPayload.ambientSound || session.ambientSound || 'none',
        isMuted: finishPayload.isMuted ?? Boolean(session.isMuted),
        timezone: session.timezone || 'UTC',
        endPosition: finishPayload.endPosition,
        unit: finishPayload.unit,
        total: finishPayload.total,
        markCycleCompleted: Boolean(finishPayload.markCycleCompleted),
        mood: finishPayload.mood ?? null,
        note: finishPayload.note ?? null,
        serverSessionId: session.offlineOnly ? null : session.serverSessionId || session.id || null,
        expectedVersion: session.version ?? null,
      },
      meta: {
        title: session.book?.title || session.cycle?.book?.title || 'Reading Session',
        activeSeconds: totalSec,
        endedAt: nowIso,
      },
    });

    await setActiveCache(userId, null);
    await refreshSyncQueueState(userId, dispatch);
    return { queuedOffline: true, opId, activeSeconds: totalSec };
  };

  return {
    startOffline,
    pauseOffline,
    resumeOffline,
    cancelOffline,
    queueOfflineFinish,
  };
}

export function useStartSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/reading/sessions/start', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      broadcastTimerSync();
    },
  });
}

export function usePauseSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/sessions/${id}/pause`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      broadcastTimerSync();
    },
  });
}

export function useResumeSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/sessions/${id}/resume`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      broadcastTimerSync();
    },
  });
}

export function useFinishSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/sessions/${id}/finish`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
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
      broadcastTimerSync();
    },
  });
}

export function useCancelSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }) =>
      apiRequest(`/reading/sessions/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      broadcastTimerSync();
    },
  });
}

export function useCreateManualSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) =>
      apiRequest('/reading/sessions/manual', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['readingPlans'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useUpdateSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...updates }) =>
      apiRequest(`/reading/sessions/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['readingPlans'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}

export function useDeleteSessionMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }) =>
      apiRequest(`/reading/sessions/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['readingSessions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      queryClient.invalidateQueries({ queryKey: ['readingPlans'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['achievements'] });
      queryClient.invalidateQueries({ queryKey: ['xp'] });
      queryClient.invalidateQueries({ queryKey: ['level'] });
    },
  });
}
