import { Alert, Button, Card, Select, Space, Tag, Typography } from 'antd';
import { BookOpen, Dices } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState } from '../../components/StateViews.jsx';
import { GENRE_OPTIONS, LANGUAGE_OPTIONS } from '../onboarding/preferencesOptions.js';
import { MOOD_OPTIONS, useSpinUnreadRouletteMutation } from './useDiscovery.js';

export function UnreadRoulettePanel() {
  const navigate = useNavigate();
  const [mood, setMood] = useState('');
  const [genre, setGenre] = useState('');
  const [language, setLanguage] = useState('');
  const [lastResult, setLastResult] = useState(null);

  const rouletteMutation = useSpinUnreadRouletteMutation();

  const handleSpin = async () => {
    const res = await rouletteMutation.mutateAsync({
      mood,
      genre,
      language,
      excludeUserBookId: lastResult?.picked?.userBookId || '',
    });
    setLastResult(res?.data || null);
  };

  const picked = lastResult?.picked || null;

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card size="small" aria-label="Unread shelf roulette controls">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={4} style={{ margin: 0 }}>
              Unread-Shelf Roulette
            </Typography.Title>
            <Typography.Text type="secondary">
              Pick your next read directly from your own Want to Read shelf — never from dismissed
              or DNF titles.
            </Typography.Text>
          </div>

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
              placeholder="Optional mood"
              aria-label="Roulette mood filter"
            />
            <Select
              allowClear
              value={genre || undefined}
              onChange={(val) => setGenre(val || '')}
              options={GENRE_OPTIONS}
              placeholder="Optional genre"
              aria-label="Roulette genre filter"
            />
            <Select
              allowClear
              value={language || undefined}
              onChange={(val) => setLanguage(val || '')}
              options={LANGUAGE_OPTIONS}
              placeholder="Optional language"
              aria-label="Roulette language filter"
            />
          </div>

          <Button
            type="primary"
            icon={<Dices size={16} aria-hidden="true" />}
            loading={rouletteMutation.isPending}
            onClick={handleSpin}
          >
            {picked ? 'Spin Again' : 'Spin Unread Shelf'}
          </Button>

          {rouletteMutation.isError ? (
            <Alert
              type="error"
              showIcon
              title={rouletteMutation.error?.message || 'Unable to spin unread shelf.'}
            />
          ) : null}
        </Space>
      </Card>

      {lastResult && !picked ? (
        <EmptyState
          showCozyCorner={false}
          title="No unread books match those filters"
          description="Add a book to Want to Read or clear the mood/genre/language filters."
        />
      ) : null}

      {picked ? (
        <Card data-testid="roulette-picked-card">
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <BookCoverArt
              cover={picked.book?.primaryEdition?.cover}
              title={picked.book?.title}
              authorName={picked.book?.authors?.[0]?.name}
              width={92}
              height={138}
            />
            <div style={{ flex: '1 1 240px', minWidth: 0 }}>
              <Tag color="gold" style={{ marginBottom: '6px' }}>
                Roulette Pick ({lastResult.eligibleCount} unread candidates)
              </Tag>
              <Link to={`/books/${picked.book?.id}`}>
                <Typography.Title level={3} style={{ marginTop: 0, marginBottom: '4px' }}>
                  {picked.book?.title}
                </Typography.Title>
              </Link>
              <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '10px' }}>
                {(picked.book?.authors || []).map((a) => a.name).join(', ')}
              </Typography.Text>

              <Space wrap style={{ marginBottom: '12px' }}>
                {(picked.book?.languages || []).map((lang) => (
                  <Tag key={lang}>{lang}</Tag>
                ))}
                {(picked.book?.genres || []).map((g) => (
                  <Tag key={g} color="green">
                    {g}
                  </Tag>
                ))}
              </Space>

              <Space wrap>
                <Button
                  type="primary"
                  icon={<BookOpen size={15} aria-hidden="true" />}
                  onClick={() => navigate(`/read?bookId=${picked.book?.id}`)}
                >
                  Start Reading
                </Button>
                <Button onClick={() => navigate(`/books/${picked.book?.id}`)}>
                  View Details &amp; Editions
                </Button>
              </Space>
            </div>
          </div>
        </Card>
      ) : null}
    </Space>
  );
}
