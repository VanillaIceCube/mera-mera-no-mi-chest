import MarkEmailReadOutlined from '@mui/icons-material/MarkEmailReadOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined';
import {
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Popover,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useId, useState } from 'react';
import { useNavigate } from 'react-router';
import useNotifications from '../../hooks/notifications/useNotifications';
import { useSessionGuard } from '../../hooks/authentication/useSession';
import * as notificationApi from '../../services/notifications/notificationApiClient';
import { useSnackbar } from './AppSnackbar';
import RequestStatus from '../app/RequestStatus';
import styles from './NotificationsMenu.module.css';

export default function NotificationsMenu() {
  const navigate = useNavigate();
  const isCurrentSession = useSessionGuard();
  const panelId = useId();
  const { showSnackbar } = useSnackbar();
  const [failedAction, setFailedAction] = useState(null);
  const [notificationAnchorEl, setNotificationAnchorEl] = useState(null);
  const {
    notifications,
    notificationsLoading,
    notificationError,
    actionPending,
    pendingIds,
    unreadCount,
    loadNotifications,
    markRead,
    clearNotification,
    markAllRead,
    clearAll,
  } = useNotifications(notificationApi);

  async function perform(action, message) {
    const success = await action();
    if (!success && isCurrentSession()) setFailedAction({ action, message });
  }

  async function clearInbox() {
    const success = await clearAll();
    if (success && isCurrentSession()) {
      setNotificationAnchorEl(null);
      showSnackbar('success', 'Notifications cleared.');
    }
    return success;
  }

  async function openNotification(notification) {
    const success = await markRead(notification);
    if (success && isCurrentSession() && notification.target_path) {
      setNotificationAnchorEl(null);
      navigate(notification.target_path);
    }
    return success;
  }

  const retry =
    notifications.length && failedAction
      ? () => perform(failedAction.action, failedAction.message)
      : loadNotifications;

  return (
    <>
      <IconButton
        size="large"
        color="inherit"
        aria-label="notifications"
        aria-expanded={Boolean(notificationAnchorEl)}
        aria-controls={notificationAnchorEl ? panelId : undefined}
        onClick={(event) => setNotificationAnchorEl(event.currentTarget)}
      >
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <Popover
        id={panelId}
        anchorEl={notificationAnchorEl}
        open={Boolean(notificationAnchorEl)}
        onClose={() => setNotificationAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              width: { xs: 320, sm: 380 },
              maxWidth: 'calc(100vw - 24px)',
            },
          },
        }}
      >
        <Box sx={{ p: 1.5 }}>
          <Stack
            direction="row"
            sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}
          >
            <Typography
              variant="subtitle1"
              sx={{ fontFamily: 'var(--serif)', fontWeight: 'bold', fontSize: '1.25rem' }}
            >
              Notifications
            </Typography>
            {notifications.length > 0 && (
              <Button
                size="small"
                disabled={actionPending || pendingIds.size > 0}
                sx={{ color: 'var(--surface-text)', fontWeight: 'bold' }}
                onClick={() =>
                  unreadCount > 0
                    ? perform(markAllRead, 'Couldn’t mark all as read.')
                    : perform(clearInbox, 'Couldn’t clear notifications.')
                }
              >
                {unreadCount > 0 ? 'Mark all read' : 'Clear all'}
              </Button>
            )}
          </Stack>
          <Divider sx={{ my: 1, borderBottom: '3px double', borderColor: 'divider' }} />
          {notificationsLoading && <RequestStatus compact>Loading notifications…</RequestStatus>}
          {!notificationsLoading && notificationError && (
            <RequestStatus compact onRetry={retry} disabled={actionPending || pendingIds.size > 0}>
              {notifications.length
                ? failedAction?.message || notificationError
                : 'Couldn’t load notifications.'}
            </RequestStatus>
          )}
          {!notificationsLoading && !notificationError && notifications.length === 0 && (
            <Typography variant="body2">No notifications yet.</Typography>
          )}
          {!notificationsLoading && notifications.length > 0 && (
            <List dense disablePadding sx={{ maxHeight: 360, overflowY: 'auto' }}>
              {notifications.map((notification, index) => (
                <ListItem
                  key={notification.id}
                  disablePadding
                  divider={index < notifications.length - 1}
                >
                  <ListItemButton
                    disabled={actionPending || pendingIds.has(notification.id)}
                    onClick={() =>
                      perform(() => openNotification(notification), 'Couldn’t mark this as read.')
                    }
                    className={styles.row}
                    data-unread={!notification.is_read || undefined}
                  >
                    <ListItemText
                      primary={notification.title}
                      secondary={
                        <>
                          {!notification.is_read && <strong>Unread · </strong>}
                          <span>{notification.message}</span>
                        </>
                      }
                    />
                  </ListItemButton>
                  <Tooltip title={notification.is_read ? 'Delete notification' : 'Mark as read'}>
                    <IconButton
                      aria-label={
                        notification.is_read
                          ? `Delete notification: ${notification.title}`
                          : `Mark as read: ${notification.title}`
                      }
                      disabled={actionPending || pendingIds.has(notification.id)}
                      size="small"
                      onClick={() =>
                        notification.is_read
                          ? perform(
                              () => clearNotification(notification.id),
                              'Couldn’t delete this notification.',
                            )
                          : perform(() => markRead(notification), 'Couldn’t mark this as read.')
                      }
                      className={styles.action}
                    >
                      {notification.is_read ? (
                        <DeleteOutlined fontSize="small" />
                      ) : (
                        <MarkEmailReadOutlined fontSize="small" />
                      )}
                    </IconButton>
                  </Tooltip>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Popover>
    </>
  );
}
