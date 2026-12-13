import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { HomeDashboardSection } from './HomeDashboardSection.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderHomeDashboard(props = {}, store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <HomeDashboardSection {...props} />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 14 Home Dashboard Widgets', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows today goal, streak, currently reading, quick timer start/pause, and optional compact task section', async () => {
    let activeSession = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (target.includes('/stats/overview')) {
        return jsonResponse({
          data: {
            totals: {
              currentStreak: 5,
              longestStreak: 9,
              activeMinutes: 185,
            },
          },
        });
      }

      if (target.includes('/reading/cycles')) {
        return jsonResponse({
          data: {
            cycles: [
              {
                id: 'cyc-1',
                bookId: 'b-1',
                cycleNumber: 1,
                unit: 'page',
                currentPosition: 80,
                total: 240,
                percentComplete: 33.3,
                book: { id: 'b-1', title: 'Randamoozham' },
              },
            ],
          },
        });
      }

      if (target.includes('/reading/sessions/active')) {
        return jsonResponse({ data: { session: activeSession } });
      }

      if (target.includes('/reading/sessions/start') && method === 'POST') {
        activeSession = {
          id: 'sess-99',
          status: 'active',
          accumulatedActiveSeconds: 0,
          activeSegmentStartedAt: new Date().toISOString(),
        };
        return jsonResponse({ data: { session: activeSession } }, 201);
      }

      if (target.includes('/reading/sessions/sess-99/pause') && method === 'POST') {
        activeSession = {
          id: 'sess-99',
          status: 'paused',
          accumulatedActiveSeconds: 12,
          activeSegmentStartedAt: null,
        };
        return jsonResponse({ data: { session: activeSession } });
      }

      return jsonResponse({ data: {} });
    });

    const { rerender } = renderHomeDashboard({
      todaySummary: { achieved: 20, target: 20, metric: 'minutes', percentComplete: 100, isCompleted: true },
      tasks: [],
    });

    expect(await screen.findByText('5 days')).toBeInTheDocument();
    expect(screen.getByText('20 / 20 minutes')).toBeInTheDocument();
    expect(await screen.findByText('Randamoozham')).toBeInTheDocument();
    expect(screen.queryByLabelText('Compact task section')).not.toBeInTheDocument();

    // Start quick timer from Home dashboard
    fireEvent.click(await screen.findByRole('button', { name: 'Start Quick Timer' }));
    expect(await screen.findByRole('button', { name: 'Pause Timer' })).toBeInTheDocument();

    // Pause quick timer from Home dashboard
    fireEvent.click(screen.getByRole('button', { name: 'Pause Timer' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Resume Timer' })).toBeInTheDocument();
    });

    // When tasks are available, compact task section renders cleanly
    const store2 = createAppStore();
    store2.dispatch(setAuthAuthenticated());
    rerender(
      <Provider store={store2}>
        <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
          <MemoryRouter>
            <HomeDashboardSection
              todaySummary={{ achieved: 20, target: 20, metric: 'minutes', percentComplete: 100, isCompleted: true }}
              tasks={[{ id: 't1', title: 'Read 15 minutes today', completed: true }]}
            />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

    expect(screen.getByLabelText('Compact task section')).toBeInTheDocument();
    expect(screen.getByText('Read 15 minutes today')).toBeInTheDocument();
  });
});
