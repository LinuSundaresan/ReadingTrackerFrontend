import { Spin } from 'antd';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStatus, useMeQuery } from './useAuth.js';

function AuthLoadingFallback() {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '240px',
      }}
      role="status"
      aria-label="Checking authentication"
    >
      <Spin size="large" />
    </div>
  );
}

/**
 * Restrict route access to authenticated users (and optionally specific roles).
 * @param {{ allowedRoles?: string[] }} props
 */
export function ProtectedRoute({ allowedRoles }) {
  const authStatus = useAuthStatus();
  const location = useLocation();
  const meQuery = useMeQuery();

  if (authStatus === 'initializing') {
    return <AuthLoadingFallback />;
  }

  if (authStatus !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles?.length) {
    if (meQuery.isLoading) {
      return <AuthLoadingFallback />;
    }

    const role = meQuery.data?.data?.user?.role;
    if (!role || !allowedRoles.includes(role)) {
      return <Navigate to="/" replace />;
    }
  }

  return <Outlet />;
}

/**
 * Redirect already-authenticated users away from guest-only pages (/login, /register).
 */
export function GuestOnlyRoute() {
  const authStatus = useAuthStatus();

  if (authStatus === 'initializing') {
    return <AuthLoadingFallback />;
  }

  if (authStatus === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
