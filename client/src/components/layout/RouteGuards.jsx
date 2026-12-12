import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { ROLE_HOME } from '../../lib/constants';
import { PageLoader } from '../ui/Feedback';

/** Top-level route element: restores scroll position between pages. */
export function RootLayout() {
  return (
    <>
      {/* Keyed by path: fresh page loads all share the "default" key otherwise. */}
      <ScrollRestoration getKey={(location) => location.pathname} />
      <Outlet />
    </>
  );
}

/**
 * Only lets users with one of `roles` through. Guests are sent to the login
 * page (and brought back afterwards); other roles go to their own dashboard.
 */
export function RequireRole({ roles }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (!user) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }
  if (!roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <Outlet />;
}

/** Login / register pages: logged-in users are sent to their dashboard. */
export function GuestOnly() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <Outlet />;
}
