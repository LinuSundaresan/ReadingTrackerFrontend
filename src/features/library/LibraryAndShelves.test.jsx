import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { LibraryPage } from './LibraryPage.jsx';

function renderLibrary(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <LibraryPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 05 Library & Personal Shelves UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders derived status views, custom shelves, and switches between Grid and Accessible List views', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/me/preferences')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                preferences: {
                  dailyMinutesGoal: 30,
                  yearlyBooksGoal: 24,
                  timezone: 'Asia/Kolkata',
                  appearance: { theme: 'light', reducedMotion: 'system' },
                },
                onboarding: { status: 'completed' },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/me/books')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                items: [
                  {
                    id: 'ub-1',
                    bookId: 'book-1',
                    status: 'reading',
                    favourite: true,
                    tags: ['classic'],
                    book: {
                      id: 'book-1',
                      title: 'Chemmeen',
                      authors: [{ id: 'a1', name: 'Thakazhi' }],
                    },
                    edition: { cover: { url: null, isFallback: true } },
                    shelves: [{ id: 's1', name: 'Monsoon Reads', visibility: 'private' }],
                  },
                ],
                statusCounts: {
                  all: 1,
                  want_to_read: 0,
                  reading: 1,
                  completed: 0,
                  paused: 0,
                  dnf: 0,
                  favourites: 1,
                },
              },
              meta: { pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/shelves')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                shelves: [
                  { id: 's1', name: 'Monsoon Reads', visibility: 'private', itemCount: 1 },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(new Response('{}', { status: 404 }));
    });

    renderLibrary();

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Chemmeen' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Currently Reading (1)' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Monsoon Reads (1)' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Accessible list view' }));
    expect(screen.getByRole('list', { name: 'Accessible library book list' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Import / Export CSV' }));
    expect(screen.getByText('Import & Export Library (CSV / JSON)')).toBeInTheDocument();
  });
});
