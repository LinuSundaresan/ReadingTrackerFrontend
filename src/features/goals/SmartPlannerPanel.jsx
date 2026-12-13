import {
  Alert,
  Button,
  Card,
  Checkbox,
  Input,
  InputNumber,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { CalendarClock, CheckCircle2, Pause, Play, RefreshCw, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  WEEKDAY_OPTIONS,
  useCreatePlanMutation,
  usePreviewPlanMutation,
  useUpdatePlanMutation,
} from './useGoals.js';

function addDaysIso(days) {
  const dt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export function SmartPlannerPanel({ books = [], plans = [], defaultTimezone = 'UTC' }) {
  const [selectedUserBookId, setSelectedUserBookId] = useState('');
  const [deadlineDate, setDeadlineDate] = useState(() => addDaysIso(14));
  const [readingDaysOfWeek, setReadingDaysOfWeek] = useState([1, 3, 5, 0]);
  const [dailyMinutesTarget, setDailyMinutesTarget] = useState(25);
  const [previewData, setPreviewData] = useState(null);
  const [planError, setPlanError] = useState('');

  const previewMutation = usePreviewPlanMutation();
  const createPlanMutation = useCreatePlanMutation();
  const updatePlanMutation = useUpdatePlanMutation();

  const resolvedUserBookId = selectedUserBookId || books[0]?.id || '';

  const handlePreview = async () => {
    setPlanError('');
    if (!resolvedUserBookId) {
      setPlanError('Add a book to your library first to plan it.');
      return;
    }
    try {
      const res = await previewMutation.mutateAsync({
        userBookId: resolvedUserBookId,
        deadlineDate,
        readingDaysOfWeek,
        dailyMinutesTarget: Number(dailyMinutesTarget || 20),
        timezone: defaultTimezone,
      });
      setPreviewData(res?.data?.preview || null);
    } catch (err) {
      setPreviewData(null);
      setPlanError(err?.message || 'Unable to compute smart reading plan preview.');
    }
  };

  const handleCreatePlan = async () => {
    setPlanError('');
    try {
      await createPlanMutation.mutateAsync({
        userBookId: resolvedUserBookId,
        deadlineDate,
        readingDaysOfWeek,
        dailyMinutesTarget: Number(dailyMinutesTarget || 20),
        timezone: defaultTimezone,
      });
      setPreviewData(null);
    } catch (err) {
      setPlanError(err?.message || 'Unable to create reading plan.');
    }
  };

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Card
        size="small"
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} aria-hidden="true" />
            <span>Build a Smart Reading Plan</span>
          </span>
        }
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {planError ? <Alert type="error" showIcon title={planError} /> : null}

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '12px',
            }}
          >
            <div>
              <label htmlFor="planner-book-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                Book to Plan
              </label>
              <Select
                id="planner-book-select"
                aria-label="Book for smart reading plan"
                value={resolvedUserBookId || undefined}
                onChange={(val) => {
                  setSelectedUserBookId(val);
                  setPreviewData(null);
                }}
                style={{ width: '100%' }}
                options={books.map((b) => ({
                  value: b.id,
                  label: b.book?.title || 'Untitled',
                }))}
              />
            </div>

            <div>
              <label htmlFor="planner-deadline" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                Target Finish Date
              </label>
              <Input
                id="planner-deadline"
                type="date"
                value={deadlineDate}
                onChange={(e) => {
                  setDeadlineDate(e.target.value);
                  setPreviewData(null);
                }}
              />
            </div>

            <div>
              <label htmlFor="planner-minutes" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                Daily Minutes (used when pages unknown)
              </label>
              <InputNumber
                id="planner-minutes"
                min={5}
                max={600}
                value={dailyMinutesTarget}
                onChange={(val) => {
                  setDailyMinutesTarget(val ?? 20);
                  setPreviewData(null);
                }}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div>
            <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
              Preferred Reading Days
            </Typography.Text>
            <Checkbox.Group
              options={WEEKDAY_OPTIONS}
              value={readingDaysOfWeek}
              onChange={(vals) => {
                setReadingDaysOfWeek(vals);
                setPreviewData(null);
              }}
            />
          </div>

          <Space wrap>
            <Button
              onClick={handlePreview}
              loading={previewMutation.isPending}
              disabled={!resolvedUserBookId}
            >
              Preview Plan
            </Button>
            <Button
              type="primary"
              onClick={handleCreatePlan}
              loading={createPlanMutation.isPending}
              disabled={!resolvedUserBookId}
            >
              Save Smart Plan
            </Button>
          </Space>

          {previewData ? (
            <Alert
              type="info"
              showIcon
              title={
                previewData.zeroRemaining
                  ? `${previewData.bookTitle}: 0 remaining pages`
                  : previewData.mode === 'pages'
                    ? `${previewData.bookTitle}: ~${previewData.perDayTarget} pages / reading day`
                    : `${previewData.bookTitle}: ${previewData.perDayTarget} min / reading day (unknown length or audio)`
              }
              description={
                previewData.zeroRemaining
                  ? 'No remaining pages left to schedule.'
                  : `${previewData.readingDaysCount} scheduled reading day(s) from ${previewData.startDate} to ${previewData.deadlineDate} (${previewData.timezone}).`
              }
            />
          ) : null}
        </Space>
      </Card>

      {plans.length === 0 ? (
        <Typography.Text type="secondary">
          No reading plans created yet. Preview and save a plan above to pace any book gently.
        </Typography.Text>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {plans.map((plan) => (
            <Card
              key={plan.id}
              size="small"
              title={
                <Space wrap size="small">
                  <CalendarClock size={15} aria-hidden="true" />
                  <span>{plan.title}</span>
                  <Tag color={plan.status === 'active' ? 'green' : plan.status === 'completed' ? 'blue' : 'gold'}>
                    {plan.status}
                  </Tag>
                  <Tag>{plan.mode === 'pages' ? 'By Pages' : 'By Minutes'}</Tag>
                </Space>
              }
              extra={
                <Space wrap size="small">
                  <Button
                    size="small"
                    icon={<RefreshCw size={13} aria-hidden="true" />}
                    loading={updatePlanMutation.isPending}
                    onClick={() =>
                      updatePlanMutation.mutate({ id: plan.id, action: 'recalculate' })
                    }
                  >
                    Recalculate Pace
                  </Button>
                  {plan.status === 'paused' ? (
                    <Button
                      size="small"
                      icon={<Play size={13} aria-hidden="true" />}
                      onClick={() => updatePlanMutation.mutate({ id: plan.id, action: 'resume' })}
                    >
                      Resume
                    </Button>
                  ) : plan.status === 'active' ? (
                    <Button
                      size="small"
                      icon={<Pause size={13} aria-hidden="true" />}
                      onClick={() => updatePlanMutation.mutate({ id: plan.id, action: 'pause' })}
                    >
                      Pause
                    </Button>
                  ) : null}
                  {plan.status !== 'completed' ? (
                    <Button
                      size="small"
                      icon={<CheckCircle2 size={13} aria-hidden="true" />}
                      onClick={() => updatePlanMutation.mutate({ id: plan.id, action: 'complete' })}
                    >
                      Mark Done
                    </Button>
                  ) : null}
                </Space>
              }
            >
              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  Window: {plan.startDate} {'->'} {plan.deadlineDate} ({plan.timezone}) •{' '}
                  {plan.activeSchedule.length} scheduled sessions
                </Typography.Text>

                {plan.pendingRevision ? (
                  <Alert
                    type="warning"
                    showIcon
                    title="Revised Reading Plan Suggested"
                    description={plan.pendingRevision.message}
                    action={
                      <Space wrap>
                        <Button
                          size="small"
                          type="primary"
                          onClick={() =>
                            updatePlanMutation.mutate({
                              id: plan.id,
                              action: 'accept_revision',
                            })
                          }
                        >
                          Accept Revised Plan
                        </Button>
                        <Button
                          size="small"
                          onClick={() =>
                            updatePlanMutation.mutate({
                              id: plan.id,
                              action: 'dismiss_revision',
                            })
                          }
                        >
                          Dismiss
                        </Button>
                      </Space>
                    }
                  />
                ) : null}

                {plan.activeSchedule.length > 0 ? (
                  <Table
                    size="small"
                    rowKey="date"
                    dataSource={plan.activeSchedule.slice(0, 7)}
                    pagination={false}
                    columns={[
                      { title: 'Reading Date', dataIndex: 'date', key: 'date' },
                      {
                        title: 'Target',
                        key: 'target',
                        render: (_v, row) => `${row.plannedAmount} ${row.unit}`,
                      },
                    ]}
                  />
                ) : null}
              </Space>
            </Card>
          ))}
        </div>
      )}
    </Space>
  );
}
