import { Button, Card, Input, List, Space, Tag, Typography } from 'antd';
import { Ban, Check, Search, UserCheck, UserPlus, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, LoadingState } from '../../components/StateViews.jsx';
import { useBlockUserMutation } from '../reviews/useReviews.js';
import {
  useDiscoverReadersQuery,
  useFollowRequestsQuery,
  useFollowUserMutation,
  useMutesQuery,
  useMuteUserMutation,
  useRespondFollowRequestMutation,
  useUnfollowUserMutation,
  useUnmuteUserMutation,
} from './useSocial.js';

export function ReadersDirectorySection() {
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const readersQuery = useDiscoverReadersQuery(searchQuery);
  const requestsQuery = useFollowRequestsQuery();
  const mutesQuery = useMutesQuery();

  const followMutation = useFollowUserMutation();
  const unfollowMutation = useUnfollowUserMutation();
  const respondMutation = useRespondFollowRequestMutation();
  const muteMutation = useMuteUserMutation();
  const unmuteMutation = useUnmuteUserMutation();
  const blockMutation = useBlockUserMutation();

  const readers = readersQuery.data?.data?.readers || [];
  const incoming = requestsQuery.data?.data?.incoming || [];
  const outgoing = requestsQuery.data?.data?.outgoing || [];
  const mutes = mutesQuery.data?.data?.mutes || [];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card size="small" title="Incoming Follow Requests">
        {requestsQuery.isLoading ? (
          <LoadingState message="Loading follow requests..." />
        ) : incoming.length === 0 ? (
          <Typography.Text type="secondary">No pending incoming follow requests.</Typography.Text>
        ) : (
          <List
            size="small"
            dataSource={incoming}
            renderItem={(reqItem) => (
              <List.Item
                actions={[
                  <Button
                    key="accept"
                    size="small"
                    type="primary"
                    icon={<Check size={13} aria-hidden="true" />}
                    loading={respondMutation.isPending}
                    onClick={() =>
                      respondMutation.mutate({ requestId: reqItem.id, action: 'accept' })
                    }
                  >
                    Accept
                  </Button>,
                  <Button
                    key="reject"
                    size="small"
                    icon={<X size={13} aria-hidden="true" />}
                    loading={respondMutation.isPending}
                    onClick={() =>
                      respondMutation.mutate({ requestId: reqItem.id, action: 'reject' })
                    }
                  >
                    Reject
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={reqItem.requester?.username || reqItem.requesterId}
                  description={`Requested ${new Date(reqItem.createdAt).toLocaleString()}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>

      {outgoing.length > 0 ? (
        <Card size="small" title="Pending Outgoing Requests">
          <List
            size="small"
            dataSource={outgoing}
            renderItem={(reqItem) => (
              <List.Item
                actions={[
                  <Button
                    key="cancel"
                    size="small"
                    onClick={() => unfollowMutation.mutate(reqItem.targetId)}
                  >
                    Cancel Request
                  </Button>,
                ]}
              >
                <List.Item.Meta title={reqItem.target?.username || reqItem.targetId} />
              </List.Item>
            )}
          />
        </Card>
      ) : null}

      <Card size="small" title="Find Readers">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Input.Search
            aria-label="Search readers by username"
            placeholder="Search readers by username..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onSearch={(val) => setSearchQuery(val.trim())}
            enterButton={
              <span>
                <Search size={14} aria-hidden="true" style={{ marginRight: '4px' }} />
                Search
              </span>
            }
            allowClear
          />

          {readersQuery.isLoading ? (
            <LoadingState message="Searching readers..." />
          ) : readers.length === 0 ? (
            <EmptyState
              showCozyCorner={false}
              title="No matching readers"
              description="Try another username or adjust your search."
            />
          ) : (
            <List
              size="small"
              dataSource={readers}
              renderItem={(reader) => {
                const rel = reader.relationship || {};
                return (
                  <List.Item
                    data-testid={`reader-row-${reader.username}`}
                    actions={[
                      rel.isFollowing ? (
                        <Button
                          key="unfollow"
                          size="small"
                          icon={<UserCheck size={13} aria-hidden="true" />}
                          loading={unfollowMutation.isPending}
                          onClick={() => unfollowMutation.mutate(reader.id)}
                        >
                          Following
                        </Button>
                      ) : rel.isRequested ? (
                        <Button
                          key="requested"
                          size="small"
                          loading={unfollowMutation.isPending}
                          onClick={() => unfollowMutation.mutate(reader.id)}
                        >
                          Requested
                        </Button>
                      ) : (
                        <Button
                          key="follow"
                          size="small"
                          type="primary"
                          icon={<UserPlus size={13} aria-hidden="true" />}
                          loading={followMutation.isPending}
                          onClick={() => followMutation.mutate(reader.id)}
                        >
                          Follow
                        </Button>
                      ),
                      rel.isMuted ? (
                        <Button
                          key="unmute"
                          size="small"
                          icon={<Volume2 size={13} aria-hidden="true" />}
                          onClick={() => unmuteMutation.mutate(reader.id)}
                        >
                          Unmute
                        </Button>
                      ) : (
                        <Button
                          key="mute"
                          size="small"
                          icon={<VolumeX size={13} aria-hidden="true" />}
                          onClick={() => muteMutation.mutate(reader.id)}
                        >
                          Mute
                        </Button>
                      ),
                      <Button
                        key="block"
                        size="small"
                        danger
                        icon={<Ban size={13} aria-hidden="true" />}
                        onClick={() => blockMutation.mutate(reader.id)}
                      >
                        Block
                      </Button>,
                    ]}
                  >
                    <List.Item.Meta
                      title={
                        <Space wrap size="small">
                          <Typography.Text strong>{reader.username}</Typography.Text>
                          <Tag color={reader.profileVisibility === 'public' ? 'green' : 'default'}>
                            {reader.profileVisibility}
                          </Tag>
                        </Space>
                      }
                      description={
                        <Space size="middle">
                          <Link to={`/users/${reader.id}/reviews`}>Reviews</Link>
                          <Link to={`/users/${reader.id}/library`}>Public Library</Link>
                        </Space>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          )}
        </Space>
      </Card>

      <Card size="small" title="Muted Readers">
        {mutes.length === 0 ? (
          <Typography.Text type="secondary">No muted readers.</Typography.Text>
        ) : (
          <List
            size="small"
            dataSource={mutes}
            renderItem={(mute) => (
              <List.Item
                actions={[
                  <Button
                    key="unmute"
                    size="small"
                    onClick={() => unmuteMutation.mutate(mute.mutedUserId)}
                  >
                    Unmute
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={mute.mutedUser?.username || mute.mutedUserId}
                  description={`Muted ${mute.createdAt ? new Date(mute.createdAt).toLocaleString() : ''}`}
                />
              </List.Item>
            )}
          />
        )}
      </Card>
    </Space>
  );
}
