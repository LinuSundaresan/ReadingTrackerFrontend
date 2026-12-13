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

function renderReportsPage(store = createAppStore()) {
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

describe('Step 14 Reports, Recharts, Accessible Tables, CSV & Reading Wrapped UI', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 640,
      height: 260,
      top: 0,
      left: 0,
      bottom: 260,
      right: 640,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Recharts reports, accessible data tables, records, goal history, and privacy-safe Reading Wrapped', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/stats/overview')) {
        return jsonResponse({
          data: {
            range: { preset: '30d', fromDate: '2026-11-01', toDate: '2026-12-01' },
            timezone: 'Asia/Kolkata',
            streakThresholdMinutes: 5,
            totals: {
              activeMinutes: 120,
              printMinutes: 90,
              audioMinutes: 30,
              pageDeltas: 90,
              sessions: 3,
              completedCycles: 1,
              uniqueTitles: 2,
              averagePagesPerHour: 60,
              currentStreak: 2,
              longestStreak: 4,
            },
          },
        });
      }

      if (target.includes('/stats/daily')) {
        return jsonResponse({
          data: {
            days: [
              {
                date: '2026-11-30',
                activeMinutes: 60,
                audioMinutes: 0,
                pageDelta: 45,
                sessions: 1,
                averagePagesPerHour: 45,
                qualifiesForStreak: true,
              },
              {
                date: '2026-12-01',
                activeMinutes: 60,
                audioMinutes: 30,
                pageDelta: 45,
                sessions: 2,
                averagePagesPerHour: 90,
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
            streakThresholdMinutes: 5,
            cells: [
              {
                date: '2026-12-01',
                activeMinutes: 60,
                pageDelta: 45,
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
            genres: [{ name: 'Fiction', activeMinutes: 90, pageDeltas: 90, sessions: 2, completedCycles: 1, uniqueTitles: 1 }],
            languages: [{ name: 'ml', activeMinutes: 90, pageDeltas: 90, sessions: 2, completedCycles: 1, uniqueTitles: 1 }],
            authors: [{ name: 'Vaikom Muhammad Basheer', activeMinutes: 90, pageDeltas: 90, sessions: 2, completedCycles: 1, uniqueTitles: 1 }],
            formats: [{ name: 'paperback', activeMinutes: 90, pageDeltas: 90, sessions: 2, completedCycles: 1, uniqueTitles: 1 }],
          },
        });
      }

      if (target.includes('/stats/reports')) {
        return jsonResponse({
          data: {
            monthlySeries: [
              {
                month: '2026-11',
                booksCompleted: 1,
                activeMinutes: 120,
                audioMinutes: 30,
                pageDeltas: 90,
                sessions: 3,
                uniqueTitles: 2,
              },
            ],
            completionStats: {
              completedCycles: 1,
              abandonedCycles: 1,
              activeCycles: 1,
              completionRatePercent: 50,
              libraryStatusCounts: { completed: 1, dnf: 1, reading: 1 },
            },
            records: {
              bestDay: { date: '2026-12-01', activeMinutes: 60 },
              mostPagesDay: { date: '2026-11-30', pageDelta: 45 },
              longestSession: { sessionId: 's1', date: '2026-12-01', activeMinutes: 60, bookTitle: 'Balyakalasakhi' },
              fastestSpeedDay: { date: '2026-12-01', pagesPerHour: 90, pages: 45, minutes: 30 },
              longestStreak: 4,
              currentStreak: 2,
            },
            goalHistory: {
              snapshots: [
                {
                  id: 'snap-1',
                  goalId: 'g1',
                  goalTitle: 'Daily Reading Minutes',
                  metric: 'minutes',
                  period: 'daily',
                  windowStartDate: '2026-12-01',
                  windowEndDate: '2026-12-01',
                  targetAtWindow: 20,
                  achievedValue: 60,
                  percentComplete: 100,
                  isCompleted: true,
                  wasPaused: false,
                },
              ],
            },
          },
        });
      }

      if (target.includes('/stats/wrapped')) {
        return jsonResponse({
          data: {
            year: 2026,
            timezone: 'Asia/Kolkata',
            isPartialYear: true,
            periodStart: '2026-01-01',
            periodEnd: '2026-12-01',
            hasActivity: true,
            readerLabel: 'basheer_fan',
            privacyExclusions: ['private_notes', 'purchase_prices'],
            totals: {
              booksCompleted: 1,
              abandonedCycles: 1,
              completionRatePercent: 50,
              activeMinutes: 120,
              audioMinutes: 30,
              totalPages: 90,
              longestStreak: 4,
            },
            highlights: {
              topBook: { title: 'Balyakalasakhi' },
              topAuthor: { name: 'Vaikom Muhammad Basheer' },
              topGenre: { name: 'Fiction' },
              topLanguage: { name: 'ml' },
              topFormat: { name: 'paperback' },
              busiestMonth: { month: '2026-11', activeMinutes: 120, booksCompleted: 1 },
            },
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderReportsPage();
    expect(await screen.findByText('Timezone: Asia/Kolkata')).toBeInTheDocument();

    // Switch to Reports & Charts tab
    const reportsTab = await screen.findByRole('tab', { name: /Reports & Charts/ });
    fireEvent.click(reportsTab);
    expect(await screen.findByLabelText('Minutes per Day chart')).toBeInTheDocument();
    expect(
      await screen.findByLabelText('Books Completed & Active Minutes by Month chart'),
    ).toBeInTheDocument();
    expect(await screen.findByLabelText('Completion vs DNF chart')).toBeInTheDocument();

    // Toggle accessible chart table
    const showTableBtns = screen.getAllByRole('button', { name: 'Show Data Table' });
    fireEvent.click(showTableBtns[0]);
    expect(await screen.findByText('2026-11-30')).toBeInTheDocument();

    // Switch to Personal Records & Goal History tab
    fireEvent.click(screen.getByRole('tab', { name: /Personal Records & Goal History/ }));
    expect(await screen.findByText(/Balyakalasakhi/)).toBeInTheDocument();
    expect(screen.getByText('Daily Reading Minutes')).toBeInTheDocument();

    // Switch to Reading Wrapped tab
    fireEvent.click(screen.getByRole('tab', { name: /Reading Wrapped/ }));
    expect(
      await screen.findByText(/Private Data Excluded from Shareable Summary/),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/2026 in Books — basheer_fan/)).toBeInTheDocument();
      expect(screen.getByText(/Top Book: Balyakalasakhi/)).toBeInTheDocument();
    });
  });
});
