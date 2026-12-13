import { Alert, Button, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { useReadingCyclesQuery } from '../reading/useReadingCycles.js';
import { useSessionsQuery } from '../reading/useReadingSessions.js';

function NoteEditorBody({
  initialNote,
  books,
  lockedUserBookId,
  defaultCycleId,
  defaultSessionId,
  onSubmit,
  onCancel,
  isPending,
}) {
  const [userBookId, setUserBookId] = useState(
    () => initialNote?.userBookId || lockedUserBookId || books[0]?.id || '',
  );
  const [noteType, setNoteType] = useState(() => initialNote?.noteType || 'note');
  const [title, setTitle] = useState(() => initialNote?.title || '');
  const [content, setContent] = useState(() => initialNote?.content || '');
  const [chapter, setChapter] = useState(() => initialNote?.chapter || '');
  const [page, setPage] = useState(() => initialNote?.page ?? null);
  const [tagsText, setTagsText] = useState(() => (initialNote?.tags || []).join(', '));
  const [visibility, setVisibility] = useState(() => initialNote?.visibility || 'private');
  const [readingCycleId, setReadingCycleId] = useState(
    () => initialNote?.readingCycleId || defaultCycleId || null,
  );
  const [readingSessionId, setReadingSessionId] = useState(
    () => initialNote?.readingSessionId || defaultSessionId || null,
  );
  const [formError, setFormError] = useState('');

  const cyclesQuery = useReadingCyclesQuery({ userBookId, enabled: Boolean(userBookId) });
  const sessionsQuery = useSessionsQuery({ cycleId: readingCycleId || '', limit: 15 });
  const cycles = cyclesQuery.data?.data?.cycles || [];
  const sessions = (sessionsQuery.data?.data?.sessions || []).filter(
    (s) => !userBookId || s.userBookId === userBookId,
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!userBookId) {
      setFormError('Select a book from your library.');
      return;
    }
    if (!content.trim()) {
      setFormError('Write your note or reflection.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        ...(initialNote ? {} : { userBookId }),
        noteType,
        title: title.trim() || null,
        content: content.trim(),
        chapter: chapter.trim() || null,
        page: page === null || page === '' ? null : Number(page),
        tags,
        visibility,
        readingCycleId: readingCycleId || null,
        readingSessionId: readingSessionId || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to save note.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        {!lockedUserBookId && !initialNote ? (
          <div>
            <label htmlFor="note-book-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Book
            </label>
            <Select
              id="note-book-select"
              aria-label="Note book"
              value={userBookId || undefined}
              onChange={(val) => {
                setUserBookId(val);
                setReadingCycleId(null);
                setReadingSessionId(null);
              }}
              style={{ width: '100%' }}
              options={books.map((b) => ({
                value: b.id,
                label: b.book?.title || 'Untitled',
              }))}
            />
          </div>
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="note-type-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Entry Type
            </label>
            <Select
              id="note-type-select"
              aria-label="Entry type"
              value={noteType}
              onChange={setNoteType}
              style={{ width: '100%' }}
              options={[
                { value: 'note', label: 'Reading Note' },
                { value: 'reflection', label: 'Personal Reflection' },
                { value: 'summary', label: 'Book / Chapter Summary' },
              ]}
            />
          </div>

          <div>
            <label htmlFor="note-vis-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Privacy
            </label>
            <Select
              id="note-vis-select"
              aria-label="Note privacy"
              value={visibility}
              onChange={setVisibility}
              style={{ width: '100%' }}
              options={[
                { value: 'private', label: 'Private (Default)' },
                { value: 'public', label: 'Shareable Reflection' },
              ]}
            />
          </div>
        </div>

        <div>
          <label htmlFor="note-title-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Heading (optional)
          </label>
          <Input
            id="note-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Monsoon metaphor in Chapter 3"
          />
        </div>

        <div>
          <label htmlFor="note-content-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Note / Reflection Content
          </label>
          <Input.TextArea
            id="note-content-input"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your thoughts, takeaways, or chapter summary..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="note-chapter-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Chapter (optional)
            </label>
            <Input
              id="note-chapter-input"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Chapter 4"
            />
          </div>
          <div>
            <label htmlFor="note-page-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Page (optional)
            </label>
            <InputNumber
              id="note-page-input"
              min={0}
              max={100000}
              style={{ width: '100%' }}
              value={page}
              onChange={setPage}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="note-cycle-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Reading Cycle (optional)
            </label>
            <Select
              id="note-cycle-select"
              allowClear
              placeholder="None"
              value={readingCycleId || undefined}
              onChange={(val) => setReadingCycleId(val || null)}
              style={{ width: '100%' }}
              options={cycles.map((c) => ({
                value: c.id,
                label: `Cycle #${c.cycleNumber} (${c.status})`,
              }))}
            />
          </div>
          <div>
            <label htmlFor="note-session-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Session (optional)
            </label>
            <Select
              id="note-session-select"
              allowClear
              placeholder="None"
              value={readingSessionId || undefined}
              onChange={(val) => setReadingSessionId(val || null)}
              style={{ width: '100%' }}
              options={sessions.map((s) => ({
                value: s.id,
                label: `${new Date(s.startedAt).toLocaleDateString()} (${Math.round((s.durationSeconds || 0) / 60)}m)`,
              }))}
            />
          </div>
        </div>

        <div>
          <label htmlFor="note-tags-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Tags (comma-separated)
          </label>
          <Input
            id="note-tags-input"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="malayalam, symbolism, character-arc"
          />
        </div>

        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
          HTML markup and scripts are stripped automatically; notes render strictly as plain text.
        </Typography.Text>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            {initialNote ? 'Save Note Changes' : 'Save Note'}
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function NoteEditorModal({
  open,
  initialNote = null,
  books = [],
  lockedUserBookId = '',
  defaultCycleId = null,
  defaultSessionId = null,
  onSubmit,
  onCancel,
  isPending = false,
}) {
  return (
    <Modal
      open={open}
      title={initialNote ? 'Edit Reading Note' : 'Add Reading Note'}
      onCancel={onCancel}
      footer={null}
      destroyOnHidden
      width={600}
    >
      {open ? (
        <NoteEditorBody
          key={initialNote?.id || lockedUserBookId || 'new-note'}
          initialNote={initialNote}
          books={books}
          lockedUserBookId={lockedUserBookId}
          defaultCycleId={defaultCycleId}
          defaultSessionId={defaultSessionId}
          onSubmit={onSubmit}
          onCancel={onCancel}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
