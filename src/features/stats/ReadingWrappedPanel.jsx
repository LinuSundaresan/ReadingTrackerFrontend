import { Alert, Button, Card, Select, Space, Statistic, Tag, Typography } from 'antd';
import { Award, Copy, Download, ShieldCheck, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useReadingWrappedQuery } from './useStats.js';
import { buildWrappedCardSvg, buildWrappedShareText } from './wrappedCardUtils.js';

export function ReadingWrappedPanel({ timezone = '' }) {
  const currentYear = new Date().getUTCFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [copiedNotice, setCopiedNotice] = useState('');

  const wrappedQuery = useReadingWrappedQuery({
    year: selectedYear,
    ...(timezone ? { timezone } : {}),
  });

  const wrapped = wrappedQuery.data?.data;

  const yearOptions = [0, 1, 2, 3].map((offset) => {
    const y = currentYear - offset;
    return { value: y, label: String(y) };
  });

  const handleCopySummary = async () => {
    if (!wrapped) return;
    const text = buildWrappedShareText(wrapped);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice('Shareable summary copied to clipboard.');
    } catch {
      setCopiedNotice('Clipboard unavailable; select and copy the summary text below.');
    }
  };

  const handleDownloadSvg = () => {
    if (!wrapped) return;
    const svg = buildWrappedCardSvg(wrapped);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `readora-wrapped-${wrapped.year}.svg`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Card size="small">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <Space wrap align="center">
            <Sparkles size={18} color="#2D5140" aria-hidden="true" />
            <Typography.Title level={4} style={{ margin: 0 }}>
              Annual Reading Wrapped
            </Typography.Title>
            {wrapped?.isPartialYear ? (
              <Tag color="gold">Partial year through {wrapped.periodEnd}</Tag>
            ) : null}
          </Space>

          <Space wrap>
            <Select
              aria-label="Select Reading Wrapped year"
              value={selectedYear}
              onChange={(val) => {
                setSelectedYear(val);
                setCopiedNotice('');
              }}
              options={yearOptions}
              style={{ width: 110 }}
            />
            {wrapped?.hasActivity ? (
              <>
                <Button
                  size="small"
                  icon={<Copy size={13} aria-hidden="true" />}
                  onClick={handleCopySummary}
                >
                  Copy Shareable Summary
                </Button>
                <Button
                  size="small"
                  type="primary"
                  icon={<Download size={13} aria-hidden="true" />}
                  onClick={handleDownloadSvg}
                >
                  Download Wrapped SVG
                </Button>
              </>
            ) : null}
          </Space>
        </div>
      </Card>

      <Alert
        type="success"
        showIcon
        icon={<ShieldCheck size={16} aria-hidden="true" />}
        title="Private Data Excluded from Shareable Summary"
        description="Reading Wrapped strictly uses aggregate reading counts and public book metadata. Private notes, private quotes, private shelves, purchase prices, borrower loans, and email addresses are never included."
      />

      {copiedNotice ? <Alert type="info" showIcon title={copiedNotice} /> : null}

      {wrappedQuery.isLoading ? (
        <LoadingState message={`Preparing your ${selectedYear} Reading Wrapped...`} />
      ) : wrappedQuery.isError ? (
        <ErrorState
          title="Unable to load Reading Wrapped"
          description={wrappedQuery.error?.message}
          onRetry={() => wrappedQuery.refetch()}
        />
      ) : !wrapped?.hasActivity ? (
        <EmptyState
          showCozyCorner={false}
          title={`No reading activity recorded for ${selectedYear}`}
          description="Readora never invents historical wrapped stats. Complete a reading session or finish a book in this year to unlock your summary."
        />
      ) : (
        <Card
          style={{
            background: 'linear-gradient(135deg, #2D5140 0%, #263D30 100%)',
            color: '#F6F3EB',
            borderColor: '#D8C18A',
          }}
          aria-label={`${wrapped.year} Reading Wrapped Summary Card`}
        >
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <div>
              <Typography.Title level={3} style={{ color: '#F6F3EB', marginBottom: '4px' }}>
                {wrapped.year} in Books — {wrapped.readerLabel}
              </Typography.Title>
              <Typography.Text style={{ color: '#BBC2B8' }}>
                {wrapped.periodStart} to {wrapped.periodEnd} ({wrapped.timezone})
              </Typography.Text>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: '12px',
              }}
            >
              <Card size="small">
                <Statistic
                  title="Books Completed"
                  value={wrapped.totals.booksCompleted}
                  prefix={<Award size={15} aria-hidden="true" />}
                />
              </Card>
              <Card size="small">
                <Statistic
                  title="Active Minutes"
                  value={wrapped.totals.activeMinutes}
                  suffix="min"
                />
              </Card>
              <Card size="small">
                <Statistic
                  title="Pages Read"
                  value={wrapped.totals.totalPages}
                  suffix="pp"
                />
              </Card>
              <Card size="small">
                <Statistic
                  title="Longest Streak"
                  value={wrapped.totals.longestStreak}
                  suffix="days"
                />
              </Card>
              <Card size="small">
                <Statistic
                  title="Audio Minutes (Separate)"
                  value={wrapped.totals.audioMinutes}
                  suffix="min"
                />
              </Card>
              <Card size="small">
                <Statistic
                  title="Completion Rate"
                  value={wrapped.totals.completionRatePercent}
                  suffix="%"
                />
              </Card>
            </div>

            <Space wrap size="small">
              {wrapped.highlights.topBook ? (
                <Tag color="gold">Top Book: {wrapped.highlights.topBook.title}</Tag>
              ) : null}
              {wrapped.highlights.topAuthor ? (
                <Tag color="green">Top Author: {wrapped.highlights.topAuthor.name}</Tag>
              ) : null}
              {wrapped.highlights.topGenre ? (
                <Tag color="blue">Top Genre: {wrapped.highlights.topGenre.name}</Tag>
              ) : null}
              {wrapped.highlights.topLanguage ? (
                <Tag color="purple">Top Language: {wrapped.highlights.topLanguage.name}</Tag>
              ) : null}
              {wrapped.highlights.topFormat ? (
                <Tag>Top Format: {wrapped.highlights.topFormat.name}</Tag>
              ) : null}
              {wrapped.highlights.busiestMonth ? (
                <Tag color="cyan">
                  Busiest Month: {wrapped.highlights.busiestMonth.month} (
                  {wrapped.highlights.busiestMonth.activeMinutes} min)
                </Tag>
              ) : null}
            </Space>
          </Space>
        </Card>
      )}
    </Space>
  );
}
