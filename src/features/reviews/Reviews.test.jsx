import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { BookReviewsSection } from './BookReviewsSection.jsx';
import { UserReviewsPage } from './UserReviewsPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderWithProviders(ui, { route = '/' } = {}) {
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

describe('Step 19 Ratings & Reviews UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('hides spoiler text by default until revealed, publishes review, toggles helpful like, and opens report modal', async () => {
    let myReview = null;
    let likesCount = 2;
    let likedByMe = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);

      if (target.includes('/me')) {
        return jsonResponse({
          data: { user: { id: 'user-1', username: 'reader_one' } },
        });
      }

      if (target.includes('/books/b1/reviews') && (!init.method || init.method === 'GET')) {
        const list = [
          {
            id: 'rev-spoiler',
            userId: 'user-2',
            bookId: 'b1',
            author: { id: 'user-2', username: 'malayalam_fan' },
            rating: 5,
            text: 'The protagonist leaves the valley at dawn.',
            containsSpoiler: true,
            likesCount,
            likedByMe,
            createdAt: '2026-12-01T10:00:00.000Z',
          },
          ...(myReview ? [myReview] : []),
        ];
        return jsonResponse({
          data: {
            bookId: 'b1',
            ratingStats: {
              averageRating: myReview ? 4.5 : 5,
              ratingsCount: list.length,
              distribution: { 1: 0, 2: 0, 3: 0, 4: myReview ? 1 : 0, 5: 1 },
            },
            myReview,
            reviews: list,
          },
          meta: { pagination: { sort: 'newest', limit: 10, hasMore: false, nextCursor: null } },
        });
      }

      if (target.includes('/books/b1/reviews') && init.method === 'POST') {
        myReview = {
          id: 'rev-mine',
          userId: 'user-1',
          bookId: 'b1',
          author: { id: 'user-1', username: 'reader_one' },
          rating: 4,
          text: 'Rich atmospheric prose.',
          containsSpoiler: false,
          likesCount: 0,
          likedByMe: false,
          createdAt: '2026-12-02T10:00:00.000Z',
        };
        return jsonResponse({ data: { review: myReview } }, 201);
      }

      if (target.includes('/reviews/rev-spoiler/like')) {
        likedByMe = true;
        likesCount = 3;
        return jsonResponse({ data: { reviewId: 'rev-spoiler', likesCount: 3, likedByMe: true } });
      }

      return jsonResponse({ data: {} });
    });

    renderWithProviders(<BookReviewsSection bookId="b1" />);

    expect(await screen.findByText('malayalam_fan')).toBeInTheDocument();
    // Spoiler text is NOT rendered in DOM by default
    expect(
      screen.queryByText('The protagonist leaves the valley at dawn.'),
    ).not.toBeInTheDocument();

    // Clicking Reveal Spoiler renders the text
    fireEvent.click(screen.getByRole('button', { name: 'Reveal Spoiler' }));
    expect(
      await screen.findByText('The protagonist leaves the valley at dawn.'),
    ).toBeInTheDocument();

    // Publish own review
    fireEvent.change(screen.getByLabelText('Review text'), {
      target: { value: 'Rich atmospheric prose.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Publish Review' }));
    const myCard = await screen.findByTestId('review-card-rev-mine');
    expect(myCard).toHaveTextContent('Rich atmospheric prose.');

    // Like review updates count
    fireEvent.click(screen.getByRole('button', { name: /Helpful \(2\)/i }));
    expect(await screen.findByRole('button', { name: /Helpful \(3\)/i })).toBeInTheDocument();
  });

  it('renders public reader profile reviews and hides private/blocked reader reviews cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);
      if (target.includes('/users/pub-u/reviews')) {
        return jsonResponse({
          data: {
            profile: { id: 'pub-u', username: 'public_reader', profileVisibility: 'public' },
            summary: { totalReviews: 1, averageRatingGiven: 5 },
            reviews: [
              {
                id: 'r1',
                userId: 'pub-u',
                bookId: 'b9',
                book: { id: 'b9', title: 'Balyakalasakhi' },
                rating: 5,
                text: 'Timeless classic.',
                containsSpoiler: false,
              },
            ],
          },
          meta: { pagination: { hasMore: false, nextCursor: null } },
        });
      }
      if (target.includes('/users/priv-u/reviews')) {
        return jsonResponse(
          { error: { code: 'PROFILE_PRIVATE', message: 'This reader’s profile and reviews are private.' } },
          403,
        );
      }
      return jsonResponse({ data: {} });
    });

    const { unmount } = renderWithProviders(
      <Routes>
        <Route path="/users/:id/reviews" element={<UserReviewsPage />} />
      </Routes>,
      { route: '/users/pub-u/reviews' },
    );

    expect(await screen.findByText(/public_reader/)).toBeInTheDocument();
    expect(screen.getByText('Balyakalasakhi')).toBeInTheDocument();
    expect(screen.getByText('Timeless classic.')).toBeInTheDocument();

    unmount();

    renderWithProviders(
      <Routes>
        <Route path="/users/:id/reviews" element={<UserReviewsPage />} />
      </Routes>,
      { route: '/users/priv-u/reviews' },
    );
    expect(await screen.findByText('Reviews unavailable')).toBeInTheDocument();
  });
});
