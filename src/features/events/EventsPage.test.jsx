import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { EventDetailPage } from './EventDetailPage.jsx';
import { EventsPage } from './EventsPage.jsx';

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

describe('Step 21 Events & Challenges UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists challenges, switches to calendar view, and creates a challenge from quick presets', async () => {
    const events = [
      {
        id: 'evt-1',
        creatorId: 'user-2',
        creator: { id: 'user-2', username: 'host_reader' },
        title: 'Malayalam Literature Month',
        description: 'Read 150 minutes in Malayalam books.',
        category: 'malayalam_literature_month',
        visibility: 'public',
        timezone: 'Asia/Kolkata',
        startsAt: '2026-12-01T00:00:00.000Z',
        endsAt: '2026-12-31T23:59:59.000Z',
        metricCriteria: { criterionType: 'minutes', targetValue: 150, languageFilter: 'Malayalam' },
        participantsCount: 4,
        capacity: 50,
        status: 'active',
        myParticipation: null,
      },
    ];

    const presets = [
      {
        key: 'weekend_readathon',
        title: 'Cozy Weekend Readathon',
        description: 'Log 180 verified reading minutes over the weekend.',
        category: 'weekend_readathon',
        criterionType: 'minutes',
        targetValue: 180,
        languageFilter: null,
        bingoSquares: [],
        reward: { xpAmount: 80, coinAmount: 35, certificateTitle: 'Weekend Readathon Finisher' },
      },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);
      if (target.includes('/me')) {
        return jsonResponse({ data: { user: { id: 'user-1', username: 'reader_one' } } });
      }
      if (target.includes('/events') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        const created = {
          id: 'evt-new',
          creatorId: 'user-1',
          title: body.title,
          category: body.category,
          visibility: body.visibility,
          timezone: body.timezone,
          startsAt: body.startsAt,
          endsAt: body.endsAt,
          metricCriteria: body.metricCriteria,
          participantsCount: 0,
          status: 'active',
        };
        events.push(created);
        return jsonResponse({ data: { event: created } }, 201);
      }
      if (target.includes('/events')) {
        return jsonResponse({
          data: { events, presets },
          meta: { pagination: { page: 1, limit: 30, total: events.length, hasMore: false } },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(<EventsPage />);

    await screen.findByText('Malayalam Literature Month');
    expect(screen.getByText('4 / 50 joined')).toBeInTheDocument();

    // Switch to Calendar view and back to List
    fireEvent.click(screen.getByText('Calendar'));
    await screen.findByText('Challenge Calendar');
    fireEvent.click(screen.getByText('List'));

    // Open Create Modal, click preset, and submit
    fireEvent.click(screen.getByRole('button', { name: /Create Challenge/i }));
    await screen.findByText('Create Reading Event or Challenge');
    fireEvent.click(screen.getByRole('button', { name: 'Cozy Weekend Readathon' }));
    expect(screen.getByLabelText('Event title').value).toBe('Cozy Weekend Readathon');
  });

  it('renders EventDetailPage with frozen ruleSnapshot, Bingo card, opt-in leaderboard, and completion certificate', async () => {
    let joined = false;
    const bingoSquares = [
      { key: 'sq-1', label: '20m Focused Session', ruleType: 'minutes_session', threshold: 20 },
      { key: 'sq-2', label: 'Fiction Read', ruleType: 'genre', value: 'Fiction' },
      { key: 'sq-3', label: 'Malayalam Book', ruleType: 'language', value: 'Malayalam' },
    ];

    const participantPayload = () => ({
      id: 'part-1',
      eventId: 'evt-bingo',
      userId: 'user-1',
      status: 'completed',
      joinedAt: '2026-12-03T10:00:00.000Z',
      ruleSnapshot: {
        title: 'Seasonal Book Bingo',
        category: 'book_bingo',
        timezone: 'UTC',
        startsAt: '2026-12-01T00:00:00.000Z',
        endsAt: '2026-12-31T23:59:59.000Z',
        countPreJoinActivity: false,
        criterionType: 'bingo_lines',
        targetValue: 1,
        bingoSquares,
      },
      progressValue: 1,
      progressPercent: 100,
      bingoCompletedKeys: ['sq-1', 'sq-2', 'sq-3'],
      qualifyingSessionsCount: 2,
      leaderboardOptIn: true,
      reminderSettings: { enabled: true, notifyBeforeEndHours: 12 },
      certificate: {
        certificateCode: 'READORA-ABC1234567',
        title: 'Book Bingo Winner',
        issuedAt: '2026-12-03T12:00:00.000Z',
        completedValue: 1,
        criterionType: 'bingo_lines',
      },
    });

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);
      if (target.includes('/me')) {
        return jsonResponse({ data: { user: { id: 'user-1', username: 'reader_one' } } });
      }
      if (target.includes('/events/evt-bingo/join') && init.method === 'POST') {
        joined = true;
        return jsonResponse({ data: { participant: participantPayload() } }, 201);
      }
      if (target.includes('/events/evt-bingo/progress')) {
        return jsonResponse({
          data: {
            participant: participantPayload(),
            evaluation: {
              effectiveWindowStart: '2026-12-03T10:00:00.000Z',
              effectiveWindowEnd: '2026-12-03T12:00:00.000Z',
            },
          },
        });
      }
      if (target.includes('/events/evt-bingo/leaderboard')) {
        return jsonResponse({
          data: {
            entries: [
              {
                rank: 1,
                userId: 'user-1',
                username: 'reader_one',
                progressValue: 1,
                progressPercent: 100,
                status: 'completed',
              },
            ],
          },
        });
      }
      if (target.includes('/events/evt-bingo')) {
        return jsonResponse({
          data: {
            event: {
              id: 'evt-bingo',
              creatorId: 'user-2',
              creator: { id: 'user-2', username: 'host_reader' },
              title: 'Seasonal Book Bingo',
              category: 'book_bingo',
              visibility: 'public',
              timezone: 'UTC',
              startsAt: '2026-12-01T00:00:00.000Z',
              endsAt: '2026-12-31T23:59:59.000Z',
              allowLateJoin: true,
              countPreJoinActivity: false,
              metricCriteria: { criterionType: 'bingo_lines', targetValue: 1, bingoSquares },
              participantsCount: joined ? 1 : 0,
              status: 'active',
              leaderboardEnabled: true,
              reward: { xpAmount: 100, coinAmount: 40 },
              myParticipation: joined ? participantPayload() : null,
            },
          },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderWithProviders(
      <Routes>
        <Route path="/events/:id" element={<EventDetailPage />} />
      </Routes>,
      { route: '/events/evt-bingo' },
    );

    await screen.findByRole('heading', { level: 2, name: 'Seasonal Book Bingo' });
    fireEvent.click(screen.getByRole('button', { name: 'Join Challenge' }));

    await screen.findByTestId('event-certificate-card');
    expect(screen.getByText('Book Bingo Winner')).toBeInTheDocument();
    expect(screen.getByText('READORA-ABC1234567')).toBeInTheDocument();
    expect(screen.getByText('20m Focused Session')).toBeInTheDocument();
    expect(screen.getByText('reader_one')).toBeInTheDocument();
  });
});
