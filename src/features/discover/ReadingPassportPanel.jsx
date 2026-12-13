import { Alert, Card, Space, Statistic, Tag, Typography } from 'antd';
import { Globe2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useReadingPassportQuery } from './useDiscovery.js';

export function ReadingPassportPanel() {
  const passportQuery = useReadingPassportQuery();

  if (passportQuery.isLoading) {
    return <LoadingState message="Building your verified Reading Passport..." />;
  }

  if (passportQuery.isError) {
    return (
      <ErrorState
        title="Unable to load Reading Passport"
        description={passportQuery.error?.message}
        onRetry={() => passportQuery.refetch()}
      />
    );
  }

  const passport = passportQuery.data?.data || {
    totalCompletedBooks: 0,
    countriesCount: 0,
    verifiedBooksCount: 0,
    unverifiedAuthorBooksCount: 0,
    countries: [],
    metadataIntegrityNote: '',
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
          }}
        >
          <Statistic
            title="Verified Countries"
            value={passport.countriesCount}
            prefix={<Globe2 size={16} aria-hidden="true" />}
          />
          <Statistic title="Verified Completed Books" value={passport.verifiedBooksCount} />
          <Statistic title="Completed Books Total" value={passport.totalCompletedBooks} />
          <Statistic
            title="Unverified Author Country"
            value={passport.unverifiedAuthorBooksCount}
          />
        </div>
      </Card>

      <Alert
        type="info"
        showIcon
        title="Verified Metadata Guarantee"
        description={
          passport.metadataIntegrityNote ||
          'Reading Passport includes only completed books where author nationality/country metadata is explicitly verified.'
        }
      />

      {passport.countries.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No verified passport stamps yet"
          description="Finish reading books with verified author country metadata to collect passport stamps."
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '14px',
          }}
        >
          {passport.countries.map((entry) => (
            <Card key={entry.country} size="small" data-testid={`passport-country-${entry.country}`}>
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography.Title level={5} style={{ margin: 0 }}>
                    {entry.country}
                  </Typography.Title>
                  <Tag color="green">
                    {entry.booksCount} {entry.booksCount === 1 ? 'book' : 'books'}
                  </Tag>
                </div>
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  Authors: {entry.authors.join(', ')}
                </Typography.Text>
                <div>
                  {entry.books.map((b) => (
                    <div key={b.bookId}>
                      <Link to={`/books/${b.bookId}`}>{b.title}</Link>
                    </div>
                  ))}
                </div>
              </Space>
            </Card>
          ))}
        </div>
      )}
    </Space>
  );
}
