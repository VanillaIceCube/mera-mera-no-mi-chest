import { getSessionVersion } from './services/authentication/sessionState';
import useSession from './hooks/authentication/useSession';
import RouteContent from './components/app-core/RouteContent';
import { CssBaseline, ThemeProvider } from '@mui/material';
import appTheme from './theme';
import { lazy, use, useCallback, useRef, useState } from 'react';
import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
  useMatch,
  useNavigate,
} from 'react-router';
import AppHeader from './components/app-core/AppHeader';
import AppNavigationDrawer from './components/app-core/AppNavigationDrawer';
import SettingsDialog from './components/app-core/SettingsDialog';
import AppSettings from './components/app/AppSettings';
import AppSnackbar from './components/app-core/AppSnackbar';
import AuthenticatedRoute from './components/app-core/AuthenticatedRoute';
import McpRouteGuard, {
  McpAvailabilityContext,
  McpAvailabilityProvider,
} from './components/app-core/McpAvailability';
import NavigationBridge from './components/app-core/NavigationBridge';
import { usePageGestures } from './hooks/gestures/usePageGestures';

const HomePage = lazy(() => import('./pages/home/HomePage'));
const ForgotPassword = lazy(() => import('./pages/authentication/ForgotPassword'));
const Login = lazy(() => import('./pages/authentication/Login'));
const Register = lazy(() => import('./pages/authentication/Register'));
const ResetPassword = lazy(() => import('./pages/authentication/ResetPassword'));
const ConnectedApps = lazy(() => import('./pages/connections/Connections'));
const OAuthConsent = lazy(() =>
  import('./pages/connections/Connections').then((module) => ({ default: module.OAuthConsent })),
);

function ApplicationSession({ showSnackbar }) {
  const navigate = useNavigate();
  const [feederSelection, setFeederSelection] = useState({ id: null, revision: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerGestureRef = useRef(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { accessToken } = useSession();
  const connectionsRoute = useMatch('/connections');
  const approvalRoute = useMatch('/connections/authorize');
  const connectionsEnabled = use(McpAvailabilityContext) === 'enabled';
  const gesturesEnabled = Boolean(accessToken) && !drawerOpen && !settingsOpen;
  const openDrawer = () => setDrawerOpen(true);
  const { gestureRef } = usePageGestures({
    active: !approvalRoute && !(connectionsRoute && connectionsEnabled),
    enabled: gesturesEnabled,
    onOpenDrawer: openDrawer,
    drawerGestureRef,
  });

  return (
    <>
      <NavigationBridge />
      <AppHeader title="Mera Mera no Mi Chest" setDrawerOpen={setDrawerOpen} />
      <AppNavigationDrawer
        open={drawerOpen}
        setOpen={setDrawerOpen}
        drawerGestureRef={drawerGestureRef}
        onSelectFeeder={(feeder) => {
          // Reload the list even when editing the feeder already selected on Home.
          setFeederSelection(({ revision }) => ({ id: feeder?.id, revision: revision + 1 }));
          setDrawerOpen(false);
          navigate('/');
        }}
        onOpenSettings={() => {
          setDrawerOpen(false);
          setSettingsOpen(true);
        }}
      />
      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)}>
        {settingsOpen && <AppSettings />}
      </SettingsDialog>
      <RouteContent contentRef={gestureRef}>
        <Routes>
          <Route
            path="/connections/authorize"
            element={
              <McpRouteGuard>
                <AuthenticatedRoute>
                  <OAuthConsent />
                </AuthenticatedRoute>
              </McpRouteGuard>
            }
          />
          <Route
            path="/connections"
            element={
              <McpRouteGuard allowPreview>
                <AuthenticatedRoute>
                  <ConnectedApps
                    gesturesEnabled={gesturesEnabled}
                    onOpenDrawer={openDrawer}
                    drawerGestureRef={drawerGestureRef}
                  />
                </AuthenticatedRoute>
              </McpRouteGuard>
            }
          />
          <Route path="/login" element={<Login showSnackbar={showSnackbar} />} />
          <Route path="/register" element={<Register showSnackbar={showSnackbar} />} />
          <Route path="/forgot-password" element={<ForgotPassword showSnackbar={showSnackbar} />} />
          <Route path="/reset-password" element={<ResetPassword showSnackbar={showSnackbar} />} />
          <Route
            path="/"
            element={
              <AuthenticatedRoute>
                <HomePage
                  key={feederSelection.revision}
                  initialFeederId={feederSelection.id}
                  onOpenDrawer={openDrawer}
                />
              </AuthenticatedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RouteContent>
    </>
  );
}

export default function App() {
  const { version, accessToken } = useSession();
  const [snackbar, setSnackbar] = useState({ open: false, severity: 'info', message: '', version });
  const showSnackbar = useCallback((severity, message) => {
    setSnackbar({ open: true, severity, message, version: getSessionVersion() });
  }, []);
  return (
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <Router basename={import.meta.env.BASE_URL}>
        <McpAvailabilityProvider signedIn={Boolean(accessToken)}>
          <ApplicationSession key={version} showSnackbar={showSnackbar} />
        </McpAvailabilityProvider>
      </Router>
      <AppSnackbar
        open={snackbar.open && snackbar.version === version}
        severity={snackbar.severity}
        message={snackbar.message}
        onClose={(_event, reason) => {
          if (reason !== 'clickaway') setSnackbar((current) => ({ ...current, open: false }));
        }}
      />
    </ThemeProvider>
  );
}
