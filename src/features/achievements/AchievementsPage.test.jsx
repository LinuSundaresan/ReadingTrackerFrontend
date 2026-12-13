import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { setReducedMotionPreference } from '../../store/uiSlice.js';
import { AchievementsPage } from './AchievementsPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderAchievementsPage(store = createAppStore()) {
  store.dispatch(setAuthAuthenticated());
  store.dispatch(setReducedMotionPreference('reduce'));
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <AchievementsPage />
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 16 XP, Achievements & Milestones UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders level thresholds, unlocked and locked badges, reduced-motion celebration, and immutable XP ledger with compensations', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const target = String(url);

      if (target.includes('/achievements/me')) {
        return jsonResponse({
          data: {
            level: {
              totalXp: 520,
              level: 2,
              title: 'Story Seeker',
              currentLevelMinXp: 500,
              nextLevelMinXp: 1500,
              xpIntoCurrentLevel: 20,
              xpToNextLevel: 980,
              progressPercent: 2,
              levels: [
                { level: 1, minXp: 0, title: 'Apprentice Reader' },
                { level: 2, minXp: 500, title: 'Story Seeker' },
                { level: 3, minXp: 1500, title: 'Shelf Curator' },
                { level: 4, minXp: 3000, title: 'Cozy Scholar' },
                { level: 5, minXp: 6000, title: 'Library Archivist' },
                { level: 6, minXp: 10000, title: 'Master Bibliophile' },
              ],
            },
            unlockedCount: 1,
            totalCount: 2,
            recentNotifications: [
              {
                achievementKey: 'first_book',
                title: 'First Book Finished',
                xpReward: 100,
                unlockedAt: '2026-12-01T12:00:00.000Z',
                isNewlyUnlocked: true,
              },
            ],
            achievements: [
              {
                id: 'a1',
                key: 'first_book',
                title: 'First Book Finished',
                description: 'Complete your very first reading cycle.',
                category: 'reading',
                tier: 'bronze',
                iconKey: 'book',
                threshold: 1,
                xpReward: 100,
                unlocked: true,
                status: 'unlocked',
                unlockedAt: '2026-12-01T12:00:00.000Z',
                currentValue: 1,
                percentComplete: 100,
              },
              {
                id: 'a2',
                key: 'books_25',
                title: '25 Books Completed',
                description: 'Finish 25 complete reading cycles.',
                category: 'reading',
                tier: 'gold',
                iconKey: 'award',
                threshold: 25,
                xpReward: 500,
                unlocked: false,
                status: 'locked',
                currentValue: 1,
                percentComplete: 4,
              },
            ],
          },
        });
      }

      if (target.includes('/xp/history')) {
        return jsonResponse({
          data: {
            summary: { totalXp: 520, earnedXp: 540, compensatedXp: 20 },
            transactions: [
              {
                id: 'tx-1',
                entryType: 'milestone',
                amount: 100,
                rewardEventKey: 'xp:milestone:u1:first_book',
                localDate: '2026-12-01',
                summary: 'Unlocked milestone: First Book Finished',
                reason: null,
              },
              {
                id: 'tx-2',
                entryType: 'compensation',
                amount: -20,
                rewardEventKey: 'xp:session-adj:s1:2',
                localDate: '2026-12-01',
                summary: 'Session XP compensation',
                reason: 'Reading session deleted retroactively (-20 XP adjustment).',
              },
            ],
          },
          meta: { pagination: { page: 1, limit: 15, total: 2 } },
        });
      }

      return jsonResponse({ data: {} });
    });

    renderAchievementsPage();

    expect(await screen.findByText('Level 2: Story Seeker')).toBeInTheDocument();
    expect(screen.getByText('520 Total XP')).toBeInTheDocument();
    expect(screen.getByText('Reduced Motion Active')).toBeInTheDocument();
    expect(screen.getByText(/Milestone Unlocked! Congratulations/)).toBeInTheDocument();
    expect(screen.getByText('Lv.6 (10000 XP) — Master Bibliophile')).toBeInTheDocument();

    expect(screen.getByLabelText('Achievement badge: First Book Finished')).toBeInTheDocument();
    expect(screen.getByLabelText('Achievement badge: 25 Books Completed')).toBeInTheDocument();

    // Switch to Immutable XP Ledger tab & inspect compensation reason
    fireEvent.click(screen.getByRole('tab', { name: /Immutable XP Ledger/ }));
    expect(
      await screen.findByText('Reading session deleted retroactively (-20 XP adjustment).'),
    ).toBeInTheDocument();
    expect(screen.getByText('-20 XP')).toBeInTheDocument();
  });
});
