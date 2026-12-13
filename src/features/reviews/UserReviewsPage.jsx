import { Button, Card, Rate, Space, Statistic, Tag, Typography } from 'antd';
import { ArrowLeft, Eye, EyeOff, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useUserReviewsInfiniteQuery } from './useReviews.js';

export function UserReviewsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const reviewsQuery = useUserReviewsInfiniteQuery(id, { limit: 12 });

  const firstPage = reviewsQuery.data?.pages?.[0]?.data;
  const profile = firstPage?.profile;
  const summary = firstPage?.summary || { totalReviews: 0, averageRatingGiven: 0 };

  useDocumentTitle(profile?.username ? `${profile.username}'s Reviews — Readora` : 'Reader Reviews');

  const allReviews = [];
  const seen = new Set();
  for (const page of reviewsQuery.data?.pages || []) {
    for (const r of page?.data?.reviews || []) {
      if (!seen.has(r.id)) {
        seen.add(r.id);
        allReviews.push(r);
      }
    }
  }

  const toggleReveal = (reviewId) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(reviewId)) next.delete(reviewId);
      else next.add(reviewId);
      return next;
    });
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap>
        <Button icon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => navigate(-1)}>
          Back
        </Button>
        {id ? (
          <Button onClick={() => navigate(`/users/${id}/library`)}>Public Library</Button>
        ) : null}
      </Space>

      {reviewsQuery.isLoading ? (
        <LoadingState message="Loading reader reviews..." />
      ) : reviewsQuery.isError ? (
        <ErrorState
          title="Reviews unavailable"
          description={
            reviewsQuery.error?.message ||
            'This reader profile is private or hidden due to block settings.'
          }
          onRetry={() => reviewsQuery.refetch()}
        />
      ) : (
        <>
          <Card>
            <Space orientation="vertical" size="small" style={{ width: '100%' }}>
              <Space align="center" wrap>
                <User size={18} aria-hidden="true" />
                <Typography.Title level={2} style={{ margin: 0 }}>
                  {profile?.username || 'Reader'}&rsquo;s Reviews
                </Typography.Title>
                <Tag color={profile?.profileVisibility === 'public' ? 'green' : 'default'}>
                  {profile?.profileVisibility || 'private'}
                </Tag>
              </Space>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '12px',
                  marginTop: '8px',
                }}
              >
                <Statistic title="Active Reviews" value={summary.totalReviews} />
                <Statistic title="Average Rating Given" value={summary.averageRatingGiven} suffix="/ 5" />
              </div>
            </Space>
          </Card>

          {allReviews.length === 0 ? (
            <EmptyState
              showCozyCorner={false}
              title="No public reviews posted yet"
              description="Reviews published by this reader appear here."
            />
          ) : (
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              {allReviews.map((review) => {
                const isRevealed = revealedIds.has(review.id);
                const hideBody = Boolean(review.containsSpoiler && !isRevealed);
                return (
                  <Card key={review.id} size="small">
                    <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <Link to={`/books/${review.bookId}`}>
                          <Typography.Text strong>
                            {review.book?.title || 'Book Review'}
                          </Typography.Text>
                        </Link>
                        <Space>
                          <Rate disabled value={review.rating} style={{ fontSize: '14px' }} />
                          <Tag color="gold">{review.rating} / 5</Tag>
                          {review.containsSpoiler ? <Tag color="warning">Contains Spoiler</Tag> : null}
                        </Space>
                      </div>

                      {review.text ? (
                        hideBody ? (
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              gap: '8px',
                              padding: '8px 10px',
                              borderRadius: 'var(--radius-sm)',
                              background: 'var(--color-plaster)',
                            }}
                          >
                            <Typography.Text type="secondary">
                              Spoiler hidden by default.
                            </Typography.Text>
                            <Button
                              size="small"
                              icon={<Eye size={13} aria-hidden="true" />}
                              onClick={() => toggleReveal(review.id)}
                            >
                              Reveal Spoiler
                            </Button>
                          </div>
                        ) : (
                          <div>
                            <Typography.Paragraph style={{ marginBottom: review.containsSpoiler ? '6px' : 0 }}>
                              {review.text}
                            </Typography.Paragraph>
                            {review.containsSpoiler ? (
                              <Button
                                size="small"
                                icon={<EyeOff size={13} aria-hidden="true" />}
                                onClick={() => toggleReveal(review.id)}
                              >
                                Hide Spoiler
                              </Button>
                            ) : null}
                          </div>
                        )
                      ) : null}
                    </Space>
                  </Card>
                );
              })}

              {reviewsQuery.hasNextPage ? (
                <Button
                  onClick={() => reviewsQuery.fetchNextPage()}
                  loading={reviewsQuery.isFetchingNextPage}
                >
                  Load More Reviews
                </Button>
              ) : null}
            </Space>
          )}
        </>
      )}
    </Space>
  );
}
