import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { SystemStatusPage } from './SystemStatusPage.jsx';

function renderWithQueryClient(ui) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

describe('SystemStatusPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders API and Database healthy states from /api/v1/health and /api/v1/ready', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { status: 'ok', service: 'readora-api', timestamp: '2026-11-29T12:00:00.000Z' },
              meta: { requestId: 'req-health-1' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            data: {
              status: 'ready',
              checks: { database: 'up' },
              timestamp: '2026-11-29T12:00:00.000Z',
            },
            meta: { requestId: 'req-ready-1' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    });

    renderWithQueryClient(<SystemStatusPage />);

    await waitFor(() => {
      expect(screen.getByText('API Online')).toBeInTheDocument();
      expect(screen.getByText('Database Ready')).toBeInTheDocument();
    });
  });

  it('distinguishes database outage when /api/v1/ready returns 503', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/health')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { status: 'ok', service: 'readora-api', timestamp: '2026-11-29T12:00:00.000Z' },
              meta: { requestId: 'req-health-2' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            error: {
              code: 'SERVICE_UNAVAILABLE',
              message: 'Service is not ready because a required dependency is unavailable.',
              details: [{ component: 'database', status: 'down' }],
              requestId: 'req-ready-2',
            },
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    });

    renderWithQueryClient(<SystemStatusPage />);

    await waitFor(() => {
      expect(screen.getByText('API Online')).toBeInTheDocument();
      expect(screen.getByText('Dependency Outage')).toBeInTheDocument();
      expect(screen.getByText('SERVICE_UNAVAILABLE')).toBeInTheDocument();
    });
  });
});
