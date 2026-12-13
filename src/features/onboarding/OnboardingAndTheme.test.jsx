import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState, OfflineBanner } from '../../components/StateViews.jsx';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { OnboardingPage } from './OnboardingPage.jsx';

function renderWithAppProviders(ui, { route = '/', store = createAppStore() } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 03 Design System, Navigation & Onboarding', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders 5 primary navigation destinations, skip link, and theme toggle in AppLayout', () => {
    const store = createAppStore();
    store.dispatch(setAuthAuthenticated());

    renderWithAppProviders(<AppLayout />, { route: '/', store });

    expect(screen.getByText('Skip to main content')).toBeInTheDocument();
    expect(screen.getByLabelText('Primary navigation')).toBeInTheDocument();
    expect(screen.getByLabelText('Mobile bottom navigation')).toBeInTheDocument();

    for (const label of ['Library', 'Discover', 'Read', 'Community', 'Profile']) {
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(2);
    }

    const themeBtn = screen.getByRole('button', { name: 'Switch to dark theme' });
    fireEvent.click(themeBtn);
    expect(store.getState().ui.theme).toBe('dark');
  });

  it('renders Loading, Empty, Error (with retry), and Offline state views', () => {
    const onRetry = vi.fn();
    renderWithAppProviders(
      <>
        <LoadingState message="Fetching books..." />
        <EmptyState title="No shelves yet" description="Add your first book." />
        <ErrorState title="Load error" description="Backend failed." onRetry={onRetry} />
        <OfflineBanner isOnline={false} />
      </>,
    );

    expect(screen.getByText('Fetching books...')).toBeInTheDocument();
    expect(screen.getByText('No shelves yet')).toBeInTheDocument();
    expect(screen.getByText('Load error')).toBeInTheDocument();
    expect(screen.getByText('You are currently offline')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('loads OnboardingPage from /me/preferences and allows skipping onboarding', async () => {
    const store = createAppStore();
    store.dispatch(setAuthAuthenticated());

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      if (target.endsWith('/me/preferences') && (!options.method || options.method === 'GET')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                preferences: {
                  languages: ['English'],
                  genres: ['Poetry'],
                  timezone: 'Asia/Kolkata',
                  dailyMinutesGoal: 25,
                  yearlyBooksGoal: 18,
                  privacy: { profileVisibility: 'private', showReadingActivity: false },
                  appearance: { theme: 'light', reducedMotion: 'system' },
                },
                onboarding: { status: 'pending', completedAt: null, skippedAt: null },
              },
              meta: { requestId: 'req-1' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.endsWith('/me/onboarding/skip') && options.method === 'POST') {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                preferences: {
                  languages: ['English'],
                  genres: ['Poetry'],
                  timezone: 'Asia/Kolkata',
                  dailyMinutesGoal: 25,
                  yearlyBooksGoal: 18,
                  privacy: { profileVisibility: 'private', showReadingActivity: false },
                  appearance: { theme: 'light', reducedMotion: 'system' },
                },
                onboarding: { status: 'skipped', completedAt: null, skippedAt: '2026-11-29T12:00:00.000Z' },
              },
              meta: { requestId: 'req-2' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(new Response('{}', { status: 404 }));
    });

    renderWithAppProviders(<OnboardingPage />, { route: '/onboarding', store });

    await waitFor(() => {
      expect(screen.getByText('Set up your Cozy Corner')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Skip for now' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/me/onboarding/skip'),
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });
});
