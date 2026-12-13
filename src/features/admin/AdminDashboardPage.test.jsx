import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { AdminDashboardPage } from './AdminDashboardPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderWithProviders(ui) {
  const store = createAppStore();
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

describe('Step 24 Admin & Moderation Console UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders admin metrics, reports moderation, campaign preview/approve/dispatch guards, and audit logs', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/admin/metrics')) {
        return jsonResponse({
          data: {
            metrics: {
              users: { total: 12, restricted: 1, suspended: 0 },
              catalogue: { totalBooks: 40, pendingReviewBooks: 2, totalEditions: 52 },
              community: { completedSessions: 88, activeEvents: 3, activeClubs: 2 },
              moderation: { openReportsTotal: 1 },
              notificationsOutbox: { pending: 0, deadLetter: 0 },
            },
          },
        });
      }
      if (url.includes('/api/v1/admin/reports')) {
        return jsonResponse({
          data: {
            reports: [
              {
                reportId: 'rep-1',
                targetType: 'review',
                targetId: 'rev-1',
                reason: 'spam',
                snippet: 'Spam review snippet',
                targetStatus: 'active',
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/admin/moderate') && init.method === 'POST') {
        return jsonResponse({ data: { targetType: 'review', targetId: 'rev-1', status: 'hidden' } });
      }
      if (url.includes('/api/v1/admin/campaigns')) {
        return jsonResponse({
          data: {
            campaigns: [
              {
                id: 'camp-1',
                title: 'Draft Campaign',
                status: 'draft',
                estimatedRecipientsCount: 0,
                dispatchedCount: 0,
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/admin/audit-logs')) {
        return jsonResponse({
          data: {
            logs: [
              {
                id: 'log-1',
                actorUsername: 'chief_admin',
                action: 'moderate_review_hide',
                targetType: 'review',
                targetId: 'rev-1',
                summary: 'Hid review rev-1',
                createdAt: '2026-12-03T10:00:00.000Z',
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/admin/users')) {
        return jsonResponse({ data: { users: [] } });
      }
      if (url.includes('/api/v1/admin/catalogs')) {
        return jsonResponse({
          data: {
            tasks: [],
            achievements: [],
            rewardRules: [],
            themes: [
              {
                id: 'theme-1',
                key: 'cozy_corner',
                name: 'Cozy Corner',
                description: 'Starter theme',
                priceCoins: 0,
                isStarter: true,
                palette: {
                  wallBg: '#F6F3EB',
                  wallAccent: '#E8E0CF',
                  timber: '#734E2B',
                  timberDark: '#55381D',
                  trim: '#2D5140',
                  floor: '#DFD4BE',
                  textInk: '#263D30',
                  lampGlow: 'rgba(246, 201, 122, 0.28)',
                },
                active: true,
              },
            ],
            decorations: [
              {
                id: 'dec-1',
                key: 'potted_fern',
                name: 'Potted Brass Fern',
                category: 'plant',
                priceCoins: 0,
                isStarter: true,
                repeatable: true,
                maxOwned: 4,
                assetPath: '/assets/virtual-library/potted-fern.svg',
                active: true,
              },
            ],
            events: [],
          },
        });
      }
      if (url.includes('/api/v1/admin/themes/') && init.method === 'PATCH') {
        const parsed = JSON.parse(init.body);
        return jsonResponse({
          data: {
            theme: {
              id: 'theme-1',
              key: 'cozy_corner',
              ...parsed,
            },
          },
        });
      }
      if (url.includes('/api/v1/admin/decorations') && init.method === 'POST') {
        const parsed = JSON.parse(init.body);
        return jsonResponse(
          {
            data: {
              decoration: {
                id: 'dec-new',
                ...parsed,
                isStarter: false,
              },
            },
          },
          201,
        );
      }
      if (url.includes('/api/v1/books/search')) {
        return jsonResponse({ data: { books: [] } });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(<AdminDashboardPage />);

    expect(await screen.findByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Reports & Moderation/i }));
    expect(await screen.findByText('Spam review snippet')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hide Content' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/admin/moderate'),
        expect.objectContaining({ method: 'POST' }),
      );
    });

    fireEvent.click(screen.getByRole('tab', { name: /Campaigns/i }));
    expect(await screen.findByText('Draft Campaign')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dispatch' })).toBeDisabled();

    fireEvent.click(screen.getByRole('tab', { name: /Audit Log/i }));
    expect(await screen.findByText('moderate_review_hide')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Rules, Themes & Events/i }));
    expect(await screen.findByText(/Decorations Catalog \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText('Potted Brass Fern')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Add Decoration/i }));
    fireEvent.change(await screen.findByLabelText(/Unique Key/i), {
      target: { value: 'vintage_brass_globe' },
    });
    fireEvent.change(screen.getByLabelText(/Display Name/i), {
      target: { value: 'Vintage Brass Globe' },
    });
    fireEvent.change(screen.getByLabelText(/Description/i), {
      target: { value: 'Classic study globe decoration' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create Decoration' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/admin/decorations'),
        expect.objectContaining({ method: 'POST' }),
      );
    });

    fireEvent.click(screen.getByTestId('customize-theme-cozy_corner'));
    fireEvent.change(await screen.findByLabelText('Wall Background'), {
      target: { value: '#EFE5D5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Theme Colors' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/admin/themes/theme-1'),
        expect.objectContaining({
          method: 'PATCH',
          body: expect.stringContaining('#EFE5D5'),
        }),
      );
    });
  });
});
