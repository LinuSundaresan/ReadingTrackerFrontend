import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { BookDetailPage } from './BookDetailPage.jsx';
import { DiscoverPage } from './DiscoverPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderWithRouter(ui, { route = '/discover' } = {}) {
  const store = createAppStore();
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

describe('Step 18 Discovery, Recommendations, Roulette & Passport UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders cold-start/explainable picks, opt-out banner, unread roulette spin, and verified reading passport', async () => {
    let optedOut = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);

      if (target.includes('/books/search')) {
        return jsonResponse({
          data: { localItems: [], externalItems: [] },
          meta: { pagination: { page: 1, limit: 12, total: 0, totalPages: 1 }, providers: {} },
        });
      }

      if (target.includes('/discovery/feed')) {
        return jsonResponse({
          data: {
            optedOut,
            isColdStart: !optedOut,
            personalized: optedOut
              ? []
              : [
                  {
                    id: 'b-rec-1',
                    title: 'Aadujeevitham',
                    authors: [{ id: 'a1', name: 'Benyamin' }],
                    languages: ['Malayalam'],
                    genres: ['Literary Fiction'],
                    reasons: ['Starter pick for new readers — personalize genres & languages anytime'],
                    primaryEdition: { id: 'ed1', cover: null },
                  },
                ],
            trending: [],
            newBooks: [],
            discoverySettings: {
              personalizedEnabled: !optedOut,
              excludeFromPublicAggregates: false,
              excludedBookIds: [],
            },
          },
        });
      }

      if (target.includes('/discovery/preferences') && init.method === 'PATCH') {
        optedOut = true;
        return jsonResponse({
          data: {
            discoverySettings: {
              personalizedEnabled: false,
              excludeFromPublicAggregates: false,
              excludedBookIds: [],
            },
          },
        });
      }

      if (target.includes('/discovery/roulette')) {
        return jsonResponse({
          data: {
            eligibleCount: 2,
            picked: {
              userBookId: 'ub-1',
              status: 'want_to_read',
              book: {
                id: 'b-roulette-1',
                title: 'Khasakkinte Itihasam',
                authors: [{ id: 'a2', name: 'O. V. Vijayan' }],
                languages: ['Malayalam'],
                genres: ['Literary Fiction'],
                primaryEdition: { id: 'ed2', cover: null },
              },
            },
          },
        });
      }

      if (target.includes('/discovery/passport')) {
        return jsonResponse({
          data: {
            totalCompletedBooks: 3,
            countriesCount: 1,
            verifiedBooksCount: 2,
            unverifiedAuthorBooksCount: 1,
            countries: [
              {
                country: 'India',
                booksCount: 2,
                authors: ['O. V. Vijayan', 'Vaikom Muhammad Basheer'],
                books: [{ bookId: 'b1', title: 'Khasakkinte Itihasam' }],
              },
            ],
            metadataIntegrityNote:
              'Only completed books with explicitly verified author country metadata appear in your Reading Passport.',
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderWithRouter(<DiscoverPage />);

    // Open For You & Trending tab
    fireEvent.click(screen.getByRole('tab', { name: /For You & Trending/i }));
    expect(await screen.findByText('Cold-Start Starter Picks')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Aadujeevitham' })).toBeInTheDocument();

    // Opt out of personalization
    fireEvent.click(screen.getByRole('switch', { name: 'Toggle personalized recommendations' }));
    expect(
      await screen.findByText('Personalized recommendations are turned off'),
    ).toBeInTheDocument();

    // Spin Unread Roulette
    fireEvent.click(screen.getByRole('tab', { name: /Unread Roulette/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Spin Unread Shelf' }));
    expect(await screen.findByRole('heading', { name: 'Khasakkinte Itihasam' })).toBeInTheDocument();

    // Check Reading Passport
    fireEvent.click(screen.getByRole('tab', { name: /Reading Passport/i }));
    expect(await screen.findByText('Verified Metadata Guarantee')).toBeInTheDocument();
    expect(screen.getByTestId('passport-country-India')).toBeInTheDocument();
  });

  it('renders edition selector, add-to-shelf control, and similar books on BookDetailPage', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/books/b1/editions')) {
        return jsonResponse({
          data: {
            editions: [
              { id: 'ed-pb', format: 'paperback', language: 'Malayalam', pageCount: 200, publisher: 'DC Books', cover: {} },
              { id: 'ed-hc', format: 'hardcover', language: 'English', pageCount: 220, publisher: 'Penguin', cover: {} },
            ],
          },
        });
      }

      if (target.includes('/books/b1')) {
        return jsonResponse({
          data: {
            book: {
              id: 'b1',
              title: 'Chemmeen',
              authors: [{ id: 'a1', name: 'Thakazhi', country: 'India', nationalityVerified: true }],
              languages: ['Malayalam'],
              genres: ['Literary Fiction'],
              moods: ['reflective'],
              reviewStatus: 'approved',
              attribution: { provider: 'Readora Local Catalogue' },
            },
            editions: [
              { id: 'ed-pb', format: 'paperback', language: 'Malayalam', pageCount: 200, publisher: 'DC Books', cover: {} },
              { id: 'ed-hc', format: 'hardcover', language: 'English', pageCount: 220, publisher: 'Penguin', cover: {} },
            ],
            relatedBooks: [],
          },
        });
      }

      if (target.includes('/shelves')) {
        return jsonResponse({
          data: { shelves: [{ id: 'shelf-1', name: 'Favorites' }] },
        });
      }

      if (target.includes('/me/books')) {
        return jsonResponse({ data: { items: [] } });
      }

      if (target.includes('/discovery/similar/b1')) {
        return jsonResponse({
          data: {
            seedBookId: 'b1',
            items: [
              {
                id: 'b2',
                title: 'Kayar',
                authors: [{ id: 'a1', name: 'Thakazhi' }],
                reasons: ['Same author: Thakazhi'],
              },
            ],
          },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderWithRouter(
      <Routes>
        <Route path="/books/:id" element={<BookDetailPage />} />
      </Routes>,
      { route: '/books/b1' },
    );

    expect(await screen.findByRole('heading', { name: 'Chemmeen' })).toBeInTheDocument();
    expect(screen.getByLabelText('Choose book edition')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to Shelf' })).toBeInTheDocument();
    expect(await screen.findByText('Similar Books')).toBeInTheDocument();
    expect(screen.getByText('Kayar')).toBeInTheDocument();
  });
});
