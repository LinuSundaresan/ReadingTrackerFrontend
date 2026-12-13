import { Button, Card, Select, Space, Typography } from 'antd';
import { PackagePlus } from 'lucide-react';
import { useState } from 'react';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { getShelfRef } from './layoutHelpers.js';

export function UnshelvedTray({
  unshelvedBooks = [],
  shelves = [],
  isEditMode = false,
  onPlaceBook,
}) {
  const [targetShelfRef, setTargetShelfRef] = useState('');
  const resolvedShelfRef =
    targetShelfRef && shelves.some((s) => getShelfRef(s) === targetShelfRef)
      ? targetShelfRef
      : shelves[0]
        ? getShelfRef(shelves[0])
        : '';

  return (
    <Card
      size="small"
      title={`Unshelved Tray (${unshelvedBooks.length})`}
      aria-label="Unshelved books tray"
      extra={
        shelves.length > 0 && unshelvedBooks.length > 0 && isEditMode ? (
          <Select
            size="small"
            aria-label="Target shelf for unshelved placement"
            style={{ minWidth: '170px' }}
            value={resolvedShelfRef || undefined}
            onChange={setTargetShelfRef}
            options={shelves.map((s) => ({
              value: getShelfRef(s),
              label: s.label,
            }))}
          />
        ) : null
      }
    >
      <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '10px', fontSize: 'var(--text-xs)' }}>
        Removing a book from a virtual shelf returns it here without changing reading status or
        physical ownership.
      </Typography.Text>

      {unshelvedBooks.length === 0 ? (
        <Typography.Text type="secondary">
          All active books in your library are currently placed in this room.
        </Typography.Text>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
            gap: '10px',
          }}
        >
          {unshelvedBooks.map((entry) => {
            const authorNames = (entry.book?.authors || []).map((a) => a.name).join(', ');
            return (
              <div
                key={entry.userBook.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '8px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--color-border)',
                  background: 'var(--surface-card)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <BookCoverArt
                    cover={entry.edition?.cover}
                    title={entry.book?.title || 'Untitled'}
                    authorName={authorNames}
                    width={36}
                    height={54}
                  />
                  <div style={{ minWidth: 0 }}>
                    <Typography.Text strong style={{ display: 'block', fontSize: 'var(--text-sm)' }} ellipsis>
                      {entry.book?.title || 'Untitled'}
                    </Typography.Text>
                    {authorNames ? (
                      <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }} ellipsis>
                        {authorNames}
                      </Typography.Text>
                    ) : null}
                  </div>
                </div>

                {isEditMode && resolvedShelfRef ? (
                  <Space>
                    <Button
                      size="small"
                      type="primary"
                      icon={<PackagePlus size={13} aria-hidden="true" />}
                      aria-label={`Place ${entry.book?.title || 'book'} on shelf`}
                      onClick={() => onPlaceBook?.(entry, resolvedShelfRef)}
                    >
                      Place
                    </Button>
                  </Space>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
