import { Button, Card, Popconfirm, Space, Tag, Typography } from 'antd';
import { BookText, ExternalLink, Pencil, Plus, Quote as QuoteIcon, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NoteEditorModal } from './NoteEditorModal.jsx';
import { QuoteCardModal } from './QuoteCardModal.jsx';
import { QuoteEditorModal } from './QuoteEditorModal.jsx';
import {
  NOTE_TYPE_COLORS,
  NOTE_TYPE_LABELS,
  useCreateNoteMutation,
  useCreateQuoteMutation,
  useDeleteNoteMutation,
  useDeleteQuoteMutation,
  useNotesQuery,
  useQuotesQuery,
  useUpdateNoteMutation,
  useUpdateQuoteMutation,
} from './useJournal.js';

export function BookJournalSection({
  userBookId,
  bookTitle = '',
  activeCycleId = null,
  activeSessionId = null,
  compact = false,
}) {
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState(null);
  const [cardQuote, setCardQuote] = useState(null);

  const notesQuery = useNotesQuery({
    userBookId,
    limit: compact ? 3 : 8,
    enabled: Boolean(userBookId),
  });
  const quotesQuery = useQuotesQuery({
    userBookId,
    limit: compact ? 3 : 8,
    enabled: Boolean(userBookId),
  });

  const createNoteMutation = useCreateNoteMutation();
  const updateNoteMutation = useUpdateNoteMutation();
  const deleteNoteMutation = useDeleteNoteMutation();
  const createQuoteMutation = useCreateQuoteMutation();
  const updateQuoteMutation = useUpdateQuoteMutation();
  const deleteQuoteMutation = useDeleteQuoteMutation();

  if (!userBookId) return null;

  const notes = notesQuery.data?.data?.notes || [];
  const quotes = quotesQuery.data?.data?.quotes || [];

  return (
    <Card
      size="small"
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <BookText size={16} aria-hidden="true" />
          <span>Notes &amp; Quotes{bookTitle ? ` — ${bookTitle}` : ''}</span>
        </span>
      }
      extra={
        <Space wrap size="small">
          <Button
            size="small"
            icon={<Plus size={13} aria-hidden="true" />}
            onClick={() => {
              setEditingNote(null);
              setNoteModalOpen(true);
            }}
          >
            Add Note
          </Button>
          <Button
            size="small"
            icon={<QuoteIcon size={13} aria-hidden="true" />}
            onClick={() => {
              setEditingQuote(null);
              setQuoteModalOpen(true);
            }}
          >
            Add Quote
          </Button>
          <Link to={`/journal?userBookId=${userBookId}`}>
            <Button size="small" type="link" icon={<ExternalLink size={13} aria-hidden="true" />}>
              Full Journal
            </Button>
          </Link>
        </Space>
      }
    >
      <Space orientation="vertical" size="small" style={{ width: '100%' }}>
        {notes.length === 0 && quotes.length === 0 ? (
          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
            No private notes or short quotes saved for this book yet.
          </Typography.Text>
        ) : null}

        {notes.map((note) => (
          <div
            key={note.id}
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              background: 'var(--surface-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <Space wrap size={[4, 4]}>
                <Tag color={NOTE_TYPE_COLORS[note.noteType]}>{NOTE_TYPE_LABELS[note.noteType]}</Tag>
                <Tag>{note.visibility === 'public' ? 'Shared' : 'Private'}</Tag>
                {note.chapter ? <Tag>{note.chapter}</Tag> : null}
                {note.page !== null && note.page !== undefined ? <Tag>p. {note.page}</Tag> : null}
              </Space>
              <Space size="small">
                <Button
                  size="small"
                  type="text"
                  aria-label="Edit note"
                  icon={<Pencil size={13} aria-hidden="true" />}
                  onClick={() => {
                    setEditingNote(note);
                    setNoteModalOpen(true);
                  }}
                />
                <Popconfirm
                  title="Delete this note?"
                  onConfirm={() => deleteNoteMutation.mutateAsync(note.id)}
                >
                  <Button
                    size="small"
                    type="text"
                    danger
                    aria-label="Delete note"
                    icon={<Trash2 size={13} aria-hidden="true" />}
                  />
                </Popconfirm>
              </Space>
            </div>
            {note.title ? (
              <Typography.Text strong style={{ display: 'block', marginTop: '4px' }}>
                {note.title}
              </Typography.Text>
            ) : null}
            <Typography.Paragraph style={{ margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>
              {note.content}
            </Typography.Paragraph>
          </div>
        ))}

        {quotes.map((quote) => (
          <div
            key={quote.id}
            style={{
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              borderLeft: '3px solid var(--color-gold)',
              borderTop: '1px solid var(--color-border)',
              borderRight: '1px solid var(--color-border)',
              borderBottom: '1px solid var(--color-border)',
              background: 'var(--surface-card)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <Space wrap size={[4, 4]}>
                <Tag color="gold">Quote</Tag>
                <Tag>{quote.visibility === 'public' ? 'Shared' : 'Private'}</Tag>
                {quote.page !== null && quote.page !== undefined ? <Tag>p. {quote.page}</Tag> : null}
              </Space>
              <Space size="small">
                <Button
                  size="small"
                  type="text"
                  aria-label="Generate quote card"
                  icon={<Sparkles size={13} aria-hidden="true" />}
                  onClick={() => setCardQuote(quote)}
                />
                <Button
                  size="small"
                  type="text"
                  aria-label="Edit quote"
                  icon={<Pencil size={13} aria-hidden="true" />}
                  onClick={() => {
                    setEditingQuote(quote);
                    setQuoteModalOpen(true);
                  }}
                />
                <Popconfirm
                  title="Delete this quote?"
                  onConfirm={() => deleteQuoteMutation.mutateAsync(quote.id)}
                >
                  <Button
                    size="small"
                    type="text"
                    danger
                    aria-label="Delete quote"
                    icon={<Trash2 size={13} aria-hidden="true" />}
                  />
                </Popconfirm>
              </Space>
            </div>
            <blockquote
              style={{
                margin: '4px 0 0',
                fontFamily: "Georgia, 'Noto Serif Malayalam', serif",
                whiteSpace: 'pre-wrap',
              }}
            >
              “{quote.excerpt}”
            </blockquote>
            {quote.personalNote ? (
              <Typography.Text type="secondary" style={{ display: 'block', marginTop: '4px', fontSize: 'var(--text-xs)' }}>
                Reflection: {quote.personalNote}
              </Typography.Text>
            ) : null}
          </div>
        ))}
      </Space>

      <NoteEditorModal
        open={noteModalOpen}
        initialNote={editingNote}
        lockedUserBookId={userBookId}
        defaultCycleId={activeCycleId}
        defaultSessionId={activeSessionId}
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
        lockedUserBookId={userBookId}
        defaultCycleId={activeCycleId}
        defaultSessionId={activeSessionId}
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
    </Card>
  );
}
