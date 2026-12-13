import {
  Alert,
  Badge,
  Button,
  Card,
  Input,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import { Bell, Check, CheckCheck, RefreshCw, Smartphone, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { getTimeZoneOptions } from '../onboarding/preferencesOptions.js';
import {
  useDevicesQuery,
  useDispatchRemindersMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationPreferencesQuery,
  useNotificationsQuery,
  useRegisterDeviceMutation,
  useRemoveDeviceMutation,
  useUpdateNotificationPreferencesMutation,
} from './useNotifications.js';

const CHANNEL_TAG_COLOR = {
  delivered: 'green',
  disabled: 'default',
  unverified: 'gold',
  failed: 'red',
  skipped: 'blue',
  pending: 'processing',
};

export function NotificationsPage() {
  useDocumentTitle('Notifications & Reminders — Readora');
  const navigate = useNavigate();

  const [category, setCategory] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [deviceTokenInput, setDeviceTokenInput] = useState('');
  const [deviceLabelInput, setDeviceLabelInput] = useState('');
  const [feedback, setFeedback] = useState(null);

  const notificationsQuery = useNotificationsQuery({ category, unreadOnly });
  const devicesQuery = useDevicesQuery();
  const prefsQuery = useNotificationPreferencesQuery();

  const dispatchMutation = useDispatchRemindersMutation();
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllMutation = useMarkAllNotificationsReadMutation();
  const registerDeviceMutation = useRegisterDeviceMutation();
  const removeDeviceMutation = useRemoveDeviceMutation();
  const updatePrefsMutation = useUpdateNotificationPreferencesMutation();

  const notifications = notificationsQuery.data?.data?.notifications || [];
  const unreadCount = notificationsQuery.data?.data?.unreadCount ?? 0;
  const outboxSummary = notificationsQuery.data?.data?.outboxSummary;
  const devices = devicesQuery.data?.data?.devices || [];
  const prefs = prefsQuery.data?.data?.preferences;
  const providerStatus = prefsQuery.data?.data?.providerStatus;

  const handleRequestBrowserPermission = async () => {
    setFeedback(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      await updatePrefsMutation.mutateAsync({ browserPermission: 'denied' });
      setFeedback({
        type: 'warning',
        text: 'Browser Notification API is unavailable in this environment.',
      });
      return;
    }
    const perm = await window.Notification.requestPermission();
    const mapped = perm === 'granted' ? 'granted' : perm === 'denied' ? 'denied' : 'default';
    await updatePrefsMutation.mutateAsync({ browserPermission: mapped });
    setFeedback({
      type: mapped === 'granted' ? 'success' : 'info',
      text: `Browser push permission status saved as "${mapped}".`,
    });
  };

  const handleRegisterDevice = async (e) => {
    e.preventDefault();
    setFeedback(null);
    const trimmed = deviceTokenInput.trim();
    if (trimmed.length < 8) {
      setFeedback({ type: 'error', text: 'Device token must be at least 8 characters.' });
      return;
    }
    try {
      await registerDeviceMutation.mutateAsync({
        token: trimmed,
        platform: 'web',
        provider: 'webpush',
        label: deviceLabelInput.trim() || null,
      });
      setDeviceTokenInput('');
      setDeviceLabelInput('');
      setFeedback({ type: 'success', text: 'Push device registered.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to register device.' });
    }
  };

  const handleToggleChannel = async (key, value) => {
    setFeedback(null);
    await updatePrefsMutation.mutateAsync({
      channels: { [key]: value },
    });
  };

  const handleToggleCategory = async (key, value) => {
    setFeedback(null);
    await updatePrefsMutation.mutateAsync({
      categories: { [key]: value },
    });
  };

  const handleQuietHoursChange = async (patch) => {
    setFeedback(null);
    await updatePrefsMutation.mutateAsync({
      quietHours: patch,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', minWidth: 0 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Space align="center">
            <Typography.Title level={2} style={{ margin: 0 }}>
              Notifications &amp; Reminders
            </Typography.Title>
            <Badge count={unreadCount} showZero />
          </Space>
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: '4px' }}>
            In-app inbox, timezone-aware quiet hours, push device management, and scheduled reading
            reminders.
          </Typography.Text>
        </div>

        <Space wrap>
          <Button
            icon={<RefreshCw size={14} aria-hidden="true" />}
            loading={dispatchMutation.isPending}
            onClick={async () => {
              const res = await dispatchMutation.mutateAsync();
              setFeedback({
                type: 'info',
                text: `Synced reminders (${res.data?.dispatchedCount ?? 0} dispatched).`,
              });
            }}
          >
            Sync Due Reminders
          </Button>
          <Button
            type="primary"
            icon={<CheckCheck size={14} aria-hidden="true" />}
            disabled={unreadCount === 0}
            loading={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
          >
            Mark All Read
          </Button>
        </Space>
      </div>

      {feedback ? <Alert type={feedback.type} showIcon title={feedback.text} /> : null}

      {outboxSummary && (!outboxSummary.emailConfigured || !outboxSummary.pushConfigured) ? (
        <Alert
          type="warning"
          showIcon
          title="External Push / Email Delivery Unverified"
          description={`In-app notifications are active (${outboxSummary.pendingCount} pending, ${outboxSummary.deadLetterCount} dead-letter). External ${
            !outboxSummary.emailConfigured && !outboxSummary.pushConfigured
              ? 'Email & Push'
              : !outboxSummary.emailConfigured
                ? 'Email'
                : 'Push'
          } delivery remains unverified until provider credentials are supplied.`}
        />
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '16px',
        }}
      >
        {/* Notification Inbox */}
        <Card
          title={
            <Space>
              <Bell size={16} aria-hidden="true" />
              <span>Inbox</span>
            </Space>
          }
          extra={
            <Space wrap size="small">
              <Switch
                aria-label="Unread notifications only"
                checked={unreadOnly}
                onChange={setUnreadOnly}
              />
              <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Unread only</Typography.Text>
            </Space>
          }
        >
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
              <Segmented
                aria-label="Filter notifications by category"
                value={category}
                onChange={setCategory}
                options={[
                  { value: '', label: 'All' },
                  { value: 'goal', label: 'Goals' },
                  { value: 'loan', label: 'Loans' },
                  { value: 'event', label: 'Events' },
                  { value: 'club', label: 'Clubs' },
                ]}
              />
            </div>

            {notificationsQuery.isLoading ? (
              <LoadingState message="Loading notifications..." />
            ) : notificationsQuery.isError ? (
              <ErrorState
                title="Unable to load notifications"
                description={notificationsQuery.error?.message}
                onRetry={() => notificationsQuery.refetch()}
              />
            ) : notifications.length === 0 ? (
              <EmptyState
                showCozyCorner={false}
                title="Inbox is clear"
                description="No matching notifications yet. Due goals, loans, events, and club meetings appear here."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {notifications.map((n) => (
                  <Card
                    key={n.id}
                    size="small"
                    data-testid={`notification-item-${n.id}`}
                    style={{
                      borderColor: n.isRead ? 'var(--border-subtle)' : 'var(--color-moss)',
                    }}
                  >
                    <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <Space size="small" wrap>
                          <Tag color="blue">{n.category.toUpperCase()}</Tag>
                          <Typography.Text strong>{n.title}</Typography.Text>
                          {!n.isRead ? <Tag color="green">UNREAD</Tag> : null}
                        </Space>
                        <Space size="small">
                          {n.actionUrl ? (
                            <Button size="small" onClick={() => navigate(n.actionUrl)}>
                              Open
                            </Button>
                          ) : null}
                          {!n.isRead ? (
                            <Button
                              size="small"
                              type="primary"
                              icon={<Check size={13} aria-hidden="true" />}
                              onClick={() => markReadMutation.mutate(n.id)}
                            >
                              Mark Read
                            </Button>
                          ) : null}
                        </Space>
                      </div>

                      <Typography.Paragraph style={{ marginBottom: 0 }}>{n.body}</Typography.Paragraph>

                      <Space wrap size={[4, 4]}>
                        <Tag color={CHANNEL_TAG_COLOR[n.deliveryChannels?.inApp?.status]}>
                          In-App: {n.deliveryChannels?.inApp?.status}
                        </Tag>
                        {n.deliveryChannels?.push?.status !== 'disabled' ? (
                          <Tag color={CHANNEL_TAG_COLOR[n.deliveryChannels?.push?.status]}>
                            Push: {n.deliveryChannels?.push?.status}
                          </Tag>
                        ) : null}
                        {n.deliveryChannels?.email?.status !== 'disabled' ? (
                          <Tag color={CHANNEL_TAG_COLOR[n.deliveryChannels?.email?.status]}>
                            Email: {n.deliveryChannels?.email?.status}
                          </Tag>
                        ) : null}
                      </Space>

                      {n.deliveryChannels?.push?.error || n.deliveryChannels?.email?.error ? (
                        <Typography.Text type="danger" style={{ fontSize: 'var(--text-xs)' }}>
                          {n.deliveryChannels?.push?.error || n.deliveryChannels?.email?.error}
                        </Typography.Text>
                      ) : null}
                    </Space>
                  </Card>
                ))}
              </div>
            )}
          </Space>
        </Card>

        {/* Preferences & Push Devices */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
          <Card title="Delivery Channels &amp; Quiet Hours">
            {prefs ? (
              <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                    Channels
                  </Typography.Text>
                  <Space orientation="vertical" size="small">
                    <Space>
                      <Switch
                        aria-label="In-app notifications"
                        checked={prefs.channels.inApp}
                        onChange={(v) => handleToggleChannel('inApp', v)}
                      />
                      <span>In-App Inbox</span>
                    </Space>
                    <Space>
                      <Switch
                        aria-label="Push notifications"
                        checked={prefs.channels.push}
                        onChange={(v) => handleToggleChannel('push', v)}
                      />
                      <span>
                        Push ({providerStatus?.pushConfigured ? 'Configured' : 'Unverified'})
                      </span>
                    </Space>
                    <Space>
                      <Switch
                        aria-label="Email notifications"
                        checked={prefs.channels.email}
                        onChange={(v) => handleToggleChannel('email', v)}
                      />
                      <span>
                        Email ({providerStatus?.emailConfigured ? 'Configured' : 'Unverified'})
                      </span>
                    </Space>
                  </Space>
                </div>

                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                    Categories
                  </Typography.Text>
                  <Space wrap>
                    {['goal', 'loan', 'event', 'club'].map((cat) => (
                      <Space key={cat} size="small">
                        <Switch
                          aria-label={`Toggle ${cat} notifications`}
                          checked={prefs.categories[cat]}
                          onChange={(v) => handleToggleCategory(cat, v)}
                        />
                        <span style={{ textTransform: 'capitalize' }}>{cat}</span>
                      </Space>
                    ))}
                  </Space>
                </div>

                <div>
                  <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                    Quiet Hours (DST-Aware)
                  </Typography.Text>
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <Space>
                      <Switch
                        aria-label="Enable quiet hours"
                        checked={prefs.quietHours.enabled}
                        onChange={(v) => handleQuietHoursChange({ enabled: v })}
                      />
                      <span>Pause dispatches during quiet window</span>
                    </Space>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <label
                          htmlFor="quiet-start-time"
                          style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                        >
                          Quiet start (HH:MM)
                        </label>
                        <Input
                          id="quiet-start-time"
                          aria-label="Quiet start time"
                          value={prefs.quietHours.startTime}
                          onBlur={(e) => {
                            if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) {
                              handleQuietHoursChange({ startTime: e.target.value });
                            }
                          }}
                          onChange={(e) => {
                            if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) {
                              handleQuietHoursChange({ startTime: e.target.value });
                            }
                          }}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="quiet-end-time"
                          style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                        >
                          Quiet end (HH:MM)
                        </label>
                        <Input
                          id="quiet-end-time"
                          aria-label="Quiet end time"
                          value={prefs.quietHours.endTime}
                          onBlur={(e) => {
                            if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) {
                              handleQuietHoursChange({ endTime: e.target.value });
                            }
                          }}
                          onChange={(e) => {
                            if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.target.value)) {
                              handleQuietHoursChange({ endTime: e.target.value });
                            }
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="notif-timezone"
                        style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                      >
                        Notification Time Zone
                      </label>
                      <Select
                        id="notif-timezone"
                        aria-label="Notification timezone"
                        showSearch
                        value={prefs.timezone}
                        options={getTimeZoneOptions(prefs.timezone)}
                        onChange={(tz) => updatePrefsMutation.mutate({ timezone: tz })}
                        style={{ width: '100%' }}
                      />
                    </div>
                  </Space>
                </div>
              </Space>
            ) : (
              <LoadingState message="Loading notification preferences..." />
            )}
          </Card>

          <Card
            title={
              <Space>
                <Smartphone size={16} aria-hidden="true" />
                <span>Push Permission &amp; Devices</span>
              </Space>
            }
          >
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <Typography.Text>
                  Permission: <strong>{prefs?.browserPermission || 'default'}</strong>
                </Typography.Text>
                <Button size="small" onClick={handleRequestBrowserPermission}>
                  Enable Browser Push Permission
                </Button>
              </div>

              <form onSubmit={handleRegisterDevice}>
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <Input
                    aria-label="Device push token"
                    placeholder="WebPush / FCM endpoint token (min 8 chars)"
                    value={deviceTokenInput}
                    onChange={(e) => setDeviceTokenInput(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Input
                      aria-label="Device label"
                      placeholder="Label (e.g., Firefox Desktop)"
                      value={deviceLabelInput}
                      onChange={(e) => setDeviceLabelInput(e.target.value)}
                      style={{ flex: '1 1 160px' }}
                    />
                    <Button
                      type="primary"
                      htmlType="submit"
                      loading={registerDeviceMutation.isPending}
                    >
                      Register Device
                    </Button>
                  </div>
                </Space>
              </form>

              {devices.length === 0 ? (
                <Typography.Text type="secondary">No push devices registered.</Typography.Text>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {devices.map((d) => (
                    <div
                      key={d.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <Typography.Text strong>{d.label || d.platform}</Typography.Text>
                        <Typography.Text
                          type="secondary"
                          style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                        >
                          {d.provider} • {d.tokenPreview}
                        </Typography.Text>
                      </div>
                      <Button
                        size="small"
                        danger
                        icon={<Trash2 size={13} aria-hidden="true" />}
                        onClick={() => removeDeviceMutation.mutate(d.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Space>
          </Card>
        </div>
      </div>
    </div>
  );
}
