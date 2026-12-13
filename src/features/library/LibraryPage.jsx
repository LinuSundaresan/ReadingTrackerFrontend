import {
  Alert,
  Button,
  Card,
  Checkbox,
  Dropdown,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Radio,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  BookText,
  FolderPlus,
  Heart,
  ListChecks,
  Lock,
  MoreVertical,
  Package,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { CozyCornerBackdrop } from '../../components/CozyCornerBackdrop.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useGoalsProgressQuery } from '../goals/useGoals.js';
import { usePreferencesQuery, useSkipOnboardingMutation } from '../onboarding/usePreferences.js';
import { useTasksTodayQuery } from '../tasks/useTasks.js';
import { BookPlacementDrawer } from '../virtualLibrary/BookPlacementDrawer.jsx';
import { LibraryToolbar } from '../virtualLibrary/LibraryToolbar.jsx';
import { VirtualLibraryWorkspace } from '../virtualLibrary/VirtualLibraryWorkspace.jsx';
import { HomeDashboardSection } from './HomeDashboardSection.jsx';
import { LibraryCsvModal } from './LibraryCsvModal.jsx';
import {
  STATUS_LABELS,
  STATUS_OPTIONS,
  useAddBookToShelfMutation,
  useArchiveMyBookMutation,
  useCreateShelfMutation,
  useDeleteShelfMutation,
  useMyBooksQuery,
  useMyShelvesQuery,
  useRemoveBookFromShelfMutation,
  useReorderShelfBooksMutation,
  useUpdateMyBookMutation,
  useUpdateShelfMutation,
} from './useLibrary.js';

export function LibraryPage() {
  useDocumentTitle('Library');
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('');
  const [favouriteOnly, setFavouriteOnly] = useState(false);
  const [selectedShelfId, setSelectedShelfId] = useState('');
  const [searchText, setSearchText] = useState('');
  const [tagFilter, setTagFilter] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);

  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [shelfModalOpen, setShelfModalOpen] = useState(false);
  const [newShelfName, setNewShelfName] = useState('');
  const [newShelfVisibility, setNewShelfVisibility] = useState('private');
  const [shelfBookEditor, setShelfBookEditor] = useState(null);
  const [modalShelfIds, setModalShelfIds] = useState([]);
  const [tagsEditorBook, setTagsEditorBook] = useState(null);
  const [tagsInput, setTagsInput] = useState('');
  const [drawerPlacement, setDrawerPlacement] = useState(null);

  const prefsQuery = usePreferencesQuery();
  const skipMutation = useSkipOnboardingMutation();
  const goalsProgressQuery = useGoalsProgressQuery();
  const tasksTodayQuery = useTasksTodayQuery();

  const booksQuery = useMyBooksQuery({
    status: statusFilter,
    shelfId: selectedShelfId,
    favourite: favouriteOnly ? 'true' : '',
    tag: tagFilter,
    q: searchText,
    sort: sortBy,
    page,
    limit: 12,
  });
  const shelvesQuery = useMyShelvesQuery();

  const updateBookMutation = useUpdateMyBookMutation();
  const archiveBookMutation = useArchiveMyBookMutation();
  const createShelfMutation = useCreateShelfMutation();
  const updateShelfMutation = useUpdateShelfMutation();
  const deleteShelfMutation = useDeleteShelfMutation();
  const addBookToShelfMutation = useAddBookToShelfMutation();
  const removeBookFromShelfMutation = useRemoveBookFromShelfMutation();
  const reorderShelfMutation = useReorderShelfBooksMutation();

  if (prefsQuery.isLoading) {
    return <LoadingState message="Opening your Cozy Corner library..." />;
  }

  if (prefsQuery.isError) {
    return (
      <ErrorState
        title="Unable to load your library workspace"
        description={prefsQuery.error?.message}
        onRetry={() => prefsQuery.refetch()}
      />
    );
  }

  const preferences = prefsQuery.data?.data?.preferences;
  const onboarding = prefsQuery.data?.data?.onboarding;
  const todaySummary = goalsProgressQuery.data?.data?.todaySummary ?? null;
  const annualSummary = goalsProgressQuery.data?.data?.annualSummary ?? null;

  const items = booksQuery.data?.data?.items ?? [];
  const statusCounts = booksQuery.data?.data?.statusCounts ?? {};
  const pagination = booksQuery.data?.meta?.pagination;
  const shelves = shelvesQuery.data?.data?.shelves ?? [];
  const activeShelf = shelves.find((s) => s.id === selectedShelfId) || null;

  const handleCreateShelf = async () => {
    if (!newShelfName.trim()) return;
    try {
      await createShelfMutation.mutateAsync({
        name: newShelfName.trim(),
        visibility: newShelfVisibility,
      });
      setNewShelfName('');
      setNewShelfVisibility('private');
      setShelfModalOpen(false);
    } catch {
      // Surfacing via createShelfMutation.error
    }
  };

  const handleMoveShelfItem = (index, direction) => {
    if (!selectedShelfId) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    reorderShelfMutation.mutate({
      shelfId: selectedShelfId,
      userBookIds: reordered.map((entry) => entry.id),
    });
  };

  const openShelfEditor = (entry) => {
    setShelfBookEditor(entry);
    setModalShelfIds((entry?.shelves || []).map((s) => s.id));
  };

  const handleToggleShelfMembership = async (userBook, shelfId, checked) => {
    setModalShelfIds((prev) =>
      checked
        ? Array.from(new Set([...prev, shelfId]))
        : prev.filter((id) => id !== shelfId),
    );
    try {
      if (checked) {
        await addBookToShelfMutation.mutateAsync({
          shelfId,
          userBookId: userBook.id,
        });
      } else {
        await removeBookFromShelfMutation.mutateAsync({
          shelfId,
          userBookId: userBook.id,
        });
      }
    } catch {
      setModalShelfIds((prev) =>
        checked
          ? prev.filter((id) => id !== shelfId)
          : Array.from(new Set([...prev, shelfId])),
      );
    }
  };

  const handleSaveTags = async () => {
    if (!tagsEditorBook) return;
    const tags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    await updateBookMutation.mutateAsync({
      id: tagsEditorBook.id,
      tags,
    });
    setTagsEditorBook(null);
  };

  const renderBookActionMenu = (entry) => ({
    items: [
      ...STATUS_OPTIONS.map((opt) => ({
        key: `status-${opt.value}`,
        label: `Mark as ${opt.label}`,
        onClick: () => updateBookMutation.mutate({ id: entry.id, status: opt.value }),
      })),
      { type: 'divider' },
      {
        key: 'manage-shelves',
        label: 'Assign to shelves',
        onClick: () => openShelfEditor(entry),
      },
      {
        key: 'edit-tags',
        label: 'Edit tags',
        onClick: () => {
          setTagsEditorBook(entry);
          setTagsInput((entry.tags || []).join(', '));
        },
      },
    ],
  });

  const renderBookEntryControls = (entry, index) => (
    <Space wrap size={[6, 6]} style={{ marginTop: '8px' }}>
      <Select
        size="small"
        value={entry.status}
        options={STATUS_OPTIONS}
        aria-label={`Reading status for ${entry.book?.title || 'book'}`}
        onChange={(nextStatus) =>
          updateBookMutation.mutate({ id: entry.id, status: nextStatus })
        }
        style={{ minWidth: '148px' }}
      />

      <Button
        size="small"
        type={entry.favourite ? 'primary' : 'default'}
        aria-label={
          entry.favourite
            ? `Remove ${entry.book?.title} from favourites`
            : `Mark ${entry.book?.title} as favourite`
        }
        icon={<Heart size={14} aria-hidden="true" />}
        onClick={() =>
          updateBookMutation.mutate({ id: entry.id, favourite: !entry.favourite })
        }
      />

      <Button
        size="small"
        icon={<BookOpen size={14} aria-hidden="true" />}
        onClick={() => navigate(`/read?bookId=${entry.bookId}`)}
      >
        {entry.status === 'reading'
          ? 'Resume'
          : entry.status === 'completed' || (entry.completedCyclesCount ?? 0) > 0
            ? 'Re-read'
            : 'Start Reading'}
      </Button>

      <Button
        size="small"
        icon={<Bookmark size={14} aria-hidden="true" />}
        aria-label={`Shelves for ${entry.book?.title || 'book'}`}
        onClick={() => openShelfEditor(entry)}
      >
        Shelves
      </Button>

      <Dropdown menu={renderBookActionMenu(entry)} trigger={['click']}>
        <Button
          size="small"
          aria-label={`Actions for ${entry.book?.title || 'book'}`}
          icon={<MoreVertical size={14} aria-hidden="true" />}
        />
      </Dropdown>

      <Popconfirm
        title="Hide book from library?"
        description="Your completed reading cycles and history will be preserved."
        okText="Hide Book"
        cancelText="Cancel"
        onConfirm={() => archiveBookMutation.mutate(entry.id)}
      >
        <Button
          size="small"
          danger
          aria-label={`Remove ${entry.book?.title || 'book'} from library`}
          icon={<Trash2 size={14} aria-hidden="true" />}
        />
      </Popconfirm>

      {selectedShelfId && (
        <>
          <Button
            size="small"
            disabled={index === 0 || reorderShelfMutation.isPending}
            aria-label={`Move ${entry.book?.title} up`}
            icon={<ArrowUp size={14} aria-hidden="true" />}
            onClick={() => handleMoveShelfItem(index, -1)}
          />
          <Button
            size="small"
            disabled={index === items.length - 1 || reorderShelfMutation.isPending}
            aria-label={`Move ${entry.book?.title} down`}
            icon={<ArrowDown size={14} aria-hidden="true" />}
            onClick={() => handleMoveShelfItem(index, 1)}
          />
        </>
      )}
    </Space>
  );

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '20px',
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <Typography.Title level={2} style={{ marginBottom: '6px' }}>
              Your Cozy Corner Library
            </Typography.Title>
            <Typography.Paragraph style={{ marginBottom: '12px', color: 'var(--text-secondary)' }}>
              A calm space for your books, reading sessions, and personal shelves.
            </Typography.Paragraph>
            <Space wrap>
              <Tag color="green">
                Daily goal: {preferences?.dailyMinutesGoal ?? 20} min
              </Tag>
              <Tag color="gold">
                Yearly goal: {preferences?.yearlyBooksGoal ?? 12} books
              </Tag>
              {todaySummary ? (
                <Tag color={todaySummary.isCompleted ? 'green' : 'blue'}>
                  Today: {todaySummary.achieved} / {todaySummary.target} {todaySummary.metric}
                </Tag>
              ) : null}
              {annualSummary ? (
                <Tag color={annualSummary.isCompleted ? 'green' : 'purple'}>
                  Annual: {annualSummary.achieved} / {annualSummary.target} books
                </Tag>
              ) : null}
              <Tag>{preferences?.timezone ?? 'UTC'}</Tag>
            </Space>
          </div>

          <CozyCornerBackdrop />
        </div>
      </Card>

      {onboarding?.status === 'pending' && (
        <Alert
          type="info"
          showIcon
          icon={<Sparkles size={16} aria-hidden="true" />}
          title="Personalize your reading preferences"
          description="Choose your reading languages, genres, daily minutes, and privacy settings."
          action={
            <Space wrap>
              <Button type="primary" size="small" onClick={() => navigate('/onboarding')}>
                Start Onboarding
              </Button>
              <Button
                size="small"
                onClick={() => skipMutation.mutate()}
                loading={skipMutation.isPending}
              >
                Skip
              </Button>
            </Space>
          }
        />
      )}

      <HomeDashboardSection
        todaySummary={todaySummary}
        dailyGoalFallback={preferences?.dailyMinutesGoal ?? 20}
        tasks={tasksTodayQuery.data?.data?.tasks || []}
      />

      {/* Derived Status Views & Quick Actions */}
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <Space wrap aria-label="Reading status views">
              <Button
                size="small"
                type={!statusFilter && !favouriteOnly ? 'primary' : 'default'}
                onClick={() => {
                  setStatusFilter('');
                  setFavouriteOnly(false);
                  setPage(1);
                }}
              >
                All ({statusCounts.all ?? 0})
              </Button>
              {STATUS_OPTIONS.map((opt) => (
                <Button
                  key={opt.value}
                  size="small"
                  type={statusFilter === opt.value && !favouriteOnly ? 'primary' : 'default'}
                  onClick={() => {
                    setStatusFilter(opt.value);
                    setFavouriteOnly(false);
                    setPage(1);
                  }}
                >
                  {opt.label} ({statusCounts[opt.value] ?? 0})
                </Button>
              ))}
              <Button
                size="small"
                type={favouriteOnly ? 'primary' : 'default'}
                onClick={() => {
                  setStatusFilter('');
                  setFavouriteOnly(true);
                  setPage(1);
                }}
              >
                Favourites ({statusCounts.favourites ?? 0})
              </Button>
            </Space>

            <Space wrap>
              <Button
                size="small"
                icon={<BarChart3 size={14} aria-hidden="true" />}
                onClick={() => navigate('/stats')}
              >
                Reports &amp; Wrapped
              </Button>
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
                icon={<BookText size={14} aria-hidden="true" />}
                onClick={() => navigate('/journal')}
              >
                Reading Journal
              </Button>
              <Button
                size="small"
                icon={<Package size={14} aria-hidden="true" />}
                onClick={() => navigate('/library/physical')}
              >
                Physical Library &amp; Loans
              </Button>
              <Button
                size="small"
                icon={<FolderPlus size={14} aria-hidden="true" />}
                onClick={() => setShelfModalOpen(true)}
              >
                New Shelf
              </Button>
              <Button
                size="small"
                icon={<Upload size={14} aria-hidden="true" />}
                onClick={() => setCsvModalOpen(true)}
              >
                Import / Export CSV
              </Button>
            </Space>
          </div>

          {/* Custom Shelves Selector */}
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <Typography.Text strong style={{ marginRight: '4px' }}>
              Shelves:
            </Typography.Text>
            <Button
              size="small"
              type={!selectedShelfId ? 'primary' : 'default'}
              onClick={() => {
                setSelectedShelfId('');
                setPage(1);
              }}
            >
              All Shelves
            </Button>
            {shelves.map((shelf) => (
              <Button
                key={shelf.id}
                size="small"
                type={selectedShelfId === shelf.id ? 'primary' : 'default'}
                icon={
                  shelf.visibility === 'private' ? (
                    <Lock size={12} aria-hidden="true" />
                  ) : (
                    <Bookmark size={12} aria-hidden="true" />
                  )
                }
                onClick={() => {
                  setSelectedShelfId(shelf.id);
                  setPage(1);
                }}
              >
                {shelf.name} ({shelf.itemCount ?? 0})
              </Button>
            ))}
          </div>

          {activeShelf && (
            <Alert
              type="info"
              showIcon
              title={`Shelf: ${activeShelf.name} (${activeShelf.visibility})`}
              action={
                <Space>
                  <Button
                    size="small"
                    onClick={() =>
                      updateShelfMutation.mutate({
                        id: activeShelf.id,
                        visibility: activeShelf.visibility === 'private' ? 'public' : 'private',
                      })
                    }
                  >
                    Make {activeShelf.visibility === 'private' ? 'Public' : 'Private'}
                  </Button>
                  <Popconfirm
                    title={`Delete shelf "${activeShelf.name}"?`}
                    description="Books will stay in your library."
                    onConfirm={async () => {
                      await deleteShelfMutation.mutateAsync(activeShelf.id);
                      setSelectedShelfId('');
                    }}
                  >
                    <Button size="small" danger>
                      Delete Shelf
                    </Button>
                  </Popconfirm>
                </Space>
              }
            />
          )}

          {/* Filters & View Mode Toggle */}
          <LibraryToolbar
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            searchText={searchText}
            onChangeSearch={(val) => {
              setSearchText(val);
              setPage(1);
            }}
            tagFilter={tagFilter}
            onChangeTagFilter={(val) => {
              setTagFilter(val);
              setPage(1);
            }}
            sortBy={sortBy}
            onChangeSort={setSortBy}
            currentlyReadingCount={statusCounts.reading ?? 0}
            onJumpToReading={() => navigate('/read')}
            dailyGoalSummary={
              todaySummary
                ? `Today: ${todaySummary.achieved} / ${todaySummary.target} ${todaySummary.metric}`
                : null
            }
          />
        </Space>
      </Card>

      {/* Books Display */}
      {viewMode === 'shelf' ? (
        <VirtualLibraryWorkspace
          searchText={searchText}
          onSelectPlacementReadDrawer={(placement) => setDrawerPlacement(placement)}
          onSwitchToList={() => setViewMode('list')}
        />
      ) : booksQuery.isLoading ? (
        <LoadingState message="Loading your personal shelves..." />
      ) : booksQuery.isError ? (
        <ErrorState
          title="Unable to load personal books"
          description={booksQuery.error?.message}
          onRetry={() => booksQuery.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No books match this view"
          description="Search Discover to add books to your shelves, or import a Goodreads CSV."
          actionLabel="Browse Discover"
          onAction={() => navigate('/discover')}
        />
      ) : viewMode === 'grid' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: '16px',
          }}
        >
          {items.map((entry, index) => (
            <Card key={entry.id} size="small">
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <BookCoverArt
                  cover={entry.edition?.cover}
                  title={entry.book?.title || 'Untitled'}
                  authorName={entry.book?.authors?.[0]?.name}
                  width={84}
                  height={126}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link to={`/books/${entry.bookId}`}>
                    <Typography.Title level={5} style={{ marginBottom: '2px' }}>
                      {entry.book?.title || 'Untitled'}
                    </Typography.Title>
                  </Link>
                  <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '6px' }}>
                    {entry.book?.authors?.map((a) => a.name).join(', ')}
                  </Typography.Text>

                  <Space wrap size={[4, 4]}>
                    <Tag color="green">{STATUS_LABELS[entry.status] || entry.status}</Tag>
                    {entry.shelves?.map((shelf) => (
                      <Tag key={shelf.id}>{shelf.name}</Tag>
                    ))}
                    {entry.tags?.map((tag) => (
                      <Tag key={tag} color="gold">
                        #{tag}
                      </Tag>
                    ))}
                  </Space>

                  {renderBookEntryControls(entry, index)}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <ul
            aria-label="Accessible library book list"
            style={{
              listStyle: 'none',
              padding: 0,
              margin: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {items.map((entry, index) => (
              <li
                key={entry.id}
                style={{
                  borderBottom: '1px solid var(--color-border)',
                  paddingBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <Link to={`/books/${entry.bookId}`}>
                    <Typography.Text strong>{entry.book?.title || 'Untitled'}</Typography.Text>
                  </Link>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                    {entry.book?.authors?.map((a) => a.name).join(', ')} •{' '}
                    {STATUS_LABELS[entry.status] || entry.status}
                    {entry.shelves?.length
                      ? ` • Shelves: ${entry.shelves.map((s) => s.name).join(', ')}`
                      : ''}
                  </div>
                </div>
                {renderBookEntryControls(entry, index)}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pagination && pagination.total > pagination.limit && (
        <Pagination
          current={pagination.page}
          pageSize={pagination.limit}
          total={pagination.total}
          onChange={(nextPage) => setPage(nextPage)}
        />
      )}

      {/* Create Shelf Modal */}
      <Modal
        open={shelfModalOpen}
        title="Create Custom Shelf"
        onCancel={() => setShelfModalOpen(false)}
        onOk={handleCreateShelf}
        okText="Create Shelf"
        confirmLoading={createShelfMutation.isPending}
        destroyOnHidden
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {createShelfMutation.isError && (
            <Alert type="error" showIcon title={createShelfMutation.error?.message} />
          )}
          <div>
            <label htmlFor="new-shelf-name" style={{ display: 'block', marginBottom: '6px' }}>
              Shelf name
            </label>
            <Input
              id="new-shelf-name"
              value={newShelfName}
              onChange={(e) => setNewShelfName(e.target.value)}
              placeholder="e.g., Monsoon Reads"
            />
          </div>
          <div>
            <span style={{ display: 'block', marginBottom: '6px' }}>Visibility</span>
            <Radio.Group
              value={newShelfVisibility}
              onChange={(e) => setNewShelfVisibility(e.target.value)}
            >
              <Radio value="private">Private</Radio>
              <Radio value="public">Public</Radio>
            </Radio.Group>
          </div>
        </Space>
      </Modal>

      {/* Assign Multiple Shelves Modal */}
      <Modal
        open={Boolean(shelfBookEditor)}
        title={`Shelves for ${shelfBookEditor?.book?.title || 'Book'}`}
        onCancel={() => setShelfBookEditor(null)}
        footer={
          <Button type="primary" onClick={() => setShelfBookEditor(null)}>
            Done
          </Button>
        }
        destroyOnHidden
      >
        {shelves.length === 0 ? (
          <Typography.Text type="secondary">
            Create a custom shelf first using &quot;New Shelf&quot;.
          </Typography.Text>
        ) : (
          <Space orientation="vertical" style={{ width: '100%' }}>
            {shelves.map((shelf) => {
              const latestEntry =
                items.find((i) => i.id === shelfBookEditor?.id) || shelfBookEditor;
              const checked = modalShelfIds.includes(shelf.id);
              return (
                <Checkbox
                  key={shelf.id}
                  checked={checked}
                  onChange={(e) =>
                    handleToggleShelfMembership(latestEntry, shelf.id, e.target.checked)
                  }
                >
                  {shelf.name} ({shelf.visibility})
                </Checkbox>
              );
            })}
          </Space>
        )}
      </Modal>

      {/* Edit Tags Modal */}
      <Modal
        open={Boolean(tagsEditorBook)}
        title={`Tags for ${tagsEditorBook?.book?.title || 'Book'}`}
        onCancel={() => setTagsEditorBook(null)}
        onOk={handleSaveTags}
        okText="Save Tags"
        confirmLoading={updateBookMutation.isPending}
        destroyOnHidden
      >
        <Input
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          placeholder="Comma-separated tags (e.g., malayalam, classics)"
          aria-label="Book tags"
        />
      </Modal>

      <LibraryCsvModal open={csvModalOpen} onClose={() => setCsvModalOpen(false)} />

      <BookPlacementDrawer
        open={Boolean(drawerPlacement)}
        placement={drawerPlacement}
        onClose={() => setDrawerPlacement(null)}
        onStartReading={(bookId) => {
          setDrawerPlacement(null);
          navigate(bookId ? `/read?bookId=${bookId}` : '/read');
        }}
        onAssignShelves={(entry) => {
          setDrawerPlacement(null);
          openShelfEditor(entry);
        }}
      />
    </Space>
  );
}
