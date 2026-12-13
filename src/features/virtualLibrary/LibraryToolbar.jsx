import { BookOpen, LayoutGrid, Library as LibraryIcon, List as ListIcon } from 'lucide-react';
import { Button, Input, Select, Space, Tag } from 'antd';

// Enabled in Step 13 with live /goals/progress summary
const SHOW_DAILY_GOAL_SUMMARY = true;

export function LibraryToolbar({
  viewMode,
  onChangeViewMode,
  searchText,
  onChangeSearch,
  tagFilter,
  onChangeTagFilter,
  sortBy,
  onChangeSort,
  currentlyReadingCount = 0,
  onJumpToReading,
  dailyGoalSummary = null,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '10px',
          alignItems: 'center',
        }}
      >
        <Input
          allowClear
          value={searchText}
          onChange={(e) => onChangeSearch(e.target.value)}
          placeholder="Filter library by title, author, tag"
          aria-label="Filter library"
        />

        {viewMode !== 'shelf' ? (
          <>
            <Input
              allowClear
              value={tagFilter}
              onChange={(e) => onChangeTagFilter(e.target.value)}
              placeholder="Filter by tag"
              aria-label="Filter by tag"
            />
            <Select
              value={sortBy}
              onChange={onChangeSort}
              aria-label="Sort library"
              options={[
                { label: 'Recently Updated', value: 'updatedAt' },
                { label: 'Title (A–Z)', value: 'title' },
                { label: 'Recently Added', value: 'createdAt' },
              ]}
            />
          </>
        ) : null}

        <Space wrap>
          <Button
            type={viewMode === 'shelf' ? 'primary' : 'default'}
            icon={<LibraryIcon size={15} aria-hidden="true" />}
            aria-label="Virtual shelf view"
            onClick={() => onChangeViewMode('shelf')}
          >
            Shelf
          </Button>
          <Button
            type={viewMode === 'grid' ? 'primary' : 'default'}
            icon={<LayoutGrid size={15} aria-hidden="true" />}
            aria-label="Cover grid view"
            onClick={() => onChangeViewMode('grid')}
          >
            Grid
          </Button>
          <Button
            type={viewMode === 'list' ? 'primary' : 'default'}
            icon={<ListIcon size={15} aria-hidden="true" />}
            aria-label="Accessible list view"
            onClick={() => onChangeViewMode('list')}
          >
            List
          </Button>
        </Space>
      </div>

      <Space wrap align="center">
        <Button
          size="small"
          type="text"
          icon={<BookOpen size={14} aria-hidden="true" />}
          onClick={onJumpToReading}
        >
          Currently Reading:{' '}
          <Tag color={currentlyReadingCount > 0 ? 'green' : 'default'} style={{ marginLeft: '6px' }}>
            {currentlyReadingCount}
          </Tag>
        </Button>

        {SHOW_DAILY_GOAL_SUMMARY && dailyGoalSummary ? (
          <Tag color="gold">{dailyGoalSummary}</Tag>
        ) : null}
      </Space>
    </div>
  );
}
