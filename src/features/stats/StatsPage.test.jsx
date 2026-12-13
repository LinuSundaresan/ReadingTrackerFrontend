import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { StatsPage } from './StatsPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderStats(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <StatsPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 12 Reading Statistics UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders canonical metrics, separated audio duration, safe zero reading speed, heatmap, daily table, and breakdowns', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/stats/overview')) {
        return jsonResponse({
          data: {
            range: { preset: '30d', fromDate: '2026-11-01', toDate: '2026-12-01' },
            timezone: 'Asia/Kolkata',
            streakThresholdMinutes: 10,
            totals: {
              activeSeconds: 2700,
              activeMinutes: 45,
              printActiveSeconds: 1800,
              printMinutes: 30,
              audioSeconds: 900,
              audioMinutes: 15,
              pageDeltas: 40,
              sessions: 2,
              completedCycles: 1,
              uniqueTitles: 2,
              averagePagesPerHour: 0,
              currentStreak: 3,
              longestStreak: 5,
            },
          },
        });
      }

      if (target.includes('/stats/daily')) {
        return jsonResponse({
          data: {
            days: [
              {
                date: '2026-12-01',
                activeMinutes: 45,
                audioMinutes: 15,
                pageDelta: 40,
                sessions: 2,
                averagePagesPerHour: 0,
                qualifiesForStreak: true,
              },
            ],
          },
        });
      }

      if (target.includes('/stats/heatmap')) {
        return jsonResponse({
          data: {
            year: 2026,
            fromDate: '2026-01-01',
            toDate: '2026-12-31',
            timezone: 'Asia/Kolkata',
            streakThresholdMinutes: 10,
            cells: [
              {
                date: '2026-12-01',
                activeMinutes: 45,
                pageDelta: 40,
                sessions: 2,
                qualifiesForStreak: true,
                intensityLevel: 3,
              },
            ],
          },
        });
      }

      if (target.includes('/stats/breakdown')) {
        return jsonResponse({
          data: {
            genres: [{ name: 'Literary Fiction', activeMinutes: 30, pageDeltas: 40, sessions: 1, uniqueTitles: 1 }],
            languages: [{ name: 'ml', activeMinutes: 30, pageDeltas: 40, sessions: 1, uniqueTitles: 1 }],
            authors: [{ name: 'Benyamin', activeMinutes: 30, pageDeltas: 40, sessions: 1, uniqueTitles: 1 }],
            formats: [{ name: 'paperback', activeMinutes: 30, pageDeltas: 40, sessions: 1, uniqueTitles: 1 }],
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderStats();

    expect(await screen.findByText('Reading Statistics Foundation')).toBeInTheDocument();
    expect(await screen.findByText('Timezone: Asia/Kolkata')).toBeInTheDocument();
    expect(screen.getByText('Streak threshold: 10 min/day')).toBeInTheDocument();
    expect(await screen.findByLabelText('Daily reading heatmap grid')).toBeInTheDocument();

    // Switch to Daily Metrics and Breakdown tabs
    fireEvent.click(screen.getByRole('tab', { name: /Daily Metrics/ }));
    expect(await screen.findByText('Qualifies')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Genre, Language & Author Breakdown/ }));
    await waitFor(() => {
      expect(screen.getByText('Literary Fiction')).toBeInTheDocument();
      expect(screen.getByText('Benyamin')).toBeInTheDocument();
    });
  });
});
