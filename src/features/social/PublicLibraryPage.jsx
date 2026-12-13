import { Button, Card, List, Select, Space, Tag, Typography } from 'antd';
import { ArrowLeft, BookOpen, Heart, Lock, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import { LibraryCanvas } from '../virtualLibrary/LibraryCanvas.jsx';
import { usePublicLibraryQuery, useToggleLibraryLikeMutation } from './useSocial.js';

export function PublicLibraryPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const currentUserId = meQuery.data?.data?.user?.id || null;

  const [selectedLibraryId, setSelectedLibraryId] = useState(null);
  const libraryQuery = usePublicLibraryQuery(id, selectedLibraryId);
  const likeMutation = useToggleLibraryLikeMutation();

  const payload = libraryQuery.data?.data;
  const profile = payload?.profile;
  const rooms = payload?.rooms || [];
  const activeRoom = payload?.activeRoom;
  const publicShelves = payload?.publicShelves || [];
  const placements = payload?.placements || [];

  useDocumentTitle(
    profile?.username ? `${profile.username}'s Public Library — Readora` : 'Public Virtual Library',
  );

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap>
        <Button icon={<ArrowLeft size={16} aria-hidden="true" />} onClick={() => navigate(-1)}>
          Back
        </Button>
        {id ? (
          <Button onClick={() => navigate(`/users/${id}/reviews`)}>View Reviews</Button>
        ) : null}
      </Space>

      {libraryQuery.isLoading ? (
        <LoadingState message="Loading reader's public virtual library..." />
      ) : libraryQuery.isError ? (
        <ErrorState
          title="Public library unavailable"
          description={
            libraryQuery.error?.message ||
            'This reader profile or library is private or hidden due to block settings.'
          }
          onRetry={() => libraryQuery.refetch()}
        />
      ) : !activeRoom ? (
        <Card>
          <EmptyState
            showCozyCorner={false}
            title={`${profile?.username || 'This reader'} has no public virtual library room`}
            description="Only explicitly public virtual library rooms and public shelves are shared."
          />
        </Card>
      ) : (
        <>
          <Card>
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
                <Space align="center" wrap>
                  <User size={18} aria-hidden="true" />
                  <Typography.Title level={2} style={{ margin: 0 }}>
                    {profile?.username}&rsquo;s Public Library — {activeRoom.name}
                  </Typography.Title>
                  <Tag color="green">Public Room</Tag>
                </Space>
                <Typography.Text type="secondary" style={{ display: 'block', marginTop: '4px' }}>
                  Showing only explicitly public shelves and placements. Private notes, loans, and
                  purchase pricing are never shared.
                </Typography.Text>
              </div>

              <Space wrap>
                {rooms.length > 1 ? (
                  <Select
                    aria-label="Select public room"
                    value={activeRoom.id}
                    onChange={setSelectedLibraryId}
                    style={{ width: '200px' }}
                    options={rooms.map((r) => ({ value: r.id, label: r.name }))}
                  />
                ) : null}

                {currentUserId ? (
                  <Button
                    type={payload.likedByMe ? 'primary' : 'default'}
                    aria-pressed={payload.likedByMe}
                    icon={<Heart size={15} aria-hidden="true" />}
                    loading={likeMutation.isPending}
                    onClick={() =>
                      likeMutation.mutate({
                        libraryId: activeRoom.id,
                        unlike: Boolean(payload.likedByMe),
                      })
                    }
                  >
                    Like Library ({activeRoom.likesCount || 0})
                  </Button>
                ) : (
                  <Tag icon={<Heart size={13} aria-hidden="true" />}>
                    {activeRoom.likesCount || 0} Likes
                  </Tag>
                )}
              </Space>
            </div>
          </Card>

          <Card title="Virtual Bookcase (Read-Only Public View)">
            <div
              aria-label="Public virtual library bookcase canvas"
              style={{ width: '100%', overflow: 'hidden' }}
            >
              <LibraryCanvas
                library={activeRoom}
                bookcases={payload.bookcases || []}
                shelves={payload.virtualShelves || []}
                placements={placements}
                decorations={activeRoom.decorations || []}
                isEditMode={false}
              />
            </div>
          </Card>

          <Card title={`Public Shelves (${publicShelves.length})`}>
            {publicShelves.length === 0 ? (
              <Typography.Text type="secondary">
                No custom shelves marked public yet.
              </Typography.Text>
            ) : (
              <Space wrap size="small">
                {publicShelves.map((shelf) => (
                  <Tag key={shelf.id} color="green" icon={<BookOpen size={12} aria-hidden="true" />}>
                    {shelf.name}
                  </Tag>
                ))}
              </Space>
            )}
          </Card>

          <Card title={`Books on Public Shelves (${placements.length})`}>
            {placements.length === 0 ? (
              <Typography.Text type="secondary">
                No placed books on public shelves yet.
              </Typography.Text>
            ) : (
              <List
                size="small"
                dataSource={placements}
                renderItem={(entry) => (
                  <List.Item>
                    <List.Item.Meta
                      title={
                        <Link to={`/books/${entry.book.id}`}>
                          {entry.book.title}
                        </Link>
                      }
                      description={
                        <Space wrap size="small">
                          <Typography.Text type="secondary">
                            {entry.book.authors?.map((a) => a.name).join(', ') || 'Unknown Author'}
                          </Typography.Text>
                          {entry.shelves.map((sh) => (
                            <Tag key={sh.id}>{sh.name}</Tag>
                          ))}
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            )}
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)', display: 'block', marginTop: '8px' }}>
              <Lock size={11} aria-hidden="true" style={{ marginRight: '4px' }} />
              Private shelves, reading notes, lending details, and acquisition costs remain hidden.
            </Typography.Text>
          </Card>
        </>
      )}
    </Space>
  );
}
