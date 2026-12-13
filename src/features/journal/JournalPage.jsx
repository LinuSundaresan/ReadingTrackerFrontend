import {
  Alert,
  Button,
  Card,
  Input,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  BookText,
  Download,
  Lock,
  Pencil,
  Plus,
  Quote as QuoteIcon,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CozyCornerBackdrop } from '../../components/CozyCornerBackdrop.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMyBooksQuery } from '../library/useLibrary.js';
import { NoteEditorModal } from './NoteEditorModal.jsx';
import { QuoteCardModal } from './QuoteCardModal.jsx';
import { QuoteEditorModal } from './QuoteEditorModal.jsx';
import {
  NOTE_TYPE_COLORS,
  NOTE_TYPE_LABELS,
  downloadJournalExport,
  useCreateNoteMutation,
  useCreateQuoteMutation,
  useDeleteNoteMutation,
  useDeleteQuoteMutation,
  useNotesQuery,
  useQuotesQuery,
  useUpdateNoteMutation,
  useUpdateQuoteMutation,
} from './useJournal.js';

function formatShortDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
}

export function JournalPage() {
  useDocumentTitle('Reading Journal');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialBookId = searchParams.get('userBookId') || '';

  const [activeTab, setActiveTab] = useState('notes');
  const [searchText, setSearchText] = useState('');
  const [bookFilter, setBookFilter] = useState(initialBookId);
  const [noteTypeFilter, setNoteTypeFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('');
  const [notesPage, setNotesPage] = useState(1);
  const [quotesPage, setQuotesPage] = useState(1);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState(null);
  const [cardQuote, setCardQuote] = useState(null);
  const [exportError, setExportError] = useState('');

  const booksQuery = useMyBooksQuery({ limit: 100 });
  const books = booksQuery.data?.data?.items || [];

  const notesQuery = useNotesQuery({
    userBookId: bookFilter || undefined,
    noteType: noteTypeFilter || undefined,
    visibility: visibilityFilter || undefined,
    q: searchText,
    page: notesPage,
    limit: 12,
  });

  const quotesQuery = useQuotesQuery({
    userBookId: bookFilter || undefined,
    visibility: visibilityFilter || undefined,
    q: searchText,
    page: quotesPage,
    limit: 12,
  });

  const createNoteMutation = useCreateNoteMutation();
  const updateNoteMutation = useUpdateNoteMutation();
  const deleteNoteMutation = useDeleteNoteMutation();
  const createQuoteMutation = useCreateQuoteMutation();
  const updateQuoteMutation = useUpdateQuoteMutation();
  const deleteQuoteMutation = useDeleteQuoteMutation();

  const notes = notesQuery.data?.data?.notes || [];
  const notesPagination = notesQuery.data?.meta?.pagination;
  const quotes = quotesQuery.data?.data?.quotes || [];
  const quotesPagination = quotesQuery.data?.meta?.pagination;

  const handleExport = async (format) => {
    setExportError('');
    try {
      await downloadJournalExport({
        format,
        include: 'all',
        userBookId: bookFilter || '',
      });
    } catch (err) {
      setExportError(err?.message || 'Unable to export journal.');
    }
  };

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
          <div style={{ flex: '1 1 300px' }}>
            <Typography.Title level={2} style={{ marginBottom: '6px' }}>
              Reading Journal, Notes &amp; Quotes
            </Typography.Title>
            <Typography.Paragraph style={{ marginBottom: '12px', color: 'var(--text-secondary)' }}>
              Keep private reflections, chapter summaries, and short permitted quotes tied to your
              books, reading cycles, and sessions. Generate original quote cards or export your
              journal anytime.
            </Typography.Paragraph>
            <Space wrap>
              <Button
                type="primary"
                icon={<Plus size={15} aria-hidden="true" />}
                disabled={books.length === 0}
                onClick={() => {
                  setEditingNote(null);
                  setNoteModalOpen(true);
                }}
              >
                New Note
              </Button>
              <Button
                icon={<QuoteIcon size={15} aria-hidden="true" />}
                disabled={books.length === 0}
                onClick={() => {
                  setEditingQuote(null);
                  setQuoteModalOpen(true);
                }}
              >
                New Quote
              </Button>
              <Button
                icon={<Download size={15} aria-hidden="true" />}
                onClick={() => handleExport('csv')}
              >
                Export CSV
              </Button>
              <Button
                icon={<Download size={15} aria-hidden="true" />}
                onClick={() => handleExport('json')}
              >
                Export JSON
              </Button>
            </Space>
          </div>
          <CozyCornerBackdrop style={{ maxWidth: '280px', height: '140px' }} />
        </div>
      </Card>

      {exportError ? <Alert type="error" showIcon title={exportError} /> : null}

      {books.length === 0 && !booksQuery.isLoading ? (
        <EmptyState
          showCozyCorner={false}
          title="Add a book to start your journal"
          description="Notes and quotes attach directly to books in your personal library."
          actionLabel="Browse Discover"
          onAction={() => navigate('/discover')}
        />
      ) : null}

      <Card size="small">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '10px',
            alignItems: 'center',
            marginBottom: '14px',
          }}
        >
          <Input
            allowClear
            prefix={<Search size={14} aria-hidden="true" />}
            placeholder="Search notes, quotes, books, authors, chapter, tags..."
            aria-label="Search journal entries"
            value={searchText}
            onChange={(e) => {
              setSearchText(e.target.value);
              setNotesPage(1);
              setQuotesPage(1);
            }}
            style={{ maxWidth: '320px', flex: '1 1 220px' }}
          />
          <Select
            allowClear
            placeholder="Filter by book"
            aria-label="Filter journal by book"
            value={bookFilter || undefined}
            onChange={(val) => {
              setBookFilter(val || '');
              setNotesPage(1);
              setQuotesPage(1);
            }}
            style={{ minWidth: '200px' }}
            options={books.map((b) => ({
              value: b.id,
              label: b.book?.title || 'Untitled',
            }))}
          />
          {activeTab === 'notes' ? (
            <Select
              allowClear
              placeholder="Entry type"
              aria-label="Filter by note type"
              value={noteTypeFilter || undefined}
              onChange={(val) => {
                setNoteTypeFilter(val || '');
                setNotesPage(1);
              }}
              style={{ minWidth: '150px' }}
              options={[
                { value: 'note', label: 'Note' },
                { value: 'reflection', label: 'Reflection' },
                { value: 'summary', label: 'Summary' },
              ]}
            />
          ) : null}
          <Select
            allowClear
            placeholder="Privacy"
            aria-label="Filter by privacy"
            value={visibilityFilter || undefined}
            onChange={(val) => {
              setVisibilityFilter(val || '');
              setNotesPage(1);
              setQuotesPage(1);
            }}
            style={{ minWidth: '140px' }}
            options={[
              { value: 'private', label: 'Private' },
              { value: 'public', label: 'Shared' },
            ]}
          />
        </div>

        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'notes',
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <BookText size={15} aria-hidden="true" />
                  Notes &amp; Reflections ({notesPagination?.total ?? notes.length})
                </span>
              ),
              children: notesQuery.isLoading ? (
                <LoadingState message="Loading your reading notes..." />
              ) : notesQuery.isError ? (
                <ErrorState
                  title="Unable to load notes"
                  description={notesQuery.error?.message}
                  onRetry={() => notesQuery.refetch()}
                />
              ) : notes.length === 0 ? (
                <EmptyState
                  showCozyCorner={false}
                  title="No notes match your filter"
                  description="Capture reflections, chapter thoughts, or takeaways tied to any book in your library."
                />
              ) : (
                <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {notes.map((note) => (
                      <Card key={note.id} size="small">
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            flexWrap: 'wrap',
                            gap: '10px',
                          }}
                        >
                          <Space wrap size={[6, 6]}>
                            <Tag color={NOTE_TYPE_COLORS[note.noteType]}>
                              {NOTE_TYPE_LABELS[note.noteType]}
                            </Tag>
                            <Tag
                              icon={
                                note.visibility === 'public' ? (
                                  <Share2 size={11} aria-hidden="true" />
                                ) : (
                                  <Lock size={11} aria-hidden="true" />
                                )
                              }
                            >
                              {note.visibility === 'public' ? 'Shared Reflection' : 'Private'}
                            </Tag>
                            {note.book?.id ? (
                              <Link to={`/books/${note.book.id}`}>
                                <Typography.Text strong>{note.book.title}</Typography.Text>
                              </Link>
                            ) : null}
                            {note.chapter ? <Tag>{note.chapter}</Tag> : null}
                            {note.page !== null && note.page !== undefined ? (
                              <Tag>Page {note.page}</Tag>
                            ) : null}
                            {note.readingCycle ? (
                              <Tag color="blue">Cycle #{note.readingCycle.cycleNumber}</Tag>
                            ) : null}
                          </Space>

                          <Space size="small">
                            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                              {formatShortDate(note.createdAt)}
                            </Typography.Text>
                            <Button
                              size="small"
                              icon={<Pencil size={13} aria-hidden="true" />}
                              onClick={() => {
                                setEditingNote(note);
                                setNoteModalOpen(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Popconfirm
                              title="Delete this journal note?"
                              onConfirm={() => deleteNoteMutation.mutateAsync(note.id)}
                            >
                              <Button
                                size="small"
                                danger
                                icon={<Trash2 size={13} aria-hidden="true" />}
                              >
                                Delete
                              </Button>
                            </Popconfirm>
                          </Space>
                        </div>

                        {note.title ? (
                          <Typography.Title level={5} style={{ margin: '10px 0 4px' }}>
                            {note.title}
                          </Typography.Title>
                        ) : null}

                        <Typography.Paragraph style={{ marginTop: '6px', marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                          {note.content}
                        </Typography.Paragraph>

                        {note.tags?.length ? (
                          <Space wrap size={[4, 4]} style={{ marginTop: '8px' }}>
                            {note.tags.map((tag) => (
                              <Tag key={tag} color="gold">
                                #{tag}
                              </Tag>
                            ))}
                          </Space>
                        ) : null}
                      </Card>
                    ))}
                  </div>

                  {notesPagination && notesPagination.totalPages > 1 ? (
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <Pagination
                        current={notesPagination.page}
                        total={notesPagination.total}
                        pageSize={notesPagination.limit}
                        onChange={setNotesPage}
                        showSizeChanger={false}
                      />
                    </div>
                  ) : null}
                </Space>
              ),
            },
            {
              key: 'quotes',
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <QuoteIcon size={15} aria-hidden="true" />
                  Quotes &amp; Cards ({quotesPagination?.total ?? quotes.length})
                </span>
              ),
              children: quotesQuery.isLoading ? (
                <LoadingState message="Loading your saved quotes..." />
              ) : quotesQuery.isError ? (
                <ErrorState
                  title="Unable to load quotes"
                  description={quotesQuery.error?.message}
                  onRetry={() => quotesQuery.refetch()}
                />
              ) : quotes.length === 0 ? (
                <EmptyState
                  showCozyCorner={false}
                  title="No quotes saved yet"
                  description="Save short permitted excerpts with attribution and generate original Cozy Corner quote cards."
                />
              ) : (
                <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                      gap: '14px',
                    }}
                  >
                    {quotes.map((quote) => (
                      <Card key={quote.id} size="small">
                        <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                            <Space wrap size={[4, 4]}>
                              <Tag color="gold">Quote</Tag>
                              <Tag>
                                {quote.visibility === 'public' ? 'Shared Excerpt' : 'Private'}
                              </Tag>
                              {quote.page !== null && quote.page !== undefined ? (
                                <Tag>p. {quote.page}</Tag>
                              ) : null}
                            </Space>
                            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                              {formatShortDate(quote.createdAt)}
                            </Typography.Text>
                          </div>

                          <blockquote
                            style={{
                              margin: 0,
                              padding: '10px 12px',
                              borderLeft: '3px solid var(--color-gold)',
                              background: 'var(--color-sage-soft)',
                              borderRadius: 'var(--radius-sm)',
                              fontFamily: "Georgia, 'Noto Serif Malayalam', serif",
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            “{quote.excerpt}”
                          </blockquote>

                          {quote.personalNote ? (
                            <Typography.Paragraph style={{ margin: 0, fontSize: 'var(--text-sm)', whiteSpace: 'pre-wrap' }}>
                              Reflection: {quote.personalNote}
                            </Typography.Paragraph>
                          ) : null}

                          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                            {quote.book?.title || 'Untitled'}{' '}
                            {quote.book?.authors?.length
                              ? `• ${quote.book.authors.map((a) => a.name).join(', ')}`
                              : ''}
                          </Typography.Text>

                          <Space wrap size="small">
                            <Button
                              size="small"
                              type="primary"
                              icon={<Sparkles size={13} aria-hidden="true" />}
                              onClick={() => setCardQuote(quote)}
                            >
                              Quote Card
                            </Button>
                            <Button
                              size="small"
                              icon={<Pencil size={13} aria-hidden="true" />}
                              onClick={() => {
                                setEditingQuote(quote);
                                setQuoteModalOpen(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Popconfirm
                              title="Delete this quote?"
                              onConfirm={() => deleteQuoteMutation.mutateAsync(quote.id)}
                            >
                              <Button
                                size="small"
                                danger
                                icon={<Trash2 size={13} aria-hidden="true" />}
                              >
                                Delete
                              </Button>
                            </Popconfirm>
                          </Space>
                        </Space>
                      </Card>
                    ))}
                  </div>

                  {quotesPagination && quotesPagination.totalPages > 1 ? (
                    <div style={{ display: 'flex', justifyContent: 'center' }}>
                      <Pagination
                        current={quotesPagination.page}
                        total={quotesPagination.total}
                        pageSize={quotesPagination.limit}
                        onChange={setQuotesPage}
                        showSizeChanger={false}
                      />
                    </div>
                  ) : null}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <NoteEditorModal
        open={noteModalOpen}
        initialNote={editingNote}
        books={books}
        lockedUserBookId={bookFilter}
        onCancel={() => {
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        onSubmit={async (payload) => {
          if (editingNote) {
            await updateNoteMutation.mutateAsync({ id: editingNote.id, ...payload });
          } else {
            await createNoteMutation.mutateAsync(payload);
          }
          setNoteModalOpen(false);
          setEditingNote(null);
        }}
        isPending={createNoteMutation.isPending || updateNoteMutation.isPending}
      />

      <QuoteEditorModal
        open={quoteModalOpen}
        initialQuote={editingQuote}
        books={books}
        lockedUserBookId={bookFilter}
        onCancel={() => {
          setQuoteModalOpen(false);
          setEditingQuote(null);
        }}
        onSubmit={async (payload) => {
          if (editingQuote) {
            await updateQuoteMutation.mutateAsync({ id: editingQuote.id, ...payload });
          } else {
            await createQuoteMutation.mutateAsync(payload);
          }
          setQuoteModalOpen(false);
          setEditingQuote(null);
        }}
        isPending={createQuoteMutation.isPending || updateQuoteMutation.isPending}
      />

      <QuoteCardModal
        open={Boolean(cardQuote)}
        quote={cardQuote}
        onClose={() => setCardQuote(null)}
      />
    </Space>
  );
}
