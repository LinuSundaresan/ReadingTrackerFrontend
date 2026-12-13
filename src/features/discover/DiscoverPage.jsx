import { Alert, Button, Card, Input, Pagination, Select, Space, Tabs, Tag, Typography } from 'antd';
import { BookPlus, Dices, ExternalLink, Globe2, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { AddToLibraryButton } from '../library/AddToLibraryButton.jsx';
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '../onboarding/preferencesOptions.js';
import { DiscoveryRecommendationsPanel } from './DiscoveryRecommendationsPanel.jsx';
import { ManualBookModal } from './ManualBookModal.jsx';
import { ReadingPassportPanel } from './ReadingPassportPanel.jsx';
import { UnreadRoulettePanel } from './UnreadRoulettePanel.jsx';
import { useBookSearchQuery, useCreateBookMutation } from './useCatalogue.js';
import { MOOD_OPTIONS } from './useDiscovery.js';

export function DiscoverPage() {
  useDocumentTitle('Discover & Recommendations — Readora');
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('search');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [language, setLanguage] = useState('');
  const [genre, setGenre] = useState('');
  const [mood, setMood] = useState('');
  const [source, setSource] = useState('all');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const searchQuery = useBookSearchQuery({ q, language, genre, mood, source, page, limit: 12 });
  const createBookMutation = useCreateBookMutation();

  const localItems = searchQuery.data?.data?.localItems ?? [];
  const externalItems = searchQuery.data?.data?.externalItems ?? [];
  const pagination = searchQuery.data?.meta?.pagination;
  const providers = searchQuery.data?.meta?.providers;

  const degradedProviders = Object.entries(providers || {})
    .filter(([, info]) => info?.status === 'unavailable' || info?.status === 'timeout')
    .map(([name]) => name);

  const handleImportExternal = async (candidate) => {
    try {
      const response = await createBookMutation.mutateAsync({
        title: candidate.title,
        subtitle: candidate.subtitle,
        authors: candidate.authors,
        description: candidate.description,
        language: candidate.languages?.[0] || 'English',
        languages: candidate.languages,
        genres: candidate.genres,
        publishedYear: candidate.publishedYear,
        isbn: candidate.isbn13 || candidate.isbn10 || null,
        publisher: candidate.publisher,
        publishedDate: candidate.publishedDate,
        pageCount: candidate.pageCount,
        format: candidate.format || 'paperback',
        source: candidate.source,
        externalIds: candidate.externalIds,
        attribution: {
          provider: candidate.attribution?.provider,
          externalUrl: candidate.attribution?.externalUrl || null,
        },
        ...(candidate.cover?.url
          ? {
              cover: {
                url: candidate.cover.url,
                source: candidate.cover.source,
                license: candidate.cover.license,
                attribution: candidate.cover.attribution,
              },
            }
          : {}),
      });
      navigate(`/books/${response.data.book.id}`);
    } catch {
      // Surfacing via createBookMutation.error
    }
  };

  const searchTabContent = (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Input.Search
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onSearch={(val) => {
              setPage(1);
              setQ(val.trim());
            }}
            placeholder="Search by ISBN-10/13, title, or author"
            enterButton={
              <span>
                <Search size={14} aria-hidden="true" style={{ marginRight: '4px' }} />
                Search
              </span>
            }
            aria-label="Search books by ISBN, title, or author"
            allowClear
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '12px',
            }}
          >
            <Select
              allowClear
              value={language || undefined}
              onChange={(val) => {
                setPage(1);
                setLanguage(val || '');
              }}
              options={LANGUAGE_OPTIONS}
              placeholder="Filter by language"
              aria-label="Filter by language"
            />
            <Select
              allowClear
              value={genre || undefined}
              onChange={(val) => {
                setPage(1);
                setGenre(val || '');
              }}
              options={GENRE_OPTIONS}
              placeholder="Filter by genre"
              aria-label="Filter by genre"
            />
            <Select
              allowClear
              value={mood || undefined}
              onChange={(val) => {
                setPage(1);
                setMood(val || '');
              }}
              options={MOOD_OPTIONS}
              placeholder="Filter by mood"
              aria-label="Filter by mood"
            />
            <Select
              value={source}
              onChange={(val) => {
                setPage(1);
                setSource(val);
              }}
              options={[
                { label: 'Local + External Providers', value: 'all' },
                { label: 'Local Catalogue Only', value: 'local' },
              ]}
              aria-label="Catalogue source filter"
            />
          </div>
        </Space>
      </Card>

      {degradedProviders.length > 0 && (
        <Alert
          type="warning"
          showIcon
          title="External catalogue provider unavailable"
          description={`Showing local catalogue results while ${degradedProviders.join(', ')} could not be reached.`}
        />
      )}

      {createBookMutation.isError && (
        <Alert
          type="error"
          showIcon
          title={createBookMutation.error?.code || 'Import error'}
          description={createBookMutation.error?.message}
        />
      )}

      {searchQuery.isLoading ? (
        <LoadingState message="Searching catalogue and editions..." />
      ) : searchQuery.isError ? (
        <ErrorState
          title="Catalogue search failed"
          description={searchQuery.error?.message}
          onRetry={() => searchQuery.refetch()}
        />
      ) : localItems.length === 0 && externalItems.length === 0 ? (
        <EmptyState
          title="No matching books found"
          description="Try another ISBN, title, or author — or add a Malayalam/regional book manually."
          actionLabel="Add Manual / Regional Book"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <>
          {localItems.length > 0 && (
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                Local Catalogue ({pagination?.total ?? localItems.length})
              </Typography.Title>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '16px',
                }}
              >
                {localItems.map((book) => (
                  <Card key={book.id} size="small">
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      <BookCoverArt
                        cover={book.primaryEdition?.cover}
                        title={book.title}
                        authorName={book.authors?.[0]?.name}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Link to={`/books/${book.id}`}>
                          <Typography.Title level={5} style={{ marginBottom: '4px' }}>
                            {book.title}
                          </Typography.Title>
                        </Link>
                        <div style={{ marginBottom: '6px' }}>
                          {book.authors?.map((author, index) => (
                            <span key={author.id}>
                              {index > 0 ? ', ' : ''}
                              <Link to={`/authors/${author.id}`}>{author.name}</Link>
                            </span>
                          ))}
                        </div>
                        <Space wrap size={[4, 4]}>
                          {book.languages?.map((lang) => (
                            <Tag key={lang}>{lang}</Tag>
                          ))}
                          {book.primaryEdition?.isbn13 && (
                            <Tag color="blue">ISBN {book.primaryEdition.isbn13}</Tag>
                          )}
                          {book.reviewStatus === 'pending_review' && (
                            <Tag color="warning">Pending Review</Tag>
                          )}
                        </Space>
                        <div style={{ marginTop: '10px' }}>
                          <AddToLibraryButton
                            bookId={book.id}
                            selectedEditionId={book.primaryEdition?.id || null}
                          />
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              {pagination && pagination.total > pagination.limit && (
                <Pagination
                  current={pagination.page}
                  pageSize={pagination.limit}
                  total={pagination.total}
                  onChange={(nextPage) => setPage(nextPage)}
                />
              )}
            </Space>
          )}

          {externalItems.length > 0 && (
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                External Provider Matches
              </Typography.Title>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '16px',
                }}
              >
                {externalItems.map((item, idx) => (
                  <Card
                    key={`${item.source}-${item.isbn13 || item.title}-${idx}`}
                    size="small"
                  >
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      <BookCoverArt
                        cover={item.cover}
                        title={item.title}
                        authorName={item.authors?.[0]}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <Typography.Title level={5} style={{ marginBottom: '4px' }}>
                          {item.title}
                        </Typography.Title>
                        <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '6px' }}>
                          {item.authors?.join(', ')}
                        </Typography.Text>
                        <Space wrap size={[4, 4]} style={{ marginBottom: '8px' }}>
                          <Tag color="purple">{item.attribution?.provider || item.source}</Tag>
                          {item.isbn13 && <Tag>ISBN {item.isbn13}</Tag>}
                        </Space>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <Button
                            size="small"
                            type="primary"
                            onClick={() => handleImportExternal(item)}
                            loading={createBookMutation.isPending}
                          >
                            Save to Catalogue
                          </Button>
                          {item.attribution?.externalUrl && (
                            <a
                              href={item.attribution.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Source <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </Space>
          )}
        </>
      )}
    </Space>
  );

  const discoverTabs = [
    {
      key: 'search',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Search size={14} aria-hidden="true" />
          Catalogue Search
        </span>
      ),
      children: searchTabContent,
    },
    {
      key: 'recommendations',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={14} aria-hidden="true" />
          For You &amp; Trending
        </span>
      ),
      children: activeTab === 'recommendations' ? <DiscoveryRecommendationsPanel /> : null,
    },
    {
      key: 'roulette',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Dices size={14} aria-hidden="true" />
          Unread Roulette
        </span>
      ),
      children: activeTab === 'roulette' ? <UnreadRoulettePanel /> : null,
    },
    {
      key: 'passport',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Globe2 size={14} aria-hidden="true" />
          Reading Passport
        </span>
      ),
      children: activeTab === 'passport' ? <ReadingPassportPanel /> : null,
    },
  ];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Typography.Title level={2} style={{ marginBottom: '4px' }}>
            Discover Books
          </Typography.Title>
          <Typography.Text type="secondary">
            Search the local catalogue first by ISBN, title, or author, explore rule-based picks,
            or spin your unread shelf.
          </Typography.Text>
        </div>

        <Button
          type="primary"
          icon={<BookPlus size={16} aria-hidden="true" />}
          onClick={() => setModalOpen(true)}
        >
          Add Manual / Regional Book
        </Button>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={discoverTabs}
      />

      <ManualBookModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(created) => {
          if (created?.book?.id) {
            navigate(`/books/${created.book.id}`);
          }
        }}
      />
    </Space>
  );
}
