import { Alert, Button, Card, Input, Space, Tag, Typography } from 'antd';
import {
  Award,
  Ban,
  Bookmark,
  BookOpen,
  Flag,
  Heart,
  Lightbulb,
  MessageCircle,
  PartyPopper,
  Star,
  ThumbsUp,
  Trash2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  useCreateCommentMutation,
  useDeleteCommentMutation,
  useDeletePostMutation,
  usePostCommentsInfiniteQuery,
  useReactPostMutation,
  useSavePostMutation,
} from './useSocial.js';

const TYPE_META = {
  text: { label: 'Reader Post', color: 'default' },
  finished_book: { label: 'Finished Book', color: 'green' },
  milestone: { label: 'Milestone Unlocked', color: 'gold' },
  review: { label: 'Review Activity', color: 'blue' },
};

const REACTION_BUTTONS = [
  { type: 'like', label: 'Like', Icon: ThumbsUp },
  { type: 'celebrate', label: 'Celebrate', Icon: PartyPopper },
  { type: 'insightful', label: 'Insightful', Icon: Lightbulb },
  { type: 'love', label: 'Love', Icon: Heart },
];

export function PostCard({
  post,
  currentUserId,
  onOpenReport,
  onMuteUser,
  onBlockUser,
  isSafetyPending = false,
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentError, setCommentError] = useState(null);

  const deletePostMutation = useDeletePostMutation();
  const reactMutation = useReactPostMutation();
  const saveMutation = useSavePostMutation();
  const createCommentMutation = useCreateCommentMutation();
  const deleteCommentMutation = useDeleteCommentMutation();

  const commentsQuery = usePostCommentsInfiniteQuery(post.id, { enabled: commentsOpen, limit: 15 });

  const isOwner = Boolean(currentUserId && String(post.authorId) === String(currentUserId));
  const typeMeta = TYPE_META[post.type] || TYPE_META.text;

  const allComments = [];
  const seenComments = new Set();
  for (const page of commentsQuery.data?.pages || []) {
    for (const c of page?.data?.comments || []) {
      if (!seenComments.has(c.id)) {
        seenComments.add(c.id);
        allComments.push(c);
      }
    }
  }

  const handleToggleReaction = async (reactionType) => {
    const remove = post.myReaction === reactionType;
    try {
      await reactMutation.mutateAsync({ postId: post.id, type: reactionType, remove });
    } catch {
      // surfaced cleanly if needed
    }
  };

  const handleToggleSave = async () => {
    try {
      await saveMutation.mutateAsync({ postId: post.id, save: !post.savedByMe });
    } catch {
      // handled cleanly
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    setCommentError(null);
    const trimmed = commentText.trim();
    if (!trimmed) {
      setCommentError('Write a comment before posting.');
      return;
    }
    try {
      await createCommentMutation.mutateAsync({ postId: post.id, text: trimmed });
      setCommentText('');
      setCommentsOpen(true);
    } catch (err) {
      setCommentError(err?.message || 'Unable to post comment.');
    }
  };

  return (
    <Card size="small" data-testid={`social-post-${post.id}`}>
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
            <Typography.Text strong>
              {post.author?.username || 'Reader'}
            </Typography.Text>
            <Tag color={typeMeta.color}>{typeMeta.label}</Tag>
            <Tag>{post.audience}</Tag>
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {post.createdAt ? new Date(post.createdAt).toLocaleString() : ''}
            </Typography.Text>
          </Space>

          <Space wrap size="small">
            <Link to={`/users/${post.authorId}/reviews`}>Reviews</Link>
            <Link to={`/users/${post.authorId}/library`}>Library</Link>
          </Space>
        </div>

        {post.type === 'milestone' && post.metadata?.badgeTitle ? (
          <Tag icon={<Award size={12} aria-hidden="true" />} color="gold">
            Badge: {post.metadata.badgeTitle}
          </Tag>
        ) : null}

        {post.bookId && post.metadata?.bookTitle ? (
          <div>
            <Link to={`/books/${post.bookId}`}>
              <Tag icon={<BookOpen size={12} aria-hidden="true" />} color="green">
                {post.metadata.bookTitle}
              </Tag>
            </Link>
            {post.metadata?.rating ? (
              <Tag icon={<Star size={12} aria-hidden="true" />} color="gold">
                {post.metadata.rating} / 5
              </Tag>
            ) : null}
            {post.metadata?.containsSpoiler ? <Tag color="warning">Contains Spoiler</Tag> : null}
          </div>
        ) : null}

        {post.text ? <Typography.Paragraph style={{ marginBottom: 0 }}>{post.text}</Typography.Paragraph> : null}

        {Array.isArray(post.attachments) && post.attachments.length > 0 ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
              gap: '8px',
            }}
          >
            {post.attachments.map((att, idx) => (
              <img
                key={`${att.url}-${idx}`}
                src={att.url}
                alt={att.alt || 'Shared reading attachment'}
                style={{
                  width: '100%',
                  maxHeight: '180px',
                  objectFit: 'cover',
                  borderRadius: '6px',
                  border: '1px solid var(--border-subtle)',
                }}
              />
            ))}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            paddingTop: '4px',
          }}
        >
          <Space wrap size="small">
            {REACTION_BUTTONS.map(({ type, label, Icon }) => {
              const count = Number(post.reactionBreakdown?.[type] || 0);
              const active = post.myReaction === type;
              return (
                <Button
                  key={type}
                  size="small"
                  type={active ? 'primary' : 'default'}
                  aria-pressed={active}
                  icon={<Icon size={13} aria-hidden="true" />}
                  disabled={reactMutation.isPending}
                  onClick={() => handleToggleReaction(type)}
                >
                  {label} ({count})
                </Button>
              );
            })}

            <Button
              size="small"
              icon={<MessageCircle size={13} aria-hidden="true" />}
              aria-expanded={commentsOpen}
              onClick={() => setCommentsOpen((prev) => !prev)}
            >
              Comments ({post.commentsCount})
            </Button>

            <Button
              size="small"
              type={post.savedByMe ? 'primary' : 'default'}
              aria-pressed={post.savedByMe}
              icon={<Bookmark size={13} aria-hidden="true" />}
              loading={saveMutation.isPending}
              onClick={handleToggleSave}
            >
              {post.savedByMe ? 'Saved' : 'Save'}
            </Button>
          </Space>

          <Space wrap size="small">
            {isOwner ? (
              <Button
                size="small"
                danger
                icon={<Trash2 size={13} aria-hidden="true" />}
                loading={deletePostMutation.isPending}
                onClick={() => deletePostMutation.mutate(post.id)}
              >
                Delete
              </Button>
            ) : (
              <>
                <Button
                  size="small"
                  icon={<Flag size={13} aria-hidden="true" />}
                  onClick={() => onOpenReport({ targetType: 'post', targetId: post.id })}
                >
                  Report
                </Button>
                <Button
                  size="small"
                  icon={<VolumeX size={13} aria-hidden="true" />}
                  disabled={isSafetyPending}
                  onClick={() => onMuteUser(post.authorId)}
                >
                  Mute
                </Button>
                <Button
                  size="small"
                  danger
                  icon={<Ban size={13} aria-hidden="true" />}
                  disabled={isSafetyPending}
                  onClick={() => onBlockUser(post.authorId)}
                >
                  Block
                </Button>
              </>
            )}
          </Space>
        </div>

        {commentsOpen ? (
          <div
            style={{
              padding: '10px',
              borderRadius: '6px',
              background: 'var(--color-plaster)',
            }}
          >
            <Space orientation="vertical" size="small" style={{ width: '100%' }}>
              {commentError ? <Alert type="error" showIcon title={commentError} /> : null}

              <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
                <Input
                  size="small"
                  aria-label="Write a comment"
                  placeholder="Write a respectful comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={1500}
                />
                <Button
                  size="small"
                  type="primary"
                  htmlType="submit"
                  loading={createCommentMutation.isPending}
                >
                  Comment
                </Button>
              </form>

              {commentsQuery.isLoading ? (
                <Typography.Text type="secondary">Loading comments...</Typography.Text>
              ) : allComments.length === 0 ? (
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  No comments yet.
                </Typography.Text>
              ) : (
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  {allComments.map((c) => {
                    const isCommentOwner = Boolean(
                      currentUserId && String(c.authorId) === String(currentUserId),
                    );
                    return (
                      <div
                        key={c.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: '8px',
                          borderBottom: '1px solid var(--border-subtle)',
                          paddingBottom: '6px',
                        }}
                      >
                        <div>
                          <Typography.Text strong style={{ marginRight: '6px' }}>
                            {c.author?.username || 'Reader'}
                          </Typography.Text>
                          <Typography.Text>{c.text}</Typography.Text>
                        </div>
                        <Space size="small">
                          {isCommentOwner ? (
                            <Button
                              size="small"
                              type="text"
                              danger
                              aria-label="Delete comment"
                              onClick={() =>
                                deleteCommentMutation.mutate({ commentId: c.id, postId: post.id })
                              }
                            >
                              Delete
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              type="text"
                              onClick={() =>
                                onOpenReport({ targetType: 'comment', targetId: c.id })
                              }
                            >
                              Report
                            </Button>
                          )}
                        </Space>
                      </div>
                    );
                  })}
                  {commentsQuery.hasNextPage ? (
                    <Button
                      size="small"
                      onClick={() => commentsQuery.fetchNextPage()}
                      loading={commentsQuery.isFetchingNextPage}
                    >
                      Load More Comments
                    </Button>
                  ) : null}
                </Space>
              )}
            </Space>
          </div>
        ) : null}
      </Space>
    </Card>
  );
}
