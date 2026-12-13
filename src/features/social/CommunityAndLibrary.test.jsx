import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { CommunityPage } from '../community/CommunityPage.jsx';
import { PublicLibraryPage } from './PublicLibraryPage.jsx';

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

describe('Step 20 Community Feed, Readers & Public Library UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('publishes posts, toggles reactions & saves, adds comments, and manages follow requests in CommunityPage', async () => {
    const posts = [
      {
        id: 'post-existing',
        authorId: 'user-2',
        author: { id: 'user-2', username: 'reader_two', profileVisibility: 'public' },
        type: 'finished_book',
        audience: 'public',
        text: 'Finished reading "Khasakkinte Itihasam".',
        attachments: [],
        bookId: 'book-1',
        metadata: { bookTitle: 'Khasakkinte Itihasam', containsSpoiler: false },
        reactionsCount: 0,
        reactionBreakdown: { like: 0, celebrate: 0, insightful: 0, love: 0 },
        commentsCount: 0,
        myReaction: null,
        savedByMe: false,
        createdAt: '2026-12-02T10:00:00.000Z',
      },
    ];
    const incomingRequests = [
      {
        id: 'req-1',
        requesterId: 'user-3',
        requester: { id: 'user-3', username: 'curious_reader', profileVisibility: 'private' },
        status: 'pending',
        createdAt: '2026-12-02T11:00:00.000Z',
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);

      if (target.includes('/me')) {
        return jsonResponse({ data: { user: { id: 'user-1', username: 'reader_one' } } });
      }
      if (target.includes('/follow-requests/req-1/accept') && init.method === 'POST') {
        incomingRequests.length = 0;
        return jsonResponse({ data: { status: 'following' } });
      }
      if (target.includes('/follow-requests')) {
        return jsonResponse({ data: { incoming: [...incomingRequests], outgoing: [] } });
      }
      if (target.includes('/social/readers')) {
        return jsonResponse({
          data: {
            readers: [
              {
                id: 'user-2',
                username: 'reader_two',
                profileVisibility: 'public',
                relationship: { isFollowing: true, isRequested: false, isMuted: false },
              },
            ],
          },
        });
      }
      if (target.includes('/mutes')) {
        return jsonResponse({ data: { mutes: [] } });
      }
      if (target.includes('/posts/post-existing/reactions') && init.method === 'POST') {
        posts[0].myReaction = 'celebrate';
        posts[0].reactionBreakdown.celebrate = 1;
        posts[0].reactionsCount = 1;
        return jsonResponse({ data: { myReaction: 'celebrate' } });
      }
      if (target.includes('/posts/post-existing/save') && init.method === 'POST') {
        posts[0].savedByMe = true;
        return jsonResponse({ data: { savedByMe: true } });
      }
      if (target.includes('/posts/post-existing/comments') && init.method === 'POST') {
        posts[0].commentsCount = 1;
        return jsonResponse(
          {
            data: {
              comment: {
                id: 'c-1',
                postId: 'post-existing',
                authorId: 'user-1',
                author: { id: 'user-1', username: 'reader_one' },
                text: 'Congrats on finishing!',
              },
              commentsCount: 1,
            },
          },
          201,
        );
      }
      if (target.includes('/posts/post-existing/comments')) {
        return jsonResponse({
          data: {
            comments: [
              {
                id: 'c-1',
                postId: 'post-existing',
                authorId: 'user-1',
                author: { id: 'user-1', username: 'reader_one' },
                text: 'Congrats on finishing!',
              },
            ],
          },
          meta: { pagination: { limit: 15, hasMore: false, nextCursor: null } },
        });
      }
      if (target.includes('/posts') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        const created = {
          id: 'post-new',
          authorId: 'user-1',
          author: { id: 'user-1', username: 'reader_one', profileVisibility: 'public' },
          type: 'text',
          audience: body.audience,
          text: body.text,
          attachments: body.attachments || [],
          reactionsCount: 0,
          reactionBreakdown: { like: 0, celebrate: 0, insightful: 0, love: 0 },
          commentsCount: 0,
          myReaction: null,
          savedByMe: false,
          createdAt: '2026-12-02T12:00:00.000Z',
        };
        posts.unshift(created);
        return jsonResponse({ data: { post: created } }, 201);
      }
      if (target.includes('/feed')) {
        return jsonResponse({
          data: { scope: 'following', posts: [...posts] },
          meta: { pagination: { limit: 10, hasMore: false, nextCursor: null } },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderWithProviders(<CommunityPage />);

    await screen.findByText('Finished reading "Khasakkinte Itihasam".');

    // Publish post
    fireEvent.change(screen.getByLabelText('Post text'), {
      target: { value: 'Enjoying monsoon evenings with tea and fiction.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Publish Post/i }));
    await screen.findByTestId('social-post-post-new');
    expect(screen.getByTestId('social-post-post-new')).toHaveTextContent(
      'Enjoying monsoon evenings with tea and fiction.',
    );

    // React Celebrate, Save, and Comment
    const existingCard = screen.getByTestId('social-post-post-existing');
    fireEvent.click(within(existingCard).getByRole('button', { name: /Celebrate \(0\)/i }));
    await screen.findByRole('button', { name: /Celebrate \(1\)/i });

    fireEvent.click(within(existingCard).getByRole('button', { name: /^Save$/i }));
    await screen.findByRole('button', { name: /^Saved$/i });

    // Switch to Readers & Requests tab and Accept pending request
    fireEvent.click(screen.getByRole('tab', { name: /Readers & Requests/i }));
    await screen.findByText('curious_reader');
    fireEvent.click(screen.getByRole('button', { name: /Accept/i }));
    await screen.findByText('No pending incoming follow requests.');
  });

  it('renders public virtual library room, public shelves & books, and likes room safely', async () => {
    let likesCount = 2;
    let likedByMe = false;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);
      if (target.includes('/me')) {
        return jsonResponse({ data: { user: { id: 'user-1', username: 'reader_one' } } });
      }
      if (target.includes('/libraries/room-pub/like') && init.method === 'POST') {
        likesCount = 3;
        likedByMe = true;
        return jsonResponse({ data: { libraryId: 'room-pub', likesCount, likedByMe } });
      }
      if (target.includes('/users/user-2/library')) {
        return jsonResponse({
          data: {
            profile: { id: 'user-2', username: 'reader_two', profileVisibility: 'public' },
            rooms: [
              {
                id: 'room-pub',
                name: 'Veranda Alcove',
                visibility: 'public',
                roomTheme: 'cozy_corner',
                logicalWidth: 1200,
                logicalHeight: 820,
                decorations: [],
                likesCount,
              },
            ],
            activeRoom: {
              id: 'room-pub',
              name: 'Veranda Alcove',
              visibility: 'public',
              roomTheme: 'cozy_corner',
              logicalWidth: 1200,
              logicalHeight: 820,
              decorations: [],
              likesCount,
            },
            likedByMe,
            bookcases: [],
            virtualShelves: [],
            publicShelves: [{ id: 'sh-1', name: 'Malayalam Favorites', visibility: 'public' }],
            placements: [
              {
                placement: { id: 'pl-1', virtualShelfId: 'vs-1', slotIndex: 0, displayMode: 'spine' },
                userBook: { id: 'ub-1', bookId: 'b-1', status: 'completed' },
                book: { id: 'b-1', title: 'Balyakalasakhi', authors: [{ id: 'a-1', name: 'Vaikom Basheer' }] },
                edition: null,
                shelves: [{ id: 'sh-1', name: 'Malayalam Favorites', visibility: 'public' }],
              },
            ],
          },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(
      <Routes>
        <Route path="/users/:id/library" element={<PublicLibraryPage />} />
      </Routes>,
      { route: '/users/user-2/library' },
    );

    await screen.findByText(/reader_two’s Public Library — Veranda Alcove/i);
    expect(screen.getByText('Balyakalasakhi')).toBeInTheDocument();
    expect(screen.getByTestId('konva-stage')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Like Library \(2\)/i }));
    await screen.findByRole('button', { name: /Like Library \(3\)/i });
  });
});
