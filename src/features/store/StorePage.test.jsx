import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { setReducedMotionPreference } from '../../store/uiSlice.js';
import { LibraryCanvas } from '../virtualLibrary/LibraryCanvas.jsx';
import { StorePage } from './StorePage.jsx';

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
  Circle: () => <div data-testid="konva-circle" />,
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

function renderWithProviders(ui, { reducedMotion = 'no-preference' } = {}) {
  const store = createAppStore();
  store.dispatch(setAuthAuthenticated());
  store.dispatch(setReducedMotionPreference(reducedMotion));
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 17 Decor Store, Leaf Coins & Ambient Motion UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders wallet balance, themes (Cozy Corner, Minimalist, Midnight, Kerala Heritage), decorations store, purchase flow, and coin ledger', async () => {
    let balance = 55;
    let lifetimeSpent = 0;

    vi.spyOn(globalThis, 'fetch').mockImplementation((url, init = {}) => {
      const target = String(url);

      if (target.includes('/wallet/balance')) {
        return jsonResponse({
          data: {
            currency: 'leaf_coins',
            balance,
            lifetimeEarned: 55,
            lifetimeSpent,
            policyNote:
              'Leaf Coins are earned only from server-validated reading tasks and milestones.',
          },
        });
      }

      if (target.includes('/library-themes')) {
        return jsonResponse({
          data: {
            themes: [
              {
                key: 'cozy_corner',
                name: 'Cozy Corner',
                description: 'Starter free oak alcove.',
                priceCoins: 0,
                isStarter: true,
                isOwned: true,
                palette: { wallBg: '#F6F3EB' },
                artworkPath: '/assets/virtual-library/theme-cozy-corner.svg',
              },
              {
                key: 'minimalist',
                name: 'Minimalist Ash',
                description: 'Scandinavian gallery frame.',
                priceCoins: 35,
                isStarter: false,
                isOwned: false,
                palette: { wallBg: '#F8F7F4' },
                artworkPath: '/assets/virtual-library/theme-minimalist.svg',
              },
              {
                key: 'midnight',
                name: 'Midnight Study',
                description: 'Nocturnal study.',
                priceCoins: 60,
                isStarter: false,
                isOwned: false,
                palette: { wallBg: '#16212C' },
                artworkPath: '/assets/virtual-library/theme-midnight.svg',
              },
              {
                key: 'kerala_heritage',
                name: 'Kerala Heritage',
                description: 'Teak pillars & brass.',
                priceCoins: 75,
                isStarter: false,
                isOwned: false,
                palette: { wallBg: '#F3EAD9' },
                artworkPath: '/assets/virtual-library/theme-kerala-heritage.svg',
              },
            ],
          },
        });
      }

      if (target.includes('/store/decorations')) {
        return jsonResponse({
          data: {
            decorations: [
              {
                key: 'potted_fern',
                name: 'Potted Brass Fern',
                category: 'plant',
                description: 'Starter fern.',
                priceCoins: 0,
                isStarter: true,
                isOwned: true,
                ownedQuantity: 1,
                maxOwned: 4,
                canPurchaseMore: false,
                assetPath: '/assets/virtual-library/potted-fern.svg',
              },
              {
                key: 'sleeping_cat',
                name: 'Sleeping Tabby Cat',
                category: 'pet',
                description: 'Library companion.',
                priceCoins: 55,
                isStarter: false,
                isOwned: false,
                ownedQuantity: 0,
                maxOwned: 1,
                canPurchaseMore: true,
                assetPath: '/assets/virtual-library/sleeping-cat.svg',
              },
            ],
          },
        });
      }

      if (target.includes('/inventory/me')) {
        return jsonResponse({
          data: {
            items: [
              {
                id: 'inv-1',
                itemType: 'theme',
                itemKey: 'cozy_corner',
                quantity: 1,
                acquiredVia: 'starter',
                item: { name: 'Cozy Corner' },
              },
            ],
          },
        });
      }

      if (target.includes('/wallet/transactions')) {
        return jsonResponse({
          data: {
            transactions: [
              {
                id: 'txn-1',
                type: 'earn',
                amount: 40,
                balanceAfter: 55,
                sourceType: 'achievement',
                summary: 'Earned 40 Leaf Coins: First Book Finished',
                createdAt: '2026-12-01T10:00:00.000Z',
              },
            ],
          },
          meta: { pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } },
        });
      }

      if (target.includes('/store/purchase') && init.method === 'POST') {
        balance = 20;
        lifetimeSpent = 35;
        return jsonResponse(
          {
            data: {
              wallet: { balance: 20, lifetimeEarned: 55, lifetimeSpent: 35 },
            },
          },
          201,
        );
      }

      return jsonResponse({ data: {} });
    });

    renderWithProviders(<StorePage />);

    expect(await screen.findByText('Decor Store & Leaf Coins')).toBeInTheDocument();
    expect(screen.getByText('Cozy Corner')).toBeInTheDocument();
    expect(screen.getByText('Minimalist Ash')).toBeInTheDocument();
    expect(screen.getByText('Midnight Study')).toBeInTheDocument();
    expect(screen.getByText('Kerala Heritage')).toBeInTheDocument();

    // Midnight Study (60 LC) shows insufficient coins lock button against 55 LC balance
    expect(screen.getByRole('button', { name: /Need 5 more LC/i })).toBeDisabled();

    // Unlock Minimalist Ash (35 LC)
    fireEvent.click(screen.getByRole('button', { name: 'Unlock (35 LC)' }));
    expect(await screen.findByText(/Minimalist Ash unlocked!/i)).toBeInTheDocument();

    // Switch to Coin Ledger tab
    fireEvent.click(screen.getByRole('tab', { name: 'Coin Ledger' }));
    expect(
      await screen.findByText('Earned 40 Leaf Coins: First Book Finished'),
    ).toBeInTheDocument();
  });

  it('respects room weather animation toggle and reduced motion on LibraryCanvas', () => {
    const library = {
      id: 'lib-1',
      roomTheme: 'midnight',
      logicalWidth: 1200,
      logicalHeight: 820,
      decorations: [],
      ambientSettings: {
        lighting: 'dim',
        weatherAnimation: 'rain',
        animationsEnabled: true,
        showPets: true,
        seasonalDecor: true,
      },
    };

    const { rerender } = renderWithProviders(
      <LibraryCanvas library={library} />,
      { reducedMotion: 'no-preference' },
    );

    expect(screen.getByTestId('virtual-library-canvas')).toHaveAttribute(
      'data-weather-active',
      'true',
    );
    expect(screen.getByTestId('room-weather-animation-layer')).toBeInTheDocument();

    // Switching reducedMotion to 'reduce' disables weather animation
    rerender(
      <Provider
        store={(() => {
          const s = createAppStore();
          s.dispatch(setAuthAuthenticated());
          s.dispatch(setReducedMotionPreference('reduce'));
          return s;
        })()}
      >
        <QueryClientProvider client={new QueryClient()}>
          <MemoryRouter>
            <LibraryCanvas library={library} />
          </MemoryRouter>
        </QueryClientProvider>
      </Provider>,
    );

    expect(screen.getByTestId('virtual-library-canvas')).toHaveAttribute(
      'data-weather-active',
      'false',
    );
    expect(screen.queryByTestId('room-weather-animation-layer')).not.toBeInTheDocument();
  });
});
