import { McpAvailabilityContext } from './McpAvailability';
import { Fragment, use } from 'react';
import useSession from '../../hooks/authentication/useSession';
import { Navigate, useLocation } from 'react-router';
import { loginPath } from '../../services/authentication/authRedirect';

export default function AuthenticatedRoute({ children }) {
  const location = useLocation();
  const session = useSession();
  const preserveReturnTo = use(McpAvailabilityContext) === 'enabled';
  if (!session.accessToken) {
    const returnTo = preserveReturnTo ? `${location.pathname}${location.search}` : null;
    return <Navigate to={loginPath(returnTo)} replace />;
  }
  return <Fragment key={session.version}>{children}</Fragment>;
}
