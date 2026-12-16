import { Component, Suspense } from 'react';
import { Box } from '@mui/material';
import { PageStatus } from '../app/RequestStatus';
import { useLocation } from 'react-router';
import { browserLocation } from '../../services/navigation/navigationService';

class PageErrorBoundary extends Component {
  state = { failed: false, routeKey: null };

  static getDerivedStateFromProps({ routeKey }, state) {
    return routeKey !== state.routeKey ? { failed: false, routeKey } : null;
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <PageStatus onRetry={browserLocation.reload}>Couldn’t open this page.</PageStatus>;
    }
    return this.props.children;
  }
}

export default function RouteContent({ children, contentRef }) {
  const location = useLocation();
  return (
    <Box ref={contentRef} sx={{ minHeight: { xs: 'calc(100dvh - 56px)', sm: 'auto' } }}>
      <PageErrorBoundary routeKey={`${location.pathname}${location.search}${location.hash}`}>
        <Suspense fallback={<PageStatus>Loading page…</PageStatus>}>{children}</Suspense>
      </PageErrorBoundary>
    </Box>
  );
}
