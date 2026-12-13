import {
  Alert,
  Button,
  Card,
  Popconfirm,
  Progress,
  Space,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Award,
  Bell,
  Calendar,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMyBooksQuery } from '../library/useLibrary.js';
import { GoalEditorModal } from './GoalEditorModal.jsx';
import { SmartPlannerPanel } from './SmartPlannerPanel.jsx';
import {
  GOAL_METRIC_LABELS,
  GOAL_PERIOD_LABELS,
  useArchiveGoalMutation,
  useCreateGoalMutation,
  useGoalsProgressQuery,
  useReadingPlansQuery,
  useUpdateGoalMutation,
} from './useGoals.js';

export function GoalsPage() {
  useDocumentTitle('Goals & Reading Planner');
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  const progressQuery = useGoalsProgressQuery();
  const plansQuery = useReadingPlansQuery();
  const booksQuery = useMyBooksQuery({ limit: 100 });

  const createGoalMutation = useCreateGoalMutation();
  const updateGoalMutation = useUpdateGoalMutation();
  const archiveGoalMutation = useArchiveGoalMutation();

  const data = progressQuery.data?.data;
  const goals = data?.goals || [];
  const todaySummary = data?.todaySummary;
  const annualSummary = data?.annualSummary;
  const periodHistory = data?.periodHistory || [];
  const reminderSettings = data?.reminderSettings;
  const plans = plansQuery.data?.data?.plans || [];
  const books = booksQuery.data?.data?.items || [];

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
              Goals &amp; Smart Reading Planner
            </Typography.Title>
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '12px' }}>
              Set daily, weekly, monthly, yearly, or custom reading goals, track timer updates via
              outbox, and pace books gently without missed-day penalties.
            </Typography.Text>
            <Space wrap>
              <Button
                type="primary"
                icon={<Plus size={15} aria-hidden="true" />}
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
              >
                New Goal
              </Button>
              <Link to="/profile">
                <Button icon={<Bell size={15} aria-hidden="true" />}>
                  {reminderSettings?.enabled
                    ? `Reminders: ${reminderSettings.preferredTime} (${reminderSettings.channel})`
                    : 'Configure Reminders'}
                </Button>
              </Link>
            </Space>
          </div>
        </div>
      </Card>

      {progressQuery.isLoading ? (
        <LoadingState message="Loading your goals and reading plans..." />
      ) : progressQuery.isError ? (
        <ErrorState
          title="Unable to load reading goals"
          description={progressQuery.error?.message}
          onRetry={() => progressQuery.refetch()}
        />
      ) : (
        <>
          {/* Dashboard Today & Annual Goal Summary Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '14px',
            }}
          >
            <Card
              size="small"
              title={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Target size={16} aria-hidden="true" />
                  <span>Today&apos;s Reading Goal</span>
                </span>
              }
            >
              {todaySummary ? (
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography.Text strong>
                      {todaySummary.achieved} / {todaySummary.target}{' '}
                      {GOAL_METRIC_LABELS[todaySummary.metric]?.toLowerCase() || todaySummary.metric}
                    </Typography.Text>
                    <Tag color={todaySummary.isCompleted ? 'green' : todaySummary.status === 'paused' ? 'gold' : 'default'}>
                      {todaySummary.status === 'paused'
                        ? 'Paused'
                        : todaySummary.isCompleted
                          ? 'Completed'
                          : `${todaySummary.percentComplete}%`}
                    </Tag>
                  </div>
                  <Progress percent={todaySummary.percentComplete} size="small" showInfo={false} />
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Timezone: {todaySummary.timezone}
                  </Typography.Text>
                </Space>
              ) : (
                <Typography.Text type="secondary">No active daily goal configured.</Typography.Text>
              )}
            </Card>

            <Card
              size="small"
              title={
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Award size={16} aria-hidden="true" />
                  <span>Annual Reading Goal</span>
                </span>
              }
            >
              {annualSummary ? (
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography.Text strong>
                      {annualSummary.achieved} / {annualSummary.target} books ({annualSummary.year})
                    </Typography.Text>
                    <Tag color={annualSummary.isCompleted ? 'green' : 'gold'}>
                      {annualSummary.isCompleted ? 'Goal Met' : `${annualSummary.percentComplete}%`}
                    </Tag>
                  </div>
                  <Progress percent={annualSummary.percentComplete} size="small" showInfo={false} />
                </Space>
              ) : (
                <Typography.Text type="secondary">No active yearly book goal configured.</Typography.Text>
              )}
            </Card>
          </div>

          <Card>
            <Tabs
              defaultActiveKey="goals"
              items={[
                {
                  key: 'goals',
                  label: `Reading Goals (${goals.length})`,
                  children: goals.length === 0 ? (
                    <EmptyState
                      showCozyCorner={false}
                      title="No reading goals yet"
                      description="Create a daily, weekly, monthly, yearly, or custom reading goal."
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {goals.map((goal) => (
                        <Card key={goal.id} size="small">
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '10px',
                            }}
                          >
                            <Space wrap size="small">
                              <Typography.Text strong>{goal.title}</Typography.Text>
                              <Tag color="green">{GOAL_PERIOD_LABELS[goal.period]}</Tag>
                              <Tag>{GOAL_METRIC_LABELS[goal.metric]}</Tag>
                              <Tag color={goal.status === 'paused' ? 'gold' : 'default'}>
                                {goal.status}
                              </Tag>
                            </Space>

                            <Space wrap size="small">
                              <Button
                                size="small"
                                icon={<Pencil size={13} aria-hidden="true" />}
                                onClick={() => {
                                  setEditingGoal(goal);
                                  setGoalModalOpen(true);
                                }}
                              >
                                Edit
                              </Button>
                              {goal.status === 'paused' ? (
                                <Button
                                  size="small"
                                  icon={<Play size={13} aria-hidden="true" />}
                                  onClick={() =>
                                    updateGoalMutation.mutate({ id: goal.id, action: 'resume' })
                                  }
                                >
                                  Resume
                                </Button>
                              ) : (
                                <Button
                                  size="small"
                                  icon={<Pause size={13} aria-hidden="true" />}
                                  onClick={() =>
                                    updateGoalMutation.mutate({ id: goal.id, action: 'pause' })
                                  }
                                >
                                  Pause
                                </Button>
                              )}
                              <Popconfirm
                                title="Archive this goal?"
                                onConfirm={() => archiveGoalMutation.mutate(goal.id)}
                              >
                                <Button
                                  size="small"
                                  danger
                                  icon={<Trash2 size={13} aria-hidden="true" />}
                                >
                                  Archive
                                </Button>
                              </Popconfirm>
                            </Space>
                          </div>

                          <div style={{ marginTop: '10px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--text-sm)' }}>
                              <span>
                                Current window ({goal.currentPeriod?.windowStartDate} {'->'}{' '}
                                {goal.currentPeriod?.windowEndDate}):
                              </span>
                              <strong>
                                {goal.currentPeriod?.achievedValue ?? 0} /{' '}
                                {goal.currentPeriod?.targetAtWindow ?? goal.target} (
                                {goal.currentPeriod?.percentComplete ?? 0}%)
                              </strong>
                            </div>
                            <Progress
                              percent={goal.currentPeriod?.percentComplete ?? 0}
                              size="small"
                              showInfo={false}
                            />
                          </div>

                          {goal.history?.length ? (
                            <Alert
                              style={{ marginTop: '8px' }}
                              type="info"
                              title={`Latest history: ${goal.history[goal.history.length - 1].note || goal.history[goal.history.length - 1].action}`}
                            />
                          ) : null}
                        </Card>
                      ))}
                    </div>
                  ),
                },
                {
                  key: 'planner',
                  label: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <Calendar size={14} aria-hidden="true" />
                      Smart Reading Planner ({plans.length})
                    </span>
                  ),
                  children: (
                    <SmartPlannerPanel
                      books={books}
                      plans={plans}
                      defaultTimezone={todaySummary?.timezone || 'UTC'}
                    />
                  ),
                },
                {
                  key: 'history',
                  label: (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <History size={14} aria-hidden="true" />
                      Goal History ({periodHistory.length})
                    </span>
                  ),
                  children: (
                    <Table
                      size="small"
                      rowKey="id"
                      dataSource={periodHistory}
                      pagination={{ pageSize: 12, showSizeChanger: false }}
                      columns={[
                        { title: 'Period', dataIndex: 'period', key: 'period' },
                        { title: 'Metric', dataIndex: 'metric', key: 'metric' },
                        {
                          title: 'Window',
                          key: 'window',
                          render: (_v, row) => `${row.windowStartDate} -> ${row.windowEndDate}`,
                        },
                        { title: 'Target Snapshot', dataIndex: 'targetAtWindow', key: 'targetAtWindow' },
                        { title: 'Achieved', dataIndex: 'achievedValue', key: 'achievedValue' },
                        {
                          title: 'Outcome',
                          key: 'outcome',
                          render: (_v, row) =>
                            row.wasPaused ? (
                              <Tag color="gold">Paused</Tag>
                            ) : row.isCompleted ? (
                              <Tag color="green">Completed</Tag>
                            ) : (
                              <Tag>{row.percentComplete}%</Tag>
                            ),
                        },
                      ]}
                    />
                  ),
                },
              ]}
            />
          </Card>
        </>
      )}

      <GoalEditorModal
        open={goalModalOpen}
        initialGoal={editingGoal}
        defaultTimezone={todaySummary?.timezone || 'UTC'}
        onCancel={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSubmit={async (payload) => {
          if (editingGoal) {
            await updateGoalMutation.mutateAsync({ id: editingGoal.id, ...payload });
          } else {
            await createGoalMutation.mutateAsync(payload);
          }
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        isPending={createGoalMutation.isPending || updateGoalMutation.isPending}
      />
    </Space>
  );
}
