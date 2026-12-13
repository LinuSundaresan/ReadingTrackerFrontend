import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { ReadPage } from '../read/ReadPage.jsx';

function renderReadPage(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReadPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 08 Reading Timer & Session Logs UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('restores paused timer elapsed clock, supports Pomodoro/mute UI, renders midnight buckets, and opens manual session modal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/reading/sessions/active')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                session: {
                  id: 'sess-active',
                  cycleId: 'cyc-1',
                  bookId: 'b-1',
                  status: 'paused',
                  isOpen: true,
                  mode: 'pomodoro',
                  pomodoroConfig: { focusMinutes: 25, breakMinutes: 5 },
                  accumulatedActiveSeconds: 300,
                  activeSegmentStartedAt: null,
                  ambientSound: 'rain_soft',
                  isMuted: false,
                  timezone: 'Asia/Kolkata',
                  version: 2,
                  book: { id: 'b-1', title: 'Balyakalasakhi' },
                  cycle: { id: 'cyc-1', unit: 'page', currentPosition: 20, total: 150 },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/reading/sessions')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                sessions: [
                  {
                    id: 'sess-done-1',
                    cycleId: 'cyc-1',
                    bookId: 'b-1',
                    status: 'completed',
                    isManual: false,
                    activeSeconds: 1200,
                    timezone: 'Asia/Kolkata',
                    dailyBuckets: [
                      { date: '2026-11-30', seconds: 600, timezone: 'Asia/Kolkata' },
                      { date: '2026-12-01', seconds: 600, timezone: 'Asia/Kolkata' },
                    ],
                    progressDelta: 15,
                    progressAttributedDate: '2026-12-01',
                    mood: 'focused',
                    note: 'Late evening reading',
                    version: 4,
                    auditLog: [],
                    book: { id: 'b-1', title: 'Balyakalasakhi' },
                  },
                ],
              },
              meta: { pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/reading/cycles')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                cycles: [
                  {
                    id: 'cyc-1',
                    userBookId: 'ub-1',
                    bookId: 'b-1',
                    cycleNumber: 1,
                    status: 'active',
                    isActive: true,
                    unit: 'page',
                    currentPosition: 20,
                    total: 150,
                    percentComplete: 13.3,
                    progressAudit: [],
                    book: { id: 'b-1', title: 'Balyakalasakhi', authors: [] },
                  },
                ],
              },
              meta: { pagination: { page: 1, limit: 100, total: 1, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/me/books')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { items: [], statusCounts: {} },
              meta: { pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    renderReadPage();

    // Paused active session clock restores exactly to 00:05:00 with Resume control & Pomodoro remaining
    expect(await screen.findByText('00:05:00')).toBeInTheDocument();
    expect(screen.getByText(/Pomodoro \(00:20:00 left\)/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resume' })).toBeInTheDocument();

    // Ambient mute button toggles label immediately
    fireEvent.click(screen.getByRole('button', { name: 'Mute Ambient' }));
    expect(screen.getByRole('button', { name: 'Unmute Ambient' })).toBeInTheDocument();

    // Completed session displays midnight calendar split buckets & attributed date
    expect(screen.getByText(/\+15 \(2026-12-01\)/)).toBeInTheDocument();
    expect(screen.getByText(/2026-11-30 \(00:10:00\), 2026-12-01 \(00:10:00\)/)).toBeInTheDocument();

    // Manual session modal opens cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Log Manual Session' }));
    expect(await screen.findByText('Log Manual Reading Session')).toBeInTheDocument();
    expect(await screen.findByLabelText('Started At')).toBeInTheDocument();
  });
});
