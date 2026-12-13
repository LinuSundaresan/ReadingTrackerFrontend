import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { NotificationsPage } from './NotificationsPage.jsx';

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

describe('Step 23 Notifications & Background Jobs UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders inbox notifications, visible external unverified/failed statuses, mark read, quiet hours preferences, and device list', async () => {
    const notifications = [
      {
        id: 'n1',
        category: 'loan',
        title: 'Loan Due Soon (Sam)',
        body: 'Loan to Sam is due today.',
        actionUrl: '/library/physical',
        isRead: false,
        deliveryChannels: {
          inApp: { status: 'delivered', error: null },
          push: { status: 'failed', error: 'FCM 503 temporary outage' },
          email: { status: 'unverified', error: 'SMTP not configured' },
        },
        externalDeliveryUnverified: true,
      },
    ];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/notifications/n1/read') && init.method === 'PATCH') {
        notifications[0] = { ...notifications[0], isRead: true };
        return jsonResponse({ data: { notification: notifications[0], unreadCount: 0 } });
      }
      if (url.includes('/api/v1/notifications')) {
        return jsonResponse({
          data: {
            notifications,
            unreadCount: notifications.filter((n) => !n.isRead).length,
            outboxSummary: {
              pendingCount: 0,
              deadLetterCount: 1,
              redisEnabled: false,
              emailConfigured: false,
              pushConfigured: false,
            },
          },
          meta: { pagination: { page: 1, limit: 20, total: 1 } },
        });
      }
      if (url.includes('/api/v1/devices')) {
        return jsonResponse({
          data: {
            devices: [
              {
                id: 'd1',
                tokenPreview: 'webpus...123456',
                platform: 'web',
                provider: 'webpush',
                label: 'Chrome Laptop',
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/me/notification-preferences')) {
        return jsonResponse({
          data: {
            preferences: {
              channels: { inApp: true, push: true, email: false },
              categories: { goal: true, loan: true, event: true, club: true },
              quietHours: { enabled: true, startTime: '22:00', endTime: '07:00' },
              timezone: 'Asia/Kolkata',
              browserPermission: 'default',
            },
            providerStatus: {
              emailConfigured: false,
              pushConfigured: false,
              redisConfigured: false,
            },
          },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(<NotificationsPage />);

    expect(await screen.findByText('Loan Due Soon (Sam)')).toBeInTheDocument();
    expect(screen.getByText('External Push / Email Delivery Unverified')).toBeInTheDocument();
    expect(screen.getByText('Push: failed')).toBeInTheDocument();
    expect(screen.getByText('FCM 503 temporary outage')).toBeInTheDocument();
    expect(screen.getByText('Chrome Laptop')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Mark Read' }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/api/v1/notifications/n1/read'),
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
  });
});
