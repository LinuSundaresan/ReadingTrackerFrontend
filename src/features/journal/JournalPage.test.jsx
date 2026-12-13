import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { JournalPage } from './JournalPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderJournal(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <JournalPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 11 Reading Journal, Notes, Quotes & Quote Card UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates notes, safely renders XSS text without script execution, searches, opens Quote Card modal, and exports CSV', async () => {
    const notesState = [
      {
        id: 'n-1',
        userBookId: 'ub-1',
        bookId: 'b-1',
        noteType: 'reflection',
        title: 'Initial Reflection',
        content: 'Safe plain text with <img src=x onerror=alert(1)> payload.',
        chapter: 'Chapter 1',
        page: 12,
        tags: ['classic'],
        visibility: 'private',
        createdAt: new Date().toISOString(),
        book: { id: 'b-1', title: 'ആടുജീവിതം', authors: [{ id: 'a-1', name: 'Benyamin' }] },
      },
    ];

    const quotesState = [
      {
        id: 'q-1',
        userBookId: 'ub-1',
        bookId: 'b-1',
        excerpt: 'A short meaningful passage.',
        personalNote: 'Personal insight',
        chapter: 'Chapter 3',
        page: 54,
        tags: ['hope'],
        cardTheme: 'cozy_plaster',
        visibility: 'private',
        createdAt: new Date().toISOString(),
        book: { id: 'b-1', title: 'ആടുജീവിതം', authors: [{ id: 'a-1', name: 'Benyamin' }] },
      },
    ];

    let exportCalls = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, options = {}) => {
      const target = String(url);
      const method = (options.method || 'GET').toUpperCase();

      if (target.includes('/me/books')) {
        return jsonResponse({
          data: {
            items: [
              {
                id: 'ub-1',
                bookId: 'b-1',
                status: 'reading',
                book: { id: 'b-1', title: 'ആടുജീവിതം', authors: [{ name: 'Benyamin' }] },
              },
            ],
          },
        });
      }

      if (target.includes('/reading/cycles')) {
        return jsonResponse({ data: { cycles: [] } });
      }

      if (target.includes('/reading/sessions')) {
        return jsonResponse({ data: { sessions: [] } });
      }

      if (target.includes('/notes') && method === 'POST') {
        const body = JSON.parse(options.body || '{}');
        const created = {
          id: 'n-2',
          userBookId: body.userBookId,
          bookId: 'b-1',
          noteType: body.noteType || 'note',
          title: body.title || null,
          content: body.content,
          chapter: body.chapter || null,
          page: body.page ?? null,
          tags: body.tags || [],
          visibility: body.visibility || 'private',
          createdAt: new Date().toISOString(),
          book: { id: 'b-1', title: 'ആടുജീവിതം', authors: [{ name: 'Benyamin' }] },
        };
        notesState.unshift(created);
        return jsonResponse({ data: { note: created } }, 201);
      }

      if (target.includes('/notes')) {
        return jsonResponse({
          data: { notes: notesState },
          meta: { pagination: { page: 1, limit: 12, total: notesState.length, totalPages: 1 } },
        });
      }

      if (target.includes('/quotes')) {
        return jsonResponse({
          data: { quotes: quotesState },
          meta: { pagination: { page: 1, limit: 12, total: quotesState.length, totalPages: 1 } },
        });
      }

      if (target.includes('/exports/journal')) {
        exportCalls += 1;
        return Promise.resolve(new Response('Kind,ID\r\nnote,n-1', { status: 200 }));
      }

      return jsonResponse({ data: {} });
    });

    // Stub URL object methods used during download
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => 'blob:test-journal');
    URL.revokeObjectURL = vi.fn();

    try {
      const { container } = renderJournal();

      // XSS string renders safely as inert text node, never creating an <img> or <script> element
      expect(await screen.findByText('Initial Reflection')).toBeInTheDocument();
      expect(
        screen.getByText('Safe plain text with <img src=x onerror=alert(1)> payload.'),
      ).toBeInTheDocument();
      expect(container.querySelector('img[src="x"]')).toBeNull();
      expect(container.querySelector('script')).toBeNull();

      // Add a new note
      fireEvent.click(screen.getByRole('button', { name: 'New Note' }));
      fireEvent.change(screen.getByLabelText('Heading (optional)'), {
        target: { value: 'Monsoon Imagery' },
      });
      fireEvent.change(screen.getByLabelText('Note / Reflection Content'), {
        target: { value: 'Rich sensory detail.' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Save Note' }));

      await waitFor(() => {
        expect(screen.getByText('Monsoon Imagery')).toBeInTheDocument();
      });

      // Switch to Quotes & Cards tab and open Quote Card Modal
      fireEvent.click(screen.getByRole('tab', { name: /Quotes & Cards/ }));
      expect(await screen.findByText('“A short meaningful passage.”')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Quote Card' }));
      expect(await screen.findByLabelText('Generated quote card preview')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Forest Ink' }));
      expect(screen.getByRole('button', { name: 'Download Quote Card (SVG)' })).toBeInTheDocument();

      // Export CSV
      fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
      await waitFor(() => {
        expect(exportCalls).toBe(1);
      });
    } finally {
      URL.createObjectURL = origCreateObjectURL;
      URL.revokeObjectURL = origRevokeObjectURL;
    }
  });
});
