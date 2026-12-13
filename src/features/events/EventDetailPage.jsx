import {
  Alert,
  Button,
  Card,
  Checkbox,
  Descriptions,
  InputNumber,
  Progress,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { ArrowLeft, Award, Ban, Bell, CheckCircle2, RefreshCw, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import {
  useCancelEventMutation,
  useEventDetailQuery,
  useEventLeaderboardQuery,
  useEventProgressQuery,
  useJoinEventMutation,
  useLeaveEventMutation,
  useUpdateParticipationMutation,
} from './useEvents.js';

export function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [joinOptInLeaderboard, setJoinOptInLeaderboard] = useState(true);
  const [actionMessage, setActionMessage] = useState(null);

  const detailQuery = useEventDetailQuery(id);
  const event = detailQuery.data?.data?.event;
  const rawParticipant = event?.myParticipation;
  const isParticipantActive = Boolean(
    rawParticipant &&
      (rawParticipant.status === 'joined' || rawParticipant.status === 'completed'),
  );

  const progressQuery = useEventProgressQuery(id, { enabled: isParticipantActive });
  const leaderboardQuery = useEventLeaderboardQuery(id, {
    enabled: Boolean(event?.leaderboardEnabled),
  });

  const joinMutation = useJoinEventMutation();
  const leaveMutation = useLeaveEventMutation();
  const cancelMutation = useCancelEventMutation();
  const updatePartMutation = useUpdateParticipationMutation();

  useDocumentTitle(event?.title ? `${event.title} — Readora Events` : 'Reading Event');

  const participant = progressQuery.data?.data?.participant || rawParticipant;
  const evaluation = progressQuery.data?.data?.evaluation;
  const leaderboardEntries = leaderboardQuery.data?.data?.entries || [];
  const isCreator = Boolean(currentUserId && event?.creatorId === String(currentUserId));

  const handleJoin = async () => {
    setActionMessage(null);
    try {
      await joinMutation.mutateAsync({
        eventId: id,
        leaderboardOptIn: joinOptInLeaderboard,
      });
      setActionMessage({ type: 'success', text: 'Joined challenge! Rules snapshot frozen.' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err?.message || 'Unable to join challenge.' });
    }
  };

  const handleLeave = async () => {
    setActionMessage(null);
    try {
      await leaveMutation.mutateAsync(id);
      setActionMessage({ type: 'info', text: 'You left this challenge.' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err?.message || 'Unable to leave challenge.' });
    }
  };

  const handleCancelEvent = async () => {
    setActionMessage(null);
    try {
      await cancelMutation.mutateAsync({ eventId: id, reason: 'Cancelled by creator' });
      setActionMessage({ type: 'warning', text: 'Event marked cancelled.' });
    } catch (err) {
      setActionMessage({ type: 'error', text: err?.message || 'Unable to cancel event.' });
    }
  };

  const leaderboardColumns = [
    { title: 'Rank', dataIndex: 'rank', key: 'rank', width: 70 },
    { title: 'Reader', dataIndex: 'username', key: 'username' },
    {
      title: 'Progress',
      key: 'progress',
      render: (_, row) => `${row.progressValue} (${row.progressPercent}%)`,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'completed' ? 'green' : 'default'}>{status}</Tag>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Button icon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => navigate('/events')}>
        Back to Events
      </Button>

      {detailQuery.isLoading ? (
        <LoadingState message="Loading reading event details..." />
      ) : detailQuery.isError ? (
        <ErrorState
          title="Reading event unavailable"
          description={detailQuery.error?.message}
          onRetry={() => detailQuery.refetch()}
        />
      ) : !event ? null : (
        <>
          {actionMessage ? (
            <Alert type={actionMessage.type} showIcon title={actionMessage.text} />
          ) : null}

          {event.status === 'cancelled' ? (
            <Alert
              type="warning"
              showIcon
              title="This reading event has been cancelled"
              description={event.cancellationReason || 'No further rewards or joins are active.'}
            />
          ) : null}

          <Card>
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div>
                  <Space wrap align="center">
                    <Typography.Title level={2} style={{ margin: 0 }}>
                      {event.title}
                    </Typography.Title>
                    <Tag color={event.status === 'cancelled' ? 'red' : 'green'}>
                      {event.status.toUpperCase()}
                    </Tag>
                    <Tag>{event.visibility}</Tag>
                  </Space>
                  {event.description ? (
                    <Typography.Paragraph style={{ marginTop: '6px', marginBottom: 0 }}>
                      {event.description}
                    </Typography.Paragraph>
                  ) : null}
                </div>

                <Space wrap>
                  {currentUserId && !isParticipantActive && event.status !== 'cancelled' && event.status !== 'completed' ? (
                    <Space wrap>
                      <Checkbox
                        checked={joinOptInLeaderboard}
                        onChange={(e) => setJoinOptInLeaderboard(e.target.checked)}
                      >
                        Appear on leaderboard
                      </Checkbox>
                      <Button
                        type="primary"
                        loading={joinMutation.isPending}
                        onClick={handleJoin}
                      >
                        Join Challenge
                      </Button>
                    </Space>
                  ) : null}

                  {isParticipantActive && participant?.status === 'joined' ? (
                    <Button
                      danger
                      loading={leaveMutation.isPending}
                      onClick={handleLeave}
                    >
                      Leave Challenge
                    </Button>
                  ) : null}

                  {isCreator && event.status !== 'cancelled' ? (
                    <Button
                      danger
                      icon={<Ban size={14} aria-hidden="true" />}
                      loading={cancelMutation.isPending}
                      onClick={handleCancelEvent}
                    >
                      Cancel Event
                    </Button>
                  ) : null}
                </Space>
              </div>

              <Descriptions bordered size="small" column={{ xs: 1, sm: 2, md: 3 }}>
                <Descriptions.Item label="Hosted By">
                  {event.creator?.username || 'Reader'}
                </Descriptions.Item>
                <Descriptions.Item label="Participants">
                  <Space size={4}>
                    <Users size={13} aria-hidden="true" />
                    {event.participantsCount}
                    {event.capacity ? ` / ${event.capacity}` : ''}
                  </Space>
                </Descriptions.Item>
                <Descriptions.Item label="Time Zone">{event.timezone}</Descriptions.Item>
                <Descriptions.Item label="Window Start">
                  {new Date(event.startsAt).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="Window End">
                  {new Date(event.endsAt).toLocaleString()}
                </Descriptions.Item>
                <Descriptions.Item label="Pre-Join Activity">
                  {event.countPreJoinActivity ? 'Included' : 'Excluded (Join time onward)'}
                </Descriptions.Item>
                <Descriptions.Item label="Target">
                  {event.metricCriteria?.targetValue} {event.metricCriteria?.criterionType}
                  {event.metricCriteria?.languageFilter
                    ? ` (${event.metricCriteria.languageFilter})`
                    : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Late Join">
                  {event.allowLateJoin ? 'Allowed' : 'Closed after start'}
                </Descriptions.Item>
                <Descriptions.Item label="Completion Reward">
                  +{event.reward?.xpAmount || 0} XP / +{event.reward?.coinAmount || 0} Leaf Coins
                </Descriptions.Item>
              </Descriptions>
            </Space>
          </Card>

          {isParticipantActive && participant ? (
            <Card
              title="Your Verified Challenge Progress"
              extra={
                <Button
                  size="small"
                  icon={<RefreshCw size={13} aria-hidden="true" />}
                  loading={progressQuery.isFetching}
                  onClick={() => progressQuery.refetch()}
                >
                  Sync Verified Progress
                </Button>
              }
            >
              <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                <div data-testid="event-progress-summary">
                  <Progress
                    percent={participant.progressPercent || 0}
                    status={participant.status === 'completed' ? 'success' : 'active'}
                  />
                  <Typography.Text strong>
                    {participant.progressValue} / {participant.ruleSnapshot?.targetValue}{' '}
                    {participant.ruleSnapshot?.criterionType}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ display: 'block', fontSize: 'var(--text-xs)' }}>
                    Snapshot frozen at {new Date(participant.joinedAt).toLocaleString()} • Qualifying
                    verified sessions: {participant.qualifyingSessionsCount}
                    {evaluation?.effectiveWindowStart
                      ? ` • Counting from ${new Date(evaluation.effectiveWindowStart).toLocaleString()}`
                      : ''}
                  </Typography.Text>
                </div>

                {participant.ruleSnapshot?.criterionType === 'bingo_lines' &&
                Array.isArray(participant.ruleSnapshot?.bingoSquares) &&
                participant.ruleSnapshot.bingoSquares.length > 0 ? (
                  <div>
                    <Typography.Text strong style={{ display: 'block', marginBottom: '8px' }}>
                      Book Bingo Card
                    </Typography.Text>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(110px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      {participant.ruleSnapshot.bingoSquares.map((sq) => {
                        const completed = (participant.bingoCompletedKeys || []).includes(sq.key);
                        return (
                          <div
                            key={sq.key}
                            style={{
                              padding: '10px',
                              borderRadius: '6px',
                              border: `1px solid ${
                                completed ? 'var(--color-moss)' : 'var(--border-subtle)'
                              }`,
                              background: completed
                                ? 'var(--color-plaster)'
                                : 'transparent',
                            }}
                          >
                            <Space size={4}>
                              {completed ? (
                                <CheckCircle2 size={14} color="var(--color-moss)" aria-hidden="true" />
                              ) : null}
                              <Typography.Text strong={completed}>{sq.label}</Typography.Text>
                            </Space>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {participant.certificate ? (
                  <Card
                    size="small"
                    data-testid="event-certificate-card"
                    style={{
                      border: '2px solid var(--color-brass)',
                      background: 'var(--color-plaster)',
                    }}
                  >
                    <Space align="start">
                      <Award size={28} color="var(--color-brass)" aria-hidden="true" />
                      <div>
                        <Typography.Title level={4} style={{ margin: 0 }}>
                          {participant.certificate.title}
                        </Typography.Title>
                        <Typography.Text style={{ display: 'block' }}>
                          Verified completion: {participant.certificate.completedValue}{' '}
                          {participant.certificate.criterionType} • Code:{' '}
                          <strong>{participant.certificate.certificateCode}</strong>
                        </Typography.Text>
                        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          Issued {new Date(participant.certificate.issuedAt).toLocaleString()}
                        </Typography.Text>
                      </div>
                    </Space>
                  </Card>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    flexWrap: 'wrap',
                    paddingTop: '8px',
                    borderTop: '1px solid var(--border-subtle)',
                  }}
                >
                  <Space size="small">
                    <Bell size={14} aria-hidden="true" />
                    <span>Event reminders:</span>
                    <Switch
                      aria-label="Enable event reminders"
                      checked={Boolean(participant.reminderSettings?.enabled)}
                      loading={updatePartMutation.isPending}
                      onChange={(checked) =>
                        updatePartMutation.mutate({
                          eventId: id,
                          reminderSettings: { enabled: checked },
                        })
                      }
                    />
                  </Space>

                  <Space size="small">
                    <span>Remind hours before end:</span>
                    <InputNumber
                      size="small"
                      min={1}
                      max={168}
                      aria-label="Reminder hours before end"
                      value={participant.reminderSettings?.notifyBeforeEndHours ?? 12}
                      onChange={(val) => {
                        if (val) {
                          updatePartMutation.mutate({
                            eventId: id,
                            reminderSettings: { notifyBeforeEndHours: Number(val) },
                          });
                        }
                      }}
                    />
                  </Space>

                  <Space size="small">
                    <span>Show me on leaderboard:</span>
                    <Switch
                      aria-label="Show me on leaderboard"
                      checked={Boolean(participant.leaderboardOptIn)}
                      loading={updatePartMutation.isPending}
                      onChange={(checked) =>
                        updatePartMutation.mutate({
                          eventId: id,
                          leaderboardOptIn: checked,
                        })
                      }
                    />
                  </Space>
                </div>
              </Space>
            </Card>
          ) : null}

          {event.leaderboardEnabled ? (
            <Card
              title={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Trophy size={16} aria-hidden="true" />
                  Opt-In Leaderboard
                </span>
              }
            >
              {leaderboardQuery.isLoading ? (
                <LoadingState message="Loading opt-in rankings..." />
              ) : leaderboardEntries.length === 0 ? (
                <EmptyState
                  showCozyCorner={false}
                  title="No opted-in readers on the leaderboard yet"
                  description="Only participants who explicitly opt in and allow public/follower visibility appear here."
                />
              ) : (
                <Table
                  size="small"
                  rowKey="userId"
                  pagination={false}
                  columns={leaderboardColumns}
                  dataSource={leaderboardEntries}
                />
              )}
            </Card>
          ) : null}
        </>
      )}
    </Space>
  );
}
