import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { LibraryPage } from '../library/LibraryPage.jsx';

vi.mock('react-konva', () => ({
  Stage: ({ children, width, height }) => (
    <div data-testid="konva-stage" data-width={width} data-height={height}>
      {children}
    </div>
  ),
  Layer: ({ children }) => <div data-testid="konva-layer">{children}</div>,
  Group: ({ children, onClick }) => (
    <div data-testid="konva-group" onClick={onClick}>
      {children}
    </div>
  ),
  Rect: () => <div data-testid="konva-rect" />,
  Image: () => <div data-testid="konva-image" />,
  Text: ({ text }) => <span>{text}</span>,
}));

vi.mock('use-image', () => ({
  default: () => [null, 'failed'],
}));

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

describe('Step 09 Virtual Library Renderer & Read-Only Shelf UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('switches to Shelf view, renders real Malayalam book with missing-cover fallback, opens detail drawer, and hides Step 13 daily goal', async () => {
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

      if (target.includes('/virtual-library')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                library: {
                  id: 'vl-1',
                  name: 'My Cozy Bookcase',
                  logicalWidth: 1200,
                  logicalHeight: 820,
                  decorations: [
                    { key: 'dec-fern', type: 'potted_fern', x: 20, y: 630, width: 84, height: 108 },
                  ],
                },
                bookcases: [
                  { id: 'bc-1', title: 'Main Arched Bookcase', x: 130, y: 44, width: 940, height: 692 },
                ],
                shelves: [
                  { id: 'vs-1', label: 'Top Alcove Shelf', x: 190, y: 274, width: 820, baselineY: 266, maxCapacity: 9 },
                ],
                placements: [
                  {
                    id: 'pl-1',
                    virtualShelfId: 'vs-1',
                    userBookId: 'ub-1',
                    slotIndex: 0,
                    displayMode: 'cover',
                    tiltDegrees: 0,
                    isCurrentlyReading: true,
                    userBook: {
                      id: 'ub-1',
                      bookId: 'book-1',
                      status: 'reading',
                      tags: ['classic'],
                      completedCyclesCount: 0,
                    },
                    book: {
                      id: 'book-1',
                      title: 'ആടുജീവിതം',
                      authors: [{ id: 'a1', name: 'Benyamin' }],
                    },
                    edition: { format: 'paperback', cover: { url: null, isFallback: true } },
                    shelves: [{ id: 's1', name: 'Monsoon Reads' }],
                    activeCycle: {
                      id: 'cyc-1',
                      unit: 'page',
                      currentPosition: 50,
                      total: 200,
                      percentComplete: 25,
                    },
                  },
                ],
                summary: { totalPlaced: 1, currentlyReadingCount: 1 },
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
                    favourite: false,
                    tags: ['classic'],
                    book: {
                      id: 'book-1',
                      title: 'ആടുജീവിതം',
                      authors: [{ id: 'a1', name: 'Benyamin' }],
                    },
                    edition: { cover: { url: null, isFallback: true } },
                    shelves: [{ id: 's1', name: 'Monsoon Reads', visibility: 'private' }],
                  },
                ],
                statusCounts: { all: 1, reading: 1, want_to_read: 0, completed: 0, paused: 0, dnf: 0, favourites: 0 },
              },
              meta: { pagination: { page: 1, limit: 24, total: 1, totalPages: 1 } },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      if (target.includes('/shelves')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ data: { shelves: [{ id: 's1', name: 'Monsoon Reads', bookCount: 1 }] } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(new Response(JSON.stringify({ data: {} }), { status: 200 }));
    });

    renderLibrary();

    // Switch to Shelf (Virtual Library) view
    fireEvent.click(await screen.findByRole('button', { name: 'Virtual shelf view' }));

    expect(await screen.findByTestId('konva-stage')).toBeInTheDocument();
    expect(screen.getByText('Main Arched Bookcase')).toBeInTheDocument();
    expect(screen.getByText('ആടുജീവിതം')).toBeInTheDocument();
    expect(screen.getByText('Reading')).toBeInTheDocument();
    // Step 13 daily goal summary stays hidden in Step 09
    expect(screen.queryByText(/dailyMinutesGoal/i)).not.toBeInTheDocument();

    // Tapping book opens detail drawer with progress & Resume Reading
    fireEvent.click(screen.getByText('ആടുജീവിതം'));
    expect(await screen.findByText('Page 50 of 200 (25%)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Resume Reading' })).toBeInTheDocument();

    // Accessible list provides equivalent actions
    fireEvent.click(screen.getByRole('button', { name: 'Accessible list view' }));
    expect(await screen.findByRole('list', { name: 'Accessible library book list' })).toBeInTheDocument();
  });
});
