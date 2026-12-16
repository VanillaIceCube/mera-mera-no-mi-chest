import { McpAvailabilityContext } from './McpAvailability';
import useSession from '../../hooks/authentication/useSession';
import AccountCircle from '@mui/icons-material/AccountCircleOutlined';
import MenuIcon from '@mui/icons-material/Menu';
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

export default function AppHeader({ title, setDrawerOpen }) {
  const connectionsEnabled = use(McpAvailabilityContext) === 'enabled';
  const location = useLocation();
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  const { username, email } = useSession();
  const profileName = username || email.split('@')[0] || 'Account';
  if (AUTH_PATHS.includes(location.pathname)) return null;

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar sx={{ width: '100%', maxWidth: 'md', mx: 'auto' }}>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 26"
            width="24"
            height="26"
            style={{ marginRight: 8, flexShrink: 0 }}
          >
            <path
              fill="var(--flame)"
              d="M12 24C5 24 1 17 6 10c0 2 1 3 2 3 0-4 6-7 3-12 6 3 8 8 6 12 2-1 3-3 3-4 4 10-2 15-8 15Z"
            />
            <path
              fill="none"
              stroke="var(--flame-detail)"
              strokeWidth="1.6"
              strokeLinecap="round"
              d="M13 23C5 22 7 13 12 13c5 0 5 7 1 7-3 0-3-4-.5-3.5"
            />
          </svg>
          <Typography
            component="div"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              fontWeight: 700,
              fontFamily: 'var(--serif)',
              fontSize: { xs: '0.95rem', sm: '1.125rem' },
              lineHeight: 1.2,
              letterSpacing: '-0.03em',
            }}
          >
            {title}
          </Typography>
          <NotificationsMenu />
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
                primary={profileName}
                secondary={email || null}
                slotProps={{
                  primary: {
                    sx: {
                      fontFamily: 'var(--serif)',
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
                Connected apps
              </MenuItem>
            )}
            <MenuItem
              sx={{
                py: 0.5,
                px: 1.5,
                minHeight: 44,
                fontWeight: 'bold',
                color: 'var(--surface-text)',
              }}
              onClick={() => {
                setProfileAnchorEl(null);
                logout();
              }}
            >
              Sign out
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
