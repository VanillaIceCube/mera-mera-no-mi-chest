import MarkEmailReadOutlined from '@mui/icons-material/MarkEmailReadOutlined';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined';
import {
  Badge,
  Box,
  Button,
  CircularProgress,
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
import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import useNotifications from '../../hooks/notifications/useNotifications';
import { useSessionGuard } from '../../hooks/authentication/useSession';
import * as notificationApi from '../../services/notifications/notificationApiClient';
import styles from './NotificationsMenu.module.css';

export default function NotificationsMenu({ revision = 0 }) {
  const navigate = useNavigate();
  const isCurrentSession = useSessionGuard();
  const panelId = useId();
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

  const lastRevisionRef = useRef(revision);
  useEffect(() => {
    if (lastRevisionRef.current === revision || actionPending || pendingIds.size > 0) return;
    lastRevisionRef.current = revision;
    loadNotifications();
  }, [revision, actionPending, pendingIds, loadNotifications]);

  async function openNotification(notification) {
    if (!(await markRead(notification)) || !isCurrentSession() || !notification.target_path) return;

    setNotificationAnchorEl(null);
    navigate(notification.target_path);
  }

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
              sx={{ fontFamily: 'Georgia, serif', fontWeight: 'bold', fontSize: '1.25rem' }}
            >
              Notifications
            </Typography>
            {notifications.length > 0 && (
              <Button
                size="small"
                disabled={actionPending || pendingIds.size > 0}
                sx={{ color: 'var(--surface-text)', fontWeight: 'bold' }}
                onClick={unreadCount > 0 ? markAllRead : clearAll}
              >
                {unreadCount > 0 ? 'Mark all read' : 'Clear all'}
              </Button>
            )}
          </Stack>
          <Divider sx={{ my: 1, borderBottom: '3px double', borderColor: 'divider' }} />
          {notificationsLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
              <CircularProgress size={24} />
            </Box>
          )}
          {!notificationsLoading && notificationError && notifications.length === 0 && (
            <Stack spacing={1} sx={{ py: 2, alignItems: 'flex-start' }}>
              <Typography role="status" variant="body2">
                {notificationError}
              </Typography>
              <Button size="small" variant="outlined" color="inherit" onClick={loadNotifications}>
                Retry
              </Button>
            </Stack>
          )}
          {!notificationsLoading && !notificationError && notifications.length === 0 && (
            <Typography variant="body2">No notifications yet.</Typography>
          )}
          {!notificationsLoading && notifications.length > 0 && (
            <>
              {notificationError && (
                <Typography role="status" variant="body2" sx={{ pb: 1, color: 'error.main' }}>
                  {notificationError}
                </Typography>
              )}
              <List dense disablePadding sx={{ maxHeight: 360, overflowY: 'auto' }}>
                {notifications.map((notification, index) => (
                  <ListItem
                    key={notification.id}
                    disablePadding
                    divider={index < notifications.length - 1}
                  >
                    <ListItemButton
                      disabled={actionPending || pendingIds.has(notification.id)}
                      onClick={() => openNotification(notification)}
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
                            ? clearNotification(notification.id)
                            : markRead(notification)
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
            </>
          )}
        </Box>
      </Popover>
    </>
  );
}
