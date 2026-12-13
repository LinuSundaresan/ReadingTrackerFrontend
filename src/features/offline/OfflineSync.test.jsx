import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { OfflineBanner } from '../../components/StateViews.jsx';
import { SyncStatusControls } from '../../components/SyncStatusControls.jsx';
import {
  clearLastOfflineAuthHint,
  clearUserOfflineData,
  enqueueOperation,
  getLastOfflineAuthHint,
  getUserSnapshot,
  listUserOperations,
  saveUserSnapshot,
  setLastOfflineAuthHint,
} from '../../services/offlineDb.js';
import {
  resolveLayoutConflict,
  syncPendingOperations,
} from '../../services/offlineSync.js';
import { ME_QUERY_KEY } from '../auth/useAuth.js';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { setSyncDrawerOpen, setSyncOperations } from '../../store/syncSlice.js';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

describe('Step 25 Offline PWA, partitioned storage & conflict resolution UI', () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await clearUserOfflineData(null);
    await clearLastOfflineAuthHint();
  });

  it('partitions offline snapshots/operations per user, stores zero secrets or localStorage tokens, and clears cleanly on logout', async () => {
    setLastOfflineAuthHint({ id: 'u1', username: 'reader1', role: 'user', accessToken: 'SECRET_SHOULD_NOT_SAVE' });
    const hint = getLastOfflineAuthHint();
    expect(hint).toEqual({ id: 'u1', username: 'reader1', role: 'user' });
    expect(window.localStorage.length).toBe(0);

    await saveUserSnapshot('u1', 'active_timer', { id: 't1', cycleId: 'c1', activeSegmentStartedAt: '2026-12-03T10:00:00Z' });
    await saveUserSnapshot('u2', 'active_timer', { id: 't2', cycleId: 'c2', activeSegmentStartedAt: '2026-12-03T11:00:00Z' });

    await enqueueOperation({ opId: 'op_u1', userId: 'u1', type: 'session_offline_sync', payload: { cycleId: 'c1' } });
    await enqueueOperation({ opId: 'op_u2', userId: 'u2', type: 'session_offline_sync', payload: { cycleId: 'c2' } });

    expect(await listUserOperations('u1')).toHaveLength(1);
    expect(await listUserOperations('u2')).toHaveLength(1);

    // Clearing u1 removes u1 only while leaving u2 partitioned data intact
    await clearUserOfflineData('u1');
    expect(getLastOfflineAuthHint()).toBeNull();
    expect(await listUserOperations('u1')).toHaveLength(0);
    expect(await getUserSnapshot('u1', 'active_timer')).toBeNull();
    expect(await listUserOperations('u2')).toHaveLength(1);
    expect(await getUserSnapshot('u2', 'active_timer')).toMatchObject({ id: 't2' });
  });

  it('syncs queued session idempotently, detects 409 layout conflict, and resolves conflict via UI controls', async () => {
    const store = createAppStore();
    store.dispatch(setAuthAuthenticated());
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    queryClient.setQueryData(ME_QUERY_KEY, { data: { user: { id: 'u1', username: 'reader1', role: 'user' } } });

    await enqueueOperation({
      opId: 'op_sess_1',
      userId: 'u1',
      type: 'session_offline_sync',
      payload: {
        cycleId: 'c1',
        startedAt: '2026-12-03T09:00:00Z',
        endedAt: '2026-12-03T09:15:00Z',
        endPosition: 30,
      },
      meta: { title: 'Khasak', activeSeconds: 900 },
    });

    await enqueueOperation({
      opId: 'op_layout_1',
      userId: 'u1',
      type: 'layout_save',
      payload: {
        libraryId: 'lib1',
        layoutPayload: { expectedRevision: 1, bookcases: [], shelves: [], placements: [], decorations: [] },
      },
      meta: { roomName: 'Cozy Study', expectedRevision: 1 },
    });

    let putCallCount = 0;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/reading/sessions/offline-sync') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        expect(body.idempotencyKey).toBe('op_sess_1');
        return jsonResponse({ data: { session: { id: 's1' } } }, 201);
      }
      if (url.includes('/api/v1/libraries/lib1/layout') && init.method === 'PUT') {
        putCallCount += 1;
        const body = JSON.parse(init.body);
        if (body.expectedRevision === 1) {
          return jsonResponse(
            {
              error: {
                code: 'REVISION_CONFLICT',
                message: 'Layout was saved elsewhere at revision 3.',
                details: [{ serverRevision: 3 }],
              },
            },
            409,
          );
        }
        return jsonResponse({ data: { library: { id: 'lib1', revision: 4, isDefault: true } } }, 200);
      }
      if (url.includes('/api/v1/libraries/lib1/layout')) {
        return jsonResponse({ data: { library: { id: 'lib1', revision: 3 } } }, 200);
      }
      return jsonResponse({ data: {} }, 200);
    });

    await syncPendingOperations({ userId: 'u1', dispatch: store.dispatch, queryClient });

    const opsAfterFirstSync = await listUserOperations('u1');
    expect(opsAfterFirstSync).toHaveLength(1);
    expect(opsAfterFirstSync[0].status).toBe('conflict');
    expect(opsAfterFirstSync[0].meta.serverRevision).toBe(3);

    store.dispatch(setSyncOperations(opsAfterFirstSync));
    store.dispatch(setSyncDrawerOpen(true));

    render(
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <MemoryRouter>
            <OfflineBanner
              isOnline={false}
              pendingCount={0}
              conflictCount={1}
              onOpenSync={() => store.dispatch(setSyncDrawerOpen(true))}
            />
            <SyncStatusControls />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

    expect(screen.getByText(/You are currently offline/i)).toBeInTheDocument();
    expect(screen.getByText(/Virtual Library Layout: Cozy Study/i)).toBeInTheDocument();
    const resolveBtn = screen.getByRole('button', { name: /Apply Draft at Server v3/i });
    fireEvent.click(resolveBtn);

    await waitFor(async () => {
      expect(await listUserOperations('u1')).toHaveLength(0);
    });
    expect(putCallCount).toBe(2);

    // Direct conflict helper test for discard branch
    await enqueueOperation({
      opId: 'op_layout_discard',
      userId: 'u1',
      type: 'layout_save',
      status: 'conflict',
      payload: { libraryId: 'lib1', layoutPayload: { expectedRevision: 1 } },
    });
    await resolveLayoutConflict({
      opId: 'op_layout_discard',
      userId: 'u1',
      resolution: 'discard',
      dispatch: store.dispatch,
      queryClient,
    });
    expect(await listUserOperations('u1')).toHaveLength(0);
  });
});
