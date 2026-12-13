import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { ChartReportCard } from '../stats/ReportCharts.jsx';
import { LibraryCanvas } from '../virtualLibrary/LibraryCanvas.jsx';
import { ProfilePage } from './ProfilePage.jsx';

vi.mock('react-konva', () => ({
  Stage: ({ children, width, height }) => (
    <div data-testid="konva-stage" data-width={width} data-height={height}>
      {children}
    </div>
  ),
  Layer: ({ children }) => <div data-testid="konva-layer">{children}</div>,
  Group: ({ children }) => <div data-testid="konva-group">{children}</div>,
  Rect: () => <div data-testid="konva-rect" />,
  Image: () => <div data-testid="konva-image" />,
  Text: ({ text }) => <span>{text}</span>,
}));

vi.mock('use-image', () => ({
  default: () => [null, 'failed'],
}));

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderWithProviders(ui, store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 27 Accessibility & Account Privacy Controls', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exposes screen-reader summary & hidden canvas wrapper for LibraryCanvas and accessible table toggle for ChartReportCard', () => {
    renderWithProviders(
      <LibraryCanvas
        library={{ roomTheme: 'cozy_corner', ambientSettings: { weatherAnimation: 'rain' } }}
        bookcases={[{ id: 'bc1', x: 100, y: 50, width: 400, height: 600 }]}
        shelves={[{ id: 's1', bookcaseId: 'bc1', x: 120, y: 200, baselineY: 200, width: 360 }]}
        placements={[{ id: 'p1', userBookId: 'ub1', virtualShelfId: 's1' }]}
      />,
    );

    const canvasRegion = screen.getByRole('region', {
      name: /interactive virtual bookcase canvas/i,
    });
    expect(canvasRegion).toBeInTheDocument();
    const srSummary = screen.getByTestId('virtual-library-canvas-sr-summary');
    expect(srSummary.textContent).toContain('1 bookcase(s), 1 shelf/shelves, and 1 placed book(s)');
    expect(srSummary.textContent).toContain('Accessible List');

    renderWithProviders(
      <ChartReportCard
        title="Weekly Minutes"
        hasData
        chart={<div data-testid="mock-chart">Chart</div>}
        tableColumns={[{ title: 'Day', dataIndex: 'day', key: 'day' }]}
        tableData={[{ id: '1', day: 'Monday' }]}
      />,
    );

    expect(
      screen.getByRole('img', {
        name: 'Weekly Minutes chart',
      }),
    ).toHaveAccessibleDescription(/Toggle Show Data Table for keyboard-accessible values/i);

    const toggleBtn = screen.getByRole('button', { name: /Show Data Table/i });
    fireEvent.click(toggleBtn);
    expect(screen.getByText('Monday')).toBeInTheDocument();
  });

  it('renders data export, bulk session/device revocation, and guarded account deletion on ProfilePage', async () => {
    const createObjectUrlSpy = vi.fn(() => 'blob:mock-export');
    const revokeObjectUrlSpy = vi.fn();
    globalThis.URL.createObjectURL = createObjectUrlSpy;
    globalThis.URL.revokeObjectURL = revokeObjectUrlSpy;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    let deletedCalled = false;
    let revokeAllCalled = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const target = String(url);
      const method = (init?.method || 'GET').toUpperCase();

      if (target.endsWith('/api/v1/me/export') && method === 'GET') {
        return jsonResponse({
          data: {
            exportVersion: '1.0',
            exportedAt: '2026-12-06T12:00:00.000Z',
            retentionPolicy: { immediateDeletion: [], anonymizedOrRetained: [] },
            account: { id: 'u1', email: 'alice@example.com', username: 'alice' },
            collections: { notes: [], books: [] },
          },
        });
      }

      if (target.endsWith('/api/v1/me/sessions/revoke-all') && method === 'POST') {
        revokeAllCalled = true;
        return jsonResponse({
          data: { revokedSessionsCount: 2, removedDevicesCount: 1 },
        });
      }

      if (target.endsWith('/api/v1/me') && method === 'DELETE') {
        deletedCalled = true;
        return jsonResponse({
          data: { deleted: true, anonymized: true },
        });
      }

      if (target.endsWith('/api/v1/me/sessions')) {
        return jsonResponse({
          data: {
            sessions: [
              {
                id: 'sess1',
                createdAt: '2026-12-01T00:00:00.000Z',
                expiresAt: '2026-12-31T00:00:00.000Z',
              },
            ],
          },
        });
      }

      if (target.endsWith('/api/v1/devices')) {
        return jsonResponse({
          data: {
            devices: [
              {
                id: 'dev1',
                label: 'Chrome Laptop',
                platform: 'web',
                provider: 'webpush',
                tokenPreview: 'push_1...abcd',
              },
            ],
          },
        });
      }

      if (target.endsWith('/api/v1/me/preferences')) {
        return jsonResponse({
          data: {
            preferences: {
              languages: ['English'],
              genres: ['Fantasy'],
              timezone: 'UTC',
              dailyMinutesGoal: 20,
              yearlyBooksGoal: 12,
              privacy: { profileVisibility: 'private', showReadingActivity: false },
              appearance: { theme: 'light', reducedMotion: 'system' },
            },
            onboarding: { status: 'completed' },
            statsSettings: { streakThresholdMinutes: 5 },
            reminderSettings: { enabled: false },
            socialSettings: { suppressAutomatedActivity: false },
          },
        });
      }

      if (target.endsWith('/api/v1/blocks')) {
        return jsonResponse({ data: { blockedUsers: [] } });
      }

      if (target.endsWith('/api/v1/me')) {
        return jsonResponse({
          data: {
            user: {
              id: 'u1',
              email: 'alice@example.com',
              username: 'alice',
              role: 'user',
              isEmailVerified: true,
              preferences: {
                languages: ['English'],
                genres: ['Fantasy'],
                timezone: 'UTC',
                dailyMinutesGoal: 20,
                yearlyBooksGoal: 12,
                privacy: { profileVisibility: 'private', showReadingActivity: false },
                appearance: { theme: 'light', reducedMotion: 'system' },
              },
              onboarding: { status: 'completed' },
            },
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    const store = createAppStore();
    renderWithProviders(<ProfilePage />, store);

    expect(await screen.findByText('Chrome Laptop')).toBeInTheDocument();
    expect(screen.getByTestId('account-privacy-lifecycle-card')).toBeInTheDocument();

    // Test Download My Data (JSON)
    fireEvent.click(screen.getByTestId('export-account-data-btn'));
    expect(
      await screen.findByText(/Account export downloaded \(2 data categories\)/i),
    ).toBeInTheDocument();
    expect(clickSpy).toHaveBeenCalled();

    // Open Delete Modal and validate confirmation requirement
    fireEvent.click(screen.getByTestId('open-delete-account-modal-btn'));
    const confirmBtn = await screen.findByTestId('confirm-delete-account-btn');
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(
      screen.getByLabelText('Current password to confirm account deletion'),
      { target: { value: 'Password123!' } },
    );
    fireEvent.change(
      screen.getByLabelText('Type DELETE to confirm account deletion'),
      { target: { value: 'DELETE' } },
    );
    expect(confirmBtn).not.toBeDisabled();
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(deletedCalled).toBe(true);
    });
    expect(store.getState().auth.status).toBe('unauthenticated');
    expect(revokeAllCalled).toBe(false);
  });
});
