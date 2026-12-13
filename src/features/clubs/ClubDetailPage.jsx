import {
  Alert,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowLeft,
  Calendar,
  Eye,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import { getTimeZoneOptions } from '../onboarding/preferencesOptions.js';
import { useDiscoverReadersQuery } from '../social/useSocial.js';
import {
  useAddDiscussionReplyMutation,
  useCancelMeetingMutation,
  useClubDetailQuery,
  useClubDiscussionsQuery,
  useClubMeetingsQuery,
  useClubMembersQuery,
  useCreateDiscussionMutation,
  useCreateMeetingMutation,
  useInviteClubMemberMutation,
  useJoinClubMutation,
  useLeaveClubMutation,
  useModerateDiscussionMutation,
  useUpdateClubMemberMutation,
  useUpdateClubScheduleMutation,
} from './useClubs.js';

export function ClubDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [maxChapter, setMaxChapter] = useState(0);
  const [includeSpoilers, setIncludeSpoilers] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [discussionOpen, setDiscussionOpen] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteSearch, setInviteSearch] = useState('');
  const [defaultMeetingAt] = useState(() =>
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
  );

  const [discForm] = Form.useForm();
  const [meetingForm] = Form.useForm();
  const [scheduleForm] = Form.useForm();

  const detailQuery = useClubDetailQuery(id);
  const club = detailQuery.data?.data?.club;
  const membership = club?.myMembership;
  const isActiveMember = Boolean(membership && membership.status === 'active');
  const isModerator = Boolean(isActiveMember && ['owner', 'mod'].includes(membership?.role));
  const isOwner = Boolean(isActiveMember && membership?.role === 'owner');
  const canViewContent = Boolean(club);

  const membersQuery = useClubMembersQuery(id, { enabled: canViewContent });
  const discussionsQuery = useClubDiscussionsQuery(id, {
    maxChapter,
    includeSpoilers,
    enabled: canViewContent,
  });
  const meetingsQuery = useClubMeetingsQuery(id, { enabled: canViewContent });
  const readersQuery = useDiscoverReadersQuery(inviteSearch);

  const joinMutation = useJoinClubMutation();
  const leaveMutation = useLeaveClubMutation();
  const updateMemberMutation = useUpdateClubMemberMutation();
  const inviteMutation = useInviteClubMemberMutation();
  const updateScheduleMutation = useUpdateClubScheduleMutation();
  const createDiscussionMutation = useCreateDiscussionMutation();
  const addReplyMutation = useAddDiscussionReplyMutation();
  const moderateMutation = useModerateDiscussionMutation();
  const createMeetingMutation = useCreateMeetingMutation();
  const cancelMeetingMutation = useCancelMeetingMutation();

  useDocumentTitle(club?.name ? `${club.name} — Readora Clubs` : 'Book Club');

  if (detailQuery.isLoading) {
    return <LoadingState message="Loading book club..." />;
  }

  if (detailQuery.isError) {
    const code = detailQuery.error?.code;
    if (code === 'CLUB_PRIVATE') {
      return (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Button icon={<ArrowLeft size={15} aria-hidden="true" />} onClick={() => navigate('/clubs')}>
            Back to Clubs
          </Button>
          <Card>
            <Space orientation="vertical" size="middle">
              <Space>
                <Lock size={18} aria-hidden="true" />
                <Typography.Title level={3} style={{ margin: 0 }}>
                  Private Book Club
                </Typography.Title>
              </Space>
              <Typography.Text>
                Membership approval is required to inspect discussions, members, and schedules in this
                private club.
              </Typography.Text>
              {actionMsg ? <Alert type={actionMsg.type} showIcon title={actionMsg.text} /> : null}
              <Button
                type="primary"
                loading={joinMutation.isPending}
                onClick={async () => {
                  setActionMsg(null);
                  try {
                    const res = await joinMutation.mutateAsync(id);
                    setActionMsg({
                      type: 'success',
                      text: res.data?.pendingApproval
                        ? 'Join request submitted for owner/moderator approval.'
                        : 'Joined book club.',
                    });
                  } catch (err) {
                    setActionMsg({ type: 'error', text: err?.message || 'Request failed.' });
                  }
                }}
              >
                Request to Join Private Club
              </Button>
            </Space>
          </Card>
        </Space>
      );
    }
    return (
      <ErrorState
        title="Unable to load book club"
        description={detailQuery.error?.message}
        onRetry={() => detailQuery.refetch()}
      />
    );
  }

  const members = membersQuery.data?.data?.members || [];
  const pendingMembers = members.filter((m) => m.status === 'pending');
  const activeMembers = members.filter((m) => m.status === 'active');
  const discussions = discussionsQuery.data?.data?.discussions || [];
  const meetings = meetingsQuery.data?.data?.meetings || [];
  const readerHits = readersQuery.data?.data?.readers || [];

  const handleJoin = async () => {
    setActionMsg(null);
    try {
      const res = await joinMutation.mutateAsync(id);
      setActionMsg({
        type: 'success',
        text: res.data?.pendingApproval ? 'Join request submitted!' : 'Joined book club!',
      });
    } catch (err) {
      setActionMsg({ type: 'error', text: err?.message || 'Unable to join club.' });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', minWidth: 0 }}>
      <div>
        <Button icon={<ArrowLeft size={15} aria-hidden="true" />} onClick={() => navigate('/clubs')}>
          Back to Clubs &amp; Rooms
        </Button>
      </div>

      {actionMsg ? <Alert type={actionMsg.type} showIcon title={actionMsg.text} /> : null}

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
              <Space wrap size="small">
                <Typography.Title level={2} style={{ margin: 0 }}>
                  {club.name}
                </Typography.Title>
                <Tag color={club.visibility === 'private' ? 'purple' : 'green'}>
                  {club.visibility.toUpperCase()}
                </Tag>
                {membership ? (
                  <Tag color="blue">
                    {membership.status === 'pending'
                      ? 'PENDING APPROVAL'
                      : `ROLE: ${membership.role.toUpperCase()}`}
                  </Tag>
                ) : null}
              </Space>
              {club.description ? (
                <Typography.Paragraph style={{ marginTop: '8px', marginBottom: 0 }}>
                  {club.description}
                </Typography.Paragraph>
              ) : null}
            </div>

            <Space wrap>
              {!membership || membership.status === 'left' || membership.status === 'rejected' ? (
                <Button type="primary" loading={joinMutation.isPending} onClick={handleJoin}>
                  {club.visibility === 'private' ? 'Request to Join' : 'Join Club'}
                </Button>
              ) : null}
              {isActiveMember && !isOwner ? (
                <Button
                  loading={leaveMutation.isPending}
                  onClick={async () => {
                    await leaveMutation.mutateAsync(id);
                    setActionMsg({ type: 'info', text: 'You left this book club.' });
                  }}
                >
                  Leave Club
                </Button>
              ) : null}
              {isModerator ? (
                <>
                  <Button
                    icon={<UserPlus size={14} aria-hidden="true" />}
                    onClick={() => setInviteOpen(true)}
                  >
                    Invite Member
                  </Button>
                  <Button
                    icon={<Calendar size={14} aria-hidden="true" />}
                    onClick={() => setMeetingOpen(true)}
                  >
                    Schedule Meeting
                  </Button>
                </>
              ) : null}
            </Space>
          </div>

          <Descriptions bordered size="small" column={{ xs: 1, sm: 3 }}>
            <Descriptions.Item label="Owner">{club.owner?.username || 'Reader'}</Descriptions.Item>
            <Descriptions.Item label="Active Members">{club.membersCount}</Descriptions.Item>
            <Descriptions.Item label="Featured Book">
              {club.featuredBook?.title || 'Club Choice'}
            </Descriptions.Item>
          </Descriptions>
        </Space>
      </Card>

      {/* Reading Schedule */}
      <Card
        title="Reading Schedule"
        extra={
          isModerator ? (
            <Button
              size="small"
              onClick={() => {
                scheduleForm.setFieldsValue({
                  checkpoints:
                    club.readingSchedule?.length > 0
                      ? club.readingSchedule
                      : [{ label: 'Week 1', startChapter: 1, endChapter: 5 }],
                });
                setScheduleOpen(true);
              }}
            >
              Edit Schedule
            </Button>
          ) : null
        }
      >
        {club.readingSchedule?.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {club.readingSchedule.map((cp) => (
              <div
                key={cp.id || cp.label}
                style={{
                  padding: '8px 12px',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <Typography.Text strong>{cp.label}</Typography.Text>
                <Typography.Text type="secondary">
                  Chapters {cp.startChapter}–{cp.endChapter}
                  {cp.targetDate ? ` • By ${new Date(cp.targetDate).toLocaleDateString()}` : ''}
                </Typography.Text>
              </div>
            ))}
          </div>
        ) : (
          <Typography.Text type="secondary">No schedule milestones posted yet.</Typography.Text>
        )}
      </Card>

      {/* Chapter Discussions with Spoiler Boundaries */}
      <Card
        title={
          <Space>
            <MessageSquare size={16} aria-hidden="true" />
            <span>Chapter Discussions &amp; Spoiler Guard</span>
          </Space>
        }
        extra={
          isActiveMember ? (
            <Button
              type="primary"
              size="small"
              icon={<Plus size={14} aria-hidden="true" />}
              onClick={() => setDiscussionOpen(true)}
            >
              New Discussion
            </Button>
          ) : null
        }
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <Space>
              <Shield size={15} aria-hidden="true" />
              <label htmlFor="club-spoiler-chapter" style={{ fontWeight: 600 }}>
                Spoiler boundary (my chapter):
              </label>
              <InputNumber
                id="club-spoiler-chapter"
                aria-label="Spoiler boundary chapter"
                min={0}
                max={10000}
                value={maxChapter}
                onChange={(val) => setMaxChapter(Number(val ?? 0))}
              />
            </Space>
            <Space>
              <Switch
                aria-label="Reveal locked spoilers"
                checked={includeSpoilers}
                onChange={setIncludeSpoilers}
              />
              <Typography.Text>Reveal all chapters</Typography.Text>
            </Space>
          </div>

          {discussions.length === 0 ? (
            <EmptyState
              showCozyCorner={false}
              title="No discussions yet"
              description="Start a general or chapter-scoped discussion thread."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {discussions.map((d) => (
                <Card
                  key={d.id}
                  size="small"
                  data-testid={`discussion-card-${d.id}`}
                  title={
                    <Space wrap>
                      {d.isPinned ? <Pin size={13} aria-hidden="true" /> : null}
                      <Typography.Text strong>{d.title}</Typography.Text>
                      <Tag color={d.chapterNumber > 0 ? 'orange' : 'blue'}>
                        {d.chapterNumber > 0 ? `Chapter ${d.chapterNumber}` : 'Spoiler-Free'}
                      </Tag>
                      {d.moderationStatus === 'hidden' ? <Tag color="red">HIDDEN</Tag> : null}
                    </Space>
                  }
                  extra={
                    isModerator ? (
                      <Space size="small">
                        <Button
                          size="small"
                          onClick={() =>
                            moderateMutation.mutate({
                              clubId: id,
                              discussionId: d.id,
                              action: d.isPinned ? 'unpin' : 'pin',
                            })
                          }
                        >
                          {d.isPinned ? 'Unpin' : 'Pin'}
                        </Button>
                        <Button
                          size="small"
                          onClick={() =>
                            moderateMutation.mutate({
                              clubId: id,
                              discussionId: d.id,
                              action: d.moderationStatus === 'hidden' ? 'restore' : 'hide',
                            })
                          }
                        >
                          {d.moderationStatus === 'hidden' ? 'Restore' : 'Hide'}
                        </Button>
                      </Space>
                    ) : null
                  }
                >
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      Posted by {d.author?.username || 'Member'}
                    </Typography.Text>

                    {d.spoilerLocked ? (
                      <Alert
                        type="warning"
                        showIcon
                        title={`Spoiler boundary active: Chapter ${d.chapterNumber} content hidden`}
                        action={
                          <Button
                            size="small"
                            icon={<Eye size={13} aria-hidden="true" />}
                            onClick={() => setMaxChapter(d.chapterNumber)}
                          >
                            Unlock up to Ch. {d.chapterNumber}
                          </Button>
                        }
                      />
                    ) : (
                      <Typography.Paragraph style={{ marginBottom: 0 }}>{d.body}</Typography.Paragraph>
                    )}

                    {d.replies?.length > 0 ? (
                      <div
                        style={{
                          paddingLeft: '12px',
                          borderLeft: '2px solid var(--border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        {d.replies.map((r) => (
                          <div key={r.id}>
                            <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
                              {r.author?.username || 'Member'}
                              {r.chapterNumber > 0 ? ` (Ch. ${r.chapterNumber})` : ''}:{' '}
                            </Typography.Text>
                            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                              {r.spoilerLocked ? '[Locked behind chapter spoiler boundary]' : r.body}
                            </Typography.Text>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {isActiveMember ? (
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <Input
                          aria-label={`Reply to ${d.title}`}
                          placeholder="Write a reply..."
                          value={replyDrafts[d.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [d.id]: e.target.value }))
                          }
                          style={{ flex: '1 1 220px' }}
                        />
                        <Button
                          size="small"
                          loading={addReplyMutation.isPending}
                          onClick={async () => {
                            const text = (replyDrafts[d.id] || '').trim();
                            if (!text) return;
                            await addReplyMutation.mutateAsync({
                              clubId: id,
                              discussionId: d.id,
                              body: text,
                              chapterNumber: d.chapterNumber,
                            });
                            setReplyDrafts((prev) => ({ ...prev, [d.id]: '' }));
                          }}
                        >
                          Reply
                        </Button>
                      </div>
                    ) : null}
                  </Space>
                </Card>
              ))}
            </div>
          )}
        </Space>
      </Card>

      {/* Meetings & Members */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
          gap: '16px',
        }}
      >
        <Card title="Club Meetings (No Location Sharing)">
          {meetings.length === 0 ? (
            <Typography.Text type="secondary">No upcoming meetings scheduled.</Typography.Text>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {meetings.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '10px',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '6px',
                  }}
                >
                  <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Typography.Text strong>{m.title}</Typography.Text>
                    <Tag color={m.status === 'cancelled' ? 'red' : 'blue'}>{m.status}</Tag>
                  </Space>
                  <Typography.Text type="secondary" style={{ display: 'block', fontSize: 'var(--text-xs)' }}>
                    {new Date(m.scheduledAt).toLocaleString()} ({m.timezone}) • {m.durationMinutes} min •{' '}
                    {m.meetingFormat === 'in_app_room' ? 'In-App Reading Room' : 'Online Meeting Link'}
                  </Typography.Text>
                  {m.agenda ? (
                    <Typography.Paragraph style={{ marginTop: '4px', marginBottom: 0 }}>
                      {m.agenda}
                    </Typography.Paragraph>
                  ) : null}
                  {isModerator && m.status === 'scheduled' ? (
                    <Button
                      size="small"
                      danger
                      style={{ marginTop: '6px' }}
                      onClick={() => cancelMeetingMutation.mutate({ clubId: id, meetingId: m.id })}
                    >
                      Cancel Meeting
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card
          title={
            <Space>
              <Users size={16} aria-hidden="true" />
              <span>Members &amp; Roles</span>
            </Space>
          }
        >
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            {isModerator && pendingMembers.length > 0 ? (
              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                  Pending Join Requests ({pendingMembers.length})
                </Typography.Text>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {pendingMembers.map((pm) => (
                    <div
                      key={pm.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        padding: '8px',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: '6px',
                      }}
                    >
                      <span>{pm.user?.username || pm.userId}</span>
                      <Space size="small">
                        <Button
                          size="small"
                          type="primary"
                          onClick={() =>
                            updateMemberMutation.mutate({
                              clubId: id,
                              userId: pm.userId,
                              action: 'approve',
                            })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          size="small"
                          danger
                          onClick={() =>
                            updateMemberMutation.mutate({
                              clubId: id,
                              userId: pm.userId,
                              action: 'reject',
                            })
                          }
                        >
                          Reject
                        </Button>
                      </Space>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeMembers.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <Space size="small">
                    <Typography.Text strong>{m.user?.username || m.userId}</Typography.Text>
                    <Tag>{m.role}</Tag>
                  </Space>
                  <Space size="small">
                    {isOwner && m.role !== 'owner' ? (
                      <Button
                        size="small"
                        onClick={() =>
                          updateMemberMutation.mutate({
                            clubId: id,
                            userId: m.userId,
                            action: 'set_role',
                            role: m.role === 'mod' ? 'member' : 'mod',
                          })
                        }
                      >
                        {m.role === 'mod' ? 'Set Member' : 'Make Mod'}
                      </Button>
                    ) : null}
                    {isModerator &&
                    m.userId !== currentUserId &&
                    m.role !== 'owner' &&
                    !(membership?.role === 'mod' && m.role === 'mod') ? (
                      <Button
                        size="small"
                        danger
                        onClick={() =>
                          updateMemberMutation.mutate({
                            clubId: id,
                            userId: m.userId,
                            action: 'remove',
                          })
                        }
                      >
                        Remove
                      </Button>
                    ) : null}
                  </Space>
                </div>
              ))}
            </div>
          </Space>
        </Card>
      </div>

      {/* Create Discussion Modal */}
      <Modal
        open={discussionOpen}
        title="Start Chapter Discussion"
        onCancel={() => setDiscussionOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={discForm}
          layout="vertical"
          initialValues={{ chapterNumber: 0 }}
          onFinish={async (vals) => {
            await createDiscussionMutation.mutateAsync({
              clubId: id,
              title: vals.title,
              body: vals.body,
              chapterNumber: Number(vals.chapterNumber ?? 0),
            });
            discForm.resetFields();
            setDiscussionOpen(false);
          }}
        >
          <Form.Item label="Title" name="title" rules={[{ required: true }]}>
            <Input placeholder="e.g., Chapter 4 turning point" maxLength={160} />
          </Form.Item>
          <Form.Item label="Spoiler Chapter (0 = spoiler-free)" name="chapterNumber">
            <InputNumber min={0} max={10000} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="Discussion Body" name="body" rules={[{ required: true }]}>
            <Input.TextArea rows={3} maxLength={4000} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setDiscussionOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createDiscussionMutation.isPending}>
              Post Discussion
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Schedule Meeting Modal */}
      <Modal
        open={meetingOpen}
        title="Schedule Club Meeting"
        onCancel={() => setMeetingOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={meetingForm}
          layout="vertical"
          initialValues={{
            timezone: 'UTC',
            durationMinutes: 60,
            meetingFormat: 'in_app_room',
            scheduledAtLocal: defaultMeetingAt,
          }}
          onFinish={async (vals) => {
            await createMeetingMutation.mutateAsync({
              clubId: id,
              title: vals.title,
              agenda: vals.agenda || null,
              scheduledAt: new Date(vals.scheduledAtLocal).toISOString(),
              durationMinutes: Number(vals.durationMinutes ?? 60),
              timezone: vals.timezone || 'UTC',
              meetingFormat: vals.meetingFormat,
              meetingUrl: vals.meetingFormat === 'online_link' ? vals.meetingUrl || null : null,
            });
            meetingForm.resetFields();
            setMeetingOpen(false);
          }}
        >
          <Form.Item label="Meeting Title" name="title" rules={[{ required: true }]}>
            <Input maxLength={140} />
          </Form.Item>
          <Form.Item label="Date & Time" name="scheduledAtLocal" rules={[{ required: true }]}>
            <Input type="datetime-local" />
          </Form.Item>
          <Form.Item label="Time zone" name="timezone">
            <Select showSearch options={getTimeZoneOptions('UTC')} />
          </Form.Item>
          <Form.Item label="Format" name="meetingFormat">
            <Select
              options={[
                { value: 'in_app_room', label: 'In-App Reading Room' },
                { value: 'online_link', label: 'Online Meeting Link (HTTPS)' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Agenda (Optional)" name="agenda">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setMeetingOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createMeetingMutation.isPending}>
              Schedule Meeting
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Reading Schedule Modal */}
      <Modal
        open={scheduleOpen}
        title="Edit Club Reading Schedule"
        onCancel={() => setScheduleOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={scheduleForm}
          layout="vertical"
          onFinish={async (vals) => {
            await updateScheduleMutation.mutateAsync({
              clubId: id,
              readingSchedule: vals.checkpoints || [],
            });
            setScheduleOpen(false);
          }}
        >
          <Form.List name="checkpoints">
            {(fields, { add, remove }) => (
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                {fields.map(({ key, name, ...rest }) => (
                  <div
                    key={key}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '2fr 1fr 1fr auto',
                      gap: '8px',
                      alignItems: 'center',
                    }}
                  >
                    <Form.Item {...rest} name={[name, 'label']} rules={[{ required: true }]} style={{ marginBottom: 0 }}>
                      <Input placeholder="Milestone label" />
                    </Form.Item>
                    <Form.Item {...rest} name={[name, 'startChapter']} style={{ marginBottom: 0 }}>
                      <InputNumber min={0} placeholder="Start" style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item {...rest} name={[name, 'endChapter']} style={{ marginBottom: 0 }}>
                      <InputNumber min={0} placeholder="End" style={{ width: '100%' }} />
                    </Form.Item>
                    <Button size="small" danger onClick={() => remove(name)}>
                      Remove
                    </Button>
                  </div>
                ))}
                <Button size="small" onClick={() => add({ label: 'Next Section', startChapter: 1, endChapter: 10 })}>
                  Add Milestone
                </Button>
              </Space>
            )}
          </Form.List>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
            <Button onClick={() => setScheduleOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={updateScheduleMutation.isPending}>
              Save Schedule
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Invite Reader Modal */}
      <Modal
        open={inviteOpen}
        title="Invite Reader to Club"
        onCancel={() => setInviteOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Input
            placeholder="Search readers by username..."
            value={inviteSearch}
            onChange={(e) => setInviteSearch(e.target.value)}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {readerHits.map((r) => (
              <div
                key={r.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>{r.username}</span>
                <Button
                  size="small"
                  type="primary"
                  loading={inviteMutation.isPending}
                  onClick={async () => {
                    await inviteMutation.mutateAsync({ clubId: id, inviteeId: r.id });
                    setActionMsg({ type: 'success', text: `Invited ${r.username} to the club.` });
                    setInviteOpen(false);
                  }}
                >
                  Send Invite
                </Button>
              </div>
            ))}
          </div>
        </Space>
      </Modal>
    </div>
  );
}
