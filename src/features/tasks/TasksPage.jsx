import {
  Alert,
  Button,
  Card,
  Checkbox,
  Pagination,
  Progress,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Coffee,
  ListChecks,
  SkipForward,
  Sparkles,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import {
  TASK_CRITERION_LABELS,
  TASK_DIFFICULTY_OPTIONS,
  WEEKDAY_OPTIONS,
  useTasksHistoryQuery,
  useTasksTodayQuery,
  useUpdateTaskPreferencesMutation,
} from './useTasks.js';

const STATUS_TAG_COLORS = {
  completed: 'green',
  active: 'blue',
  skipped: 'default',
  rest_day: 'gold',
  expired: 'default',
  opted_out: 'orange',
};

const STATUS_LABELS = {
  completed: 'Completed',
  active: 'Active',
  skipped: 'Skipped',
  rest_day: 'Rest Day',
  expired: 'Expired',
  opted_out: 'Opted Out',
};

export function TasksPage() {
  useDocumentTitle('Reading Tasks & Habits');
  const navigate = useNavigate();

  const [historyPeriod, setHistoryPeriod] = useState('');
  const [historyStatus, setHistoryStatus] = useState('');
  const [historyPage, setHistoryPage] = useState(1);
  const [feedback, setFeedback] = useState(null);

  const todayQuery = useTasksTodayQuery();
  const historyQuery = useTasksHistoryQuery({
    period: historyPeriod,
    status: historyStatus,
    page: historyPage,
    limit: 15,
  });
  const prefMutation = useUpdateTaskPreferencesMutation();

  const data = todayQuery.data?.data;
  const tasks = data?.tasks || [];
  const preferences = data?.preferences || {
    enabled: true,
    difficulty: 'standard',
    restDays: [],
    optedOutTemplateKeys: [],
  };
  const templates = data?.templates || [];
  const summary = data?.summary || { total: 0, completed: 0, active: 0, xpEarnedThisWindow: 0 };

  const historyData = historyQuery.data?.data;
  const historyTasks = historyData?.tasks || [];
  const historySummary = historyData?.summary || { totalCompleted: 0, totalXpEarned: 0 };
  const historyPagination = historyQuery.data?.meta?.pagination || {
    page: 1,
    limit: 15,
    total: historyTasks.length,
  };

  const runPreferenceUpdate = async (payload, successText) => {
    setFeedback(null);
    try {
      await prefMutation.mutateAsync(payload);
      if (successText) {
        setFeedback({ type: 'success', text: successText });
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to update task preferences.' });
    }
  };

  const historyColumns = [
    {
      title: 'Window',
      key: 'window',
      render: (_, row) => `${row.windowStartDate} to ${row.windowEndDate}`,
    },
    {
      title: 'Task (Frozen Rule)',
      key: 'title',
      render: (_, row) => (
        <div>
          <Typography.Text strong>{row.ruleSnapshot?.title || row.templateKey}</Typography.Text>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
            {TASK_CRITERION_LABELS[row.ruleSnapshot?.criterionType] || row.ruleSnapshot?.criterionType}{' '}
            • v{row.ruleSnapshot?.templateVersion}
          </div>
        </div>
      ),
    },
    {
      title: 'Period / Difficulty',
      key: 'meta',
      render: (_, row) => (
        <Space wrap size={[4, 4]}>
          <Tag>{row.period}</Tag>
          <Tag color="gold">{row.ruleSnapshot?.difficulty || row.difficulty}</Tag>
        </Space>
      ),
    },
    {
      title: 'Progress',
      key: 'progress',
      render: (_, row) =>
        `${row.progressValue} / ${row.ruleSnapshot?.target ?? row.targetValue} (${row.percentComplete}%)`,
    },
    {
      title: 'Reward',
      key: 'reward',
      render: (_, row) => (
        <Tag color={row.rewardClaimed ? 'green' : 'default'}>
          +{row.ruleSnapshot?.rewardXp ?? 0} XP {row.rewardClaimed ? 'Claimed' : ''}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={STATUS_TAG_COLORS[status] || 'default'}>{STATUS_LABELS[status] || status}</Tag>
      ),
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
              Reading Tasks &amp; Habits
            </Typography.Title>
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '10px' }}>
              Daily, weekly, and monthly reading challenges generated idempotently in your timezone
              with preserved historical rule snapshots.
            </Typography.Text>
            <Space wrap size="small">
              {data ? (
                <>
                  <Tag color="green">Timezone: {data.timezone}</Tag>
                  <Tag color="gold">Difficulty: {preferences.difficulty}</Tag>
                  {data.isRestDayToday ? (
                    <Tag color="gold" icon={<Coffee size={12} aria-hidden="true" />}>
                      Rest Day Today
                    </Tag>
                  ) : null}
                </>
              ) : null}
            </Space>
          </div>

          <Space wrap size="small">
            <Button icon={<BookOpen size={14} aria-hidden="true" />} onClick={() => navigate('/')}>
              Home Library
            </Button>
            <Button icon={<Target size={14} aria-hidden="true" />} onClick={() => navigate('/goals')}>
              Goals &amp; Planner
            </Button>
            <Button
              icon={<BarChart3 size={14} aria-hidden="true" />}
              onClick={() => navigate('/stats')}
            >
              Reports &amp; Wrapped
            </Button>
            <Button
              icon={<Award size={14} aria-hidden="true" />}
              onClick={() => navigate('/achievements')}
            >
              Badges &amp; XP
            </Button>
          </Space>
        </div>
      </Card>

      {feedback ? (
        <Alert
          type={feedback.type}
          showIcon
          closable
          onClose={() => setFeedback(null)}
          title={feedback.text}
        />
      ) : null}

      {todayQuery.isLoading ? (
        <LoadingState message="Loading your reading tasks..." />
      ) : todayQuery.isError ? (
        <ErrorState
          title="Unable to load reading tasks"
          description={todayQuery.error?.message}
          onRetry={() => todayQuery.refetch()}
        />
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
              gap: '12px',
            }}
          >
            <Card size="small">
              <Statistic
                title="Current Window Tasks"
                value={summary.total}
                prefix={<ListChecks size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Completed This Window"
                value={summary.completed}
                prefix={<CheckCircle2 size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="Window XP Earned"
                value={summary.xpEarnedThisWindow}
                suffix="XP"
                prefix={<Sparkles size={15} aria-hidden="true" />}
              />
            </Card>
            <Card size="small">
              <Statistic
                title="All-Time Completed Tasks"
                value={historySummary.totalCompleted}
                prefix={<Award size={15} aria-hidden="true" />}
              />
            </Card>
          </div>

          <Card size="small" title="Task Preferences & Rest Days">
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '18px',
                }}
              >
                <Space align="center">
                  <Switch
                    aria-label="Enable reading tasks"
                    checked={Boolean(preferences.enabled)}
                    loading={prefMutation.isPending}
                    onChange={(checked) =>
                      runPreferenceUpdate(
                        { id: 'global', enabled: checked },
                        checked
                          ? 'Reading tasks enabled.'
                          : 'Opted out of active reading tasks.',
                      )
                    }
                  />
                  <Typography.Text>Enable automatic task assignments</Typography.Text>
                </Space>

                <Space align="center">
                  <Typography.Text strong>Difficulty:</Typography.Text>
                  <Select
                    aria-label="Task difficulty"
                    value={preferences.difficulty}
                    options={TASK_DIFFICULTY_OPTIONS}
                    disabled={prefMutation.isPending}
                    style={{ width: 130 }}
                    onChange={(val) =>
                      runPreferenceUpdate(
                        { id: 'global', difficulty: val },
                        `Task difficulty set to ${val} for upcoming assignments.`,
                      )
                    }
                  />
                </Space>
              </div>

              <div>
                <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
                  Rest Days (Daily tasks pause cleanly on selected weekdays):
                </Typography.Text>
                <Checkbox.Group
                  aria-label="Task rest days"
                  options={WEEKDAY_OPTIONS}
                  value={preferences.restDays || []}
                  disabled={prefMutation.isPending}
                  onChange={(days) =>
                    runPreferenceUpdate({ id: 'global', restDays: days }, 'Rest days updated.')
                  }
                />
              </div>
            </Space>
          </Card>

          <Card>
            <Tabs
              defaultActiveKey="current"
              items={[
                {
                  key: 'current',
                  label: `Active & Current Tasks (${tasks.length})`,
                  children: !preferences.enabled ? (
                    <Alert
                      type="info"
                      showIcon
                      title="You are currently opted out of reading tasks"
                      description="Your historical task completions remain preserved. Re-enable automatic task assignments above whenever you would like new challenges."
                    />
                  ) : tasks.length === 0 ? (
                    <EmptyState
                      showCozyCorner={false}
                      title="No active reading tasks in this window"
                      description="Re-enable opted-out templates below or turn tasks back on."
                    />
                  ) : (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                          gap: '14px',
                        }}
                      >
                        {tasks.map((task) => {
                          const rule = task.ruleSnapshot || {};
                          const criterionLabel =
                            TASK_CRITERION_LABELS[rule.criterionType] || rule.criterionType;
                          return (
                            <Card
                              key={task.id}
                              size="small"
                              aria-label={`Task card: ${rule.title}`}
                              title={rule.title}
                              extra={
                                <Tag color={STATUS_TAG_COLORS[task.status] || 'default'}>
                                  {STATUS_LABELS[task.status] || task.status}
                                </Tag>
                              }
                            >
                              <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                                <Typography.Text
                                  type="secondary"
                                  style={{ fontSize: 'var(--text-xs)' }}
                                >
                                  {rule.description}
                                </Typography.Text>

                                <Space wrap size={[4, 4]}>
                                  <Tag>{task.period}</Tag>
                                  <Tag color="green">
                                    {rule.target} {criterionLabel}
                                  </Tag>
                                  <Tag color="gold">+{rule.rewardXp} XP</Tag>
                                  <Tag>v{rule.templateVersion}</Tag>
                                </Space>

                                <div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      fontSize: 'var(--text-xs)',
                                      marginBottom: '4px',
                                    }}
                                  >
                                    <span>
                                      {task.progressValue} / {rule.target} {criterionLabel}
                                    </span>
                                    <span>{task.percentComplete}%</span>
                                  </div>
                                  <Progress
                                    percent={Math.min(100, task.percentComplete)}
                                    size="small"
                                    strokeColor={
                                      task.status === 'completed' ? '#2D5140' : '#477B62'
                                    }
                                  />
                                </div>

                                <Space wrap size="small">
                                  {task.status === 'active' ? (
                                    <>
                                      <Button
                                        size="small"
                                        icon={<SkipForward size={13} aria-hidden="true" />}
                                        loading={prefMutation.isPending}
                                        onClick={() =>
                                          runPreferenceUpdate(
                                            { id: task.id, action: 'skip', skipReason: 'Skipped by user' },
                                            `Skipped "${rule.title}" for this window.`,
                                          )
                                        }
                                      >
                                        Skip
                                      </Button>
                                      {task.period === 'daily' ? (
                                        <Button
                                          size="small"
                                          icon={<Coffee size={13} aria-hidden="true" />}
                                          loading={prefMutation.isPending}
                                          onClick={() =>
                                            runPreferenceUpdate(
                                              { id: task.id, action: 'mark_rest_day' },
                                              `Marked today as a rest day for "${rule.title}".`,
                                            )
                                          }
                                        >
                                          Rest Today
                                        </Button>
                                      ) : null}
                                      <Button
                                        size="small"
                                        loading={prefMutation.isPending}
                                        onClick={() =>
                                          runPreferenceUpdate(
                                            { id: task.id, action: 'opt_out' },
                                            `Opted out of "${rule.title}".`,
                                          )
                                        }
                                      >
                                        Opt Out
                                      </Button>
                                    </>
                                  ) : task.status === 'skipped' ? (
                                    <Button
                                      size="small"
                                      loading={prefMutation.isPending}
                                      onClick={() =>
                                        runPreferenceUpdate(
                                          { id: task.id, action: 'unskip' },
                                          `Resumed "${rule.title}".`,
                                        )
                                      }
                                    >
                                      Resume Task
                                    </Button>
                                  ) : task.status === 'opted_out' ? (
                                    <Button
                                      size="small"
                                      type="primary"
                                      loading={prefMutation.isPending}
                                      onClick={() =>
                                        runPreferenceUpdate(
                                          { id: task.id, action: 'opt_in' },
                                          `Re-enabled "${rule.title}".`,
                                        )
                                      }
                                    >
                                      Opt Back In
                                    </Button>
                                  ) : null}
                                </Space>
                              </Space>
                            </Card>
                          );
                        })}
                      </div>

                      {preferences.optedOutTemplateKeys?.length > 0 ? (
                        <Alert
                          type="info"
                          showIcon
                          title="Opted-out task templates"
                          description={
                            <Space wrap size="small">
                              {preferences.optedOutTemplateKeys.map((tplKey) => {
                                const tpl = templates.find((item) => item.key === tplKey);
                                return (
                                  <Button
                                    key={tplKey}
                                    size="small"
                                    onClick={() =>
                                      runPreferenceUpdate(
                                        {
                                          id: 'global',
                                          optedOutTemplateKeys:
                                            preferences.optedOutTemplateKeys.filter(
                                              (k) => k !== tplKey,
                                            ),
                                        },
                                        `Re-enabled "${tpl?.title || tplKey}".`,
                                      )
                                    }
                                  >
                                    Re-enable {tpl?.title || tplKey}
                                  </Button>
                                );
                              })}
                            </Space>
                          }
                        />
                      ) : null}
                    </Space>
                  ),
                },
                {
                  key: 'history',
                  label: `Completion History (${historyPagination.total})`,
                  children: (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <Space wrap size="small" aria-label="Task history filters">
                        <Select
                          aria-label="Filter history period"
                          value={historyPeriod}
                          onChange={(val) => {
                            setHistoryPeriod(val);
                            setHistoryPage(1);
                          }}
                          style={{ width: 140 }}
                          options={[
                            { value: '', label: 'All Periods' },
                            { value: 'daily', label: 'Daily' },
                            { value: 'weekly', label: 'Weekly' },
                            { value: 'monthly', label: 'Monthly' },
                          ]}
                        />
                        <Select
                          aria-label="Filter history status"
                          value={historyStatus}
                          onChange={(val) => {
                            setHistoryStatus(val);
                            setHistoryPage(1);
                          }}
                          style={{ width: 150 }}
                          options={[
                            { value: '', label: 'All Statuses' },
                            { value: 'completed', label: 'Completed' },
                            { value: 'active', label: 'Active' },
                            { value: 'skipped', label: 'Skipped' },
                            { value: 'rest_day', label: 'Rest Day' },
                            { value: 'expired', label: 'Expired' },
                            { value: 'opted_out', label: 'Opted Out' },
                          ]}
                        />
                      </Space>

                      {historyTasks.length === 0 ? (
                        <EmptyState
                          showCozyCorner={false}
                          title="No matching task history"
                          description="Completed, skipped, and active window records will appear here."
                        />
                      ) : (
                        <>
                          <Table
                            size="small"
                            rowKey="id"
                            dataSource={historyTasks}
                            columns={historyColumns}
                            pagination={false}
                            scroll={{ x: 'max-content' }}
                          />
                          <Pagination
                            size="small"
                            current={historyPagination.page}
                            pageSize={historyPagination.limit}
                            total={historyPagination.total}
                            onChange={(p) => setHistoryPage(p)}
                          />
                        </>
                      )}
                    </Space>
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}
    </Space>
  );
}
