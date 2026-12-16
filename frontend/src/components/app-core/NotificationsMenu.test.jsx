vi.mock('@mui/material', async () => await vi.importActual('@mui/material'));
import { Route, Routes } from 'react-router';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotificationsMenu from './NotificationsMenu';
import { renderWithProviders } from '../../test-helpers/utils';
import {
  clearAllNotifications,
  clearNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notifications/notificationApiClient';

vi.mock('../../services/notifications/notificationApiClient', () => ({
  clearAllNotifications: vi.fn(),
  clearNotification: vi.fn(),
  fetchNotifications: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  markNotificationRead: vi.fn(),
}));

const response = (body, ok = true) => ({
  ok,
  json: vi.fn().mockResolvedValue(body),
});

describe('NotificationsMenu', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    fetchNotifications.mockResolvedValue(response([]));
    clearAllNotifications.mockResolvedValue(response({ deleted: 1 }));
    clearNotification.mockResolvedValue(response(null));
    markAllNotificationsRead.mockResolvedValue(response({ updated: 1 }));
    markNotificationRead.mockResolvedValue(
      response({
        id: 1,
        title: 'Template ready',
        message: 'Your shell is ready.',
        is_read: true,
        target_path: '/',
      }),
    );
  });

  test('keeps the unread label until Mark all read succeeds', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([{ id: 1, title: 'Welcome', message: 'Your account is ready.', is_read: false }]),
    );
    let complete;
    markAllNotificationsRead.mockReturnValueOnce(
      new Promise((resolve) => {
        complete = resolve;
      }),
    );
    renderWithProviders(<NotificationsMenu />);

    await user.click(screen.getByLabelText('notifications'));
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }));
    expect(screen.getByRole('button', { name: /Marking/ })).toBeDisabled();
    expect(screen.getByText('Unread')).toBeVisible();

    complete(response({ updated: 1 }));
    expect(await screen.findByRole('button', { name: 'Clear all' })).toBeEnabled();
    expect(screen.queryByText('Unread')).not.toBeInTheDocument();
  });

  test('marks one notification as read in place before offering to delete it', async () => {
    sessionStorage.setItem('accessToken', 'access');
    const user = userEvent.setup();
    const notice = {
      id: 7,
      title: 'Print proofs',
      message: 'Print proofs',
      is_read: false,
      target_path: '/proofs',
    };
    fetchNotifications.mockResolvedValue(response([notice]));
    markNotificationRead
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce(response({ ...notice, is_read: true }));
    renderWithProviders(<NotificationsMenu />);
    const bell = screen.getByLabelText('notifications');
    expect(bell).toHaveAttribute('aria-expanded', 'false');
    await user.click(bell);

    const mark = await screen.findByRole('button', { name: 'Mark as read: Print proofs' });
    expect(bell).toHaveAttribute('aria-expanded', 'true');
    await user.click(mark);
    expect(await screen.findByText('Couldn’t mark this as read.')).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Delete notification:/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    const trash = await screen.findByRole('button', { name: 'Delete notification: Print proofs' });
    expect(markNotificationRead).toHaveBeenCalledWith(7);
    expect(clearNotification).not.toHaveBeenCalled();
    await user.click(trash);
    expect(clearNotification).toHaveBeenCalledWith(7);
    expect(await screen.findByText('No notifications yet.')).toBeVisible();
  });

  test('renders generic notifications without workspace context', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([
        {
          id: 1,
          title: 'Template ready',
          message: 'Your shell is ready.',
          is_read: false,
          target_path: '/',
        },
      ]),
    );
    renderWithProviders(<NotificationsMenu />);

    await waitFor(() => expect(fetchNotifications).toHaveBeenCalled());
    await user.click(screen.getByLabelText('notifications'));

    expect(getComputedStyle(screen.getByText('Template ready')).fontWeight).toBe('700');
    expect(screen.getByText('Your shell is ready.')).toBeInTheDocument();
    await user.click(screen.getByText('Mark all read'));
    expect(markAllNotificationsRead).toHaveBeenCalledWith();
  });

  test('retries marking all read while keeping the inbox visible', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([{ id: 7, title: 'Welcome', message: 'Account ready', is_read: false }]),
    );
    markAllNotificationsRead.mockResolvedValueOnce(response(null, false));
    renderWithProviders(<NotificationsMenu />);
    await user.click(screen.getByLabelText('notifications'));
    await user.click(await screen.findByRole('button', { name: 'Mark all read' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t mark all as read.');
    expect(screen.getByText('Account ready')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: 'Clear all' })).toBeVisible();
    expect(markAllNotificationsRead).toHaveBeenCalledTimes(2);
    expect(fetchNotifications).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  test('handles notification loading error and retry', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValueOnce(response(null, false));

    renderWithProviders(<NotificationsMenu />);

    await user.click(screen.getByLabelText('notifications'));
    expect(await screen.findByText('Couldn’t load notifications.')).toBeInTheDocument();

    fetchNotifications.mockResolvedValueOnce(
      response([
        {
          id: 1,
          title: 'Template ready',
          message: 'Your shell is ready.',
          is_read: false,
        },
      ]),
    );

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Template ready')).toBeInTheDocument();
  });

  test('confirms clearing the inbox only after a successful retry', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([{ id: 7, title: 'Welcome', message: 'Ready', is_read: true }]),
    );
    clearAllNotifications.mockResolvedValueOnce(response(null, false));
    renderWithProviders(<NotificationsMenu />);
    const bell = screen.getByLabelText('notifications');
    await user.click(bell);
    await user.click(await screen.findByRole('button', { name: 'Clear all' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t clear notifications.');
    expect(screen.getByText('Welcome')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Notifications cleared.')).toBeVisible();
    expect(bell).toHaveAttribute('aria-expanded', 'false');
    expect(clearAllNotifications).toHaveBeenCalledTimes(2);
  });

  test('handles individual notification clear and action errors', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([
        {
          id: 1,
          title: 'Notification 1',
          message: 'Message 1',
          is_read: true,
        },
      ]),
    );
    clearNotification.mockResolvedValueOnce(response(null, false));

    renderWithProviders(<NotificationsMenu />);

    await user.click(screen.getByLabelText('notifications'));
    expect(await screen.findByText('Notification 1')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Delete notification:/ }));
    expect(await screen.findByText('Couldn’t delete this notification.')).toBeInTheDocument();

    clearNotification.mockResolvedValueOnce(response({ deleted: 1 }, true));
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(screen.queryByText('Notification 1')).not.toBeInTheDocument());
    expect(screen.queryByText('Notifications cleared.')).not.toBeInTheDocument();
  });

  test('does not navigate to target_path when markNotificationRead fails or returns malformed response', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    fetchNotifications.mockResolvedValue(
      response([
        {
          id: 1,
          title: 'Notification with path',
          message: 'Target path test',
          is_read: false,
          target_path: '/target-route',
        },
      ]),
    );

    // Case 1: markNotificationRead request fails (ok: false)
    markNotificationRead.mockResolvedValueOnce(response(null, false));

    renderWithProviders(<NotificationsMenu />, {
      routeEntries: ['/'],
    });

    await user.click(screen.getByLabelText('notifications'));
    expect(await screen.findByText('Notification with path')).toBeInTheDocument();

    await user.click(screen.getByText('Notification with path'));
    expect(await screen.findByText('Couldn’t mark this as read.')).toBeInTheDocument();

    // Case 2: markNotificationRead returns non-OK or malformed JSON
    markNotificationRead.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockRejectedValueOnce(new Error('Invalid JSON')),
    });

    await user.click(screen.getByText('Notification with path'));
    expect(await screen.findByText('Couldn’t mark this as read.')).toBeInTheDocument();
  });
  test('keeps item and bulk actions disabled until mark-read JSON finishes', async () => {
    const user = userEvent.setup();
    sessionStorage.setItem('accessToken', 'access');
    const notification = { id: 1, title: 'Slow notification', message: 'Wait', is_read: false };
    fetchNotifications.mockResolvedValue(response([notification]));
    let resolveJson;
    markNotificationRead.mockResolvedValue({
      ok: true,
      json: () =>
        new Promise((resolve) => {
          resolveJson = resolve;
        }),
    });
    renderWithProviders(<NotificationsMenu />);
    await user.click(screen.getByLabelText('notifications'));
    await user.click(await screen.findByText('Slow notification'));
    expect(screen.getByRole('button', { name: /^Mark as read:/ })).toBeDisabled();
    expect(screen.getByRole('progressbar')).toBeVisible();
    expect(screen.getByText('Unread')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mark all read' })).toBeDisabled();
    resolveJson({ ...notification, is_read: true });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Clear all' })).toBeEnabled());
  });
});

describe('NotificationsMenu response and navigation', () => {
  const notification = {
    id: 1,
    title: 'Notification title',
    message: 'Notification message',
    is_read: false,
    target_path: '/notification-target',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    sessionStorage.setItem('accessToken', 'access');
  });
  test.each([
    null,
    {},
    'unexpected',
    1,
    ...['title', 'message'].flatMap((field) =>
      [{ text: 'bad' }, ['bad'], 42, true].map((value) => [{ ...notification, [field]: value }]),
    ),
  ])('keeps the menu usable for malformed notification JSON: %j', async (body) => {
    fetchNotifications
      .mockResolvedValueOnce({ ok: true, json: async () => body })
      .mockResolvedValue({ ok: true, json: async () => [notification] });
    const user = userEvent.setup();
    renderWithProviders(<NotificationsMenu />);
    await user.click(screen.getByLabelText('notifications'));
    expect(await screen.findByText('Couldn’t load notifications.')).toBeVisible();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: /Retry/i }));
    expect(await screen.findByText(notification.message)).toBeVisible();
    expect(screen.queryByText('Couldn’t load notifications.')).not.toBeInTheDocument();
  });

  test.each([
    ['title', {}],
    ['message', []],
    ['target_path', {}],
    ['is_read', 'true'],
  ])(
    'keeps the cached row and prevents navigation after malformed %s in mark-read',
    async (field, value) => {
      fetchNotifications.mockResolvedValue({ ok: true, json: async () => [notification] });
      markNotificationRead
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ ...notification, is_read: true, [field]: value }),
        })
        .mockResolvedValue({ ok: true, json: async () => ({ ...notification, is_read: true }) });
      const user = userEvent.setup();
      renderWithProviders(
        <Routes>
          <Route path="/" element={<NotificationsMenu />} />
          <Route path="/notification-target" element={<h1>Notification destination</h1>} />
        </Routes>,
      );
      await user.click(screen.getByLabelText('notifications'));
      await user.click(await screen.findByText(notification.message));
      expect(await screen.findByText('Couldn’t mark this as read.')).toBeVisible();
      expect(screen.getByText(notification.message)).toBeVisible();
      expect(
        screen.queryByRole('heading', { name: 'Notification destination' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Mark as read:/ })).toBeEnabled();
      await user.click(screen.getByText(notification.message));
      expect(
        await screen.findByRole('heading', { name: 'Notification destination' }),
      ).toBeVisible();
      expect(markNotificationRead).toHaveBeenCalledTimes(2);
    },
  );
});
