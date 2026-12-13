import { Alert, Button, Card, Descriptions, List, Select, Space, Tag, Typography } from 'antd';
import { ArrowLeft, BookOpen, CheckCircle2, ExternalLink, Layers, Sparkles, XCircle } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import { BookJournalSection } from '../journal/BookJournalSection.jsx';
import { AddToLibraryButton } from '../library/AddToLibraryButton.jsx';
import {
  useAddBookToShelfMutation,
  useAddMyBookMutation,
  useMyBooksQuery,
  useMyShelvesQuery,
  useUpdateMyBookMutation,
} from '../library/useLibrary.js';
import {
  useBookDetailQuery,
  useBookEditionsQuery,
  useReviewBookMutation,
} from './useCatalogue.js';
import { BookReviewsSection } from '../reviews/BookReviewsSection.jsx';
import { useSimilarBooksQuery } from './useDiscovery.js';

export function BookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const bookQuery = useBookDetailQuery(id);
  const editionsQuery = useBookEditionsQuery(id);
  const myBooksQuery = useMyBooksQuery({ limit: 100 });
  const myShelvesQuery = useMyShelvesQuery();
  const similarQuery = useSimilarBooksQuery(id, { limit: 6 });
  const reviewMutation = useReviewBookMutation(id);
  const updateBookMutation = useUpdateMyBookMutation();
  const addMyBookMutation = useAddMyBookMutation();
  const addBookToShelfMutation = useAddBookToShelfMutation();

  const [chosenEditionId, setChosenEditionId] = useState(null);
  const [chosenShelfId, setChosenShelfId] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);

  const book = bookQuery.data?.data?.book;
  const affiliateLinks = bookQuery.data?.data?.affiliateLinks ?? [];
  const editions = editionsQuery.data?.data?.editions ?? bookQuery.data?.data?.editions ?? [];
  const relatedBooks = bookQuery.data?.data?.relatedBooks ?? [];
  const similarBooks = similarQuery.data?.data?.items ?? [];
  const shelves = myShelvesQuery.data?.data?.shelves ?? [];
  const primaryEdition = editions[0] || null;
  const isAdmin = meQuery.data?.data?.user?.role === 'admin';
  const ownedLibraryEntry = (myBooksQuery.data?.data?.items || []).find(
    (entry) => entry.bookId === book?.id,
  );
  const activeEditionId =
    chosenEditionId || ownedLibraryEntry?.selectedEditionId || primaryEdition?.id || null;
  const activeEdition = editions.find((ed) => ed.id === activeEditionId) || primaryEdition;
  const effectiveShelfId = chosenShelfId || shelves[0]?.id || null;

  const handleSaveSelectedEdition = async () => {
    if (!ownedLibraryEntry || !activeEditionId) return;
    setActionNotice(null);
    try {
      await updateBookMutation.mutateAsync({
        id: ownedLibraryEntry.id,
        selectedEditionId: activeEditionId,
      });
      setActionNotice({ type: 'success', text: 'Selected edition updated on your library entry.' });
    } catch (err) {
      setActionNotice({ type: 'error', text: err?.message || 'Unable to update selected edition.' });
    }
  };

  const handleAddToShelf = async () => {
    if (!effectiveShelfId || !book?.id) return;
    setActionNotice(null);
    try {
      if (ownedLibraryEntry) {
        await addBookToShelfMutation.mutateAsync({
          shelfId: effectiveShelfId,
          userBookId: ownedLibraryEntry.id,
        });
      } else {
        await addMyBookMutation.mutateAsync({
          bookId: book.id,
          selectedEditionId: activeEditionId,
          status: 'want_to_read',
          shelfIds: [effectiveShelfId],
        });
      }
      const shelfName = shelves.find((s) => s.id === effectiveShelfId)?.name || 'shelf';
      setActionNotice({ type: 'success', text: `Added to shelf "${shelfName}".` });
    } catch (err) {
      setActionNotice({ type: 'error', text: err?.message || 'Unable to add book to shelf.' });
    }
  };

  useDocumentTitle(book?.title || 'Book Details');

  if (bookQuery.isLoading) {
    return <LoadingState message="Loading book details..." />;
  }

  if (bookQuery.isError) {
    return (
      <ErrorState
        title="Unable to load book details"
        description={bookQuery.error?.message}
        onRetry={() => bookQuery.refetch()}
      />
    );
  }

  if (!book) return null;

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Button
        icon={<ArrowLeft size={16} aria-hidden="true" />}
        onClick={() => navigate('/discover')}
      >
        Back to Discover
      </Button>

      <Card>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <BookCoverArt
            cover={activeEdition?.cover}
            title={book.title}
            authorName={book.authors?.[0]?.name}
            width={130}
            height={190}
          />
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              {book.title}
            </Typography.Title>
            {book.subtitle && (
              <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '8px' }}>
                {book.subtitle}
              </Typography.Text>
            )}
            <div style={{ marginBottom: '12px' }}>
              By{' '}
              {book.authors?.map((author, index) => (
                <span key={author.id}>
                  {index > 0 ? ', ' : ''}
                  <Link to={`/authors/${author.id}`}>{author.name}</Link>
                  {author.nationalityVerified && author.country ? ` (${author.country})` : ''}
                </span>
              ))}
            </div>
            <Space wrap style={{ marginBottom: '12px' }}>
              {book.languages?.map((lang) => (
                <Tag key={lang}>{lang}</Tag>
              ))}
              {book.genres?.map((genre) => (
                <Tag key={genre} color="green">
                  {genre}
                </Tag>
              ))}
              {(book.moods || []).map((moodKey) => (
                <Tag key={moodKey} color="purple">
                  Mood: {moodKey}
                </Tag>
              ))}
              {book.isRegionalSubmission && <Tag color="gold">Regional / Malayalam</Tag>}
              {book.ratingStats?.ratingsCount > 0 ? (
                <Tag color="gold">
                  {Number(book.ratingStats.averageRating).toFixed(1)} ★ ({book.ratingStats.ratingsCount})
                </Tag>
              ) : null}
              <Tag color={book.reviewStatus === 'approved' ? 'success' : 'warning'}>
                {book.reviewStatus}
              </Tag>
            </Space>
            {book.description && (
              <Typography.Paragraph>{book.description}</Typography.Paragraph>
            )}
            <Typography.Text type="secondary" style={{ fontSize: '12px', display: 'block', marginBottom: '12px' }}>
              Metadata source: {book.attribution?.provider} • Cover license:{' '}
              {activeEdition?.cover?.license || 'original_fallback'} (
              {activeEdition?.cover?.attribution || 'Readora Original Fallback Cover'})
            </Typography.Text>

            <Space orientation="vertical" size="small" style={{ width: '100%' }}>
              {editions.length > 0 ? (
                <Space wrap size="small">
                  <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
                    Edition:
                  </Typography.Text>
                  <Select
                    size="small"
                    aria-label="Choose book edition"
                    value={activeEditionId}
                    onChange={setChosenEditionId}
                    style={{ minWidth: '240px' }}
                    options={editions.map((ed) => ({
                      value: ed.id,
                      label: `${ed.format} · ${ed.language}${ed.pageCount ? ` · ${ed.pageCount}p` : ''}${ed.publisher ? ` · ${ed.publisher}` : ''}`,
                    }))}
                  />
                  {ownedLibraryEntry &&
                  activeEditionId &&
                  activeEditionId !== ownedLibraryEntry.selectedEditionId ? (
                    <Button
                      size="small"
                      loading={updateBookMutation.isPending}
                      onClick={handleSaveSelectedEdition}
                    >
                      Save Edition
                    </Button>
                  ) : null}
                </Space>
              ) : null}

              <Space wrap>
                <AddToLibraryButton
                  bookId={book.id}
                  selectedEditionId={activeEditionId}
                  isInLibrary={Boolean(ownedLibraryEntry)}
                  size="middle"
                />
                {shelves.length > 0 ? (
                  <Space size={6}>
                    <Select
                      size="middle"
                      aria-label="Choose shelf for book"
                      value={effectiveShelfId}
                      onChange={setChosenShelfId}
                      style={{ minWidth: '150px' }}
                      options={shelves.map((s) => ({ value: s.id, label: s.name }))}
                    />
                    <Button
                      icon={<Layers size={15} aria-hidden="true" />}
                      loading={addBookToShelfMutation.isPending || addMyBookMutation.isPending}
                      onClick={handleAddToShelf}
                    >
                      Add to Shelf
                    </Button>
                  </Space>
                ) : null}
                <Button
                  icon={<BookOpen size={15} aria-hidden="true" />}
                  onClick={() => navigate(`/read?bookId=${book.id}`)}
                >
                  Track Reading / Cycles
                </Button>
              </Space>

              {actionNotice ? (
                <Alert
                  type={actionNotice.type}
                  showIcon
                  title={actionNotice.text}
                  closable
                  onClose={() => setActionNotice(null)}
                />
              ) : null}
            </Space>
          </div>
        </div>
      </Card>

      {isAdmin && book.reviewStatus === 'pending_review' && (
        <Alert
          type="info"
          showIcon
          title="Admin Catalogue Review"
          description="This manual/regional submission is pending approval."
          action={
            <Space>
              <Button
                size="small"
                type="primary"
                icon={<CheckCircle2 size={14} aria-hidden="true" />}
                loading={reviewMutation.isPending}
                onClick={() => reviewMutation.mutate({ reviewStatus: 'approved' })}
              >
                Approve
              </Button>
              <Button
                size="small"
                danger
                icon={<XCircle size={14} aria-hidden="true" />}
                loading={reviewMutation.isPending}
                onClick={() => reviewMutation.mutate({ reviewStatus: 'rejected' })}
              >
                Reject
              </Button>
            </Space>
          }
        />
      )}

      <Card title={`Editions (${editions.length})`}>
        <List
          dataSource={editions}
          renderItem={(edition) => (
            <List.Item>
              <Descriptions column={{ xs: 1, sm: 2 }} size="small" style={{ width: '100%' }}>
                <Descriptions.Item label="Title">{edition.title}</Descriptions.Item>
                <Descriptions.Item label="Format">{edition.format}</Descriptions.Item>
                <Descriptions.Item label="Language">{edition.language}</Descriptions.Item>
                <Descriptions.Item label="ISBN-13">{edition.isbn13 ?? '—'}</Descriptions.Item>
                <Descriptions.Item label="ISBN-10">{edition.isbn10 ?? '—'}</Descriptions.Item>
                <Descriptions.Item label="Publisher">{edition.publisher ?? '—'}</Descriptions.Item>
                <Descriptions.Item label="Pages">{edition.pageCount ?? '—'}</Descriptions.Item>
                <Descriptions.Item label="Audio Duration (sec)">
                  {edition.audioDurationSeconds ?? '—'}
                </Descriptions.Item>
              </Descriptions>
            </List.Item>
          )}
        />
      </Card>

      {affiliateLinks.length > 0 ? (
        <Card size="small" title="External Purchase & Independent Bookshop Links">
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            <Alert
              type="info"
              showIcon
              title="Affiliate Link Disclosure"
              description={affiliateLinks[0].disclosureText}
            />
            <Space wrap>
              {affiliateLinks.map((link) => (
                <a
                  key={link.partner}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                >
                  <Button icon={<ExternalLink size={14} aria-hidden="true" />}>
                    {link.label} (Affiliate)
                  </Button>
                </a>
              ))}
            </Space>
          </Space>
        </Card>
      ) : null}

      {ownedLibraryEntry ? (
        <BookJournalSection
          userBookId={ownedLibraryEntry.id}
          bookTitle={book.title}
          compact
        />
      ) : null}

      <BookReviewsSection bookId={book.id} />

      {similarBooks.length > 0 && (
        <Card
          title={
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Sparkles size={16} aria-hidden="true" />
              Similar Books
            </span>
          }
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
              gap: '12px',
            }}
          >
            {similarBooks.map((sim) => (
              <Card key={sim.id} size="small">
                <Link to={`/books/${sim.id}`}>
                  <Typography.Text strong>{sim.title}</Typography.Text>
                </Link>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  {sim.authors?.map((a) => a.name).join(', ')}
                </div>
                <Space wrap size={[4, 4]}>
                  {(sim.reasons || []).map((reason) => (
                    <Tag key={reason} color="green">
                      {reason}
                    </Tag>
                  ))}
                </Space>
              </Card>
            ))}
          </div>
        </Card>
      )}

      {relatedBooks.length > 0 && (
        <Card title="Related Books">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {relatedBooks.map((rel) => (
              <Card key={rel.id} size="small">
                <Link to={`/books/${rel.id}`}>
                  <Typography.Text strong>{rel.title}</Typography.Text>
                </Link>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {rel.authors?.map((a) => a.name).join(', ')}
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}
    </Space>
  );
}
