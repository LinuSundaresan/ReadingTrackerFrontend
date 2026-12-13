import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { ClubDetailPage } from './ClubDetailPage.jsx';
import { ClubsPage } from './ClubsPage.jsx';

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

describe('Step 22 Clubs, Buddy Reads, Silent Rooms & Messaging UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders ClubsPage tabs and respects buddy read opt-in progress privacy', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/auth/me')) {
        return jsonResponse({ data: { user: { id: 'u1', username: 'reader1' } } });
      }
      if (url.includes('/api/v1/clubs/invitations')) {
        return jsonResponse({ data: { invitations: [] } });
      }
      if (url.includes('/api/v1/clubs')) {
        return jsonResponse({
          data: {
            clubs: [
              {
                id: 'c1',
                name: 'Evening Quiet Club',
                description: 'Gentle weekly chapter pace.',
                visibility: 'public',
                ownerId: 'u2',
                owner: { id: 'u2', username: 'host2' },
                membersCount: 3,
                status: 'active',
                myMembership: null,
              },
            ],
          },
          meta: { pagination: { page: 1, limit: 20, total: 1 } },
        });
      }
      if (url.includes('/api/v1/buddy-reads')) {
        return jsonResponse({
          data: {
            buddyReads: [
              {
                id: 'br1',
                title: 'Two-Reader Novel',
                bookId: 'b1',
                book: { id: 'b1', title: 'Aadujeevitham' },
                status: 'active',
                participants: [
                  {
                    userId: 'u1',
                    username: 'reader1',
                    status: 'joined',
                    shareProgress: true,
                    sharedProgressPercent: 45,
                  },
                  {
                    userId: 'u2',
                    username: 'partner2',
                    status: 'joined',
                    shareProgress: false,
                    sharedProgressPercent: null,
                  },
                ],
                notes: [],
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/rooms')) {
        return jsonResponse({
          data: {
            rooms: [
              {
                id: 'r1',
                name: 'Monsoon Silence',
                scope: 'public',
                ambientPreset: 'rain_soft',
                activeParticipantsCount: 2,
                hostId: 'u2',
                host: { id: 'u2', username: 'host2' },
              },
            ],
          },
        });
      }
      if (url.includes('/api/v1/messages/threads')) {
        return jsonResponse({ data: { threads: [] } });
      }
      if (url.includes('/api/v1/books')) {
        return jsonResponse({ data: { books: [] } });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(<ClubsPage />);

    expect(await screen.findByText('Evening Quiet Club')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Buddy Reads/i }));
    expect(await screen.findByText('Two-Reader Novel')).toBeInTheDocument();
    expect(screen.getAllByText('45%').length).toBeGreaterThan(0);
    expect(screen.getByText('Progress private (opt-in disabled)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Silent Rooms/i }));
    expect(await screen.findByText('Monsoon Silence')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Private Messages/i }));
    expect(
      await screen.findByText('Optional Private Messaging (No Location Sharing)'),
    ).toBeInTheDocument();
  });

  it('renders ClubDetailPage with pending approval queue and chapter spoiler boundary shield', async () => {
    let currentMaxChapter = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/auth/me')) {
        return jsonResponse({ data: { user: { id: 'u1', username: 'owner1' } } });
      }
      if (url.includes('/api/v1/clubs/c1/members')) {
        return jsonResponse({
          data: {
            members: [
              { id: 'm1', clubId: 'c1', userId: 'u1', role: 'owner', status: 'active', user: { id: 'u1', username: 'owner1' } },
              { id: 'm2', clubId: 'c1', userId: 'u2', role: 'member', status: 'pending', user: { id: 'u2', username: 'applicant2' } },
            ],
          },
        });
      }
      if (url.includes('/api/v1/clubs/c1/discussions')) {
        if (url.includes('maxChapter=5')) currentMaxChapter = 5;
        return jsonResponse({
          data: {
            discussions: [
              {
                id: 'd1',
                clubId: 'c1',
                authorId: 'u2',
                author: { id: 'u2', username: 'applicant2' },
                title: 'Chapter 5 Twist',
                chapterNumber: 5,
                spoilerLocked: currentMaxChapter < 5,
                body: currentMaxChapter < 5 ? null : 'The twist happens at dawn.',
                isPinned: false,
                moderationStatus: 'active',
                replies: [],
              },
            ],
          },
          meta: { pagination: { page: 1, limit: 20, total: 1 } },
        });
      }
      if (url.includes('/api/v1/clubs/c1/meetings')) {
        return jsonResponse({ data: { meetings: [] } });
      }
      if (url.includes('/api/v1/clubs/c1')) {
        return jsonResponse({
          data: {
            club: {
              id: 'c1',
              name: 'Cozy Mystery Club',
              visibility: 'private',
              ownerId: 'u1',
              owner: { id: 'u1', username: 'owner1' },
              membersCount: 1,
              readingSchedule: [{ id: 's1', label: 'Week 1', startChapter: 1, endChapter: 5 }],
              status: 'active',
              myMembership: { id: 'm1', clubId: 'c1', userId: 'u1', role: 'owner', status: 'active' },
            },
          },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(
      <Routes>
        <Route path="/clubs/:id" element={<ClubDetailPage />} />
      </Routes>,
      { route: '/clubs/c1' },
    );

    expect(await screen.findByText('Cozy Mystery Club')).toBeInTheDocument();
    expect(await screen.findByText('Pending Join Requests (1)')).toBeInTheDocument();
    expect(screen.getByText('applicant2')).toBeInTheDocument();
    expect(
      await screen.findByText('Spoiler boundary active: Chapter 5 content hidden'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Unlock up to Ch. 5/i }));
    expect(await screen.findByText('The twist happens at dawn.')).toBeInTheDocument();
  });
});
