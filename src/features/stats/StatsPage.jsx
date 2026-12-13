import {
  Alert,
  Button,
  Card,
  Input,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Activity,
  Award,
  BookOpen,
  Calendar,
  Clock,
  Download,
  Flame,
  Gauge,
  Headphones,
  SlidersHorizontal,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useBillingMeQuery, usePremiumInsightsQuery } from '../ai/useAiAndPremium.js';
import { ReadingWrappedPanel } from './ReadingWrappedPanel.jsx';
import {
  BreakdownCharts,
  DailyTrendsCharts,
  MonthlyAndCompletionCharts,
  RecordsAndGoalsSection,
} from './ReportCharts.jsx';
import {
  downloadStatsReportCsv,
  useStatsBreakdownQuery,
  useStatsDailyQuery,
  useStatsHeatmapQuery,
  useStatsOverviewQuery,
  useStatsReportsQuery,
} from './useStats.js';

const INTENSITY_COLORS = [
  'var(--surface-muted, #ECE8DD)',
  '#C7D8CD',
  '#84B097',
  '#477B62',
  '#2D5140',
];

function BreakdownList({ title, items = [] }) {
  return (
    <Card size="small" title={title}>
      {items.length === 0 ? (
        <Typography.Text type="secondary">No recorded activity in this range.</Typography.Text>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {items.map((item) => (
            <div
              key={item.name}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                paddingBottom: '6px',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div>
                <Typography.Text strong>{item.name}</Typography.Text>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                  {item.uniqueTitles} title{item.uniqueTitles === 1 ? '' : 's'} • {item.sessions}{' '}
                  session{item.sessions === 1 ? '' : 's'}
                  {item.completedCycles ? ` • ${item.completedCycles} completed` : ''}
                </div>
              </div>
              <Space wrap size={[4, 4]}>
                <Tag color="green">{item.activeMinutes} min</Tag>
                {item.pageDeltas > 0 ? <Tag>{item.pageDeltas} pp</Tag> : null}
              </Space>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export function StatsPage() {
  useDocumentTitle('Reading Reports & Statistics');
  const [preset, setPreset] = useState('30d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [timezoneOverride, setTimezoneOverride] = useState('');
  const [showHeatmapTable, setShowHeatmapTable] = useState(false);
  const [csvError, setCsvError] = useState('');

  const queryFilters = {
    preset,
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(timezoneOverride ? { timezone: timezoneOverride } : {}),
  };

  const overviewQuery = useStatsOverviewQuery(queryFilters);
  const dailyQuery = useStatsDailyQuery(queryFilters);
  const heatmapQuery = useStatsHeatmapQuery({
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(timezoneOverride ? { timezone: timezoneOverride } : {}),
  });
  const breakdownQuery = useStatsBreakdownQuery(queryFilters);
  const reportsQuery = useStatsReportsQuery(queryFilters);

  const overview = overviewQuery.data?.data;
  const totals = overview?.totals;
  const days = dailyQuery.data?.data?.days || [];
  const heatmap = heatmapQuery.data?.data;
  const billingQuery = useBillingMeQuery();
  const isPremium = Boolean(billingQuery.data?.data?.isPremium);
  const insightsQuery = usePremiumInsightsQuery({ enabled: isPremium });
  const breakdown = breakdownQuery.data?.data;
  const reports = reportsQuery.data?.data;

  const handleDownloadCsv = async (reportType) => {
    setCsvError('');
    try {
      await downloadStatsReportCsv({
        report: reportType,
        preset,
        from: fromDate,
        to: toDate,
        timezone: timezoneOverride,
      });
    } catch (err) {
      setCsvError(err?.message || 'Unable to download CSV report.');
    }
  };

  const dailyColumns = [
    { title: 'Date', dataIndex: 'date', key: 'date' },
    {
      title: 'Active Time',
      dataIndex: 'activeMinutes',
      key: 'activeMinutes',
      render: (val) => `${val} min`,
    },
    {
      title: 'Audio (Separate)',
      dataIndex: 'audioMinutes',
      key: 'audioMinutes',
      render: (val) => `${val} min`,
    },
    { title: 'Pages', dataIndex: 'pageDelta', key: 'pageDelta' },
    { title: 'Sessions', dataIndex: 'sessions', key: 'sessions' },
    {
      title: 'Avg Pages/Hr',
      dataIndex: 'averagePagesPerHour',
      key: 'averagePagesPerHour',
      render: (val) => (val > 0 ? `${val}` : '—'),
    },
    {
      title: 'Streak Day',
      dataIndex: 'qualifiesForStreak',
      key: 'qualifiesForStreak',
      render: (ok) => (ok ? <Tag color="green">Qualifies</Tag> : <Tag>Below threshold</Tag>),
    },
  ];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <Typography.Title level={2} style={{ marginBottom: '6px' }}>
              Reading Statistics Foundation
            </Typography.Title>
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '10px' }}>
              Canonical daily statistics reconciled from completed reading sessions and cycles in
              your configured timezone.
            </Typography.Text>
            <Space wrap size="small">
              {overview ? (
                <>
                  <Tag color="green">Timezone: {overview.timezone}</Tag>
                  <Tag color="gold">
                    Streak threshold: {overview.streakThresholdMinutes} min/day
                  </Tag>
                </>
              ) : null}
              <Link to="/profile">
                <Button size="small" icon={<SlidersHorizontal size={13} aria-hidden="true" />}>
                  Adjust Threshold in Settings
                </Button>
              </Link>
            </Space>
          </div>

          <Space wrap size="small" aria-label="Statistics date range filters">
            <Select
              aria-label="Date range preset"
              value={preset}
              onChange={(val) => {
                setPreset(val);
                setFromDate('');
                setToDate('');
              }}
              style={{ minWidth: '150px' }}
              options={[
                { value: 'daily', label: 'Today (Daily)' },
                { value: 'weekly', label: 'This Week (7d)' },
                { value: 'monthly', label: 'This Month' },
                { value: '30d', label: 'Last 30 days' },
                { value: '90d', label: 'Last 90 days' },
                { value: 'yearly', label: 'This Year (Yearly)' },
                { value: 'all', label: 'All time' },
              ]}
            />
            <Input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{ width: '145px' }}
            />
            <Input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{ width: '145px' }}
            />
            <Select
              aria-label="Report timezone"
              value={timezoneOverride}
              onChange={setTimezoneOverride}
              style={{ minWidth: '145px' }}
              options={[
                { value: '', label: 'Profile timezone' },
                { value: 'UTC', label: 'UTC' },
                { value: 'Asia/Kolkata', label: 'Asia/Kolkata' },
                { value: 'America/New_York', label: 'America/New_York' },
                { value: 'Europe/London', label: 'Europe/London' },
              ]}
            />
            <Button
              size="small"
              icon={<Download size={13} aria-hidden="true" />}
              onClick={() => handleDownloadCsv('daily')}
            >
              Export Daily CSV
            </Button>
          </Space>
        </div>
      </Card>

      {csvError ? <Alert type="error" showIcon title={csvError} /> : null}

      {overviewQuery.isLoading ? (
        <LoadingState message="Computing canonical reading statistics..." />
      ) : overviewQuery.isError ? (
        <ErrorState
          title="Unable to load reading statistics"
          description={overviewQuery.error?.message}
          onRetry={() => overviewQuery.refetch()}
        />
      ) : totals ? (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: '14px',
            }}
          >
            <Card size="small">
              <Statistic
                title="Active Reading Minutes"
                value={totals.activeMinutes}
                suffix="min"
                prefix={<Clock size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Audiobook Duration"
                value={totals.audioMinutes}
                suffix="min"
                prefix={<Headphones size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Page Deltas (Print)"
                value={totals.pageDeltas}
                suffix="pp"
                prefix={<BookOpen size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Eligible Reading Speed"
                value={totals.averagePagesPerHour}
                suffix="p/hr"
                prefix={<Gauge size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Completed Sessions"
                value={totals.sessions}
                prefix={<Activity size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Completed Cycles"
                value={totals.completedCycles}
                prefix={<Award size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Unique Titles"
                value={totals.uniqueTitles}
                prefix={<Calendar size={16} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Current / Longest Streak"
                value={totals.currentStreak}
                suffix={`/ ${totals.longestStreak} d`}
                prefix={<Flame size={16} aria-hidden="true" />}
              />
            </Card>
          </div>

          <Card>
            <Tabs
              defaultActiveKey="heatmap"
              items={[
                {
                  key: 'heatmap',
                  label: 'Daily Activity Heatmap',
                  children: heatmap?.cells?.length ? (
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
                        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                          Showing {heatmap.fromDate} to {heatmap.toDate} ({heatmap.timezone}).{' '}
                          Qualifying streak threshold: {heatmap.streakThresholdMinutes} min/day.
                        </Typography.Text>
                        <Space wrap size="small">
                          <Button
                            size="small"
                            aria-expanded={showHeatmapTable}
                            onClick={() => setShowHeatmapTable((prev) => !prev)}
                          >
                            {showHeatmapTable ? 'Hide Heatmap Table' : 'Show Heatmap Table'}
                          </Button>
                          <Button
                            size="small"
                            icon={<Download size={13} aria-hidden="true" />}
                            onClick={() => handleDownloadCsv('daily')}
                          >
                            Download CSV
                          </Button>
                        </Space>
                      </div>
                      <div
                        aria-label="Daily reading heatmap grid"
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(14px, 1fr))',
                          gap: '4px',
                        }}
                      >
                        {heatmap.cells.map((cell) => (
                          <div
                            key={cell.date}
                            title={`${cell.date}: ${cell.activeMinutes} min, ${cell.pageDelta} pages`}
                            aria-label={`${cell.date}: ${cell.activeMinutes} minutes read`}
                            style={{
                              width: '14px',
                              height: '14px',
                              borderRadius: '3px',
                              background: INTENSITY_COLORS[cell.intensityLevel] || INTENSITY_COLORS[0],
                              border: cell.qualifiesForStreak
                                ? '1px solid var(--color-forest)'
                                : '1px solid transparent',
                            }}
                          />
                        ))}
                      </div>
                      {showHeatmapTable ? (
                        <Table
                          size="small"
                          rowKey="date"
                          dataSource={heatmap.cells.filter((c) => c.activeMinutes > 0 || c.pageDelta > 0)}
                          columns={[
                            { title: 'Date', dataIndex: 'date', key: 'date' },
                            { title: 'Active Min', dataIndex: 'activeMinutes', key: 'activeMinutes' },
                            { title: 'Pages', dataIndex: 'pageDelta', key: 'pageDelta' },
                            { title: 'Sessions', dataIndex: 'sessions', key: 'sessions' },
                          ]}
                          pagination={{ pageSize: 10, showSizeChanger: false }}
                        />
                      ) : null}
                    </Space>
                  ) : (
                    <EmptyState
                      showCozyCorner={false}
                      title="No heatmap activity yet"
                      description="Complete a reading session to populate your daily calendar."
                    />
                  ),
                },
                {
                  key: 'charts',
                  label: 'Reports & Charts',
                  children: (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <DailyTrendsCharts days={days} onDownloadCsv={handleDownloadCsv} />
                      <MonthlyAndCompletionCharts
                        monthlySeries={reports?.monthlySeries || []}
                        completionStats={reports?.completionStats || null}
                        onDownloadCsv={handleDownloadCsv}
                      />
                    </Space>
                  ),
                },
                {
                  key: 'daily',
                  label: `Daily Metrics (${days.length})`,
                  children: (
                    <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                          size="small"
                          icon={<Download size={13} aria-hidden="true" />}
                          onClick={() => handleDownloadCsv('daily')}
                        >
                          Download Daily CSV
                        </Button>
                      </div>
                      <Table
                        size="small"
                        rowKey="date"
                        dataSource={days}
                        columns={dailyColumns}
                        pagination={{ pageSize: 15, showSizeChanger: false }}
                        scroll={{ x: 'max-content' }}
                      />
                    </Space>
                  ),
                },
                {
                  key: 'breakdown',
                  label: 'Genre, Language & Author Breakdown',
                  children: breakdown ? (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <BreakdownCharts breakdown={breakdown} onDownloadCsv={handleDownloadCsv} />
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                          gap: '14px',
                        }}
                      >
                        <BreakdownList title="By Genre" items={breakdown.genres} />
                        <BreakdownList title="By Language" items={breakdown.languages} />
                        <BreakdownList title="By Author" items={breakdown.authors} />
                        <BreakdownList title="By Format" items={breakdown.formats} />
                      </div>
                    </Space>
                  ) : (
                    <LoadingState message="Loading breakdown..." />
                  ),
                },
                {
                  key: 'records',
                  label: 'Personal Records & Goal History',
                  children: (
                    <RecordsAndGoalsSection
                      records={reports?.records || null}
                      goalHistory={reports?.goalHistory || null}
                      onDownloadCsv={handleDownloadCsv}
                    />
                  ),
                },
                {
                  key: 'wrapped',
                  label: 'Reading Wrapped',
                  children: <ReadingWrappedPanel timezone={timezoneOverride} />,
                },
              ]}
            />
          </Card>

          <Card
            size="small"
            title="Readora Studio Advanced Pacing Insights"
            extra={
              <Link to="/premium">
                <Button size="small">Studio Membership</Button>
              </Link>
            }
          >
            {isPremium && insightsQuery.data?.data ? (
              <Space wrap size="middle">
                <Tag color="gold">Studio Active</Tag>
                <Tag color="green">
                  30d Active Days: {insightsQuery.data.data.activeDaysCount}
                </Tag>
                <Tag>Avg Active Pace: {insightsQuery.data.data.avgMinutesPerActiveDay} min/day</Tag>
                <Tag>Avg Pages/Active Day: {insightsQuery.data.data.avgPagesPerActiveDay}</Tag>
              </Space>
            ) : (
              <Alert
                type="info"
                showIcon
                title="Advanced Pacing Projections Require Readora Studio"
                description="Basic overview metrics, charts, heatmaps, CSV export, and Reading Wrapped remain free for every reader. Upgrade to Readora Studio to unlock multi-cycle pacing projections."
              />
            )}
          </Card>
        </>
      ) : null}
    </Space>
  );
}
