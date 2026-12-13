import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { setAuthAuthenticated, setAuthUnauthenticated } from '../../store/authSlice.js';
import { createAppStore } from '../../store/index.js';
import { LoginPage } from './LoginPage.jsx';
import { RegisterPage } from './RegisterPage.jsx';
import { ResetPasswordPage } from './ResetPasswordPage.jsx';
import { ProtectedRoute } from './RouteGuards.jsx';

function renderWithProviders(ui, { route = '/', store = createAppStore() } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>,
  );
}

describe('Auth pages & route guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('redirects unauthenticated users from ProtectedRoute to /login', async () => {
    const store = createAppStore();
    store.dispatch(setAuthUnauthenticated());

    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Secret Library</div>} />
        </Route>
        <Route path="/login" element={<LoginPage />} />
      </Routes>,
      { route: '/', store },
    );

    await waitFor(() => {
      expect(screen.getByText('Sign in to Readora')).toBeInTheDocument();
    });
  });

  it('renders protected content when authenticated', async () => {
    const store = createAppStore();
    store.dispatch(setAuthAuthenticated());

    renderWithProviders(
      <Routes>
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<div>Protected Reader Space</div>} />
        </Route>
      </Routes>,
      { route: '/', store },
    );

    expect(screen.getByText('Protected Reader Space')).toBeInTheDocument();
  });

  it('renders RegisterPage and ResetPasswordPage forms with validation', async () => {
    renderWithProviders(<RegisterPage />);
    expect(screen.getByText('Create your Readora account')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toBeInTheDocument();

    renderWithProviders(<ResetPasswordPage />, { route: '/reset-password?token=abc1234567890123' });
    const tokenInput = screen.getByLabelText('Reset token');
    expect(tokenInput).toHaveValue('abc1234567890123');

    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    await waitFor(() => {
      expect(screen.getByText('Enter a new password.')).toBeInTheDocument();
    });
  });
});
