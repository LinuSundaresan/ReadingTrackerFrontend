import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Progress,
  Rate,
  Select,
  Space,
  Switch,
  Tag,
  Typography,
} from 'antd';
import {
  Ban,
  Eye,
  EyeOff,
  Flag,
  MessageSquare,
  Pencil,
  Star,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useMeQuery } from '../auth/useAuth.js';
import {
  REPORT_REASON_OPTIONS,
  useBlockUserMutation,
  useBookReviewsInfiniteQuery,
  useCreateReviewMutation,
  useDeleteReviewMutation,
  useLikeReviewMutation,
  useReportReviewMutation,
  useUpdateReviewMutation,
} from './useReviews.js';

function ReviewCard({
  review,
  currentUserId,
  isRevealed,
  onToggleReveal,
  onLike,
  onStartEdit,
  onDelete,
  onOpenReport,
  onBlockAuthor,
  isMutating = false,
}) {
  const isOwner = Boolean(currentUserId && String(review.userId) === String(currentUserId));
  const hideBody = Boolean(review.containsSpoiler && !isRevealed);

  return (
    <Card size="small" data-testid={`review-card-${review.id}`}>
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
          <Space wrap size="small">
            <Link to={`/users/${review.userId}/reviews`}>
              <Typography.Text strong>{review.author?.username || 'Reader'}</Typography.Text>
            </Link>
            <Rate disabled value={review.rating} style={{ fontSize: '14px' }} />
            <Tag color="gold">{review.rating} / 5</Tag>
            {review.containsSpoiler ? <Tag color="warning">Contains Spoiler</Tag> : null}
            {review.editedAt ? <Tag>Edited</Tag> : null}
          </Space>

          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
            {review.createdAt ? new Date(review.createdAt).toLocaleDateString() : ''}
          </Typography.Text>
        </div>

        {review.text ? (
          hideBody ? (
            <div
              data-testid={`spoiler-shield-${review.id}`}
              style={{
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--color-plaster)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <Typography.Text type="secondary">
                Spoiler warning: review details are hidden by default.
              </Typography.Text>
              <Button
                size="small"
                icon={<Eye size={13} aria-hidden="true" />}
                onClick={() => onToggleReveal(review.id)}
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
                  onClick={() => onToggleReveal(review.id)}
                >
                  Hide Spoiler
                </Button>
              ) : null}
            </div>
          )
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
            Rating only (no written review).
          </Typography.Text>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <Space wrap size="small">
            <Button
              size="small"
              type={review.likedByMe ? 'primary' : 'default'}
              aria-pressed={review.likedByMe}
              icon={<ThumbsUp size={13} aria-hidden="true" />}
              disabled={!currentUserId || isMutating}
              onClick={() => onLike(review)}
            >
              Helpful ({review.likesCount})
            </Button>

            {!isOwner && currentUserId ? (
              <>
                <Button
                  size="small"
                  icon={<Flag size={13} aria-hidden="true" />}
                  disabled={isMutating}
                  onClick={() => onOpenReport(review)}
                >
                  Report
                </Button>
                <Button
                  size="small"
                  danger
                  icon={<Ban size={13} aria-hidden="true" />}
                  disabled={isMutating}
                  onClick={() => onBlockAuthor(review.userId)}
                >
                  Block User
                </Button>
              </>
            ) : null}
          </Space>

          {isOwner ? (
            <Space size="small">
              <Button
                size="small"
                icon={<Pencil size={13} aria-hidden="true" />}
                onClick={() => onStartEdit(review)}
              >
                Edit
              </Button>
              <Button
                size="small"
                danger
                icon={<Trash2 size={13} aria-hidden="true" />}
                loading={isMutating}
                onClick={() => onDelete(review.id)}
              >
                Delete
              </Button>
            </Space>
          ) : null}
        </div>
      </Space>
    </Card>
  );
}

export function BookReviewsSection({ bookId }) {
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [sort, setSort] = useState('newest');
  const [ratingInput, setRatingInput] = useState(5);
  const [textInput, setTextInput] = useState('');
  const [containsSpoiler, setContainsSpoiler] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState('');
  const [revealedIds, setRevealedIds] = useState(() => new Set());
  const [feedback, setFeedback] = useState(null);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('unmarked_spoiler');
  const [reportDetails, setReportDetails] = useState('');

  const reviewsQuery = useBookReviewsInfiniteQuery(bookId, { sort, limit: 10 });
  const createMutation = useCreateReviewMutation(bookId);
  const updateMutation = useUpdateReviewMutation(bookId);
  const deleteMutation = useDeleteReviewMutation(bookId);
  const likeMutation = useLikeReviewMutation();
  const reportMutation = useReportReviewMutation();
  const blockMutation = useBlockUserMutation();

  const firstPageData = reviewsQuery.data?.pages?.[0]?.data;
  const ratingStats = firstPageData?.ratingStats || {
    averageRating: 0,
    ratingsCount: 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  };
  const myReview = firstPageData?.myReview || null;

  const allReviews = [];
  const seenReviewIds = new Set();
  for (const page of reviewsQuery.data?.pages || []) {
    for (const r of page?.data?.reviews || []) {
      if (!seenReviewIds.has(r.id)) {
        seenReviewIds.add(r.id);
        allReviews.push(r);
      }
    }
  }

  const handleToggleReveal = (reviewId) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(reviewId)) next.delete(reviewId);
      else next.add(reviewId);
      return next;
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (editingReviewId) {
        await updateMutation.mutateAsync({
          reviewId: editingReviewId,
          rating: ratingInput,
          text: textInput.trim() || null,
          containsSpoiler,
        });
        setEditingReviewId('');
        setFeedback({ type: 'success', text: 'Your review was updated.' });
      } else {
        await createMutation.mutateAsync({
          rating: ratingInput,
          text: textInput.trim() || null,
          containsSpoiler,
        });
        setTextInput('');
        setContainsSpoiler(false);
        setFeedback({ type: 'success', text: 'Your review was published.' });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to save review.' });
    }
  };

  const handleStartEdit = (rev) => {
    setEditingReviewId(rev.id);
    setRatingInput(rev.rating);
    setTextInput(rev.text || '');
    setContainsSpoiler(Boolean(rev.containsSpoiler));
    setFeedback(null);
  };

  const handleDelete = async (reviewId) => {
    setFeedback(null);
    try {
      await deleteMutation.mutateAsync(reviewId);
      if (editingReviewId === reviewId) {
        setEditingReviewId('');
        setTextInput('');
        setContainsSpoiler(false);
      }
      setFeedback({ type: 'info', text: 'Your review was deleted.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to delete review.' });
    }
  };

  const handleLike = async (review) => {
    try {
      await likeMutation.mutateAsync({
        reviewId: review.id,
        currentlyLiked: Boolean(review.likedByMe),
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update helpful vote.' });
    }
  };

  const handleBlockAuthor = async (userId) => {
    setFeedback(null);
    try {
      await blockMutation.mutateAsync(userId);
      setFeedback({
        type: 'info',
        text: 'User blocked. Their reviews are now hidden from your view.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to block user.' });
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    setFeedback(null);
    try {
      await reportMutation.mutateAsync({
        reviewId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || null,
      });
      setReportTarget(null);
      setReportDetails('');
      setFeedback({ type: 'success', text: 'Report submitted for moderation review.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to submit report.' });
    }
  };

  const showComposer = currentUserId && (!myReview || editingReviewId);

  return (
    <Card
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={17} aria-hidden="true" />
          Ratings &amp; Reviews ({ratingStats.ratingsCount})
        </span>
      }
      extra={
        <Select
          size="small"
          aria-label="Sort reviews"
          value={sort}
          onChange={setSort}
          style={{ width: '155px' }}
          options={[
            { value: 'newest', label: 'Newest First' },
            { value: 'helpful', label: 'Most Helpful' },
            { value: 'highest', label: 'Highest Rating' },
            { value: 'lowest', label: 'Lowest Rating' },
          ]}
        />
      }
    >
      <Space orientation="vertical" size="large" style={{ width: '100%' }}>
        {/* Aggregate Rating Breakdown */}
        <div
          data-testid="book-rating-summary"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            alignItems: 'center',
          }}
        >
          <div>
            <Space align="baseline">
              <Typography.Title level={2} style={{ margin: 0 }}>
                {ratingStats.ratingsCount > 0 ? ratingStats.averageRating.toFixed(2) : '0.00'}
              </Typography.Title>
              <Typography.Text type="secondary">/ 5</Typography.Text>
            </Space>
            <div>
              <Rate disabled allowHalf value={ratingStats.averageRating} />
            </div>
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {ratingStats.ratingsCount} {ratingStats.ratingsCount === 1 ? 'review' : 'reviews'}
            </Typography.Text>
          </div>

          <Space orientation="vertical" size={2} style={{ width: '100%' }}>
            {[5, 4, 3, 2, 1].map((star) => {
              const cnt = Number(ratingStats.distribution?.[star] || 0);
              const pct =
                ratingStats.ratingsCount > 0
                  ? Math.round((cnt / ratingStats.ratingsCount) * 100)
                  : 0;
              return (
                <div
                  key={star}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px' }}
                >
                  <span style={{ width: '28px', display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                    {star}
                    <Star size={11} aria-hidden="true" />
                  </span>
                  <Progress percent={pct} showInfo={false} size="small" style={{ flex: 1, margin: 0 }} />
                  <span style={{ width: '24px', textAlign: 'right' }}>{cnt}</span>
                </div>
              );
            })}
          </Space>
        </div>

        {feedback ? (
          <Alert
            type={feedback.type}
            showIcon
            title={feedback.text}
            closable
            onClose={() => setFeedback(null)}
          />
        ) : null}

        {/* Write or Edit Own Review */}
        {showComposer ? (
          <Card size="small" style={{ background: 'var(--color-plaster)' }}>
            <form onSubmit={handleSubmitReview}>
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                <Typography.Text strong>
                  {editingReviewId ? 'Edit Your Review' : 'Rate & Review This Book'}
                </Typography.Text>
                <Space wrap align="center">
                  <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Your Rating:</Typography.Text>
                  <Rate
                    aria-label="Your star rating"
                    value={ratingInput}
                    onChange={(val) => {
                      if (val >= 1) setRatingInput(val);
                    }}
                  />
                  <Tag color="gold">{ratingInput} / 5</Tag>
                </Space>
                <Input.TextArea
                  rows={3}
                  aria-label="Review text"
                  placeholder="Optional thoughts about this book..."
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  maxLength={5000}
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <Space size="small">
                    <Switch
                      size="small"
                      aria-label="Contains spoilers"
                      checked={containsSpoiler}
                      onChange={setContainsSpoiler}
                    />
                    <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                      Hide text as spoiler by default
                    </Typography.Text>
                  </Space>
                  <Space>
                    {editingReviewId ? (
                      <Button
                        size="small"
                        onClick={() => {
                          setEditingReviewId('');
                          setTextInput('');
                          setContainsSpoiler(false);
                        }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                    <Button
                      size="small"
                      type="primary"
                      htmlType="submit"
                      loading={createMutation.isPending || updateMutation.isPending}
                    >
                      {editingReviewId ? 'Save Review' : 'Publish Review'}
                    </Button>
                  </Space>
                </div>
              </Space>
            </form>
          </Card>
        ) : null}

        {/* Review List */}
        {reviewsQuery.isLoading ? (
          <LoadingState message="Loading reader reviews..." />
        ) : reviewsQuery.isError ? (
          <ErrorState
            title="Unable to load reviews"
            description={reviewsQuery.error?.message}
            onRetry={() => reviewsQuery.refetch()}
          />
        ) : allReviews.length === 0 ? (
          <EmptyState
            showCozyCorner={false}
            title="No reviews yet"
            description="Be the first reader to leave a rating or review for this book."
          />
        ) : (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            {allReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                currentUserId={currentUserId}
                isRevealed={revealedIds.has(review.id)}
                onToggleReveal={handleToggleReveal}
                onLike={handleLike}
                onStartEdit={handleStartEdit}
                onDelete={handleDelete}
                onOpenReport={setReportTarget}
                onBlockAuthor={handleBlockAuthor}
                isMutating={
                  deleteMutation.isPending ||
                  likeMutation.isPending ||
                  blockMutation.isPending
                }
              />
            ))}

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
      </Space>

      <Modal
        open={Boolean(reportTarget)}
        title="Report Review"
        onCancel={() => {
          setReportTarget(null);
          setReportDetails('');
        }}
        onOk={handleSubmitReport}
        okText="Submit Report"
        confirmLoading={reportMutation.isPending}
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Text strong style={{ display: 'block', marginBottom: '4px' }}>
              Reason
            </Typography.Text>
            <Select
              aria-label="Report reason"
              value={reportReason}
              onChange={setReportReason}
              options={REPORT_REASON_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <Typography.Text strong style={{ display: 'block', marginBottom: '4px' }}>
              Details (optional)
            </Typography.Text>
            <Input.TextArea
              rows={3}
              aria-label="Report details"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Provide context for moderators..."
              maxLength={1000}
            />
          </div>
        </Space>
      </Modal>
    </Card>
  );
}
