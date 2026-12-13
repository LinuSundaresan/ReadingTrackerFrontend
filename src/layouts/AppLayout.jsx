import { Alert, Badge, Button, Tooltip } from 'antd';
import {
  Activity,
  Bell,
  BookOpen,
  BookOpenCheck,
  Calendar,
  Compass,
  Crown,
  Headphones,
  Library,
  LogOut,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { OfflineBanner } from '../components/StateViews.jsx';
import { SyncStatusControls } from '../components/SyncStatusControls.jsx';
import { useAuthStatus, useLogoutMutation, useMailNotice, useMeQuery } from '../features/auth/useAuth.js';
import { useNotificationsQuery } from '../features/notifications/useNotifications.js';
import { useUpdatePreferencesMutation } from '../features/onboarding/usePreferences.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { setSyncDrawerOpen } from '../store/syncSlice.js';
import { setThemePreference } from '../store/uiSlice.js';

const PRIMARY_NAV_ITEMS = [
  { to: '/', label: 'Library', icon: Library },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/read', label: 'Read', icon: BookOpenCheck },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/profile', label: 'Profile', icon: User },
];

export function AppLayout() {
  const location = useLocation();
  const dispatch = useDispatch();
  const authStatus = useAuthStatus();
  const meQuery = useMeQuery();
  const isAdmin = meQuery.data?.data?.user?.role === 'admin';
  const mailNotice = useMailNotice();
  const themePref = useSelector((state) => state.ui.theme);
  const syncOperations = useSelector((state) => state.sync?.operations || []);
  const pendingSyncCount = syncOperations.filter(
    (op) => op.status === 'pending' || op.status === 'syncing' || op.status === 'failed',
  ).length;
  const conflictSyncCount = syncOperations.filter((op) => op.status === 'conflict').length;
  const logoutMutation = useLogoutMutation();
  const updatePrefsMutation = useUpdatePreferencesMutation();
  const isOnline = useOnlineStatus();
  const notificationsQuery = useNotificationsQuery({ limit: 5 });
  const unreadNotificationsCount = notificationsQuery.data?.data?.unreadCount ?? 0;

  const isDark =
    themePref === 'dark' ||
    (themePref === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const handleToggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    dispatch(setThemePreference(nextTheme));
    if (authStatus === 'authenticated') {
      updatePrefsMutation.mutate({
        appearance: { theme: nextTheme },
      });
    }
  };

  const isNavActive = (path) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <div className="readora-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {authStatus === 'authenticated' && (
        <aside className="readora-sidebar" aria-label="Desktop sidebar navigation">
          <Link to="/" className="readora-header-brand">
            <BookOpen size={24} color="#D8C18A" aria-hidden="true" />
            <span
              className="readora-serif"
              style={{
                fontSize: '20px',
                fontWeight: 700,
                color: 'var(--text-on-forest)',
              }}
            >
              Readora
            </span>
          </Link>

          <nav className="readora-sidebar-nav" aria-label="Primary navigation">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="readora-sidebar-link"
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <Link
              to="/clubs"
              className="readora-sidebar-link"
              aria-current={isNavActive('/clubs') ? 'page' : undefined}
            >
              <Headphones size={18} aria-hidden="true" />
              <span>Clubs &amp; Rooms</span>
            </Link>
            <Link
              to="/events"
              className="readora-sidebar-link"
              aria-current={isNavActive('/events') ? 'page' : undefined}
            >
              <Calendar size={18} aria-hidden="true" />
              <span>Events &amp; Challenges</span>
            </Link>
            <Link
              to="/notifications"
              className="readora-sidebar-link"
              aria-current={isNavActive('/notifications') ? 'page' : undefined}
            >
              <Bell size={18} aria-hidden="true" />
              <span>Notifications</span>
            </Link>
            <Link
              to="/store"
              className="readora-sidebar-link"
              aria-current={isNavActive('/store') ? 'page' : undefined}
            >
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Decor Store</span>
            </Link>
            <Link
              to="/assistant"
              className="readora-sidebar-link"
              aria-current={isNavActive('/assistant') ? 'page' : undefined}
            >
              <Sparkles size={18} aria-hidden="true" />
              <span>AI Companion</span>
            </Link>
            <Link
              to="/premium"
              className="readora-sidebar-link"
              aria-current={isNavActive('/premium') ? 'page' : undefined}
            >
              <Crown size={18} aria-hidden="true" />
              <span>Readora Studio</span>
            </Link>
            <Link
              to="/features"
              className="readora-sidebar-link"
              aria-current={isNavActive('/features') ? 'page' : undefined}
            >
              <Sparkles size={18} aria-hidden="true" />
              <span>Feature Tour</span>
            </Link>
            <Link
              to="/status"
              className="readora-sidebar-link"
              aria-current={isNavActive('/status') ? 'page' : undefined}
            >
              <Activity size={18} aria-hidden="true" />
              <span>System Status</span>
            </Link>
            {isAdmin ? (
              <Link
                to="/admin"
                className="readora-sidebar-link"
                aria-current={isNavActive('/admin') ? 'page' : undefined}
              >
                <ShieldCheck size={18} aria-hidden="true" />
                <span>Admin Console</span>
              </Link>
            ) : null}
          </div>
        </aside>
      )}

      <div className="readora-main-column">
        <header className="readora-header">
          <Link
            to="/"
            className={`readora-header-brand ${
              authStatus === 'authenticated' ? 'readora-header-brand-desktop-hidden' : ''
            }`}
          >
            <BookOpen size={20} color="#D8C18A" aria-hidden="true" />
            <span
              className="readora-serif"
              style={{
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--text-on-forest)',
              }}
            >
              Readora
            </span>
          </Link>

          <div className="readora-header-actions">
            <Tooltip title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
              <Button
                size="small"
                ghost
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                icon={
                  isDark ? (
                    <Sun size={15} aria-hidden="true" />
                  ) : (
                    <Moon size={15} aria-hidden="true" />
                  )
                }
                onClick={handleToggleTheme}
              />
            </Tooltip>

            {authStatus === 'authenticated' ? (
              <>
                <SyncStatusControls />
                <Tooltip title="Notifications">
                  <Link
                    to="/notifications"
                    aria-label={`Notifications (${unreadNotificationsCount} unread)`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '4px 6px',
                      color: 'var(--text-on-forest)',
                    }}
                  >
                    <Badge count={unreadNotificationsCount} size="small">
                      <Bell size={16} color="#F4EFE4" aria-hidden="true" />
                    </Badge>
                  </Link>
                </Tooltip>
                <Button
                  size="small"
                  ghost
                  icon={<LogOut size={14} aria-hidden="true" />}
                  onClick={() => logoutMutation.mutate()}
                  loading={logoutMutation.isPending}
                >
                  Sign Out
                </Button>
              </>
            ) : (
              <nav aria-label="Guest navigation" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Link to="/features" style={{ color: 'var(--text-on-forest)' }}>
                  Features
                </Link>
                <Link to="/status" style={{ color: 'var(--text-on-forest)' }}>
                  Status
                </Link>
                <Link to="/login" style={{ color: 'var(--text-on-forest)' }}>
                  Sign In
                </Link>
                <Link to="/register" style={{ color: 'var(--color-gold)' }}>
                  Register
                </Link>
              </nav>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="readora-content">
          <OfflineBanner
            isOnline={isOnline}
            pendingCount={pendingSyncCount}
            conflictCount={conflictSyncCount}
            onOpenSync={
              authStatus === 'authenticated'
                ? () => dispatch(setSyncDrawerOpen(true))
                : undefined
            }
          />
          {authStatus === 'authenticated' && mailNotice?.blocked && (
            <div style={{ marginBottom: '16px' }}>
              <Alert
                type="warning"
                showIcon
                title="Verification email delivery is blocked"
                description={mailNotice.message}
              />
            </div>
          )}
          <Outlet />
        </main>

        <footer className="readora-footer">
          Readora Reading Tracker — Cozy Corner Design System
        </footer>
      </div>

      {authStatus === 'authenticated' && (
        <nav className="readora-bottom-nav" aria-label="Mobile bottom navigation">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className="readora-bottom-nav-link"
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
