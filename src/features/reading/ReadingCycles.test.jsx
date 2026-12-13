import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { ReadPage } from '../read/ReadPage.jsx';

function renderReadPage(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <ReadPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 07 Reading Cycles & Progress UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders print, audiobook, and unknown-length cycles, audited logs, completion dialog, and preserved history', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/reading/cycles')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                cycles: [
                  {
                    id: 'cyc-audio',
                    userBookId: 'ub-1',
                    bookId: 'b-1',
                    editionId: 'ed-audio',
                    editionSnapshot: { format: 'audiobook', audioDurationSeconds: 7200 },
                    cycleNumber: 2,
                    isReread: true,
                    status: 'active',
                    isActive: true,
                    unit: 'audio_seconds',
                    currentPosition: 3600,
                    total: 7200,
                    percentComplete: 50,
                    startedAt: '2026-11-28T00:00:00.000Z',
                    endedAt: null,
                    progressAudit: [
                      {
                        previousPosition: 0,
                        newPosition: 3600,
                        previousUnit: 'audio_seconds',
                        newUnit: 'audio_seconds',
                        note: 'Halfway mark synced',
                        recordedAt: '2026-11-29T00:00:00.000Z',
                      },
                    ],
                    book: {
                      id: 'b-1',
                      title: 'Randamoozham',
                      authors: [{ id: 'a1', name: 'M. T. Vasudevan Nair' }],
                    },
                    edition: { id: 'ed-audio', cover: { url: null, isFallback: true } },
                  },
                  {
                    id: 'cyc-unknown',
                    userBookId: 'ub-2',
                    bookId: 'b-2',
                    editionId: 'ed-unknown',
                    editionSnapshot: { format: 'ebook', pageCount: null },
                    cycleNumber: 1,
                    isReread: false,
                    status: 'active',
                    isActive: true,
                    unit: 'page',
                    currentPosition: 45,
                    total: null,
                    percentComplete: null,
                    startedAt: '2026-11-29T00:00:00.000Z',
                    endedAt: null,
                    progressAudit: [],
                    book: {
                      id: 'b-2',
                      title: 'Regional Folktales',
                      authors: [{ id: 'a2', name: 'A. K. Ramanujan' }],
                    },
                    edition: { id: 'ed-unknown', cover: { url: null, isFallback: true } },
                  },
                  {
                    id: 'cyc-done',
                    userBookId: 'ub-1',
                    bookId: 'b-1',
                    editionId: 'ed-print',
                    editionSnapshot: { format: 'paperback', pageCount: 310 },
                    cycleNumber: 1,
                    isReread: false,
                    status: 'completed',
                    isActive: false,
                    unit: 'page',
                    currentPosition: 310,
                    total: 310,
                    percentComplete: 100,
                    startedAt: '2026-09-01T00:00:00.000Z',
                    endedAt: '2026-09-20T00:00:00.000Z',
                    completionNote: 'Timeless classic',
                    progressAudit: [],
                    book: { id: 'b-1', title: 'Randamoozham', authors: [] },
                    edition: null,
                  },
                ],
              },
              meta: { pagination: { page: 1, limit: 100, total: 3, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/me/books')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { items: [], statusCounts: {} },
              meta: { pagination: { page: 1, limit: 50, total: 0, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/editions')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ data: { editions: [] } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ data: {} }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    renderReadPage();

    // Audiobook formatting + unknown-length rendering
    expect(await screen.findByText('1:00:00 / 2:00:00 (50%)')).toBeInTheDocument();
    expect(screen.getByText('Page 45 (total pages unknown)')).toBeInTheDocument();
    expect(screen.getByText(/Timeless classic/)).toBeInTheDocument();

    // Expand audit log
    fireEvent.click(screen.getByRole('button', { name: 'View Audit Log (1)' }));
    expect(await screen.findByText(/Halfway mark synced/)).toBeInTheDocument();

    // Open Update Progress modal and confirm audited note copy
    fireEvent.click(screen.getAllByRole('button', { name: 'Update Progress' })[0]);
    expect(
      await screen.findByText(/do not automatically add reading time or XP/i),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // Open Finish Reading Cycle dialog
    fireEvent.click(screen.getAllByRole('button', { name: 'Finish' })[0]);
    expect(await screen.findByText('Finish Reading Cycle')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Complete Cycle' })).toBeInTheDocument();
  });
});
