import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { BookDetailPage } from './BookDetailPage.jsx';
import { DiscoverPage } from './DiscoverPage.jsx';

function renderCatalogue(ui, { route = '/discover', store = createAppStore() } = {}) {
  store.dispatch(setAuthAuthenticated());
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 04 Catalogue & Editions UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders original fallback cover when URL is missing or fails to load', () => {
    const { rerender } = render(
      <BookCoverArt cover={null} title="Randamoozham" authorName="M. T. Vasudevan Nair" />,
    );
    expect(screen.getByRole('img', { name: 'Randamoozham fallback book cover' })).toBeInTheDocument();

    rerender(
      <BookCoverArt
        cover={{ url: 'https://broken.example/cover.jpg' }}
        title="Balyakalasakhi"
        authorName="Vaikom Muhammad Basheer"
      />,
    );
    const img = screen.getByRole('img', { name: 'Balyakalasakhi cover' });
    fireEvent.error(img);
    expect(screen.getByRole('img', { name: 'Balyakalasakhi fallback book cover' })).toBeInTheDocument();
  });

  it('renders search results, provider outage warning, and opens ManualBookModal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/books/search')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                localItems: [
                  {
                    id: 'book-1',
                    title: 'Pathummayude Aadu',
                    authors: [{ id: 'auth-1', name: 'Vaikom Muhammad Basheer' }],
                    languages: ['Malayalam'],
                    reviewStatus: 'approved',
                    primaryEdition: {
                      isbn13: '9788171301234',
                      cover: { url: null, isFallback: true },
                    },
                  },
                ],
                externalItems: [],
              },
              meta: {
                pagination: { page: 1, limit: 12, total: 1, totalPages: 1 },
                providers: {
                  googleBooks: { status: 'unavailable' },
                  openLibrary: { status: 'ok' },
                },
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response('{}', { status: 404 }));
    });

    renderCatalogue(<DiscoverPage />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Pathummayude Aadu' })).toBeInTheDocument();
      expect(screen.getByText('External catalogue provider unavailable')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add Manual / Regional Book' }));
    expect(screen.getByText('Add Book or Regional Edition')).toBeInTheDocument();
  });

  it('renders BookDetailPage with editions, cover license, and related books', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.endsWith('/me')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({ data: { user: { id: 'u1', role: 'user' } } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (target.endsWith('/books/book-1/editions')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                editions: [
                  {
                    id: 'ed-1',
                    title: 'Pathummayude Aadu',
                    format: 'paperback',
                    language: 'Malayalam',
                    isbn13: '9788171301234',
                    publisher: 'DC Books',
                    pageCount: 120,
                    cover: { license: 'original_fallback', attribution: 'Readora Original Fallback Cover' },
                  },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      if (target.endsWith('/books/book-1')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                book: {
                  id: 'book-1',
                  title: 'Pathummayude Aadu',
                  authors: [{ id: 'auth-1', name: 'Vaikom Muhammad Basheer' }],
                  languages: ['Malayalam'],
                  genres: ['Malayalam Literature'],
                  reviewStatus: 'approved',
                  isRegionalSubmission: true,
                  attribution: { provider: 'Readora Community Submission' },
                },
                editions: [],
                relatedBooks: [
                  { id: 'book-2', title: 'Ntuppuppakkoranendarnnu', authors: [{ name: 'Basheer' }] },
                ],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(new Response('{}', { status: 404 }));
    });

    renderCatalogue(
      <Routes>
        <Route path="/books/:id" element={<BookDetailPage />} />
      </Routes>,
      { route: '/books/book-1' },
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Pathummayude Aadu' })).toBeInTheDocument();
      expect(screen.getByText('Editions (1)')).toBeInTheDocument();
      expect(screen.getByText('Ntuppuppakkoranendarnnu')).toBeInTheDocument();
    });
  });
});
