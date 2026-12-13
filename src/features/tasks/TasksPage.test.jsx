import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { TasksPage } from './TasksPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderTasksPage(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <TasksPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 15 Reading Tasks & Habits UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders task cards, handles skip and preference updates, and displays historical completion records', async () => {
    let tasksState = [
      {
        id: 'ut-1',
        templateKey: 'daily_reading_minutes',
        period: 'daily',
        windowStartDate: '2026-12-01',
        windowEndDate: '2026-12-01',
        difficulty: 'standard',
        progressValue: 15,
        targetValue: 15,
        percentComplete: 100,
        status: 'completed',
        rewardClaimed: true,
        ruleSnapshot: {
          title: 'Daily Reading Habit',
          description: 'Spend focused reading minutes in your local day.',
          criterionType: 'minutes',
          period: 'daily',
          target: 15,
          difficulty: 'standard',
          rewardXp: 20,
          templateVersion: 1,
        },
      },
      {
        id: 'ut-2',
        templateKey: 'weekly_pages_sprint',
        period: 'weekly',
        windowStartDate: '2026-11-30',
        windowEndDate: '2026-12-06',
        difficulty: 'standard',
        progressValue: 40,
        targetValue: 100,
        percentComplete: 40,
        status: 'active',
        rewardClaimed: false,
        ruleSnapshot: {
          title: 'Weekly Page Milestone',
          description: 'Turn pages steadily across print or digital books this week.',
          criterionType: 'pages',
          period: 'weekly',
          target: 100,
          difficulty: 'standard',
          rewardXp: 60,
          templateVersion: 1,
        },
      },
    ];

    let prefsState = {
      enabled: true,
      difficulty: 'standard',
      restDays: [],
      optedOutTemplateKeys: [],
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (target.includes('/tasks/today')) {
        return jsonResponse({
          data: {
            todayLocal: '2026-12-01',
            timezone: 'Asia/Kolkata',
            isRestDayToday: false,
            preferences: prefsState,
            templates: [],
            tasks: tasksState,
            summary: {
              total: tasksState.length,
              completed: tasksState.filter((t) => t.status === 'completed').length,
              active: tasksState.filter((t) => t.status === 'active').length,
              xpEarnedThisWindow: 20,
            },
          },
        });
      }

      if (target.includes('/tasks/history')) {
        return jsonResponse({
          data: {
            tasks: [tasksState[0]],
            summary: { totalCompleted: 1, totalXpEarned: 20 },
          },
          meta: { pagination: { page: 1, limit: 15, total: 1 } },
        });
      }

      if (target.includes('/tasks/ut-2/preferences') && method === 'PATCH') {
        const body = JSON.parse(options.body || '{}');
        if (body.action === 'skip') {
          tasksState = tasksState.map((t) => (t.id === 'ut-2' ? { ...t, status: 'skipped' } : t));
        }
        return jsonResponse({
          data: {
            updatedTask: tasksState[1],
            preferences: prefsState,
            tasks: tasksState,
            summary: { total: 2, completed: 1, active: 0, xpEarnedThisWindow: 20 },
          },
        });
      }

      if (target.includes('/tasks/global/preferences') && method === 'PATCH') {
        const body = JSON.parse(options.body || '{}');
        prefsState = { ...prefsState, ...body };
        return jsonResponse({
          data: {
            preferences: prefsState,
            tasks: tasksState,
            summary: { total: 2, completed: 1, active: 0, xpEarnedThisWindow: 20 },
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderTasksPage();

    expect(await screen.findByText('Daily Reading Habit')).toBeInTheDocument();
    expect(screen.getByText('Weekly Page Milestone')).toBeInTheDocument();
    expect(screen.getByText('Timezone: Asia/Kolkata')).toBeInTheDocument();

    // Skip active weekly task
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    await waitFor(() => {
      expect(screen.getByText(/Skipped "Weekly Page Milestone"/)).toBeInTheDocument();
    });

    // Switch to Completion History tab
    fireEvent.click(screen.getByRole('tab', { name: /Completion History/ }));
    expect(await screen.findByText('15 / 15 (100%)')).toBeInTheDocument();
  });
});
