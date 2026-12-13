import {
  Alert,
  Badge,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Progress,
  Segmented,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  BookOpen,
  Headphones,
  Lock,
  Mail,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import { useBookSearchQuery } from '../discover/useCatalogue.js';
import { useBlockUserMutation } from '../reviews/useReviews.js';
import { useDiscoverReadersQuery } from '../social/useSocial.js';
import {
  useAddBuddyNoteMutation,
  useBuddyReadsQuery,
  useCloseRoomMutation,
  useClubsQuery,
  useConversationQuery,
  useCreateBuddyReadMutation,
  useCreateClubMutation,
  useCreateRoomMutation,
  useJoinClubMutation,
  useMessageThreadsQuery,
  useMyClubInvitationsQuery,
  useReadingRoomSocket,
  useReportMessageMutation,
  useRespondInvitationMutation,
  useRoomsQuery,
  useSendMessageMutation,
  useUpdateBuddyPreferencesMutation,
} from './useClubs.js';

export function ClubsPage() {
  useDocumentTitle('Clubs, Buddy Reads & Silent Rooms — Readora');
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [activeTab, setActiveTab] = useState('clubs');
  const [clubScope, setClubScope] = useState('all');
  const [createClubOpen, setCreateClubOpen] = useState(false);
  const [createBuddyOpen, setCreateBuddyOpen] = useState(false);
  const [createRoomOpen, setCreateRoomOpen] = useState(false);
  const [bookSearch, setBookSearch] = useState('a');
  const [activeRoomId, setActiveRoomId] = useState(null);
  const [roomPresenceStatus, setRoomPresenceStatus] = useState('reading');
  const [selectedPeerId, setSelectedPeerId] = useState(null);
  const [peerSearch, setPeerSearch] = useState('');
  const [messageText, setMessageText] = useState('');
  const [dmFeedback, setDmFeedback] = useState(null);
  const [buddyNoteDrafts, setBuddyNoteDrafts] = useState({});

  const [clubForm] = Form.useForm();
  const [buddyForm] = Form.useForm();
  const [roomForm] = Form.useForm();

  const clubsQuery = useClubsQuery({ scope: clubScope });
  const invitationsQuery = useMyClubInvitationsQuery();
  const buddyReadsQuery = useBuddyReadsQuery();
  const roomsQuery = useRoomsQuery();
  const threadsQuery = useMessageThreadsQuery();
  const conversationQuery = useConversationQuery(selectedPeerId);
  const booksSearchQuery = useBookSearchQuery({ q: bookSearch || 'a', limit: 20 });
  const readersQuery = useDiscoverReadersQuery(peerSearch);

  const createClubMutation = useCreateClubMutation();
  const joinClubMutation = useJoinClubMutation();
  const respondInviteMutation = useRespondInvitationMutation();
  const createBuddyMutation = useCreateBuddyReadMutation();
  const updateBuddyPrefsMutation = useUpdateBuddyPreferencesMutation();
  const addBuddyNoteMutation = useAddBuddyNoteMutation();
  const createRoomMutation = useCreateRoomMutation();
  const closeRoomMutation = useCloseRoomMutation();
  const sendMessageMutation = useSendMessageMutation();
  const reportMessageMutation = useReportMessageMutation();
  const blockUserMutation = useBlockUserMutation();

  const roomSocket = useReadingRoomSocket(activeRoomId);

  const clubs = clubsQuery.data?.data?.clubs || [];
  const invitations = invitationsQuery.data?.data?.invitations || [];
  const buddyReads = buddyReadsQuery.data?.data?.buddyReads || [];
  const rooms = roomsQuery.data?.data?.rooms || [];
  const threads = threadsQuery.data?.data?.threads || [];
  const readers = readersQuery.data?.data?.readers || [];
  const catalogBooks = booksSearchQuery.data?.data?.books || [];

  const clubsTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      {invitations.length > 0 ? (
        <Card size="small" title={`Pending Club Invitations (${invitations.length})`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {invitations.map((inv) => (
              <div
                key={inv.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <span>
                  Invited to <strong>{inv.club?.name || 'Book Club'}</strong> by{' '}
                  {inv.inviter?.username || 'Moderator'}
                </span>
                <Space size="small">
                  <Button
                    size="small"
                    type="primary"
                    onClick={() =>
                      respondInviteMutation.mutate({ inviteId: inv.id, decision: 'accept' })
                    }
                  >
                    Accept Invite
                  </Button>
                  <Button
                    size="small"
                    onClick={() =>
                      respondInviteMutation.mutate({ inviteId: inv.id, decision: 'decline' })
                    }
                  >
                    Decline
                  </Button>
                </Space>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
          <Segmented
            aria-label="Clubs scope filter"
            value={clubScope}
            onChange={setClubScope}
            options={[
              { value: 'all', label: 'All Visible' },
              { value: 'mine', label: 'My Clubs' },
              { value: 'public', label: 'Public Clubs' },
            ]}
          />
        </div>
        <Button
          type="primary"
          icon={<Plus size={15} aria-hidden="true" />}
          onClick={() => setCreateClubOpen(true)}
        >
          Create Book Club
        </Button>
      </div>

      {clubsQuery.isLoading ? (
        <LoadingState message="Loading book clubs..." />
      ) : clubsQuery.isError ? (
        <ErrorState
          title="Unable to load clubs"
          description={clubsQuery.error?.message}
          onRetry={() => clubsQuery.refetch()}
        />
      ) : clubs.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No book clubs yet"
          description="Create a public or private club to start scheduled reading discussions."
          actionLabel="Create Book Club"
          onAction={() => setCreateClubOpen(true)}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
            gap: '16px',
          }}
        >
          {clubs.map((club) => {
            const m = club.myMembership;
            return (
              <Card
                key={club.id}
                size="small"
                title={
                  <Link to={`/clubs/${club.id}`}>
                    <Typography.Text strong>{club.name}</Typography.Text>
                  </Link>
                }
                extra={
                  <Tag color={club.visibility === 'private' ? 'purple' : 'green'}>
                    {club.visibility}
                  </Tag>
                }
              >
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  {club.description ? (
                    <Typography.Paragraph style={{ marginBottom: 0 }}>
                      {club.description}
                    </Typography.Paragraph>
                  ) : null}
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    {club.membersCount} members • Host: {club.owner?.username || 'Reader'}
                  </Typography.Text>
                  <Space wrap size="small">
                    {!m || m.status === 'left' || m.status === 'rejected' ? (
                      <Button
                        size="small"
                        type="primary"
                        loading={joinClubMutation.isPending}
                        onClick={() => joinClubMutation.mutate(club.id)}
                      >
                        {club.visibility === 'private' ? 'Request Join' : 'Join Club'}
                      </Button>
                    ) : m.status === 'pending' ? (
                      <Tag color="gold">Pending Approval</Tag>
                    ) : (
                      <Tag color="blue">{m.role}</Tag>
                    )}
                    <Button size="small" onClick={() => navigate(`/clubs/${club.id}`)}>
                      Open Club
                    </Button>
                  </Space>
                </Space>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  const buddyReadsTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <Typography.Text type="secondary">
          Buddy reads only share reading progress when a participant explicitly opts in.
        </Typography.Text>
        <Button
          type="primary"
          icon={<Plus size={15} aria-hidden="true" />}
          onClick={() => setCreateBuddyOpen(true)}
        >
          Start Buddy Read
        </Button>
      </div>

      {buddyReadsQuery.isLoading ? (
        <LoadingState message="Loading buddy reads..." />
      ) : buddyReads.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No buddy reads yet"
          description="Pick a book and read together with opt-in progress sharing and chapter notes."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
            gap: '16px',
          }}
        >
          {buddyReads.map((br) => {
            const me = (br.participants || []).find((p) => p.userId === currentUserId);
            return (
              <Card
                key={br.id}
                size="small"
                title={br.title}
                extra={<Tag color="green">{br.status}</Tag>}
              >
                <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                  <Typography.Text type="secondary">
                    Book: <strong>{br.book?.title || 'Book'}</strong>
                  </Typography.Text>

                  {me ? (
                    <Space wrap>
                      <Switch
                        aria-label={`Share progress in ${br.title}`}
                        checked={Boolean(me.shareProgress)}
                        onChange={(checked) =>
                          updateBuddyPrefsMutation.mutate({
                            buddyReadId: br.id,
                            shareProgress: checked,
                          })
                        }
                      />
                      <Typography.Text>
                        Share my reading progress ({me.shareProgress ? 'Opted In' : 'Private'})
                      </Typography.Text>
                    </Space>
                  ) : null}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {(br.participants || []).map((p) => (
                      <div key={p.userId} data-testid={`buddy-participant-${p.userId}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                          <Typography.Text strong>{p.username || p.userId}</Typography.Text>
                          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                            {p.shareProgress
                              ? `${p.sharedProgressPercent ?? 0}%`
                              : 'Progress private (opt-in disabled)'}
                          </Typography.Text>
                        </div>
                        {p.shareProgress ? (
                          <Progress percent={p.sharedProgressPercent ?? 0} size="small" />
                        ) : null}
                      </div>
                    ))}
                  </div>

                  {br.notes?.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {br.notes.map((n) => (
                        <Typography.Text key={n.id} style={{ fontSize: 'var(--text-xs)' }}>
                          <strong>{n.authorUsername || 'Reader'}</strong> (Ch. {n.chapterNumber}):{' '}
                          {n.spoilerLocked ? '[Locked spoiler note]' : n.body}
                        </Typography.Text>
                      ))}
                    </div>
                  ) : null}

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Input
                      aria-label={`Add note in ${br.title}`}
                      placeholder="Add chapter note..."
                      value={buddyNoteDrafts[br.id] || ''}
                      onChange={(e) =>
                        setBuddyNoteDrafts((prev) => ({ ...prev, [br.id]: e.target.value }))
                      }
                      style={{ flex: '1 1 180px' }}
                    />
                    <Button
                      size="small"
                      onClick={async () => {
                        const text = (buddyNoteDrafts[br.id] || '').trim();
                        if (!text) return;
                        await addBuddyNoteMutation.mutateAsync({
                          buddyReadId: br.id,
                          body: text,
                          chapterNumber: 0,
                        });
                        setBuddyNoteDrafts((prev) => ({ ...prev, [br.id]: '' }));
                      }}
                    >
                      Add Note
                    </Button>
                  </div>
                </Space>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  const roomsTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <Typography.Text type="secondary">
          Join silent co-reading rooms via authenticated Socket.IO. Your personal timer on{' '}
          <Link to="/read">Read</Link> remains authoritative.
        </Typography.Text>
        <Button
          type="primary"
          icon={<Headphones size={15} aria-hidden="true" />}
          onClick={() => setCreateRoomOpen(true)}
        >
          Open Silent Room
        </Button>
      </div>

      {activeRoomId ? (
        <Card
          data-testid="active-reading-room-panel"
          style={{ border: '2px solid var(--color-moss)' }}
          title={
            <Space wrap>
              <Sparkles size={16} aria-hidden="true" />
              <span>Live Silent Reading Room</span>
              <Badge
                status={roomSocket.connectionState === 'connected' ? 'success' : 'processing'}
                text={roomSocket.connectionState}
              />
            </Space>
          }
          extra={
            <Button size="small" onClick={() => setActiveRoomId(null)}>
              Leave Room
            </Button>
          }
        >
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            {roomSocket.roomError ? (
              <Alert type="error" showIcon title={roomSocket.roomError} />
            ) : null}
            <Typography.Text type="secondary">
              Silent presence only — start or finish your canonical reading session from the{' '}
              <Link to="/read">Personal Timer</Link>.
            </Typography.Text>
            <Space wrap>
              <Button
                type={roomPresenceStatus === 'reading' ? 'primary' : 'default'}
                size="small"
                onClick={() => {
                  setRoomPresenceStatus('reading');
                  roomSocket.updatePresence('reading');
                }}
              >
                Status: Silently Reading
              </Button>
              <Button
                type={roomPresenceStatus === 'break' ? 'primary' : 'default'}
                size="small"
                onClick={() => {
                  setRoomPresenceStatus('break');
                  roomSocket.updatePresence('break');
                }}
              >
                Status: Tea Break
              </Button>
            </Space>
            <div>
              <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                Active Readers ({roomSocket.roomState?.participants?.length || 0})
              </Typography.Text>
              <Space wrap>
                {(roomSocket.roomState?.participants || []).map((p) => (
                  <Tag key={p.userId} color={p.status === 'reading' ? 'green' : 'gold'}>
                    {p.username} ({p.status})
                  </Tag>
                ))}
              </Space>
            </div>
          </Space>
        </Card>
      ) : null}

      {roomsQuery.isLoading ? (
        <LoadingState message="Loading silent reading rooms..." />
      ) : rooms.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No open reading rooms"
          description="Open a quiet reading room to focus alongside club members or friends."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '16px',
          }}
        >
          {rooms.map((room) => (
            <Card
              key={room.id}
              size="small"
              title={room.name}
              extra={<Tag>{room.scope}</Tag>}
            >
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                {room.description ? (
                  <Typography.Paragraph style={{ marginBottom: 0 }}>
                    {room.description}
                  </Typography.Paragraph>
                ) : null}
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  Host: {room.host?.username || 'Reader'} • {room.activeParticipantsCount} active •{' '}
                  {room.ambientPreset}
                </Typography.Text>
                <Space size="small">
                  <Button
                    type="primary"
                    size="small"
                    disabled={activeRoomId === room.id}
                    onClick={() => setActiveRoomId(room.id)}
                  >
                    {activeRoomId === room.id ? 'Inside Room' : 'Enter Silent Room'}
                  </Button>
                  {room.hostId === currentUserId ? (
                    <Button
                      size="small"
                      danger
                      onClick={() => closeRoomMutation.mutate(room.id)}
                    >
                      Close Room
                    </Button>
                  ) : null}
                </Space>
              </Space>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const messagesTabContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      <Alert
        type="info"
        showIcon
        icon={<Lock size={15} aria-hidden="true" />}
        title="Optional Private Messaging (No Location Sharing)"
        description="Messages respect mutual user blocks immediately, support abuse reporting, and enforce strict rate limits."
      />
      {dmFeedback ? <Alert type={dmFeedback.type} showIcon title={dmFeedback.text} /> : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '16px',
        }}
      >
        <Card size="small" title="Readers & Threads">
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            <Input
              aria-label="Search reader to message"
              placeholder="Search readers by username..."
              value={peerSearch}
              onChange={(e) => setPeerSearch(e.target.value)}
            />
            {threads.map((t) => (
              <Button
                key={t.peerId}
                type={selectedPeerId === t.peerId ? 'primary' : 'default'}
                block
                onClick={() => setSelectedPeerId(t.peerId)}
              >
                {t.peerUsername}: {t.lastMessage?.body?.slice(0, 24)}
              </Button>
            ))}
            {readers
              .filter((r) => !threads.some((t) => t.peerId === r.id))
              .map((r) => (
                <Button
                  key={r.id}
                  type={selectedPeerId === r.id ? 'primary' : 'dashed'}
                  block
                  onClick={() => setSelectedPeerId(r.id)}
                >
                  Message {r.username}
                </Button>
              ))}
          </Space>
        </Card>

        <Card
          size="small"
          title={
            conversationQuery.data?.data?.peer
              ? `Conversation with ${conversationQuery.data.data.peer.username}`
              : 'Select a reader to message'
          }
          extra={
            selectedPeerId ? (
              <Button
                size="small"
                danger
                onClick={async () => {
                  await blockUserMutation.mutateAsync(selectedPeerId);
                  setSelectedPeerId(null);
                  setDmFeedback({ type: 'info', text: 'User blocked. Messages hidden cleanly.' });
                }}
              >
                Block Reader
              </Button>
            ) : null
          }
        >
          {!selectedPeerId ? (
            <Typography.Text type="secondary">
              Choose an existing thread or search a reader to begin messaging.
            </Typography.Text>
          ) : conversationQuery.isError ? (
            <Alert type="warning" showIcon title={conversationQuery.error?.message || 'Blocked'} />
          ) : (
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '280px',
                  overflowY: 'auto',
                }}
              >
                {(conversationQuery.data?.data?.messages || []).map((msg) => (
                  <div
                    key={msg.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <div>
                      <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
                        {msg.senderUsername || (msg.senderId === currentUserId ? 'You' : 'Peer')}:{' '}
                      </Typography.Text>
                      <Typography.Text>{msg.body}</Typography.Text>
                    </div>
                    {msg.senderId !== currentUserId ? (
                      <Button
                        size="small"
                        icon={<ShieldAlert size={13} aria-hidden="true" />}
                        onClick={async () => {
                          try {
                            await reportMessageMutation.mutateAsync({
                              messageId: msg.id,
                              reason: 'harassment',
                            });
                            setDmFeedback({ type: 'info', text: 'Message reported.' });
                          } catch (err) {
                            setDmFeedback({ type: 'error', text: err?.message || 'Report failed.' });
                          }
                        }}
                      >
                        Report
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Input
                  aria-label="Private message input"
                  placeholder="Write a respectful message..."
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  style={{ flex: '1 1 200px' }}
                />
                <Button
                  type="primary"
                  icon={<Send size={14} aria-hidden="true" />}
                  loading={sendMessageMutation.isPending}
                  onClick={async () => {
                    if (!messageText.trim()) return;
                    setDmFeedback(null);
                    try {
                      await sendMessageMutation.mutateAsync({
                        recipientId: selectedPeerId,
                        body: messageText.trim(),
                      });
                      setMessageText('');
                    } catch (err) {
                      setDmFeedback({ type: 'error', text: err?.message || 'Send failed.' });
                    }
                  }}
                >
                  Send
                </Button>
              </div>
            </Space>
          )}
        </Card>
      </div>
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', width: '100%', minWidth: 0 }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: '4px' }}>
          Book Clubs, Buddy Reads &amp; Silent Rooms
        </Typography.Title>
        <Typography.Text type="secondary">
          Join public or approval-gated clubs, keep spoilers bounded by chapter, share buddy read
          progress only by opt-in, and focus in authenticated silent rooms.
        </Typography.Text>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'clubs',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Users size={14} aria-hidden="true" />
                Book Clubs
              </span>
            ),
            children: clubsTabContent,
          },
          {
            key: 'buddy',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <BookOpen size={14} aria-hidden="true" />
                Buddy Reads
              </span>
            ),
            children: buddyReadsTabContent,
          },
          {
            key: 'rooms',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Headphones size={14} aria-hidden="true" />
                Silent Rooms
              </span>
            ),
            children: roomsTabContent,
          },
          {
            key: 'messages',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={14} aria-hidden="true" />
                Private Messages
              </span>
            ),
            children: messagesTabContent,
          },
        ]}
      />

      {/* Create Club Modal */}
      <Modal
        open={createClubOpen}
        title="Create Book Club"
        onCancel={() => setCreateClubOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={clubForm}
          layout="vertical"
          initialValues={{ visibility: 'public' }}
          onFinish={async (vals) => {
            const res = await createClubMutation.mutateAsync({
              name: vals.name,
              description: vals.description || null,
              visibility: vals.visibility,
            });
            clubForm.resetFields();
            setCreateClubOpen(false);
            if (res.data?.club?.id) navigate(`/clubs/${res.data.club.id}`);
          }}
        >
          <Form.Item label="Club Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="e.g., Sunday Quiet Readers" maxLength={120} />
          </Form.Item>
          <Form.Item label="Visibility" name="visibility">
            <Select
              aria-label="Club visibility"
              options={[
                { value: 'public', label: 'Public (Instant Join)' },
                { value: 'private', label: 'Private (Approval Required)' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={2} maxLength={2000} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setCreateClubOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createClubMutation.isPending}>
              Save Club
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Start Buddy Read Modal */}
      <Modal
        open={createBuddyOpen}
        title="Start Buddy Read"
        onCancel={() => setCreateBuddyOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={buddyForm}
          layout="vertical"
          initialValues={{ shareProgress: false, spoilerChapter: 0 }}
          onFinish={async (vals) => {
            await createBuddyMutation.mutateAsync({
              title: vals.title,
              bookId: vals.bookId,
              shareProgress: Boolean(vals.shareProgress),
              spoilerChapter: Number(vals.spoilerChapter ?? 0),
            });
            buddyForm.resetFields();
            setCreateBuddyOpen(false);
          }}
        >
          <Form.Item label="Buddy Read Title" name="title" rules={[{ required: true }]}>
            <Input placeholder="e.g., Autumn Cozy Read" maxLength={140} />
          </Form.Item>
          <Form.Item label="Book" name="bookId" rules={[{ required: true }]}>
            <Select
              showSearch
              aria-label="Buddy read book"
              onSearch={setBookSearch}
              filterOption={false}
              options={catalogBooks.map((b) => ({ value: b.id, label: b.title }))}
            />
          </Form.Item>
          <Form.Item label="Share my reading progress (opt-in)" name="shareProgress" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item label="My spoiler chapter boundary" name="spoilerChapter">
            <InputNumber min={0} max={10000} style={{ width: '100%' }} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setCreateBuddyOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createBuddyMutation.isPending}>
              Create Buddy Read
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Open Silent Reading Room Modal */}
      <Modal
        open={createRoomOpen}
        title="Open Silent Reading Room"
        onCancel={() => setCreateRoomOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={roomForm}
          layout="vertical"
          initialValues={{ scope: 'public', ambientPreset: 'rain_soft', maxCapacity: 40 }}
          onFinish={async (vals) => {
            const res = await createRoomMutation.mutateAsync({
              name: vals.name,
              description: vals.description || null,
              scope: vals.scope,
              ambientPreset: vals.ambientPreset,
              maxCapacity: Number(vals.maxCapacity ?? 40),
            });
            roomForm.resetFields();
            setCreateRoomOpen(false);
            if (res.data?.room?.id) setActiveRoomId(res.data.room.id);
          }}
        >
          <Form.Item label="Room Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="e.g., Monsoon Quiet Focus Room" maxLength={120} />
          </Form.Item>
          <Form.Item label="Access Scope" name="scope">
            <Select
              aria-label="Room scope"
              options={[
                { value: 'public', label: 'Public (Authenticated Readers)' },
                { value: 'invite_only', label: 'Invite Only (Host Allowlist)' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Ambient Mood" name="ambientPreset">
            <Select
              options={[
                { value: 'rain_soft', label: 'Soft Monsoon Rain' },
                { value: 'library_hearth', label: 'Library Hearth' },
                { value: 'forest_wind', label: 'Garden Breeze' },
                { value: 'none', label: 'Silence' },
              ]}
            />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={2} maxLength={1000} />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setCreateRoomOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createRoomMutation.isPending}>
              Launch Room
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
