import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfigProvider, theme as antdTheme } from 'antd';
import { Suspense, lazy, useEffect } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RouteErrorBoundary } from './components/RouteErrorBoundary.jsx';
import { LoadingState } from './components/StateViews.jsx';
import { LoginPage } from './features/auth/LoginPage.jsx';
import { RegisterPage } from './features/auth/RegisterPage.jsx';
import { GuestOnlyRoute, ProtectedRoute } from './features/auth/RouteGuards.jsx';
import { useAuthBootstrap, useAuthStatus, useMeQuery } from './features/auth/useAuth.js';
import { SystemStatusPage } from './features/system/SystemStatusPage.jsx';
import { AdminLayout } from './layouts/AdminLayout.jsx';
import { AppLayout } from './layouts/AppLayout.jsx';
import { store } from './store/index.js';
import { hydrateAppearancePreferences } from './store/uiSlice.js';

function lazyNamed(loader, exportName) {
  return lazy(() => loader().then((mod) => ({ default: mod[exportName] })));
}

const AchievementsPage = lazyNamed(
  () => import('./features/achievements/AchievementsPage.jsx'),
  'AchievementsPage',
);
const AdminDashboardPage = lazyNamed(
  () => import('./features/admin/AdminDashboardPage.jsx'),
  'AdminDashboardPage',
);
const AiAssistantPage = lazyNamed(
  () => import('./features/ai/AiAssistantPage.jsx'),
  'AiAssistantPage',
);
const ForgotPasswordPage = lazyNamed(
  () => import('./features/auth/ForgotPasswordPage.jsx'),
  'ForgotPasswordPage',
);
const ProfilePage = lazyNamed(
  () => import('./features/auth/ProfilePage.jsx'),
  'ProfilePage',
);
const ResetPasswordPage = lazyNamed(
  () => import('./features/auth/ResetPasswordPage.jsx'),
  'ResetPasswordPage',
);
const VerifyEmailPage = lazyNamed(
  () => import('./features/auth/VerifyEmailPage.jsx'),
  'VerifyEmailPage',
);
const ClubDetailPage = lazyNamed(
  () => import('./features/clubs/ClubDetailPage.jsx'),
  'ClubDetailPage',
);
const ClubsPage = lazyNamed(
  () => import('./features/clubs/ClubsPage.jsx'),
  'ClubsPage',
);
const CommunityPage = lazyNamed(
  () => import('./features/community/CommunityPage.jsx'),
  'CommunityPage',
);
const AuthorPage = lazyNamed(
  () => import('./features/discover/AuthorPage.jsx'),
  'AuthorPage',
);
const BookDetailPage = lazyNamed(
  () => import('./features/discover/BookDetailPage.jsx'),
  'BookDetailPage',
);
const DiscoverPage = lazyNamed(
  () => import('./features/discover/DiscoverPage.jsx'),
  'DiscoverPage',
);
const EventDetailPage = lazyNamed(
  () => import('./features/events/EventDetailPage.jsx'),
  'EventDetailPage',
);
const EventsPage = lazyNamed(
  () => import('./features/events/EventsPage.jsx'),
  'EventsPage',
);
const GoalsPage = lazyNamed(
  () => import('./features/goals/GoalsPage.jsx'),
  'GoalsPage',
);
const JournalPage = lazyNamed(
  () => import('./features/journal/JournalPage.jsx'),
  'JournalPage',
);
const LibraryPage = lazyNamed(
  () => import('./features/library/LibraryPage.jsx'),
  'LibraryPage',
);
const NotificationsPage = lazyNamed(
  () => import('./features/notifications/NotificationsPage.jsx'),
  'NotificationsPage',
);
const OnboardingPage = lazyNamed(
  () => import('./features/onboarding/OnboardingPage.jsx'),
  'OnboardingPage',
);
const PhysicalLibraryPage = lazyNamed(
  () => import('./features/physicalLibrary/PhysicalLibraryPage.jsx'),
  'PhysicalLibraryPage',
);
const MembershipPage = lazyNamed(
  () => import('./features/premium/MembershipPage.jsx'),
  'MembershipPage',
);
const ReadPage = lazyNamed(
  () => import('./features/read/ReadPage.jsx'),
  'ReadPage',
);
const UserReviewsPage = lazyNamed(
  () => import('./features/reviews/UserReviewsPage.jsx'),
  'UserReviewsPage',
);
const PublicHomePage = lazyNamed(
  () => import('./features/public/PublicHomePage.jsx'),
  'PublicHomePage',
);
const PublicLibraryPage = lazyNamed(
  () => import('./features/social/PublicLibraryPage.jsx'),
  'PublicLibraryPage',
);
const StatsPage = lazyNamed(
  () => import('./features/stats/StatsPage.jsx'),
  'StatsPage',
);
const StorePage = lazyNamed(
  () => import('./features/store/StorePage.jsx'),
  'StorePage',
);
const TasksPage = lazyNamed(
  () => import('./features/tasks/TasksPage.jsx'),
  'TasksPage',
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

function HomeEntry() {
  const authStatus = useAuthStatus();

  if (authStatus === 'initializing') {
    return <LoadingState message="Loading page..." />;
  }

  if (authStatus === 'authenticated') {
    return <LibraryPage />;
  }

  return <PublicHomePage />;
}

function resolveThemeMode(themePreference) {
  if (themePreference === 'dark') return 'dark';
  if (themePreference === 'light') return 'light';
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function AppShell() {
  useAuthBootstrap();
  const dispatch = useDispatch();
  const meQuery = useMeQuery();
  const themePref = useSelector((state) => state.ui.theme);
  const reducedMotionPref = useSelector((state) => state.ui.reducedMotion);

  useEffect(() => {
    const serverAppearance = meQuery.data?.data?.user?.preferences?.appearance;
    if (serverAppearance) {
      dispatch(hydrateAppearancePreferences(serverAppearance));
    }
  }, [dispatch, meQuery.data]);

  const resolvedTheme = resolveThemeMode(themePref);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    document.documentElement.setAttribute('data-reduced-motion', reducedMotionPref);
  }, [resolvedTheme, reducedMotionPref]);

  const antdThemeConfig = {
    algorithm:
      resolvedTheme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token:
      resolvedTheme === 'dark'
        ? {
            colorPrimary: '#477B62',
            colorBgBase: '#16201B',
            colorBgContainer: '#1E2B24',
            colorTextBase: '#F4EFE4',
            borderRadius: 8,
          }
        : {
            colorPrimary: '#2D5140',
            colorBgBase: '#F6F3EB',
            colorBgContainer: '#FCFAF4',
            colorTextBase: '#263D30',
            borderRadius: 8,
          },
  };

  return (
    <ConfigProvider theme={antdThemeConfig}>
      <BrowserRouter>
        <RouteErrorBoundary>
          <Suspense fallback={<LoadingState message="Loading page..." />}>
            <Routes>
            <Route path="/" element={<AppLayout />}>
            <Route index element={<HomeEntry />} />
            <Route path="features" element={<PublicHomePage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="library/physical" element={<PhysicalLibraryPage />} />
              <Route path="discover" element={<DiscoverPage />} />
              <Route path="books/:id" element={<BookDetailPage />} />
              <Route path="authors/:id" element={<AuthorPage />} />
              <Route path="read" element={<ReadPage />} />
              <Route path="stats" element={<StatsPage />} />
              <Route path="reports" element={<StatsPage />} />
              <Route path="goals" element={<GoalsPage />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="achievements" element={<AchievementsPage />} />
              <Route path="store" element={<StorePage />} />
              <Route path="assistant" element={<AiAssistantPage />} />
              <Route path="premium" element={<MembershipPage />} />
              <Route path="journal" element={<JournalPage />} />
              <Route path="community" element={<CommunityPage />} />
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:id" element={<EventDetailPage />} />
              <Route path="clubs" element={<ClubsPage />} />
              <Route path="clubs/:id" element={<ClubDetailPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="onboarding" element={<OnboardingPage />} />
            </Route>

            <Route element={<GuestOnlyRoute />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>

            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="verify-email" element={<VerifyEmailPage />} />
            <Route path="users/:id/reviews" element={<UserReviewsPage />} />
            <Route path="users/:id/library" element={<PublicLibraryPage />} />
            <Route path="status" element={<SystemStatusPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
            </Route>
          </Route>
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export function App() {
  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <AppShell />
      </QueryClientProvider>
    </Provider>
  );
}

export default App;
