import { Alert, Button, Card, Select, Space, Switch, Tag, Typography } from 'antd';
import { EyeOff, Flame, RotateCcw, Sparkles, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { AddToLibraryButton } from '../library/AddToLibraryButton.jsx';
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '../onboarding/preferencesOptions.js';
import {
  MOOD_OPTIONS,
  useAddBookExclusionMutation,
  useDiscoveryFeedQuery,
  useRemoveBookExclusionMutation,
  useUpdateDiscoveryPreferencesMutation,
} from './useDiscovery.js';

function BookSuggestionCard({ book, showDismiss = false, onDismiss, isDismissing = false }) {
  return (
    <Card size="small" data-testid={`discovery-book-${book.id}`}>
      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
        <BookCoverArt
          cover={book.primaryEdition?.cover}
          title={book.title}
          authorName={book.authors?.[0]?.name}
          width={68}
          height={100}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/books/${book.id}`}>
            <Typography.Title level={5} style={{ marginBottom: '2px' }}>
              {book.title}
            </Typography.Title>
          </Link>
          <div style={{ marginBottom: '6px', fontSize: 'var(--text-xs)' }}>
            {book.authors?.map((a, idx) => (
              <span key={a.id}>
                {idx > 0 ? ', ' : ''}
                <Link to={`/authors/${a.id}`}>{a.name}</Link>
              </span>
            ))}
          </div>

          <Space wrap size={[4, 4]} style={{ marginBottom: '8px' }}>
            {(book.reasons || []).map((reason) => (
              <Tag key={reason} color="green">
                {reason}
              </Tag>
            ))}
            {(book.languages || []).slice(0, 2).map((lang) => (
              <Tag key={lang}>{lang}</Tag>
            ))}
          </Space>

          <Space wrap size="small">
            <AddToLibraryButton
              bookId={book.id}
              selectedEditionId={book.primaryEdition?.id || null}
            />
            {showDismiss ? (
              <Button
                size="small"
                icon={<EyeOff size={13} aria-hidden="true" />}
                loading={isDismissing}
                onClick={() => onDismiss?.(book.id)}
              >
                Exclude Title
              </Button>
            ) : null}
          </Space>
        </div>
      </div>
    </Card>
  );
}

export function DiscoveryRecommendationsPanel() {
  const [mood, setMood] = useState('');
  const [genre, setGenre] = useState('');
  const [language, setLanguage] = useState('');

  const feedQuery = useDiscoveryFeedQuery({ mood, genre, language, limit: 12 });
  const addExclusionMutation = useAddBookExclusionMutation();
  const removeExclusionMutation = useRemoveBookExclusionMutation();
  const updatePrefsMutation = useUpdateDiscoveryPreferencesMutation();

  if (feedQuery.isLoading) {
    return <LoadingState message="Loading personalized discovery, trending, and new arrivals..." />;
  }

  if (feedQuery.isError) {
    return (
      <ErrorState
        title="Unable to load discovery feed"
        description={feedQuery.error?.message}
        onRetry={() => feedQuery.refetch()}
      />
    );
  }

  const data = feedQuery.data?.data || {};
  const optedOut = Boolean(data.optedOut);
  const isColdStart = Boolean(data.isColdStart);
  const personalized = Array.isArray(data.personalized) ? data.personalized : [];
  const trending = Array.isArray(data.trending) ? data.trending : [];
  const newBooks = Array.isArray(data.newBooks) ? data.newBooks : [];
  const settings = data.discoverySettings || {
    personalizedEnabled: true,
    excludeFromPublicAggregates: false,
    excludedBookIds: [],
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {/* Filters & Privacy / Opt-Out Controls */}
      <Card size="small" aria-label="Discovery filters and recommendation controls">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '12px',
            }}
          >
            <Select
              allowClear
              value={mood || undefined}
              onChange={(val) => setMood(val || '')}
              options={MOOD_OPTIONS}
              placeholder="Filter by mood"
              aria-label="Filter discovery by mood"
            />
            <Select
              allowClear
              value={genre || undefined}
              onChange={(val) => setGenre(val || '')}
              options={GENRE_OPTIONS}
              placeholder="Filter by genre"
              aria-label="Filter discovery by genre"
            />
            <Select
              allowClear
              value={language || undefined}
              onChange={(val) => setLanguage(val || '')}
              options={LANGUAGE_OPTIONS}
              placeholder="Filter by language"
              aria-label="Filter discovery by language"
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '18px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Space wrap>
              <Space size="small">
                <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                  Personalized Recommendations:
                </Typography.Text>
                <Switch
                  size="small"
                  aria-label="Toggle personalized recommendations"
                  checked={settings.personalizedEnabled !== false}
                  loading={updatePrefsMutation.isPending}
                  onChange={(checked) =>
                    updatePrefsMutation.mutate({ personalizedEnabled: checked })
                  }
                />
              </Space>

              <Space size="small">
                <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                  Exclude my public shelves from Trending aggregates:
                </Typography.Text>
                <Switch
                  size="small"
                  aria-label="Exclude from public trending aggregates"
                  checked={Boolean(settings.excludeFromPublicAggregates)}
                  loading={updatePrefsMutation.isPending}
                  onChange={(checked) =>
                    updatePrefsMutation.mutate({ excludeFromPublicAggregates: checked })
                  }
                />
              </Space>
            </Space>

            {settings.excludedBookIds?.length > 0 ? (
              <Button
                size="small"
                icon={<RotateCcw size={13} aria-hidden="true" />}
                onClick={() => removeExclusionMutation.mutate(settings.excludedBookIds[0])}
              >
                Restore Excluded Title ({settings.excludedBookIds.length})
              </Button>
            ) : null}
          </div>
        </Space>
      </Card>

      {/* Personalized For You */}
      <Space orientation="vertical" size="small" style={{ width: '100%' }}>
        <Space align="center">
          <Sparkles size={17} aria-hidden="true" />
          <Typography.Title level={4} style={{ margin: 0 }}>
            For You
          </Typography.Title>
          {isColdStart ? <Tag color="blue">Cold-Start Starter Picks</Tag> : null}
        </Space>

        {optedOut ? (
          <Alert
            type="info"
            showIcon
            title="Personalized recommendations are turned off"
            description="You opted out of personalized suggestions. You can still search the catalogue, spin Unread Roulette, or re-enable suggestions above anytime."
          />
        ) : personalized.length === 0 ? (
          <EmptyState
            showCozyCorner={false}
            title="No personalized matches for current filters"
            description="Clear one of the mood, genre, or language filters — or add books to the catalogue."
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '14px',
            }}
          >
            {personalized.map((book) => (
              <BookSuggestionCard
                key={book.id}
                book={book}
                showDismiss
                onDismiss={(id) => addExclusionMutation.mutate(id)}
                isDismissing={addExclusionMutation.isPending}
              />
            ))}
          </div>
        )}
      </Space>

      {/* Trending on Public Shelves */}
      <Space orientation="vertical" size="small" style={{ width: '100%' }}>
        <Space align="center">
          <TrendingUp size={17} aria-hidden="true" />
          <Typography.Title level={4} style={{ margin: 0 }}>
            Trending Across Public Shelves
          </Typography.Title>
        </Space>
        {trending.length === 0 ? (
          <Alert
            type="info"
            showIcon
            title="No public trending activity yet"
            description="Trending highlights appear once readers place books on explicitly public shelves or public virtual libraries."
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '14px',
            }}
          >
            {trending.map((book) => (
              <BookSuggestionCard
                key={`trend-${book.id}`}
                book={book}
                showDismiss
                onDismiss={(id) => addExclusionMutation.mutate(id)}
                isDismissing={addExclusionMutation.isPending}
              />
            ))}
          </div>
        )}
      </Space>

      {/* New Releases Where Metadata Available */}
      {newBooks.length > 0 ? (
        <Space orientation="vertical" size="small" style={{ width: '100%' }}>
          <Space align="center">
            <Flame size={17} aria-hidden="true" />
            <Typography.Title level={4} style={{ margin: 0 }}>
              New &amp; Recent Editions
            </Typography.Title>
          </Space>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
              gap: '14px',
            }}
          >
            {newBooks.map((book) => (
              <BookSuggestionCard key={`new-${book.id}`} book={book} />
            ))}
          </div>
        </Space>
      ) : null}
    </Space>
  );
}
