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
import { use, useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import { logout } from '../../services/http/requestClient';
import NotificationsMenu from './NotificationsMenu';

const AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

export default function AppHeader({ title, setDrawerOpen }) {
  const connectionsEnabled = use(McpAvailabilityContext) === 'enabled';
  const location = useLocation();
  const [profileAnchorEl, setProfileAnchorEl] = useState(null);
  useEffect(() => setProfileAnchorEl(null), [location.key]);
  const { username, email } = useSession();
  const profileName = username || email.split('@')[0] || 'Account';
  if (AUTH_PATHS.includes(location.pathname)) return null;

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar sx={{ width: '100%', maxWidth: 'md', mx: 'auto', px: { xs: 1.5, sm: 3 } }}>
          <img
            src={`${import.meta.env.BASE_URL}mera-mera-no-mi-chest-mark.svg`}
            alt=""
            width="30"
            height="30"
            style={{ marginRight: 8, flexShrink: 0 }}
          />
          <Typography
            component="div"
            sx={{
              flexGrow: 1,
              minWidth: 0,
              fontWeight: 700,
              fontFamily: 'var(--serif)',
              fontSize: { xs: '0.95rem', sm: '1.125rem' },
              lineHeight: 1.2,
              textWrap: 'balance',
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
