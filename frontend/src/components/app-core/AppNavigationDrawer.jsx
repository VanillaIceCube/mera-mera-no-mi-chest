import NavigationDrawerFooter from './NavigationDrawerFooter';
import GestureDrawer from './GestureDrawer';
import CloseIcon from '@mui/icons-material/Close';
import HomeIcon from '@mui/icons-material/HomeOutlined';
import {
  Box,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { NavLink } from 'react-router';
import useSession from '../../hooks/authentication/useSession';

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
        sx={{
          width: 'min(360px, 92vw)',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'background.paper',
          color: 'text.primary',
        }}
      >
        <Stack
          direction="row"
          sx={{
            px: 2.5,
            py: 1.5,
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '3px double var(--header-rule)',
          }}
        >
          <Typography component="h2" sx={{ fontFamily: 'var(--serif)', fontSize: '1.6rem' }}>
            Sabo’s Galley
          </Typography>
          <IconButton aria-label="close navigation" color="inherit" onClick={() => setOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Stack>
        <Box sx={{ flex: 1, overflowY: 'auto', p: 1.5 }}>
          <ListItemButton
            component={NavLink}
            to="/"
            end
            onClick={() => setOpen(false)}
            sx={{
              borderRadius: 1,
              '&[aria-current="page"]': { bgcolor: 'var(--selected-background)' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 38, color: 'inherit' }}>
              <HomeIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Home" />
          </ListItemButton>
        </Box>
        {accessToken && (
          <NavigationDrawerFooter
            onOpenSettings={onOpenSettings}
            onFeedbackPosted={() => setOpen(false)}
          />
        )}
      </Box>
    </GestureDrawer>
  );
}
