import { Alert, Button, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { useReadingCyclesQuery } from '../reading/useReadingCycles.js';
import { useSessionsQuery } from '../reading/useReadingSessions.js';
import { QUOTE_CARD_THEMES } from './useJournal.js';

const MAX_EXCERPT = 600;

function QuoteEditorBody({
  initialQuote,
  books,
  lockedUserBookId,
  defaultCycleId,
  defaultSessionId,
  onSubmit,
  onCancel,
  isPending,
}) {
  const [userBookId, setUserBookId] = useState(
    () => initialQuote?.userBookId || lockedUserBookId || books[0]?.id || '',
  );
  const [excerpt, setExcerpt] = useState(() => initialQuote?.excerpt || '');
  const [personalNote, setPersonalNote] = useState(() => initialQuote?.personalNote || '');
  const [chapter, setChapter] = useState(() => initialQuote?.chapter || '');
  const [page, setPage] = useState(() => initialQuote?.page ?? null);
  const [tagsText, setTagsText] = useState(() => (initialQuote?.tags || []).join(', '));
  const [cardTheme, setCardTheme] = useState(() => initialQuote?.cardTheme || 'cozy_plaster');
  const [visibility, setVisibility] = useState(() => initialQuote?.visibility || 'private');
  const [readingCycleId, setReadingCycleId] = useState(
    () => initialQuote?.readingCycleId || defaultCycleId || null,
  );
  const [readingSessionId, setReadingSessionId] = useState(
    () => initialQuote?.readingSessionId || defaultSessionId || null,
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
    if (!excerpt.trim()) {
      setFormError('Enter a short permitted quote excerpt.');
      return;
    }
    if (excerpt.trim().length > MAX_EXCERPT) {
      setFormError(`Keep excerpts short (${MAX_EXCERPT} characters max) without bulk text reproduction.`);
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        ...(initialQuote ? {} : { userBookId }),
        excerpt: excerpt.trim(),
        personalNote: personalNote.trim() || null,
        chapter: chapter.trim() || null,
        page: page === null || page === '' ? null : Number(page),
        tags,
        cardTheme,
        visibility,
        readingCycleId: readingCycleId || null,
        readingSessionId: readingSessionId || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to save quote.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        {!lockedUserBookId && !initialQuote ? (
          <div>
            <label htmlFor="quote-book-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Book
            </label>
            <Select
              id="quote-book-select"
              aria-label="Quote book"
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

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
            <label htmlFor="quote-excerpt-input" style={{ fontWeight: 600 }}>
              Permitted Short Excerpt
            </label>
            <Typography.Text
              type={excerpt.length > MAX_EXCERPT ? 'danger' : 'secondary'}
              style={{ fontSize: 'var(--text-xs)' }}
            >
              {excerpt.length} / {MAX_EXCERPT} chars
            </Typography.Text>
          </div>
          <Input.TextArea
            id="quote-excerpt-input"
            rows={3}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Paste or type a short memorable line (up to 600 chars)..."
          />
        </div>

        <div>
          <label htmlFor="quote-reflection-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Personal Reflection (optional)
          </label>
          <Input.TextArea
            id="quote-reflection-input"
            rows={2}
            value={personalNote}
            onChange={(e) => setPersonalNote(e.target.value)}
            placeholder="Why this passage stood out to you..."
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="quote-chapter-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Chapter (optional)
            </label>
            <Input
              id="quote-chapter-input"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              placeholder="e.g., Part I"
            />
          </div>
          <div>
            <label htmlFor="quote-page-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Page (optional)
            </label>
            <InputNumber
              id="quote-page-input"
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
            <label htmlFor="quote-theme-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Quote Card Background
            </label>
            <Select
              id="quote-theme-select"
              aria-label="Quote card theme"
              value={cardTheme}
              onChange={setCardTheme}
              style={{ width: '100%' }}
              options={Object.values(QUOTE_CARD_THEMES).map((t) => ({
                value: t.key,
                label: t.label,
              }))}
            />
          </div>

          <div>
            <label htmlFor="quote-vis-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Privacy
            </label>
            <Select
              id="quote-vis-select"
              aria-label="Quote privacy"
              value={visibility}
              onChange={setVisibility}
              style={{ width: '100%' }}
              options={[
                { value: 'private', label: 'Private (Default)' },
                { value: 'public', label: 'Shareable Excerpt' },
              ]}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="quote-cycle-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Reading Cycle (optional)
            </label>
            <Select
              id="quote-cycle-select"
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
            <label htmlFor="quote-session-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Session (optional)
            </label>
            <Select
              id="quote-session-select"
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
          <label htmlFor="quote-tags-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Tags (comma-separated)
          </label>
          <Input
            id="quote-tags-input"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="philosophy, favourite-line"
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            {initialQuote ? 'Save Quote Changes' : 'Save Quote'}
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function QuoteEditorModal({
  open,
  initialQuote = null,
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
      title={initialQuote ? 'Edit Quote' : 'Save Short Quote'}
      onCancel={onCancel}
      footer={null}
      destroyOnHidden
      width={600}
    >
      {open ? (
        <QuoteEditorBody
          key={initialQuote?.id || lockedUserBookId || 'new-quote'}
          initialQuote={initialQuote}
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
