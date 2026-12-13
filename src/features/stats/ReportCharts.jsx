import { Button, Card, Space, Statistic, Table, Tag, Typography } from 'antd';
import { Award, Download, Flame, Gauge, Table as TableIcon, Trophy } from 'lucide-react';
import { useId, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmptyState } from '../../components/StateViews.jsx';

const PALETTE = {
  forest: '#2D5140',
  sageForest: '#477B62',
  gold: '#D8C18A',
  softSage: '#84B097',
  terracotta: '#A65D57',
};

const FORMAT_PIE_COLORS = [
  PALETTE.forest,
  PALETTE.gold,
  PALETTE.sageForest,
  PALETTE.softSage,
  PALETTE.terracotta,
];

export function ChartReportCard({
  title,
  subtitle = '',
  csvReportKey = '',
  onDownloadCsv = null,
  hasData = false,
  emptyTitle = 'No activity recorded in this period',
  emptyDescription = 'Log a reading session or adjust the date filter to view data.',
  chart,
  tableColumns = [],
  tableData = [],
  rowKey = 'id',
  defaultShowTable = false,
}) {
  const [showTable, setShowTable] = useState(defaultShowTable);
  const chartHintId = useId();

  return (
    <Card
      size="small"
      title={title}
      extra={
        <Space wrap size="small">
          {tableColumns.length > 0 && hasData ? (
            <Button
              size="small"
              icon={<TableIcon size={13} aria-hidden="true" />}
              aria-expanded={showTable}
              onClick={() => setShowTable((prev) => !prev)}
            >
              {showTable ? 'Hide Data Table' : 'Show Data Table'}
            </Button>
          ) : null}
          {csvReportKey && onDownloadCsv ? (
            <Button
              size="small"
              icon={<Download size={13} aria-hidden="true" />}
              onClick={() => onDownloadCsv(csvReportKey)}
            >
              Download CSV
            </Button>
          ) : null}
        </Space>
      }
    >
      {subtitle ? (
        <Typography.Text
          type="secondary"
          style={{ display: 'block', marginBottom: '10px', fontSize: 'var(--text-xs)' }}
        >
          {subtitle}
        </Typography.Text>
      ) : null}

      {!hasData ? (
        <EmptyState showCozyCorner={false} title={emptyTitle} description={emptyDescription} />
      ) : (
        <Space orientation="vertical" size="small" style={{ width: '100%' }}>
          <div
            role="img"
            style={{ width: '100%', minWidth: 0, height: 240 }}
            aria-label={`${title} chart`}
            aria-describedby={tableColumns.length > 0 ? chartHintId : undefined}
          >
            {chart}
          </div>
          {tableColumns.length > 0 ? (
            <span id={chartHintId} className="sr-only">
              Toggle Show Data Table for keyboard-accessible values.
            </span>
          ) : null}
          {showTable && tableColumns.length > 0 ? (
            <Table
              size="small"
              rowKey={rowKey}
              dataSource={tableData}
              columns={tableColumns}
              pagination={{ pageSize: 10, showSizeChanger: false }}
              scroll={{ x: 'max-content' }}
            />
          ) : null}
        </Space>
      )}
    </Card>
  );
}

export function DailyTrendsCharts({ days = [], onDownloadCsv }) {
  const dailyColumns = [
    { title: 'Date', dataIndex: 'date', key: 'date' },
    { title: 'Active Min', dataIndex: 'activeMinutes', key: 'activeMinutes' },
    { title: 'Audio Min (Separate)', dataIndex: 'audioMinutes', key: 'audioMinutes' },
    { title: 'Pages', dataIndex: 'pageDelta', key: 'pageDelta' },
    { title: 'Sessions', dataIndex: 'sessions', key: 'sessions' },
    {
      title: 'Speed (p/hr)',
      dataIndex: 'averagePagesPerHour',
      key: 'averagePagesPerHour',
      render: (val) => (val > 0 ? val : '—'),
    },
  ];

  const hasData = days.length > 0;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '14px',
      }}
    >
      <ChartReportCard
        title="Minutes per Day"
        subtitle="Active print/digital minutes paired with separated audiobook minutes."
        csvReportKey="daily"
        onDownloadCsv={onDownloadCsv}
        hasData={hasData}
        tableColumns={dailyColumns}
        tableData={days}
        rowKey="date"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={days} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="activeMinutes" name="Total Active Min" fill={PALETTE.forest} />
              <Bar dataKey="audioMinutes" name="Audio Min" fill={PALETTE.gold} />
            </BarChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Pages per Day"
        subtitle="Canonical print/digital page progress attributed to session end date."
        csvReportKey="daily"
        onDownloadCsv={onDownloadCsv}
        hasData={hasData}
        tableColumns={dailyColumns}
        tableData={days}
        rowKey="date"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={days} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="pageDelta" name="Pages Read" fill={PALETTE.sageForest} />
            </BarChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Sessions & Reading Speed (Pages/Hr)"
        subtitle="Audio, 0-page, and sub-60s sessions are excluded from speed calculations."
        csvReportKey="daily"
        onDownloadCsv={onDownloadCsv}
        hasData={hasData}
        tableColumns={dailyColumns}
        tableData={days}
        rowKey="date"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <LineChart data={days} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="averagePagesPerHour"
                name="Eligible Speed (p/hr)"
                stroke={PALETTE.forest}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="sessions"
                name="Sessions"
                stroke={PALETTE.gold}
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}

export function MonthlyAndCompletionCharts({
  monthlySeries = [],
  completionStats = null,
  onDownloadCsv,
}) {
  const monthlyColumns = [
    { title: 'Month', dataIndex: 'month', key: 'month' },
    { title: 'Books Completed', dataIndex: 'booksCompleted', key: 'booksCompleted' },
    { title: 'Active Min', dataIndex: 'activeMinutes', key: 'activeMinutes' },
    { title: 'Audio Min', dataIndex: 'audioMinutes', key: 'audioMinutes' },
    { title: 'Pages', dataIndex: 'pageDeltas', key: 'pageDeltas' },
    { title: 'Sessions', dataIndex: 'sessions', key: 'sessions' },
  ];

  const cyclePieData = completionStats
    ? [
        { name: 'Completed', value: completionStats.completedCycles || 0, color: PALETTE.forest },
        { name: 'DNF / Abandoned', value: completionStats.abandonedCycles || 0, color: PALETTE.terracotta },
        { name: 'Currently Active', value: completionStats.activeCycles || 0, color: PALETTE.gold },
      ].filter((d) => d.value > 0)
    : [];

  const completionTableData = completionStats
    ? [
        { outcome: 'Completed Cycles', count: completionStats.completedCycles || 0 },
        { outcome: 'DNF / Abandoned Cycles', count: completionStats.abandonedCycles || 0 },
        { outcome: 'Active Cycles', count: completionStats.activeCycles || 0 },
        {
          outcome: 'Library Status: Completed',
          count: completionStats.libraryStatusCounts?.completed || 0,
        },
        {
          outcome: 'Library Status: DNF',
          count: completionStats.libraryStatusCounts?.dnf || 0,
        },
      ]
    : [];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '14px',
      }}
    >
      <ChartReportCard
        title="Books Completed & Active Minutes by Month"
        subtitle="Grouped chronologically from canonical monthly stats with zero fabricated months."
        csvReportKey="monthly"
        onDownloadCsv={onDownloadCsv}
        hasData={monthlySeries.length > 0}
        tableColumns={monthlyColumns}
        tableData={monthlySeries}
        rowKey="month"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="booksCompleted" name="Books Completed" fill={PALETTE.forest} />
              <Bar dataKey="activeMinutes" name="Active Min" fill={PALETTE.gold} />
            </BarChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Completion vs DNF"
        subtitle={
          completionStats
            ? `Completion rate across finished/DNF cycles: ${completionStats.completionRatePercent}%`
            : ''
        }
        hasData={cyclePieData.length > 0}
        emptyTitle="No completed or DNF cycles in range"
        emptyDescription="Finish or abandon a reading cycle to track your completion ratio."
        tableColumns={[
          { title: 'Outcome', dataIndex: 'outcome', key: 'outcome' },
          { title: 'Count', dataIndex: 'count', key: 'count' },
        ]}
        tableData={completionTableData}
        rowKey="outcome"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <PieChart>
              <Pie
                data={cyclePieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={78}
                label
              >
                {cyclePieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}

export function BreakdownCharts({ breakdown = null, onDownloadCsv }) {
  const genres = (breakdown?.genres || []).slice(0, 8);
  const languages = (breakdown?.languages || []).slice(0, 8);
  const authors = (breakdown?.authors || []).slice(0, 8);
  const formats = (breakdown?.formats || []).slice(0, 8);

  const dimCols = [
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Active Min', dataIndex: 'activeMinutes', key: 'activeMinutes' },
    { title: 'Pages', dataIndex: 'pageDeltas', key: 'pageDeltas' },
    { title: 'Sessions', dataIndex: 'sessions', key: 'sessions' },
    { title: 'Completed', dataIndex: 'completedCycles', key: 'completedCycles' },
  ];

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '14px',
      }}
    >
      <ChartReportCard
        title="Formats Breakdown"
        subtitle="Active reading minutes across print, ebook, and audiobook formats."
        csvReportKey="breakdown"
        onDownloadCsv={onDownloadCsv}
        hasData={formats.length > 0}
        tableColumns={dimCols}
        tableData={formats}
        rowKey="name"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <PieChart>
              <Pie
                data={formats}
                dataKey="activeMinutes"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={76}
                label
              >
                {formats.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={FORMAT_PIE_COLORS[idx % FORMAT_PIE_COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Favourite Genres"
        subtitle="Top genres ranked by active reading minutes."
        csvReportKey="breakdown"
        onDownloadCsv={onDownloadCsv}
        hasData={genres.length > 0}
        tableColumns={dimCols}
        tableData={genres}
        rowKey="name"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={genres} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="activeMinutes" name="Active Min" fill={PALETTE.forest} />
            </BarChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Favourite Languages"
        subtitle="Languages across your sessions and completed books."
        csvReportKey="breakdown"
        onDownloadCsv={onDownloadCsv}
        hasData={languages.length > 0}
        tableColumns={dimCols}
        tableData={languages}
        rowKey="name"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={languages} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="activeMinutes" name="Active Min" fill={PALETTE.sageForest} />
            </BarChart>
          </ResponsiveContainer>
        }
      />

      <ChartReportCard
        title="Favourite Authors"
        subtitle="Most-read authors by active reading minutes."
        csvReportKey="breakdown"
        onDownloadCsv={onDownloadCsv}
        hasData={authors.length > 0}
        tableColumns={dimCols}
        tableData={authors}
        rowKey="name"
        chart={
          <ResponsiveContainer width="100%" height={240} initialDimension={{ width: 480, height: 240 }}>
            <BarChart data={authors} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.35} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="activeMinutes" name="Active Min" fill={PALETTE.gold} />
            </BarChart>
          </ResponsiveContainer>
        }
      />
    </div>
  );
}

export function RecordsAndGoalsSection({ records = null, goalHistory = null, onDownloadCsv }) {
  const snapshots = goalHistory?.snapshots || [];

  const goalColumns = [
    { title: 'Goal', dataIndex: 'goalTitle', key: 'goalTitle' },
    { title: 'Period', dataIndex: 'period', key: 'period' },
    {
      title: 'Window',
      key: 'window',
      render: (_, row) => `${row.windowStartDate} to ${row.windowEndDate}`,
    },
    {
      title: 'Target / Achieved',
      key: 'progress',
      render: (_, row) => `${row.achievedValue} / ${row.targetAtWindow} ${row.metric}`,
    },
    {
      title: 'Completion',
      dataIndex: 'percentComplete',
      key: 'percentComplete',
      render: (pct) => `${pct}%`,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, row) =>
        row.wasPaused ? (
          <Tag>Paused</Tag>
        ) : row.isCompleted ? (
          <Tag color="green">Completed</Tag>
        ) : (
          <Tag color="blue">In Progress</Tag>
        ),
    },
  ];

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Card
        size="small"
        title="Personal Records"
        extra={
          onDownloadCsv ? (
            <Button
              size="small"
              icon={<Download size={13} aria-hidden="true" />}
              onClick={() => onDownloadCsv('records')}
            >
              Download Records CSV
            </Button>
          ) : null
        }
      >
        {!records ? (
          <EmptyState
            showCozyCorner={false}
            title="No personal records yet"
            description="Complete reading sessions to set your personal bests."
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: '12px',
            }}
          >
            <Card size="small">
              <Statistic
                title="Best Reading Day"
                value={records.bestDay ? records.bestDay.activeMinutes : 0}
                suffix={records.bestDay ? `min (${records.bestDay.date})` : 'min'}
                prefix={<Trophy size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Most Pages in a Day"
                value={records.mostPagesDay ? records.mostPagesDay.pageDelta : 0}
                suffix={records.mostPagesDay ? `pp (${records.mostPagesDay.date})` : 'pp'}
                prefix={<Award size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Longest Single Session"
                value={records.longestSession ? records.longestSession.activeMinutes : 0}
                suffix={records.longestSession ? `min` : 'min'}
                prefix={<Trophy size={15} aria-hidden="true" />}
              />
              {records.longestSession?.bookTitle ? (
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  {records.longestSession.bookTitle} ({records.longestSession.date})
                </Typography.Text>
              ) : null}
            </Card>
            <Card size="small">
              <Statistic
                title="Fastest Eligible Speed"
                value={records.fastestSpeedDay ? records.fastestSpeedDay.pagesPerHour : 0}
                suffix={records.fastestSpeedDay ? `p/hr (${records.fastestSpeedDay.date})` : 'p/hr'}
                prefix={<Gauge size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Longest Streak"
                value={records.longestStreak || 0}
                suffix="days"
                prefix={<Flame size={15} aria-hidden="true" />}
              />
            </Card>
          </div>
        )}
      </Card>

      <Card
        size="small"
        title="Goal History"
        extra={
          onDownloadCsv ? (
            <Button
              size="small"
              icon={<Download size={13} aria-hidden="true" />}
              onClick={() => onDownloadCsv('goals')}
            >
              Download Goals CSV
            </Button>
          ) : null
        }
      >
        {snapshots.length === 0 ? (
          <EmptyState
            showCozyCorner={false}
            title="No goal period snapshots yet"
            description="Visit Goals & Planner or log reading sessions to record goal history."
          />
        ) : (
          <Table
            size="small"
            rowKey="id"
            dataSource={snapshots}
            columns={goalColumns}
            pagination={{ pageSize: 10, showSizeChanger: false }}
            scroll={{ x: 'max-content' }}
          />
        )}
      </Card>
    </Space>
  );
}
