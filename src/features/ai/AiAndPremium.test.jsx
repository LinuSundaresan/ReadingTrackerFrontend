import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { BookDetailPage } from '../discover/BookDetailPage.jsx';
import { MembershipPage } from '../premium/MembershipPage.jsx';
import { AiAssistantPage } from './AiAssistantPage.jsx';

function jsonResponse(body, status = 200) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function renderAppRoute(initialPath, routes) {
  const store = createAppStore();
  store.dispatch(setAuthAuthenticated());
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initialPath]}>{routes}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Step 26 Optional AI assistant, Premium tier & Affiliate Disclosure UI', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders AI privacy notice, disabled-without-key safeguard, and grounded citation output when enabled & opted in', async () => {
    let optedIn = false;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init = {}) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/me/books')) {
        return jsonResponse({ data: { items: [{ id: 'ub1', bookId: 'b1', book: { title: 'Test Book' } }] } });
      }
      if (url.includes('/api/v1/ai/preferences') && init.method === 'PATCH') {
        const body = JSON.parse(init.body);
        optedIn = Boolean(body.optInEnabled);
      }
      if (url.includes('/api/v1/ai/status') || url.includes('/api/v1/ai/preferences')) {
        return jsonResponse({
          data: {
            adapter: {
              enabled: true,
              provider: 'openai_compatible',
              model: 'gpt-4o-mini',
              privacyNotice: 'AI is strictly opt-in; spoilers stay excluded.',
            },
            isPremium: true,
            tier: 'premium',
            aiSettings: {
              optInEnabled: optedIn,
              allowUserNotesContext: true,
              hideSpoilers: true,
            },
            quota: {
              dateUtc: '2026-12-06',
              requestsUsed: 0,
              dailyRequestLimit: 15,
              tokensUsed: 0,
              dailyTokenBudget: 12000,
            },
          },
        });
      }
      if (url.includes('/api/v1/ai/reading-plan') && init.method === 'POST') {
        return jsonResponse({
          data: {
            planText: 'Read 25 minutes daily on Test Book.',
            citations: [{ type: 'book_metadata', id: 'b1', label: 'Book metadata: Test Book' }],
            groundingNotice: 'Grounded strictly in your opted-in context.',
            tokensUsed: 110,
          },
        });
      }
      return jsonResponse({ data: {} });
    });

    renderAppRoute(
      '/assistant',
      <Routes>
        <Route path="/assistant" element={<AiAssistantPage />} />
      </Routes>,
    );

    expect(await screen.findByText(/AI Privacy Notice & Grounding Guarantee/i)).toBeInTheDocument();
    const generateBtn = screen.getByRole('button', { name: /Generate Grounded Reading Plan/i });
    expect(generateBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('switch', { name: /Enable opt-in AI assistant/i }));
    await waitFor(() => expect(generateBtn).toBeEnabled());

    fireEvent.click(generateBtn);
    expect(await screen.findByText(/Read 25 minutes daily on Test Book\./i)).toBeInTheDocument();
    expect(screen.getByText(/Book metadata: Test Book/i)).toBeInTheDocument();
  });

  it('renders Free vs Studio tiers with sandbox controls & disclosed book affiliate links', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
      const url = typeof input === 'string' ? input : input.url;
      if (url.includes('/api/v1/billing/me')) {
        return jsonResponse({
          data: {
            isPremium: false,
            tier: 'free',
            entitlement: { status: 'inactive', planKey: 'free' },
            freeTierCapabilities: ['Reading timer & offline PWA sync'],
            premiumCapabilities: ['Opt-in AI reading planner'],
            billingStatus: { provider: 'none', sandboxEnabled: false },
          },
        });
      }
      if (url.includes('/api/v1/books/b1')) {
        return jsonResponse({
          data: {
            book: {
              id: 'b1',
              title: 'Disclosed Book',
              authors: [{ id: 'a1', name: 'Author One' }],
              languages: ['English'],
              genres: ['Fiction'],
              cover: { isFallback: true },
              ratingStats: { averageRating: 0, ratingsCount: 0 },
              reviewStatus: 'approved',
            },
            editions: [],
            relatedBooks: [],
            affiliateLinks: [
              {
                partner: 'Bookshop.org',
                label: 'Find on Bookshop.org',
                url: 'https://bookshop.org/beta-search?keywords=test',
                disclosed: true,
                disclosureText: 'Affiliate Disclosure: qualifying purchases may earn commission.',
              },
            ],
          },
        });
      }
      return jsonResponse({ data: { items: [], shelves: [], reviews: [] } });
    });

    renderAppRoute(
      '/premium',
      <Routes>
        <Route path="/premium" element={<MembershipPage />} />
      </Routes>,
    );

    expect(await screen.findByText(/Readora Free & Studio Membership/i)).toBeInTheDocument();
    expect(screen.getByText(/Monetization Sandbox Not Enabled/i)).toBeInTheDocument();
    expect(screen.getByText(/Live Charges Disabled/i)).toBeInTheDocument();

    renderAppRoute(
      '/books/b1',
      <Routes>
        <Route path="/books/:id" element={<BookDetailPage />} />
      </Routes>,
    );

    expect(await screen.findByText(/Affiliate Link Disclosure/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Find on Bookshop\.org \(Affiliate\)/i })).toBeInTheDocument();
  });
});
