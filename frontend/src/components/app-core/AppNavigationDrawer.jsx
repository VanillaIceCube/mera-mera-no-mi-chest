import NavigationDrawerFooter from './NavigationDrawerFooter';
import GestureDrawer from './GestureDrawer';
import LockIcon from '@mui/icons-material/LockOutlined';
import MailIcon from '@mui/icons-material/MailOutlined';
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined';
import RecoveryIcon from '@mui/icons-material/AutorenewOutlined';
import CableIcon from '@mui/icons-material/CableOutlined';
import CalendarIcon from '@mui/icons-material/CalendarMonthOutlined';
import StatusIcon from '@mui/icons-material/InfoOutlined';
import CloseIcon from '@mui/icons-material/Close';
import HomeIcon from '@mui/icons-material/HomeOutlined';
import SettingsIcon from '@mui/icons-material/SettingsOutlined';
import {
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { NavLink } from 'react-router';
import useSession from '../../hooks/authentication/useSession';

const groups = [
  {
    name: 'Pages',
    items: [
      { label: 'Home', to: '/', Icon: HomeIcon },
      { label: 'Account access', to: '/pages/account-access', Icon: LockIcon },
    ],
  },
  {
    name: 'Components',
    items: [
      { label: 'Calendar', to: '/components/calendar', Icon: CalendarIcon },
      { label: 'Settings dialog', to: '/components/settings-dialog', Icon: SettingsIcon },
      { label: 'Loading & recovery', to: '/components/loading-recovery', Icon: RecoveryIcon },
      { label: 'Status messages', to: '/components/status-messages', Icon: StatusIcon },
    ],
  },
  {
    name: 'Services',
    items: [
      { label: 'Notifications', to: '/services/notifications', Icon: NotificationsIcon },
      { label: 'Email', to: '/services/email', Icon: MailIcon },
      { label: 'MCP connections', to: '/connections', Icon: CableIcon },
    ],
  },
];

export default function AppNavigationDrawer({ open, setOpen, onOpenSettings, drawerGestureRef }) {
  const { accessToken } = useSession();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <GestureDrawer
      gestureRef={drawerGestureRef}
      anchor="right"
      open={open}
      onClose={() => setOpen(false)}
      onOpen={() => setOpen(true)}
      disableSwipeToOpen
      disableBackdropTransition
      hysteresis={0.08}
      minFlingVelocity={220}
      ModalProps={{ keepMounted: false }}
      transitionDuration={reduceMotion ? 0 : undefined}
    >
      <Box
        component="nav"
        aria-label="Main navigation"
        sx={{ width: 'min(320px, 90vw)', height: '100%', display: 'flex', flexDirection: 'column' }}
      >
        <Stack direction="row" sx={{ p: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography fontWeight={700}>Mera Mera no Mi Chest</Typography>
          <IconButton aria-label="close navigation" onClick={() => setOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider />
        <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5 }}>
          {groups.map(({ name, items }) => (
            <List
              key={name}
              aria-label={name}
              subheader={<ListSubheader disableSticky>{name}</ListSubheader>}
            >
              {items.map(({ label, to, Icon }) => (
                <ListItemButton
                  key={to}
                  component={NavLink}
                  to={to}
                  end
                  onClick={() => setOpen(false)}
                  sx={{
                    borderRadius: 1,
                    borderInlineStart: '3px solid transparent',
                    '&[aria-current="page"]': {
                      bgcolor: 'action.selected',
                      borderColor: 'primary.main',
                      color: 'primary.main',
                    },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
                    <Icon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={label} />
                </ListItemButton>
              ))}
            </List>
          ))}
        </Box>
        {accessToken && <NavigationDrawerFooter onOpenSettings={onOpenSettings} />}
      </Box>
    </GestureDrawer>
  );
}
