import { Button, Drawer, Progress, Space, Tag, Typography } from 'antd';
import { BookOpen, Bookmark, ExternalLink, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { BookJournalSection } from '../journal/BookJournalSection.jsx';
import { STATUS_LABELS } from '../library/useLibrary.js';
import { formatCycleProgress } from '../reading/useReadingCycles.js';

export function BookPlacementDrawer({
  open,
  placement = null,
  onClose,
  onStartReading,
  onAssignShelves,
}) {
  const book = placement?.book;
  const userBook = placement?.userBook;
  const edition = placement?.edition;
  const activeCycle = placement?.activeCycle;
  const authorNames = (book?.authors || []).map((a) => a.name).join(', ');

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={book?.title || 'Book Details'}
      width={380}
    >
      {placement ? (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
            <BookCoverArt
              cover={edition?.cover}
              title={book?.title || 'Book'}
              authorName={authorNames}
              width={86}
              height={128}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <Typography.Title level={5} style={{ margin: 0 }}>
                {book?.title || 'Untitled'}
              </Typography.Title>
              {authorNames ? (
                <Typography.Text type="secondary" style={{ display: 'block', marginTop: '4px' }}>
                  {authorNames}
                </Typography.Text>
              ) : null}

              <Space wrap size={[4, 4]} style={{ marginTop: '8px' }}>
                <Tag color="green">
                  {STATUS_LABELS[userBook?.status] || userBook?.status || 'want_to_read'}
                </Tag>
                {placement.displayMode ? <Tag>{placement.displayMode} view</Tag> : null}
                {edition?.format ? <Tag>{edition.format}</Tag> : null}
              </Space>
            </div>
          </div>

          {/* Reading Cycle Progress */}
          <div
            style={{
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-sage-soft)',
            }}
          >
            <Typography.Text strong style={{ display: 'block', marginBottom: '4px' }}>
              Reading Progress
            </Typography.Text>
            {activeCycle ? (
              <>
                <Typography.Text style={{ display: 'block', fontSize: 'var(--text-sm)' }}>
                  {formatCycleProgress(activeCycle)}
                </Typography.Text>
                {activeCycle.percentComplete !== null ? (
                  <Progress
                    percent={activeCycle.percentComplete}
                    size="small"
                    style={{ marginTop: '6px' }}
                  />
                ) : null}
              </>
            ) : (
              <Typography.Text type="secondary" style={{ fontSize: 'var(--text-sm)' }}>
                No active reading cycle. Completed reads: {userBook?.completedCyclesCount ?? 0}
              </Typography.Text>
            )}
          </div>

          {/* Shelves & Tags */}
          <div>
            <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
              Shelves &amp; Tags
            </Typography.Text>
            <Space wrap size={[4, 4]}>
              {(placement.shelves || []).map((shelf) => (
                <Tag key={shelf.id}>{shelf.name}</Tag>
              ))}
              {(userBook?.tags || []).map((tag) => (
                <Tag key={tag} color="gold">
                  #{tag}
                </Tag>
              ))}
            </Space>
            {!placement.shelves?.length && !userBook?.tags?.length ? (
              <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                No custom shelves or tags assigned yet.
              </Typography.Text>
            ) : null}
          </div>

          {userBook?.id ? (
            <BookJournalSection
              userBookId={userBook.id}
              activeCycleId={activeCycle?.id || null}
              compact
            />
          ) : null}

          <Space orientation="vertical" style={{ width: '100%' }}>
            <Button
              type="primary"
              block
              icon={activeCycle ? <BookOpen size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
              onClick={() => onStartReading?.(userBook?.bookId)}
            >
              {activeCycle ? 'Resume Reading' : 'Start Reading'}
            </Button>

            {onAssignShelves && userBook ? (
              <Button
                block
                icon={<Bookmark size={15} aria-hidden="true" />}
                onClick={() =>
                  onAssignShelves({
                    id: userBook.id,
                    book,
                    shelves: placement.shelves || [],
                  })
                }
              >
                Manage Shelves
              </Button>
            ) : null}

            {book?.id ? (
              <Link to={`/books/${book.id}`} style={{ display: 'block' }}>
                <Button block icon={<ExternalLink size={15} aria-hidden="true" />}>
                  Open Book Details
                </Button>
              </Link>
            ) : null}
          </Space>
        </Space>
      ) : null}
    </Drawer>
  );
}
