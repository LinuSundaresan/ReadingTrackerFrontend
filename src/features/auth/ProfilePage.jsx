import {
  Alert,
  Button,
  Card,
  Checkbox,
  Descriptions,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Radio,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Download,
  ListChecks,
  LogOut,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { WEEKDAY_OPTIONS } from '../goals/useGoals.js';
import {
  useDevicesQuery,
  useRemoveDeviceMutation,
} from '../notifications/useNotifications.js';
import {
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  getTimeZoneOptions,
} from '../onboarding/preferencesOptions.js';
import {
  usePreferencesQuery,
  useUpdatePreferencesMutation,
} from '../onboarding/usePreferences.js';
import { useBlocksQuery, useUnblockUserMutation } from '../reviews/useReviews.js';
import {
  useDeleteAccountMutation,
  useExportAccountMutation,
  useLogoutMutation,
  useMeQuery,
  useMySessionsQuery,
  useRevokeAllSessionsMutation,
  useRevokeSessionMutation,
} from './useAuth.js';

export function ProfilePage() {
  useDocumentTitle('Profile');
  const navigate = useNavigate();
  const [prefsForm] = Form.useForm();
  const meQuery = useMeQuery();
  const prefsQuery = usePreferencesQuery();
  const updatePrefsMutation = useUpdatePreferencesMutation();
  const sessionsQuery = useMySessionsQuery();
  const revokeMutation = useRevokeSessionMutation();
  const revokeAllMutation = useRevokeAllSessionsMutation();
  const devicesQuery = useDevicesQuery();
  const removeDeviceMutation = useRemoveDeviceMutation();
  const exportAccountMutation = useExportAccountMutation();
  const deleteAccountMutation = useDeleteAccountMutation();
  const logoutMutation = useLogoutMutation();
  const blocksQuery = useBlocksQuery();
  const unblockMutation = useUnblockUserMutation();

  const [exportStatus, setExportStatus] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const user = meQuery.data?.data?.user;
  const preferences = prefsQuery.data?.data?.preferences;
  const statsSettings = prefsQuery.data?.data?.statsSettings;
  const reminderSettings = prefsQuery.data?.data?.reminderSettings;
  const socialSettings = prefsQuery.data?.data?.socialSettings;
  const onboarding = prefsQuery.data?.data?.onboarding;
  const sessions = sessionsQuery.data?.data?.sessions ?? [];
  const devices = devicesQuery.data?.data?.devices ?? [];

  useEffect(() => {
    if (!preferences) return;
    prefsForm.setFieldsValue({
      languages: preferences.languages ?? [],
      genres: preferences.genres ?? [],
      timezone: preferences.timezone ?? 'UTC',
      dailyMinutesGoal: preferences.dailyMinutesGoal ?? 20,
      yearlyBooksGoal: preferences.yearlyBooksGoal ?? 12,
      streakThresholdMinutes: statsSettings?.streakThresholdMinutes ?? 5,
      reminderEnabled: Boolean(reminderSettings?.enabled),
      reminderTime: reminderSettings?.preferredTime || '20:00',
      reminderDaysOfWeek: reminderSettings?.daysOfWeek || [0, 1, 2, 3, 4, 5, 6],
      reminderChannel: reminderSettings?.channel || 'in_app',
      goalDeadlineAlert: Boolean(reminderSettings?.goalDeadlineAlert ?? true),
      profileVisibility: preferences.privacy?.profileVisibility ?? 'private',
      showReadingActivity: Boolean(preferences.privacy?.showReadingActivity),
      suppressAutomatedActivity: Boolean(socialSettings?.suppressAutomatedActivity),
      theme: preferences.appearance?.theme ?? 'light',
      reducedMotion: preferences.appearance?.reducedMotion ?? 'system',
    });
  }, [prefsForm, preferences, statsSettings, reminderSettings, socialSettings]);

  const handleSavePreferences = async (values) => {
    try {
      await updatePrefsMutation.mutateAsync({
        languages: values.languages ?? [],
        genres: values.genres ?? [],
        timezone: values.timezone,
        dailyMinutesGoal: Number(values.dailyMinutesGoal),
        yearlyBooksGoal: Number(values.yearlyBooksGoal),
        streakThresholdMinutes: Number(values.streakThresholdMinutes ?? 5),
        reminderSettings: {
          enabled: Boolean(values.reminderEnabled),
          preferredTime: values.reminderTime || '20:00',
          daysOfWeek: values.reminderDaysOfWeek || [0, 1, 2, 3, 4, 5, 6],
          channel: values.reminderChannel || 'in_app',
          goalDeadlineAlert: Boolean(values.goalDeadlineAlert ?? true),
        },
        privacy: {
          profileVisibility: values.profileVisibility,
          showReadingActivity: Boolean(values.showReadingActivity),
        },
        socialSettings: {
          suppressAutomatedActivity: Boolean(values.suppressAutomatedActivity),
        },
        appearance: {
          theme: values.theme,
          reducedMotion: values.reducedMotion,
        },
      });
    } catch {
      // Error surfaced via updatePrefsMutation.error
    }
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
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
          <Typography.Title level={2} style={{ marginBottom: '4px' }}>
            Reader Account &amp; Preferences
          </Typography.Title>
          <Typography.Text type="secondary">
            Manage your Readora profile, reading goals, appearance, privacy, and active sessions.
          </Typography.Text>
        </div>

        <Button
          danger
          icon={<LogOut size={16} aria-hidden="true" />}
          onClick={() => logoutMutation.mutate()}
          loading={logoutMutation.isPending}
        >
          Sign Out
        </Button>
      </div>

      {meQuery.isError && (
        <Alert
          type="error"
          showIcon
          title="Unable to load profile"
          description={meQuery.error?.message}
        />
      )}

      <Card
        title="Profile (/api/v1/me)"
        loading={meQuery.isLoading}
        extra={
          user && (
            <Tag
              color={user.isEmailVerified ? 'success' : 'warning'}
              icon={<ShieldCheck size={14} aria-hidden="true" />}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {user.isEmailVerified ? 'Email Verified' : 'Email Unverified'}
            </Tag>
          )
        }
      >
        {user && (
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Username">{user.username}</Descriptions.Item>
            <Descriptions.Item label="Email">{user.email}</Descriptions.Item>
            <Descriptions.Item label="Role">{user.role}</Descriptions.Item>
            <Descriptions.Item label="Onboarding Status">
              {onboarding?.status ?? user.onboarding?.status ?? 'pending'}
            </Descriptions.Item>
            <Descriptions.Item label="Created At">{user.createdAt}</Descriptions.Item>
            <Descriptions.Item label="Last Login">{user.lastLoginAt ?? '—'}</Descriptions.Item>
          </Descriptions>
        )}
      </Card>

      <Card
        title="Reading Preferences & Appearance (/api/v1/me/preferences)"
        loading={prefsQuery.isLoading}
        extra={
          <Space wrap size="small">
            <Button
              size="small"
              icon={<Target size={14} aria-hidden="true" />}
              onClick={() => navigate('/goals')}
            >
              Goals &amp; Planner
            </Button>
            <Button
              size="small"
              icon={<ListChecks size={14} aria-hidden="true" />}
              onClick={() => navigate('/tasks')}
            >
              Reading Tasks
            </Button>
            <Button
              size="small"
              icon={<Award size={14} aria-hidden="true" />}
              onClick={() => navigate('/achievements')}
            >
              Badges &amp; XP
            </Button>
            <Button
              size="small"
              icon={<BarChart3 size={14} aria-hidden="true" />}
              onClick={() => navigate('/stats')}
            >
              Reading Stats
            </Button>
            <Button
              size="small"
              icon={<SlidersHorizontal size={14} aria-hidden="true" />}
              onClick={() => navigate('/onboarding')}
            >
              Open Onboarding Wizard
            </Button>
          </Space>
        }
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {updatePrefsMutation.isError && (
            <Alert
              type="error"
              showIcon
              title="Failed to save preferences"
              description={updatePrefsMutation.error?.message}
            />
          )}

          {updatePrefsMutation.isSuccess && (
            <Alert
              type="success"
              showIcon
              title="Preferences saved"
              description="Your reading goals, theme, motion, and privacy settings are stored on the server."
            />
          )}

          <Form
            form={prefsForm}
            layout="vertical"
            onFinish={handleSavePreferences}
            requiredMark={false}
          >
            <Form.Item label="Reading languages" name="languages">
              <Select
                mode="tags"
                options={LANGUAGE_OPTIONS}
                placeholder="Select languages"
                aria-label="Reading languages"
              />
            </Form.Item>

            <Form.Item label="Favorite genres" name="genres">
              <Select
                mode="tags"
                options={GENRE_OPTIONS}
                placeholder="Select genres"
                aria-label="Favorite genres"
              />
            </Form.Item>

            <Form.Item
              label="Time zone"
              name="timezone"
              rules={[{ required: true, message: 'Select a valid time zone.' }]}
            >
              <Select
                showSearch
                options={getTimeZoneOptions(preferences?.timezone)}
                aria-label="Time zone"
              />
            </Form.Item>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '16px',
              }}
            >
              <Form.Item label="Daily reading goal (minutes)" name="dailyMinutesGoal">
                <InputNumber min={5} max={600} style={{ width: '100%' }} />
              </Form.Item>

              <Form.Item label="Yearly book goal" name="yearlyBooksGoal">
                <InputNumber min={1} max={500} style={{ width: '100%' }} />
              </Form.Item>

              <Form.Item
                label="Streak threshold (min/day)"
                name="streakThresholdMinutes"
              >
                <InputNumber min={1} max={240} style={{ width: '100%' }} />
              </Form.Item>
            </div>

            <Form.Item label="Profile visibility" name="profileVisibility">
              <Radio.Group>
                <Radio value="private">Private</Radio>
                <Radio value="followers">Followers</Radio>
                <Radio value="public">Public</Radio>
              </Radio.Group>
            </Form.Item>

            <Form.Item
              label="Share reading activity updates"
              name="showReadingActivity"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Form.Item
              label="Suppress automated activity posts"
              name="suppressAutomatedActivity"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>

            <Typography.Title level={5} style={{ marginTop: '8px', marginBottom: '12px' }}>
              Reading Reminders &amp; Goal Alerts
            </Typography.Title>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: '12px',
              }}
            >
              <Form.Item
                label="Enable reading reminders"
                name="reminderEnabled"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>

              <Form.Item label="Preferred reminder time" name="reminderTime">
                <Input type="time" aria-label="Preferred reminder time" />
              </Form.Item>

              <Form.Item label="Reminder channel" name="reminderChannel">
                <Select
                  aria-label="Reminder channel"
                  options={[
                    { value: 'in_app', label: 'In-app' },
                    { value: 'email', label: 'Email (when configured)' },
                  ]}
                />
              </Form.Item>

              <Form.Item
                label="Deadline alerts"
                name="goalDeadlineAlert"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </div>

            <Form.Item label="Reminder days" name="reminderDaysOfWeek">
              <Checkbox.Group options={WEEKDAY_OPTIONS} />
            </Form.Item>

            <Form.Item label="Color theme" name="theme">
              <Radio.Group>
                <Radio value="light">Light (Ivory)</Radio>
                <Radio value="dark">Dark (Evening Study)</Radio>
                <Radio value="system">System</Radio>
              </Radio.Group>
            </Form.Item>

            <Form.Item label="Motion preference" name="reducedMotion">
              <Radio.Group>
                <Radio value="system">System</Radio>
                <Radio value="reduce">Reduced motion</Radio>
                <Radio value="no-preference">Full motion</Radio>
              </Radio.Group>
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              icon={<Save size={16} aria-hidden="true" />}
              loading={updatePrefsMutation.isPending}
            >
              Save Preferences
            </Button>
          </Form>
        </Space>
      </Card>

      <Card
        title="Reviews & Blocked Readers"
        extra={
          user?.id ? (
            <Space wrap size="small">
              <Button size="small" onClick={() => navigate(`/users/${user.id}/reviews`)}>
                My Reviews
              </Button>
              <Button size="small" onClick={() => navigate(`/users/${user.id}/library`)}>
                Public Library
              </Button>
            </Space>
          ) : null
        }
      >
        <List
          size="small"
          dataSource={blocksQuery.data?.data?.blockedUsers || []}
          locale={{ emptyText: 'No blocked users.' }}
          renderItem={(blocked) => (
            <List.Item
              actions={[
                <Button
                  key="unblock"
                  size="small"
                  loading={unblockMutation.isPending}
                  onClick={() => unblockMutation.mutate(blocked.id)}
                >
                  Unblock
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={blocked.username}
                description={blocked.blockedAt ? `Blocked ${new Date(blocked.blockedAt).toLocaleDateString()}` : ''}
              />
            </List.Item>
          )}
        />
      </Card>

      <Card
        title="Active Refresh Sessions & Registered Devices"
        loading={sessionsQuery.isLoading}
        extra={
          <Button
            danger
            size="small"
            data-testid="revoke-all-sessions-btn"
            loading={revokeAllMutation.isPending}
            onClick={async () => {
              try {
                await revokeAllMutation.mutateAsync();
                navigate('/login');
              } catch {
                // Error surfaced via revokeAllMutation.error
              }
            }}
          >
            Revoke All Sessions &amp; Devices
          </Button>
        }
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {revokeAllMutation.isError ? (
            <Alert
              type="error"
              showIcon
              title="Unable to revoke all sessions"
              description={revokeAllMutation.error?.message}
            />
          ) : null}

          <Typography.Text strong>Active Sessions (/api/v1/me/sessions)</Typography.Text>
          <List
            dataSource={sessions}
            locale={{ emptyText: 'No active sessions found.' }}
            renderItem={(session) => (
              <List.Item
                actions={[
                  <Button
                    key="revoke"
                    size="small"
                    danger
                    icon={<Trash2 size={14} aria-hidden="true" />}
                    loading={revokeMutation.isPending}
                    onClick={() => revokeMutation.mutate(session.id)}
                  >
                    Revoke
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={`Session ${session.id}`}
                  description={`Created: ${session.createdAt} • Expires: ${session.expiresAt}`}
                />
              </List.Item>
            )}
          />

          <Typography.Text strong>Registered Push Devices (/api/v1/devices)</Typography.Text>
          <List
            size="small"
            dataSource={devices}
            locale={{ emptyText: 'No registered notification devices.' }}
            renderItem={(device) => (
              <List.Item
                actions={[
                  <Button
                    key="remove-device"
                    size="small"
                    danger
                    loading={removeDeviceMutation.isPending}
                    onClick={() => removeDeviceMutation.mutate(device.id)}
                  >
                    Remove Device
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={device.label || `${device.platform || 'web'} (${device.provider || 'webpush'})`}
                  description={`Token: ${device.tokenPreview || 'registered'}`}
                />
              </List.Item>
            )}
          />
        </Space>
      </Card>

      <Card
        title="Privacy, Data Export & Account Deletion"
        data-testid="account-privacy-lifecycle-card"
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            Download a portable JSON copy of your profile, books, reading sessions, goals,
            notes, reviews, and community records, or permanently delete your account.
            Account deletion immediately revokes all sessions and push devices, removes private
            notes, goals, library items, and local offline drafts, and anonymizes shared
            discussion/message threads to a &ldquo;Deleted Reader&rdquo; tombstone with no
            personal data.
          </Typography.Paragraph>

          {exportStatus ? (
            <Alert type="success" showIcon title={exportStatus} />
          ) : null}

          {exportAccountMutation.isError ? (
            <Alert
              type="error"
              showIcon
              title="Unable to export account data"
              description={exportAccountMutation.error?.message}
            />
          ) : null}

          <Space wrap>
            <Button
              icon={<Download size={16} aria-hidden="true" />}
              data-testid="export-account-data-btn"
              loading={exportAccountMutation.isPending}
              onClick={async () => {
                setExportStatus('');
                try {
                  const res = await exportAccountMutation.mutateAsync();
                  const bundle = res?.data;
                  const json = JSON.stringify(bundle, null, 2);
                  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement('a');
                  anchor.href = url;
                  anchor.download = `readora-account-export-${new Date().toISOString().slice(0, 10)}.json`;
                  document.body.appendChild(anchor);
                  anchor.click();
                  anchor.remove();
                  URL.revokeObjectURL(url);
                  setExportStatus(
                    `Account export downloaded (${Object.keys(bundle?.collections || {}).length} data categories).`,
                  );
                } catch {
                  // Error surfaced via exportAccountMutation.error
                }
              }}
            >
              Download My Data (JSON)
            </Button>

            <Button
              danger
              icon={<AlertTriangle size={16} aria-hidden="true" />}
              data-testid="open-delete-account-modal-btn"
              onClick={() => {
                deleteAccountMutation.reset();
                setDeletePassword('');
                setDeleteConfirmText('');
                setDeleteModalOpen(true);
              }}
            >
              Delete My Account
            </Button>
          </Space>
        </Space>
      </Card>

      <Modal
        open={deleteModalOpen}
        title="Delete & Anonymize Readora Account"
        onCancel={() => setDeleteModalOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type="warning"
            showIcon
            title="Permanent account deletion"
            description="Your private reading library, notes, goals, notifications, offline drafts, and sessions will be erased immediately. Shared thread shells will be anonymized. Enter your password and type DELETE to proceed."
          />

          {deleteAccountMutation.isError ? (
            <Alert
              type="error"
              showIcon
              title="Account deletion failed"
              description={deleteAccountMutation.error?.message}
            />
          ) : null}

          <div>
            <Typography.Text strong>Current Password</Typography.Text>
            <Input.Password
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter your current password"
              aria-label="Current password to confirm account deletion"
              style={{ marginTop: '6px' }}
            />
          </div>

          <div>
            <Typography.Text strong>Type DELETE to confirm</Typography.Text>
            <Input
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="DELETE"
              aria-label="Type DELETE to confirm account deletion"
              style={{ marginTop: '6px' }}
            />
          </div>

          <Space style={{ justifyContent: 'flex-end', width: '100%' }}>
            <Button onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button
              danger
              type="primary"
              data-testid="confirm-delete-account-btn"
              loading={deleteAccountMutation.isPending}
              disabled={!deletePassword || deleteConfirmText !== 'DELETE'}
              onClick={async () => {
                try {
                  await deleteAccountMutation.mutateAsync({
                    password: deletePassword,
                    confirmText: deleteConfirmText,
                  });
                  setDeleteModalOpen(false);
                  navigate('/login');
                } catch {
                  // Error surfaced via deleteAccountMutation.error
                }
              }}
            >
              Permanently Delete Account
            </Button>
          </Space>
        </Space>
      </Modal>
    </Space>
  );
}
