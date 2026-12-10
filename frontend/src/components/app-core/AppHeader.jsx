import { McpAvailabilityContext } from './McpAvailability';
import useSession from '../../hooks/authentication/useSession';
import AccountCircle from '@mui/icons-material/AccountCircleOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import WhatshotOutlined from '@mui/icons-material/WhatshotOutlined';
import {
  AppBar,
  Box,
  Divider,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from '@mui/material';
import { use, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { logout } from '../../services/http/requestClient';
import NotificationsMenu from './NotificationsMenu';

const AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

export default function AppHeader({ title, setDrawerOpen, notificationRevision }) {
  const connectionsEnabled = use(McpAvailabilityContext) === 'enabled';
  const location = useLocation();
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  const session = useSession();
  const { username: profileUsername, email: profileEmail } = session;
  const profilePrimary = profileUsername || profileEmail.split?.('@')?.[0] || 'username';
  const profileSecondary =
    profileEmail || (profilePrimary === 'username' ? 'username@gmail.com' : null);
  if (AUTH_PATHS.includes(location.pathname)) return null;

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar
        position="static"
        sx={{ bgcolor: '#172d37', color: '#fff5de', borderBottom: '3px double #b7a17a' }}
      >
        <Toolbar sx={{ width: '100%', maxWidth: 'md', mx: 'auto' }}>
          <WhatshotOutlined aria-hidden="true" sx={{ color: '#ffc957', mr: 1, flexShrink: 0 }} />
          <Typography
            component="div"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              fontWeight: 700,
              fontFamily: 'Georgia, serif',
              fontSize: { xs: '0.95rem', sm: '1.125rem' },
              lineHeight: 1.2,
              letterSpacing: '-0.03em',
            }}
          >
            {title}
          </Typography>
          <NotificationsMenu revision={notificationRevision} />
          <IconButton
            size="large"
            color="inherit"
            aria-label="user profile"
            onClick={(event) => setProfileAnchorEl(event.currentTarget)}
          >
            <AccountCircle />
          </IconButton>
          <Menu
            anchorEl={profileAnchorEl}
            open={Boolean(profileAnchorEl)}
            onClose={() => setProfileAnchorEl(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            slotProps={{
              paper: {
                sx: {
                  minWidth: 220,
                },
              },
            }}
          >
            <MenuItem
              disableRipple
              sx={{
                cursor: 'default',
                '&:hover': { backgroundColor: 'transparent' },
                py: 0.75,
              }}
            >
              <ListItemText
                primary={profilePrimary}
                secondary={profileSecondary}
                slotProps={{
                  primary: {
                    sx: {
                      fontFamily: 'Georgia, serif',
                      fontSize: '1.2rem',
                      fontWeight: 'bold',
                      color: 'var(--surface-text)',
                    },
                  },
                  secondary: { sx: { color: 'var(--surface-text)', opacity: 1 } },
                }}
              />
            </MenuItem>
            <Divider
              variant="middle"
              sx={{ my: 0.25, mx: 1, borderBottom: '3px double', borderColor: 'divider' }}
            />
            {connectionsEnabled && (
              <MenuItem
                component={RouterLink}
                to="/connections"
                onClick={() => setProfileAnchorEl(null)}
              >
                Connected Apps
              </MenuItem>
            )}
            <MenuItem
              sx={{
                py: 0.5,
                px: 1.5,
                minHeight: 'auto',
                fontWeight: 'bold',
                color: 'var(--surface-text)',
              }}
              onClick={() => {
                setProfileAnchorEl(null);
                logout();
              }}
            >
              Logout
            </MenuItem>
          </Menu>
          <IconButton
            size="large"
            color="inherit"
            aria-label="menu"
            onClick={() => setDrawerOpen((current) => !current)}
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
    </Box>
  );
}
