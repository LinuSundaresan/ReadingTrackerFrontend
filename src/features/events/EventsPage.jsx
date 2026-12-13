import {
  Badge,
  Button,
  Calendar,
  Card,
  Progress,
  Segmented,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import { Award, Calendar as CalendarIcon, ListFilter, Plus, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { EventCreateModal } from './EventCreateModal.jsx';
import { useEventsQuery, useJoinEventMutation } from './useEvents.js';

const STATUS_COLORS = {
  active: 'green',
  scheduled: 'blue',
  completed: 'gold',
  cancelled: 'red',
};

const CATEGORY_FILTER_OPTIONS = [
  { value: '', label: 'All Categories' },
  { value: 'weekend_readathon', label: 'Weekend Readathon' },
  { value: 'thirty_day_challenge', label: '30-Day Challenge' },
  { value: 'malayalam_literature_month', label: 'Malayalam Literature Month' },
  { value: 'book_bingo', label: 'Book Bingo' },
  { value: 'genre_explorer', label: 'Genre Explorer' },
  { value: 'custom', label: 'Custom' },
];

export function EventsPage() {
  useDocumentTitle('Reading Events & Challenges — Readora');
  const navigate = useNavigate();

  const [scope, setScope] = useState('all');
  const [category, setCategory] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [createOpen, setCreateOpen] = useState(false);

  const eventsQuery = useEventsQuery({ scope, category, page: 1, limit: 30 });
  const joinMutation = useJoinEventMutation();

  const events = eventsQuery.data?.data?.events || [];
  const presets = eventsQuery.data?.data?.presets || [];

  const getEventsForDate = (dayjsVal) => {
    const key = dayjsVal.format('YYYY-MM-DD');
    return events.filter((ev) => {
      const startDay = ev.startsAt ? ev.startsAt.slice(0, 10) : '';
      const endDay = ev.endsAt ? ev.endsAt.slice(0, 10) : '';
      return startDay && endDay && key >= startDay && key <= endDay;
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        width: '100%',
        minWidth: 0,
      }}
    >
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
          <Typography.Title level={2} style={{ marginBottom: '4px' }}>
            Reading Events &amp; Challenges
          </Typography.Title>
          <Typography.Text type="secondary">
            Join readathons, 30-day goals, Malayalam Literature Month, Book Bingo, and Genre Explorer
            tracked strictly via verified sessions.
          </Typography.Text>
        </div>

        <Button
          type="primary"
          icon={<Plus size={16} aria-hidden="true" />}
          onClick={() => setCreateOpen(true)}
        >
          Create Challenge
        </Button>
      </div>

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
          <div style={{ maxWidth: '100%', overflowX: 'auto' }}>
            <Segmented
              aria-label="Events filter"
              value={scope}
              onChange={setScope}
              options={[
                { value: 'all', label: 'All' },
                { value: 'active', label: 'Active' },
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'joined', label: 'Joined' },
                { value: 'mine', label: 'My Created' },
                { value: 'past', label: 'Past / Cancelled' },
              ]}
            />
          </div>

          <Space wrap size="small" style={{ maxWidth: '100%' }}>
            <Select
              aria-label="Filter events by category"
              value={category}
              onChange={setCategory}
              options={CATEGORY_FILTER_OPTIONS}
              style={{ width: 'min(210px, 100%)' }}
            />

            <Segmented
              aria-label="Events view mode"
              value={viewMode}
              onChange={setViewMode}
              options={[
                {
                  value: 'list',
                  label: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <ListFilter size={13} aria-hidden="true" />
                      List
                    </span>
                  ),
                },
                {
                  value: 'calendar',
                  label: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <CalendarIcon size={13} aria-hidden="true" />
                      Calendar
                    </span>
                  ),
                },
              ]}
            />
          </Space>
        </div>
      </Card>

      {eventsQuery.isLoading ? (
        <LoadingState message="Loading reading events..." />
      ) : eventsQuery.isError ? (
        <ErrorState
          title="Unable to load reading events"
          description={eventsQuery.error?.message}
          onRetry={() => eventsQuery.refetch()}
        />
      ) : events.length === 0 ? (
        <EmptyState
          showCozyCorner={false}
          title="No matching challenges found"
          description="Create a new reading challenge or adjust your filter."
          actionLabel="Create Challenge"
          onAction={() => setCreateOpen(true)}
        />
      ) : viewMode === 'calendar' ? (
        <Card title="Challenge Calendar">
          <Calendar
            fullscreen={false}
            cellRender={(current) => {
              const hits = getEventsForDate(current);
              if (hits.length === 0) return null;
              return (
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {hits.slice(0, 2).map((ev) => (
                    <li key={ev.id}>
                      <Badge
                        status={ev.status === 'active' ? 'success' : 'processing'}
                        text={ev.title.slice(0, 14)}
                      />
                    </li>
                  ))}
                </ul>
              );
            }}
          />
        </Card>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))',
            gap: '16px',
          }}
        >
          {events.map((ev) => {
            const p = ev.myParticipation;
            const joined = Boolean(p && (p.status === 'joined' || p.status === 'completed'));
            const canJoin =
              !joined && ev.status !== 'cancelled' && ev.status !== 'completed';
            const isFull =
              ev.capacity !== null && ev.participantsCount >= Number(ev.capacity);

            return (
              <Card
                key={ev.id}
                size="small"
                data-testid={`event-card-${ev.id}`}
                title={
                  <Link to={`/events/${ev.id}`}>
                    <Typography.Text strong>{ev.title}</Typography.Text>
                  </Link>
                }
                extra={
                  <Tag color={STATUS_COLORS[ev.status] || 'default'}>
                    {ev.status.toUpperCase()}
                  </Tag>
                }
              >
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  {ev.description ? (
                    <Typography.Paragraph style={{ marginBottom: 0 }}>
                      {ev.description}
                    </Typography.Paragraph>
                  ) : null}

                  <Space wrap size={[4, 4]}>
                    <Tag>{ev.category.replace(/_/g, ' ')}</Tag>
                    <Tag>{ev.visibility}</Tag>
                    {ev.metricCriteria?.languageFilter ? (
                      <Tag color="purple">{ev.metricCriteria.languageFilter}</Tag>
                    ) : null}
                    <Tag icon={<Users size={11} aria-hidden="true" />}>
                      {ev.participantsCount}
                      {ev.capacity ? ` / ${ev.capacity}` : ''} joined
                    </Tag>
                  </Space>

                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Goal: {ev.metricCriteria?.targetValue} {ev.metricCriteria?.criterionType} • TZ:{' '}
                    {ev.timezone}
                  </Typography.Text>

                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Window: {new Date(ev.startsAt).toLocaleDateString()} –{' '}
                    {new Date(ev.endsAt).toLocaleDateString()}
                  </Typography.Text>

                  {joined ? (
                    <div>
                      <Progress
                        percent={p.progressPercent || 0}
                        size="small"
                        status={p.status === 'completed' ? 'success' : 'active'}
                      />
                      <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                        Progress: {p.progressValue} / {p.ruleSnapshot?.targetValue} (
                        {p.status === 'completed' ? 'Completed' : 'Joined'})
                      </Typography.Text>
                    </div>
                  ) : null}

                  <Space wrap size="small" style={{ marginTop: '4px' }}>
                    {canJoin ? (
                      <Button
                        size="small"
                        type="primary"
                        disabled={isFull}
                        loading={joinMutation.isPending}
                        onClick={() => joinMutation.mutate({ eventId: ev.id })}
                      >
                        {isFull ? 'Full' : 'Join Challenge'}
                      </Button>
                    ) : null}
                    {p?.certificate ? (
                      <Tag color="gold" icon={<Award size={12} aria-hidden="true" />}>
                        Certificate Earned
                      </Tag>
                    ) : null}
                    <Button
                      size="small"
                      icon={<Trophy size={13} aria-hidden="true" />}
                      onClick={() => navigate(`/events/${ev.id}`)}
                    >
                      Details &amp; Progress
                    </Button>
                  </Space>
                </Space>
              </Card>
            );
          })}
        </div>
      )}

      <EventCreateModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        presets={presets}
        onCreated={(created) => {
          if (created?.id) navigate(`/events/${created.id}`);
        }}
      />
    </div>
  );
}
