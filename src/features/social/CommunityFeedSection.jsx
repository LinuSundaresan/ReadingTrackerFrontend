import { Alert, Button, Card, Input, Modal, Segmented, Select, Space, Typography } from 'antd';
import { ImagePlus, Send } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useMeQuery } from '../auth/useAuth.js';
import { useBlockUserMutation } from '../reviews/useReviews.js';
import { PostCard } from './PostCard.jsx';
import {
  useCreatePostMutation,
  useFeedInfiniteQuery,
  useMuteUserMutation,
  useReportSocialMutation,
} from './useSocial.js';

const AUDIENCE_OPTIONS = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers Only' },
  { value: 'private', label: 'Private (Only Me)' },
];

const REPORT_REASON_OPTIONS = [
  { value: 'spam', label: 'Spam or self-promotion' },
  { value: 'harassment', label: 'Harassment or abusive language' },
  { value: 'unmarked_spoiler', label: 'Unmarked spoiler' },
  { value: 'inappropriate', label: 'Inappropriate content' },
  { value: 'other', label: 'Other' },
];

export function CommunityFeedSection() {
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [scope, setScope] = useState('following');
  const [postText, setPostText] = useState('');
  const [audience, setAudience] = useState('public');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [composerError, setComposerError] = useState(null);

  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');

  const feedQuery = useFeedInfiniteQuery(scope, { limit: 10 });
  const createPostMutation = useCreatePostMutation();
  const reportMutation = useReportSocialMutation();
  const muteMutation = useMuteUserMutation();
  const blockMutation = useBlockUserMutation();

  const posts = [];
  const seen = new Set();
  for (const page of feedQuery.data?.pages || []) {
    for (const p of page?.data?.posts || []) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        posts.push(p);
      }
    }
  }

  const handleAddAttachment = () => {
    setComposerError(null);
    const trimmed = attachmentUrl.trim();
    if (!trimmed) return;
    if (attachments.length >= 4) {
      setComposerError('Maximum 4 image attachments are allowed per post.');
      return;
    }
    if (!trimmed.startsWith('/assets/') && !/^https?:\/\//i.test(trimmed)) {
      setComposerError('Attachment URL must use http(s) or a valid /assets/ path.');
      return;
    }
    setAttachments((prev) => [
      ...prev,
      { url: trimmed, alt: 'Reader attachment', mimeType: 'image/jpeg', sizeBytes: 0 },
    ]);
    setAttachmentUrl('');
  };

  const handlePublishPost = async (e) => {
    e.preventDefault();
    setComposerError(null);
    if (!postText.trim() && attachments.length === 0) {
      setComposerError('Write a note or add an image attachment before posting.');
      return;
    }
    try {
      await createPostMutation.mutateAsync({
        text: postText.trim() || null,
        audience,
        attachments,
      });
      setPostText('');
      setAttachments([]);
      setAttachmentUrl('');
    } catch (err) {
      setComposerError(err?.message || 'Unable to publish post.');
    }
  };

  const handleSubmitReport = async () => {
    if (!reportTarget) return;
    try {
      await reportMutation.mutateAsync({
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reason: reportReason,
        details: reportDetails.trim() || null,
      });
      setReportTarget(null);
      setReportDetails('');
    } catch {
      // handled cleanly via UI
    }
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card size="small" title="Share a Reading Update">
        <form onSubmit={handlePublishPost}>
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            {composerError ? <Alert type="error" showIcon title={composerError} /> : null}

            <Input.TextArea
              rows={3}
              aria-label="Post text"
              placeholder="Share what you are reading, a reflection, or a book thought..."
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              maxLength={3000}
            />

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <Input
                aria-label="Attachment image URL"
                placeholder="Optional safe image URL (https://... or /assets/...)"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                style={{ flex: '1 1 240px' }}
              />
              <Button
                icon={<ImagePlus size={14} aria-hidden="true" />}
                onClick={handleAddAttachment}
                disabled={attachments.length >= 4}
              >
                Attach ({attachments.length}/4)
              </Button>
            </div>

            {attachments.length > 0 ? (
              <Space wrap size="small">
                {attachments.map((att, idx) => (
                  <Button
                    key={`${att.url}-${idx}`}
                    size="small"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((_, itemIdx) => itemIdx !== idx))
                    }
                  >
                    Remove image #{idx + 1}
                  </Button>
                ))}
              </Space>
            ) : null}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <Select
                aria-label="Post audience"
                value={audience}
                onChange={setAudience}
                options={AUDIENCE_OPTIONS}
                style={{ width: '180px' }}
              />
              <Button
                type="primary"
                htmlType="submit"
                icon={<Send size={14} aria-hidden="true" />}
                loading={createPostMutation.isPending}
              >
                Publish Post
              </Button>
            </div>
          </Space>
        </form>
      </Card>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <Segmented
          aria-label="Feed scope"
          value={scope}
          onChange={setScope}
          options={[
            { label: 'Following', value: 'following' },
            { label: 'Explore', value: 'explore' },
            { label: 'Saved', value: 'saved' },
            { label: 'My Posts', value: 'mine' },
          ]}
        />
      </div>

      {feedQuery.isLoading ? (
        <LoadingState message="Loading reading feed..." />
      ) : feedQuery.isError ? (
        <ErrorState
          title="Unable to load activity feed"
          description={feedQuery.error?.message}
          onRetry={() => feedQuery.refetch()}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No feed updates yet"
          description="Follow fellow readers, browse Explore, or share a reading update above."
        />
      ) : (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              currentUserId={currentUserId}
              onOpenReport={setReportTarget}
              onMuteUser={(uid) => muteMutation.mutate(uid)}
              onBlockUser={(uid) => blockMutation.mutate(uid)}
              isSafetyPending={muteMutation.isPending || blockMutation.isPending}
            />
          ))}

          {feedQuery.hasNextPage ? (
            <Button
              onClick={() => feedQuery.fetchNextPage()}
              loading={feedQuery.isFetchingNextPage}
            >
              Load More Posts
            </Button>
          ) : null}
        </Space>
      )}

      <Modal
        open={Boolean(reportTarget)}
        title="Report Content"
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
              placeholder="Provide moderation details..."
              maxLength={1000}
            />
          </div>
        </Space>
      </Modal>
    </Space>
  );
}
