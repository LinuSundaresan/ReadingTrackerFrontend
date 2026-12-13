import { Alert, Button, Card, Popconfirm, Progress, Space, Tag, Typography } from 'antd';
import {
  Award,
  BarChart3,
  BookOpen,
  BookText,
  CalendarClock,
  CheckCircle2,
  History,
  ListChecks,
  Pencil,
  PencilLine,
  Play,
  RotateCcw,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { STATUS_LABELS, useMyBooksQuery } from '../library/useLibrary.js';
import { BookJournalSection } from '../journal/BookJournalSection.jsx';
import { AbandonCycleModal, FinishCycleModal } from '../reading/CycleCompletionModals.jsx';
import { ProgressUpdateModal } from '../reading/ProgressUpdateModal.jsx';
import { ReadingTimerPanel } from '../reading/ReadingTimerPanel.jsx';
import { EditSessionModal, ManualSessionModal } from '../reading/SessionModals.jsx';
import { StartCycleModal } from '../reading/StartCycleModal.jsx';
import {
  CYCLE_STATUS_LABELS,
  formatCycleProgress,
  useAbandonCycleMutation,
  useFinishCycleMutation,
  useReadingCyclesQuery,
  useStartCycleMutation,
  useUpdateCycleProgressMutation,
} from '../reading/useReadingCycles.js';
import {
  formatClock,
  useCreateManualSessionMutation,
  useDeleteSessionMutation,
  useSessionsQuery,
  useUpdateSessionMutation,
} from '../reading/useReadingSessions.js';

function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

function CycleAuditHistory({ audit = [] }) {
  const [expanded, setExpanded] = useState(false);
  if (!audit.length) return null;

  return (
    <div style={{ marginTop: '6px' }}>
      <Button
        size="small"
        type="link"
        style={{ padding: 0, height: 'auto' }}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? `Hide Audit Log (${audit.length})` : `View Audit Log (${audit.length})`}
      </Button>
      {expanded ? (
        <ul
          style={{
            marginTop: '6px',
            marginBottom: 0,
            paddingLeft: '18px',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-secondary)',
          }}
        >
          {audit.map((entry, idx) => (
            <li key={`${entry.recordedAt || idx}-${idx}`}>
              {entry.previousPosition} ({entry.previousUnit}) {'->'} {entry.newPosition} (
              {entry.newUnit})
              {entry.note ? ` — "${entry.note}"` : ''}
              {entry.recordedAt ? ` • ${formatShortDate(entry.recordedAt)}` : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ReadPage() {
  useDocumentTitle('Read & Track Progress — Readora');
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedBookId = searchParams.get('bookId') || '';

  const [historyFilter, setHistoryFilter] = useState('all');
  const [startTarget, setStartTarget] = useState(null);
  const [progressCycle, setProgressCycle] = useState(null);
  const [finishCycle, setFinishCycle] = useState(null);
  const [abandonCycle, setAbandonCycle] = useState(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const cyclesQuery = useReadingCyclesQuery({ limit: 100 });
  const sessionsQuery = useSessionsQuery({ status: 'completed', limit: 20 });
  const myBooksQuery = useMyBooksQuery({ limit: 50 });

  const startMutation = useStartCycleMutation();
  const updateProgressMutation = useUpdateCycleProgressMutation();
  const finishMutation = useFinishCycleMutation();
  const abandonMutation = useAbandonCycleMutation();
  const createManualSessionMutation = useCreateManualSessionMutation();
  const updateSessionMutation = useUpdateSessionMutation();
  const deleteSessionMutation = useDeleteSessionMutation();

  const allCycles = cyclesQuery.data?.data?.cycles || [];
  const sessions = sessionsQuery.data?.data?.sessions || [];
  const activeCycles = allCycles.filter((c) => c.status === 'active');
  const pastCycles = allCycles.filter((c) => {
    if (c.status === 'active') return false;
    if (historyFilter === 'completed') return c.status === 'completed';
    if (historyFilter === 'abandoned') return c.status === 'abandoned';
    return true;
  });

  const activeUserBookIds = new Set(activeCycles.map((c) => c.userBookId));
  const libraryItems = myBooksQuery.data?.data?.items || [];
  const startableLibraryItems = libraryItems.filter((item) => !activeUserBookIds.has(item.id));
  const focusedLibraryItem = focusedBookId
    ? startableLibraryItems.find((item) => item.bookId === focusedBookId) || null
    : null;

  const handleStartCycle = async (payload) => {
    await startMutation.mutateAsync(payload);
    setFeedback({ type: 'success', text: 'Reading cycle started.' });
    setStartTarget(null);
    if (focusedBookId) {
      setSearchParams({});
    }
  };

  const handleUpdateProgress = async (payload) => {
    await updateProgressMutation.mutateAsync(payload);
    setFeedback({ type: 'success', text: 'Reading progress recorded in audit log.' });
    setProgressCycle(null);
  };

  const handleFinishCycle = async (payload) => {
    await finishMutation.mutateAsync(payload);
    setFeedback({
      type: 'success',
      text: 'Reading cycle completed and preserved in your cycle history.',
    });
    setFinishCycle(null);
  };

  const handleAbandonCycle = async (payload) => {
    await abandonMutation.mutateAsync(payload);
    setFeedback({ type: 'info', text: 'Reading cycle marked as abandoned (DNF).' });
    setAbandonCycle(null);
  };

  const handleCreateManualSession = async (payload) => {
    await createManualSessionMutation.mutateAsync(payload);
    setFeedback({ type: 'success', text: 'Manual reading session logged and audited.' });
    setManualModalOpen(false);
  };

  const handleUpdateSession = async (payload) => {
    await updateSessionMutation.mutateAsync(payload);
    setFeedback({ type: 'success', text: 'Reading session updated with audit entry.' });
    setEditingSession(null);
  };

  const handleDeleteSession = async (id) => {
    await deleteSessionMutation.mutateAsync({ id, reason: 'Deleted from reading log' });
    setFeedback({ type: 'info', text: 'Reading session removed (audit retained).' });
  };

  const openStartForEntry = (entry, forceReread = false) => {
    const isReread =
      forceReread || entry.completedCyclesCount > 0 || entry.status === 'completed';
    setStartTarget({
      userBookId: entry.id,
      bookId: entry.bookId,
      selectedEditionId: entry.selectedEditionId,
      edition: entry.edition || null,
      title: entry.book?.title || 'Book',
      isReread,
    });
  };

  return (
    <section aria-labelledby="read-page-heading">
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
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
            <Typography.Title level={1} id="read-page-heading" style={{ margin: 0 }}>
              Currently Reading &amp; Cycles
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginTop: '4px', marginBottom: 0 }}>
              Track active reading cycles across print, ebook, and audiobook editions while
              preserving complete re-read history.
            </Typography.Paragraph>
          </div>

          <Space wrap>
            <Button icon={<Target size={15} aria-hidden="true" />} onClick={() => navigate('/goals')}>
              Goals &amp; Planner
            </Button>
            <Button
              icon={<ListChecks size={15} aria-hidden="true" />}
              onClick={() => navigate('/tasks')}
            >
              Reading Tasks
            </Button>
            <Button
              icon={<Award size={15} aria-hidden="true" />}
              onClick={() => navigate('/achievements')}
            >
              Badges &amp; XP
            </Button>
            <Button icon={<BarChart3 size={15} aria-hidden="true" />} onClick={() => navigate('/stats')}>
              Reading Stats
            </Button>
            <Button icon={<BookText size={15} aria-hidden="true" />} onClick={() => navigate('/journal')}>
              Reading Journal
            </Button>
            <Button icon={<BookOpen size={15} aria-hidden="true" />} onClick={() => navigate('/')}>
              Browse Library
            </Button>
          </Space>
        </div>

        {feedback ? (
          <Alert
            type={feedback.type}
            showIcon
            closable
            onClose={() => setFeedback(null)}
            title={feedback.text}
          />
        ) : null}

        {focusedBookId && focusedLibraryItem ? (
          <Alert
            type="info"
            showIcon
            title={`Ready to read "${focusedLibraryItem.book?.title}"`}
            action={
              <Button
                size="small"
                type="primary"
                icon={<Play size={13} aria-hidden="true" />}
                onClick={() => openStartForEntry(focusedLibraryItem)}
              >
                {focusedLibraryItem.completedCyclesCount > 0 ||
                focusedLibraryItem.status === 'completed'
                  ? 'Start Re-Read'
                  : 'Start Reading Cycle'}
              </Button>
            }
          />
        ) : null}

        {/* Focus Timer */}
        <ReadingTimerPanel
          activeCycles={activeCycles}
          onOpenManualModal={() => setManualModalOpen(true)}
          onFeedback={setFeedback}
        />

        {activeCycles[0]?.userBookId || focusedLibraryItem?.id ? (
          <BookJournalSection
            userBookId={activeCycles[0]?.userBookId || focusedLibraryItem?.id}
            bookTitle={activeCycles[0]?.book?.title || focusedLibraryItem?.book?.title || ''}
            activeCycleId={activeCycles[0]?.id || null}
            compact
          />
        ) : null}

        {/* Active Cycles */}
        <div>
          <Typography.Title level={2} style={{ fontSize: 'var(--text-xl)', marginBottom: '12px' }}>
            Currently Reading ({activeCycles.length})
          </Typography.Title>

          {cyclesQuery.isLoading ? (
            <LoadingState message="Loading your reading cycles..." />
          ) : cyclesQuery.isError ? (
            <ErrorState
              message={cyclesQuery.error?.message || 'Unable to load reading cycles.'}
              onRetry={() => cyclesQuery.refetch()}
            />
          ) : activeCycles.length === 0 ? (
            <EmptyState
              title="No active reading cycles right now"
              description="Start a reading cycle from your personal library below or choose a book from Discover."
              action={
                <Button type="primary" onClick={() => navigate('/discover')}>
                  Explore Discover
                </Button>
              }
            />
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '16px',
              }}
            >
              {activeCycles.map((cycle) => {
                const authorNames = (cycle.book?.authors || []).map((a) => a.name).join(', ');
                return (
                  <Card key={cycle.id} size="small">
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <BookCoverArt
                        cover={cycle.edition?.cover}
                        title={cycle.book?.title || 'Book'}
                        authorName={authorNames}
                        width={72}
                        height={108}
                      />

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Typography.Title level={5} style={{ margin: 0 }}>
                          <Link to={`/books/${cycle.bookId}`}>
                            {cycle.book?.title || 'Untitled'}
                          </Link>
                        </Typography.Title>
                        {authorNames ? (
                          <Typography.Text
                            type="secondary"
                            style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                          >
                            {authorNames}
                          </Typography.Text>
                        ) : null}

                        <Space wrap size={[4, 4]} style={{ marginTop: '6px' }}>
                          <Tag color="green">Cycle #{cycle.cycleNumber}</Tag>
                          {cycle.isReread ? <Tag color="purple">Re-read</Tag> : null}
                          <Tag>{cycle.editionSnapshot?.format || 'edition'}</Tag>
                        </Space>

                        <div style={{ marginTop: '8px' }}>
                          <Typography.Text strong style={{ display: 'block' }}>
                            {formatCycleProgress(cycle)}
                          </Typography.Text>
                          {cycle.percentComplete !== null ? (
                            <Progress
                              percent={cycle.percentComplete}
                              size="small"
                              showInfo={false}
                              aria-label={`Reading progress for ${cycle.book?.title || 'book'}`}
                            />
                          ) : (
                            <Typography.Text
                              type="secondary"
                              style={{ fontSize: 'var(--text-xs)' }}
                            >
                              Length unknown — percentage hidden until total is set
                            </Typography.Text>
                          )}
                        </div>

                        <Typography.Text
                          type="secondary"
                          style={{
                            display: 'block',
                            marginTop: '4px',
                            fontSize: 'var(--text-xs)',
                          }}
                        >
                          Started: {formatShortDate(cycle.startedAt)}
                        </Typography.Text>

                        <CycleAuditHistory audit={cycle.progressAudit} />
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: '12px',
                        paddingTop: '10px',
                        borderTop: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <Button
                        size="small"
                        type="primary"
                        icon={<PencilLine size={13} aria-hidden="true" />}
                        onClick={() => setProgressCycle(cycle)}
                      >
                        Update Progress
                      </Button>
                      <Button
                        size="small"
                        icon={<CheckCircle2 size={13} aria-hidden="true" />}
                        onClick={() => setFinishCycle(cycle)}
                      >
                        Finish
                      </Button>
                      <Button
                        size="small"
                        danger
                        icon={<XCircle size={13} aria-hidden="true" />}
                        onClick={() => setAbandonCycle(cycle)}
                      >
                        Abandon
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Start / Re-read from Personal Library */}
        <div>
          <Typography.Title level={2} style={{ fontSize: 'var(--text-xl)', marginBottom: '12px' }}>
            Start or Re-Read from Library
          </Typography.Title>

          {myBooksQuery.isLoading ? (
            <LoadingState message="Loading your library books..." />
          ) : startableLibraryItems.length === 0 ? (
            <Typography.Text type="secondary">
              Every book in your library is already active, or add books from Discover to begin.
            </Typography.Text>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '12px',
              }}
            >
              {startableLibraryItems.map((entry) => {
                const isReread =
                  entry.completedCyclesCount > 0 || entry.status === 'completed';
                return (
                  <Card key={entry.id} size="small">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <Typography.Text strong style={{ display: 'block' }}>
                          {entry.book?.title || 'Untitled'}
                        </Typography.Text>
                        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          {STATUS_LABELS[entry.status] || entry.status}
                          {entry.completedCyclesCount > 0
                            ? ` • ${entry.completedCyclesCount} completed`
                            : ''}
                        </Typography.Text>
                      </div>
                      <Button
                        size="small"
                        type={isReread ? 'default' : 'primary'}
                        icon={
                          isReread ? (
                            <RotateCcw size={13} aria-hidden="true" />
                          ) : (
                            <Play size={13} aria-hidden="true" />
                          )
                        }
                        onClick={() => openStartForEntry(entry, isReread)}
                      >
                        {isReread ? 'Re-read' : 'Start'}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Cycle History */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              marginBottom: '12px',
            }}
          >
            <Typography.Title
              level={2}
              style={{ fontSize: 'var(--text-xl)', margin: 0, display: 'inline-flex', gap: '8px', alignItems: 'center' }}
            >
              <History size={18} aria-hidden="true" />
              Cycle History ({pastCycles.length})
            </Typography.Title>

            <Space wrap aria-label="Cycle history filter">
              {[
                { value: 'all', label: 'All Past' },
                { value: 'completed', label: 'Completed' },
                { value: 'abandoned', label: 'Abandoned' },
              ].map((opt) => (
                <Button
                  key={opt.value}
                  size="small"
                  type={historyFilter === opt.value ? 'primary' : 'default'}
                  onClick={() => setHistoryFilter(opt.value)}
                >
                  {opt.label}
                </Button>
              ))}
            </Space>
          </div>

          {pastCycles.length === 0 ? (
            <Typography.Text type="secondary">
              Completed and abandoned reading cycles will appear here and stay preserved across
              re-reads.
            </Typography.Text>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {pastCycles.map((cycle) => {
                const canReread = !activeUserBookIds.has(cycle.userBookId);
                return (
                  <Card key={cycle.id} size="small">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div>
                        <Space wrap size="small">
                          <Typography.Text strong>
                            {cycle.book?.title || 'Untitled'}
                          </Typography.Text>
                          <Tag color={cycle.status === 'completed' ? 'green' : 'red'}>
                            {CYCLE_STATUS_LABELS[cycle.status]} • Cycle #{cycle.cycleNumber}
                          </Tag>
                          {cycle.isReread ? <Tag color="purple">Re-read</Tag> : null}
                          <Tag>{cycle.editionSnapshot?.format || 'edition'}</Tag>
                        </Space>

                        <div
                          style={{
                            marginTop: '4px',
                            fontSize: 'var(--text-xs)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          {formatCycleProgress(cycle)} • {formatShortDate(cycle.startedAt)} {'->'}{' '}
                          {formatShortDate(cycle.endedAt)}
                        </div>

                        {cycle.completionNote ? (
                          <Typography.Paragraph
                            style={{
                              marginTop: '6px',
                              marginBottom: 0,
                              fontSize: 'var(--text-sm)',
                            }}
                          >
                            “{cycle.completionNote}”
                          </Typography.Paragraph>
                        ) : null}

                        {cycle.abandonReason ? (
                          <Typography.Text
                            type="secondary"
                            style={{ display: 'block', marginTop: '4px', fontSize: 'var(--text-xs)' }}
                          >
                            Reason: {cycle.abandonReason}
                          </Typography.Text>
                        ) : null}

                        <CycleAuditHistory audit={cycle.progressAudit} />
                      </div>

                      {canReread ? (
                        <Button
                          size="small"
                          icon={<RotateCcw size={13} aria-hidden="true" />}
                          onClick={() =>
                            setStartTarget({
                              userBookId: cycle.userBookId,
                              bookId: cycle.bookId,
                              selectedEditionId: cycle.editionId,
                              edition: cycle.edition || null,
                              title: cycle.book?.title || 'Book',
                              isReread: true,
                            })
                          }
                        >
                          Re-read
                        </Button>
                      ) : null}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Reading Sessions Log */}
        <div>
          <Typography.Title
            level={2}
            style={{
              fontSize: 'var(--text-xl)',
              marginBottom: '12px',
              display: 'inline-flex',
              gap: '8px',
              alignItems: 'center',
            }}
          >
            <CalendarClock size={18} aria-hidden="true" />
            Reading Sessions Log ({sessions.length})
          </Typography.Title>

          {sessions.length === 0 ? (
            <Typography.Text type="secondary" style={{ display: 'block' }}>
              No reading sessions logged yet. Start the focus timer above or log a past manual
              session.
            </Typography.Text>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {sessions.map((sess) => (
                <Card key={sess.id} size="small">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <Space wrap size="small">
                        <Typography.Text strong>
                          {sess.book?.title || 'Book'}
                        </Typography.Text>
                        <Tag color="blue">{formatClock(sess.activeSeconds)}</Tag>
                        {sess.isManual ? <Tag color="purple">Manual</Tag> : null}
                        {sess.mood ? <Tag>{sess.mood}</Tag> : null}
                        {sess.progressDelta > 0 ? (
                          <Tag color="green">
                            +{sess.progressDelta} ({sess.progressAttributedDate})
                          </Tag>
                        ) : null}
                      </Space>

                      <div
                        style={{
                          marginTop: '4px',
                          fontSize: 'var(--text-xs)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        TZ: {sess.timezone}
                        {sess.dailyBuckets?.length
                          ? ` • Daily splits: ${sess.dailyBuckets
                              .map((b) => `${b.date} (${formatClock(b.seconds)})`)
                              .join(', ')}`
                          : ''}
                        {sess.auditLog?.length ? ` • Audit entries: ${sess.auditLog.length}` : ''}
                      </div>

                      {sess.note ? (
                        <Typography.Paragraph
                          style={{ marginTop: '6px', marginBottom: 0, fontSize: 'var(--text-sm)' }}
                        >
                          {sess.note}
                        </Typography.Paragraph>
                      ) : null}
                    </div>

                    <Space size="small">
                      <Button
                        size="small"
                        aria-label={`Edit session ${sess.id}`}
                        icon={<Pencil size={13} aria-hidden="true" />}
                        onClick={() => setEditingSession(sess)}
                      >
                        Edit
                      </Button>
                      <Popconfirm
                        title="Delete this reading session?"
                        okText="Delete"
                        cancelText="Keep"
                        onConfirm={() => handleDeleteSession(sess.id)}
                      >
                        <Button
                          size="small"
                          danger
                          aria-label={`Delete session ${sess.id}`}
                          icon={<Trash2 size={13} aria-hidden="true" />}
                        />
                      </Popconfirm>
                    </Space>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Space>

      <ManualSessionModal
        open={manualModalOpen}
        activeCycles={activeCycles}
        onClose={() => setManualModalOpen(false)}
        onSubmit={handleCreateManualSession}
        isPending={createManualSessionMutation.isPending}
      />

      <EditSessionModal
        open={Boolean(editingSession)}
        session={editingSession}
        onClose={() => setEditingSession(null)}
        onSubmit={handleUpdateSession}
        isPending={updateSessionMutation.isPending}
      />

      <StartCycleModal
        open={Boolean(startTarget)}
        target={startTarget}
        onClose={() => setStartTarget(null)}
        onSubmit={handleStartCycle}
        isPending={startMutation.isPending}
      />

      <ProgressUpdateModal
        open={Boolean(progressCycle)}
        cycle={progressCycle}
        onClose={() => setProgressCycle(null)}
        onSubmit={handleUpdateProgress}
        isPending={updateProgressMutation.isPending}
      />

      <FinishCycleModal
        open={Boolean(finishCycle)}
        cycle={finishCycle}
        onClose={() => setFinishCycle(null)}
        onSubmit={handleFinishCycle}
        isPending={finishMutation.isPending}
      />

      <AbandonCycleModal
        open={Boolean(abandonCycle)}
        cycle={abandonCycle}
        onClose={() => setAbandonCycle(null)}
        onSubmit={handleAbandonCycle}
        isPending={abandonMutation.isPending}
      />
    </section>
  );
}
