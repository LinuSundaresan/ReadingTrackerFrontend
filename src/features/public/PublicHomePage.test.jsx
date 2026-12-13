import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated, setAuthUnauthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { PublicHomePage } from './PublicHomePage.jsx';

function renderPublicHome({ route = '/', store = createAppStore() } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path="/" element={<PublicHomePage />} />
            <Route path="/features" element={<PublicHomePage />} />
            <Route path="/login" element={<div>Login View</div>} />
            <Route path="/register" element={<div>Register View</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('PublicHomePage', () => {
  it('renders guest CTAs, interactive room preview, and all 12 feature cards without tech jargon', () => {
    const store = createAppStore();
    store.dispatch(setAuthUnauthenticated());

    const { container } = renderPublicHome({ store });

    expect(
      screen.getByRole('heading', {
        name: /A calm home for your books, reading habits, and cozy library rooms\./i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Create Free Account' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Sign In' }).length).toBeGreaterThanOrEqual(1);

    expect(screen.getByTestId('feature-card-shelves-inventory')).toBeInTheDocument();
    expect(screen.getByTestId('feature-card-virtual-library')).toBeInTheDocument();
    expect(screen.getByTestId('feature-card-mobile-companion')).toBeInTheDocument();

    const text = container.textContent || '';
    expect(text).not.toMatch(/portfolio|MongoDB|Express|React|Konva|Socket\.IO|Vitest/i);
  });

  it('filters feature cards by category and switches interactive room theme preview', () => {
    const store = createAppStore();
    store.dispatch(setAuthUnauthenticated());

    renderPublicHome({ store });

    fireEvent.click(screen.getByRole('button', { name: 'Timer & Journal' }));
    expect(screen.getByTestId('feature-card-cycles-timer')).toBeInTheDocument();
    expect(screen.getByTestId('feature-card-journal-quotes')).toBeInTheDocument();
    expect(screen.queryByTestId('feature-card-shelves-inventory')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Kerala Heritage' }));
    expect(screen.getByText('Kerala Heritage Palette')).toBeInTheDocument();
  });

  it('shows authenticated library CTA and workspace links when signed in', () => {
    const store = createAppStore();
    store.dispatch(setAuthAuthenticated());

    renderPublicHome({ route: '/features', store });

    expect(screen.getByRole('button', { name: 'Open My Library' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Open workspace/i }).length).toBe(12);
  });
});
