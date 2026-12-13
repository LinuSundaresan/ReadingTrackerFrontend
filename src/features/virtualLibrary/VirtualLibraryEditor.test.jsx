import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  Group: ({ children, onClick, onDragEnd, draggable }) => (
    <div
      data-testid={draggable ? 'konva-draggable-book' : 'konva-group'}
      data-draggable={draggable ? 'true' : 'false'}
      onClick={onClick}
      onDragEnd={(e) =>
        onDragEnd?.({
          ...e,
          target: {
            x: () => 500,
            y: () => 400,
            position: vi.fn(),
          },
        })
      }
    >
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

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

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

describe('Step 10 Virtual Library Editor UI & Optimistic Concurrency', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('supports edit mode, shelf add/rename, book drag/keyboard/tilt/mode, undo/redo, unshelved tray, and 409 conflict reload/retry', async () => {
    let putCallCount = 0;

    const baseLayoutData = {
      library: {
        id: 'vl-1',
        name: 'Cozy Main Room',
        visibility: 'private',
        revision: 1,
        logicalWidth: 1200,
        logicalHeight: 820,
        decorations: [],
      },
      bookcases: [
        { id: 'bc-1', title: 'Main Arched Bookcase', x: 130, y: 44, width: 940, height: 692 },
      ],
      shelves: [
        {
          id: 'sh-1',
          bookcaseId: 'bc-1',
          label: 'Top Alcove Shelf',
          x: 190,
          y: 274,
          width: 820,
          baselineY: 266,
          maxCapacity: 9,
          orderIndex: 0,
        },
        {
          id: 'sh-2',
          bookcaseId: 'bc-1',
          label: 'Middle Reading Shelf',
          x: 190,
          y: 484,
          width: 820,
          baselineY: 476,
          maxCapacity: 9,
          orderIndex: 1,
        },
      ],
      placements: [
        {
          id: 'pl-1',
          userBookId: 'ub-1',
          virtualShelfId: 'sh-1',
          slotIndex: 0,
          displayMode: 'spine',
          tiltDegrees: 0,
          zIndex: 0,
          isCurrentlyReading: true,
          userBook: { id: 'ub-1', status: 'reading' },
          book: { id: 'b-1', title: 'Khasakkinte Itihasam', authors: [{ name: 'O. V. Vijayan' }] },
          edition: { id: 'ed-1', cover: null },
        },
        {
          id: 'pl-2',
          userBookId: 'ub-2',
          virtualShelfId: 'sh-1',
          slotIndex: 1,
          displayMode: 'spine',
          tiltDegrees: 0,
          zIndex: 1,
          isCurrentlyReading: false,
          userBook: { id: 'ub-2', status: 'want_to_read' },
          book: { id: 'b-2', title: 'Chemmeen', authors: [{ name: 'Thakazhi' }] },
          edition: { id: 'ed-2', cover: null },
        },
      ],
      unshelvedBooks: [],
      summary: { totalPlacedBooks: 2, bookcaseCount: 1, shelfCount: 2, unshelvedCount: 0 },
    };

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (target.includes('/me/preferences')) {
        return jsonResponse({
          data: {
            preferences: { dailyMinutesGoal: 30, yearlyBooksGoal: 24, timezone: 'Asia/Kolkata' },
            onboarding: { status: 'completed' },
          },
        });
      }

      if (target.includes('/libraries/vl-1/layout') && method === 'PUT') {
        putCallCount += 1;
        const parsed = JSON.parse(options.body || '{}');
        if (putCallCount === 1 && parsed.expectedRevision === 1) {
          return jsonResponse(
            {
              error: {
                code: 'REVISION_CONFLICT',
                message: 'Another session modified this room.',
                details: [{ serverRevision: 3 }],
              },
            },
            409,
          );
        }
        return jsonResponse({
          data: {
            ...baseLayoutData,
            library: { ...baseLayoutData.library, revision: parsed.expectedRevision + 1 },
          },
        });
      }

      if (target.endsWith('/libraries') && method === 'GET') {
        return jsonResponse({
          data: {
            libraries: [baseLayoutData.library],
          },
        });
      }

      if (target.includes('/virtual-library')) {
        return jsonResponse({ data: baseLayoutData });
      }

      if (target.includes('/me/books')) {
        return jsonResponse({ data: { items: [], statusCounts: { reading: 1 } } });
      }

      if (target.includes('/shelves')) {
        return jsonResponse({ data: { shelves: [] } });
      }

      return jsonResponse({ data: {} });
    });

    renderLibrary();

    const shelfToggle = await screen.findByRole('button', { name: 'Virtual shelf view' });
    fireEvent.click(shelfToggle);

    // Wait for canvas book render and enter Edit Bookcase mode
    const editBtn = await screen.findByRole('button', { name: 'Edit Bookcase' });
    fireEvent.click(editBtn);

    expect(await screen.findByLabelText('Virtual library editor controls')).toBeInTheDocument();
    expect(screen.getByText('Unshelved Tray (0)')).toBeInTheDocument();

    // Add a shelf and verify Undo / Redo works
    fireEvent.click(screen.getByRole('button', { name: 'Add Shelf' }));
    expect(screen.getByText('Shelf 3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.queryByText('Shelf 3')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(screen.getByText('Shelf 3')).toBeInTheDocument();

    // Rename selected shelf
    const renameInput = screen.getByLabelText('Rename selected shelf');
    fireEvent.change(renameInput, { target: { value: 'Malayalam Classics' } });
    fireEvent.click(screen.getByRole('button', { name: 'Rename Shelf' }));
    expect(screen.getAllByText('Malayalam Classics').length).toBeGreaterThanOrEqual(2);

    // Click book directly in canvas to select it
    const bookText = screen.getByText('Khasakkinte Itihasam');
    fireEvent.click(bookText);
    expect(screen.getByText('Editing: Khasakkinte Itihasam')).toBeInTheDocument();

    // Change tilt and switch to Cover / Stack, plus trigger keyboard move
    fireEvent.click(screen.getByRole('button', { name: '-8°' }));
    expect(screen.getByText('Tilt (-8°):')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Move book down a shelf' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cover' }));

    // Simulate drag snap onto middle shelf on the Konva draggable node
    const draggableNodes = screen.getAllByTestId('konva-draggable-book');
    expect(draggableNodes.length).toBe(2);
    fireEvent.dragEnd(draggableNodes[0]);

    // Move book to Unshelved Tray then Place it back onto shelf
    fireEvent.click(screen.getByRole('button', { name: 'Move to Tray' }));
    expect(screen.getByText('Unshelved Tray (1)')).toBeInTheDocument();

    const placeButtons = screen.getAllByRole('button', { name: /^Place / });
    fireEvent.click(placeButtons[0]);
    expect(screen.getByText('Unshelved Tray (0)')).toBeInTheDocument();

    // Save Layout triggers mocked 409 conflict alert with Reload Latest & Retry Save
    fireEvent.click(screen.getByRole('button', { name: 'Save Layout' }));
    expect(
      await screen.findByText('Revision Conflict — Another Tab Changed This Room'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry Save' }));
    await waitFor(() => {
      expect(screen.getByText('Layout saved (revision 4).')).toBeInTheDocument();
    });
  });
});
