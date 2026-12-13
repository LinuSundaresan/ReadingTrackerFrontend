import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { GoalsPage } from './GoalsPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderGoals(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <GoalsPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 13 Goals & Smart Reading Planner UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays today/annual goals, supports create/pause, previews smart plans, and lets user accept missed-day revisions', async () => {
    const goalsState = [
      {
        id: 'g-daily',
        title: 'Daily Reading Time',
        metric: 'minutes',
        period: 'daily',
        target: 30,
        timezone: 'Asia/Kolkata',
        status: 'active',
        currentPeriod: {
          windowStartDate: '2026-12-01',
          windowEndDate: '2026-12-01',
          targetAtWindow: 30,
          achievedValue: 15,
          percentComplete: 50,
          isCompleted: false,
        },
        history: [{ action: 'created', note: 'Created from onboarding preferences' }],
      },
    ];

    let plansState = [
      {
        id: 'p-1',
        title: 'Plan: Unknown Length Book',
        mode: 'minutes',
        isUnknownLength: true,
        dailyMinutesTarget: 25,
        startDate: '2026-11-28',
        deadlineDate: '2026-12-10',
        timezone: 'Asia/Kolkata',
        status: 'active',
        activeSchedule: [{ date: '2026-12-01', plannedAmount: 25, unit: 'minutes' }],
        pendingRevision: {
          reason: 'missed_days',
          missedDates: ['2026-11-29'],
          remainingAmount: 250,
          remainingDaysCount: 10,
          perDayTarget: 25,
          message: 'No stress about 1 missed reading day(s).',
          schedule: [{ date: '2026-12-02', plannedAmount: 25, unit: 'minutes' }],
        },
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (target.includes('/goals/progress')) {
        return jsonResponse({
          data: {
            todaySummary: {
              goalId: 'g-daily',
              title: 'Daily Reading Time',
              metric: 'minutes',
              target: 30,
              achieved: 15,
              percentComplete: 50,
              isCompleted: false,
              status: goalsState[0].status,
              timezone: 'Asia/Kolkata',
            },
            annualSummary: {
              goalId: 'g-year',
              title: 'Yearly Book Goal (2026)',
              metric: 'books',
              target: 24,
              achieved: 6,
              percentComplete: 25,
              isCompleted: false,
              status: 'active',
              year: '2026',
            },
            goals: goalsState,
            periodHistory: [
              {
                id: 'snap-1',
                period: 'daily',
                metric: 'minutes',
                windowStartDate: '2026-11-30',
                windowEndDate: '2026-11-30',
                targetAtWindow: 30,
                achievedValue: 35,
                percentComplete: 100,
                isCompleted: true,
                wasPaused: false,
              },
            ],
            reminderSettings: { enabled: true, preferredTime: '20:30', channel: 'in_app' },
          },
        });
      }

      if (target.endsWith('/goals') && method === 'POST') {
        const body = JSON.parse(options.body || '{}');
        const created = {
          id: 'g-new',
          ...body,
          status: 'active',
          currentPeriod: {
            windowStartDate: '2026-12-01',
            windowEndDate: '2026-12-07',
            targetAtWindow: body.target,
            achievedValue: 0,
            percentComplete: 0,
            isCompleted: false,
          },
          history: [{ action: 'created', note: 'Custom goal created' }],
        };
        goalsState.push(created);
        return jsonResponse({ data: { goal: created } }, 201);
      }

      if (target.includes('/goals/') && method === 'PATCH') {
        const body = JSON.parse(options.body || '{}');
        if (body.action === 'pause') goalsState[0].status = 'paused';
        return jsonResponse({ data: { goal: goalsState[0] } });
      }

      if (target.includes('/reading/plans/preview') && method === 'POST') {
        return jsonResponse({
          data: {
            preview: {
              bookTitle: 'ആടുജീവിതം',
              mode: 'pages',
              perDayTarget: 15,
              readingDaysCount: 10,
              startDate: '2026-12-01',
              deadlineDate: '2026-12-14',
              timezone: 'Asia/Kolkata',
              zeroRemaining: false,
            },
          },
        });
      }

      if (target.includes('/reading/plans/p-1') && method === 'PATCH') {
        const body = JSON.parse(options.body || '{}');
        if (body.action === 'accept_revision') {
          plansState = [
            {
              ...plansState[0],
              pendingRevision: null,
              activeSchedule: [{ date: '2026-12-02', plannedAmount: 25, unit: 'minutes' }],
            },
          ];
        }
        return jsonResponse({ data: { plan: plansState[0] } });
      }

      if (target.includes('/reading/plans')) {
        return jsonResponse({ data: { plans: plansState } });
      }

      if (target.includes('/me/books')) {
        return jsonResponse({
          data: {
            items: [{ id: 'ub-1', book: { title: 'ആടുജീവിതം' } }],
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderGoals();

    expect(await screen.findByText("Today's Reading Goal")).toBeInTheDocument();
    expect(await screen.findByText('15 / 30 minutes')).toBeInTheDocument();
    expect(screen.getByText('6 / 24 books (2026)')).toBeInTheDocument();

    // Pause goal
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => {
      expect(screen.getByText('paused')).toBeInTheDocument();
    });

    // Create custom goal
    fireEvent.click(screen.getByRole('button', { name: 'New Goal' }));
    fireEvent.change(screen.getByLabelText('Goal Title'), {
      target: { value: 'Weekly Pages Goal' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Goal' }));
    expect(await screen.findByText('Weekly Pages Goal')).toBeInTheDocument();

    // Smart Reading Planner tab -> accept pending revision & preview plan
    fireEvent.click(screen.getByRole('tab', { name: /Smart Reading Planner/ }));
    expect(await screen.findByText('Revised Reading Plan Suggested')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Accept Revised Plan' }));
    await waitFor(() => {
      expect(screen.queryByText('Revised Reading Plan Suggested')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Preview Plan' }));
    expect(await screen.findByText('ആടുജീവിതം: ~15 pages / reading day')).toBeInTheDocument();

    // Goal History tab
    fireEvent.click(screen.getByRole('tab', { name: /Goal History/ }));
    expect(await screen.findByText('2026-11-30 -> 2026-11-30')).toBeInTheDocument();
  });
});
