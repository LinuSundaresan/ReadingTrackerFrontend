import { Button, Card, Space, Tag, Typography } from 'antd';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useAuthorQuery } from './useCatalogue.js';

export function AuthorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const authorQuery = useAuthorQuery(id);

  const author = authorQuery.data?.data?.author;
  const books = authorQuery.data?.data?.books ?? [];

  useDocumentTitle(author?.name || 'Author');

  if (authorQuery.isLoading) {
    return <LoadingState message="Loading author works..." />;
  }

  if (authorQuery.isError) {
    return (
      <ErrorState
        title="Unable to load author"
        description={authorQuery.error?.message}
        onRetry={() => authorQuery.refetch()}
      />
    );
  }

  if (!author) return null;

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Button
        icon={<ArrowLeft size={16} aria-hidden="true" />}
        onClick={() => navigate('/discover')}
      >
        Back to Discover
      </Button>

      <Card>
        <Typography.Title level={2} style={{ marginBottom: '6px' }}>
          {author.name}
        </Typography.Title>
        <Space wrap>
          <Tag>{author.source}</Tag>
          {author.nationalityVerified && author.country ? (
            <Tag color="green">Verified Country: {author.country}</Tag>
          ) : null}
        </Space>
        {author.bio && (
          <Typography.Paragraph style={{ marginTop: '12px' }}>{author.bio}</Typography.Paragraph>
        )}
      </Card>

      {books.length === 0 ? (
        <EmptyState
          title="No books linked yet"
          description="No visible works are attached to this author in the catalogue."
        />
      ) : (
        <Card title={`Works (${books.length})`}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '14px',
            }}
          >
            {books.map((book) => (
              <Card key={book.id} size="small">
                <div style={{ display: 'flex', gap: '12px' }}>
                  <BookCoverArt
                    cover={book.primaryEdition?.cover}
                    title={book.title}
                    authorName={author.name}
                    width={72}
                    height={108}
                  />
                  <div>
                    <Link to={`/books/${book.id}`}>
                      <Typography.Text strong>{book.title}</Typography.Text>
                    </Link>
                    <div style={{ marginTop: '6px' }}>
                      {book.languages?.map((lang) => (
                        <Tag key={lang}>{lang}</Tag>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Card>
      )}
    </Space>
  );
}
