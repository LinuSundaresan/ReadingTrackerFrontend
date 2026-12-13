import { Alert, Button, Card, Progress, Space, Tag, Typography } from 'antd';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  Target,
  Timer,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMyLevelQuery } from '../achievements/useAchievements.js';
import { formatCycleProgress, useReadingCyclesQuery } from '../reading/useReadingCycles.js';
import {
  computeClientElapsedSeconds,
  formatClock,
  useActiveSessionQuery,
  usePauseSessionMutation,
  useResumeSessionMutation,
  useStartSessionMutation,
} from '../reading/useReadingSessions.js';
import { useStatsOverviewQuery } from '../stats/useStats.js';

export function HomeDashboardSection({
  todaySummary = null,
  dailyGoalFallback = 20,
  tasks = [],
}) {
  const navigate = useNavigate();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [timerError, setTimerError] = useState('');

  const overviewQuery = useStatsOverviewQuery({ preset: '30d' });
  const levelQuery = useMyLevelQuery();
  const cyclesQuery = useReadingCyclesQuery({ status: 'active', limit: 3 });
  const activeSessionQuery = useActiveSessionQuery();

  const startSessionMutation = useStartSessionMutation();
  const pauseSessionMutation = usePauseSessionMutation();
  const resumeSessionMutation = useResumeSessionMutation();

  const statsTotals = overviewQuery.data?.data?.totals || null;
  const levelData = levelQuery.data?.data || null;
  const activeCycles = cyclesQuery.data?.data?.cycles || [];
  const leadCycle = activeCycles[0] || null;
  const activeSession = activeSessionQuery.data?.data?.session || null;

  useEffect(() => {
    if (activeSession?.status !== 'active') return undefined;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeSession?.status]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onStorage = (evt) => {
      if (evt.key === 'readora_timer_sync') {
        activeSessionQuery.refetch();
      }
    };
    window.addEventListener('storage', onStorage);
    let ch = null;
    if (typeof window.BroadcastChannel === 'function') {
      ch = new window.BroadcastChannel('readora_timer_sync');
      ch.onmessage = () => activeSessionQuery.refetch();
    }
    return () => {
      window.removeEventListener('storage', onStorage);
      if (ch) ch.close();
    };
  }, [activeSessionQuery]);

  const todayAchieved = todaySummary?.achieved ?? 0;
  const todayTarget = todaySummary?.target ?? dailyGoalFallback;
  const todayMetric = todaySummary?.metric ?? 'minutes';
  const todayPercent =
    todaySummary?.percentComplete ??
    (todayTarget > 0 ? Math.min(100, Math.round((todayAchieved / todayTarget) * 100)) : 0);

  const elapsedSeconds = computeClientElapsedSeconds(activeSession, nowMs);

  const handleQuickStart = async () => {
    if (!leadCycle) return;
    setTimerError('');
    try {
      await startSessionMutation.mutateAsync({
        cycleId: leadCycle.id,
        mode: 'stopwatch',
        ambientSound: 'none',
      });
    } catch (err) {
      setTimerError(err?.message || 'Unable to start quick timer.');
    }
  };

  const handlePause = async () => {
    if (!activeSession) return;
    setTimerError('');
    try {
      await pauseSessionMutation.mutateAsync({
        id: activeSession.id,
        ...(activeSession.version ? { expectedVersion: activeSession.version } : {}),
      });
    } catch (err) {
      setTimerError(err?.message || 'Unable to pause quick timer.');
    }
  };

  const handleResume = async () => {
    if (!activeSession) return;
    setTimerError('');
    try {
      await resumeSessionMutation.mutateAsync({
        id: activeSession.id,
        ...(activeSession.version ? { expectedVersion: activeSession.version } : {}),
      });
    } catch (err) {
      setTimerError(err?.message || 'Unable to resume quick timer.');
    }
  };

  return (
    <section aria-label="Reading Dashboard Summary">
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {timerError ? <Alert type="error" showIcon title={timerError} /> : null}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
          }}
        >
          {/* Today Goal Card */}
          <Card size="small" aria-label="Today goal summary card">
            <Space orientation="vertical" size={6} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size={6}>
                  <Target size={15} color="#2D5140" aria-hidden="true" />
                  <Typography.Text strong>Today&apos;s Goal</Typography.Text>
                </Space>
                {todaySummary?.isCompleted ? <Tag color="green">Completed</Tag> : null}
              </div>
              <Typography.Text>
                {todayAchieved} / {todayTarget} {todayMetric}
              </Typography.Text>
              <Progress percent={Math.min(100, todayPercent)} size="small" strokeColor="#2D5140" />
              <Button size="small" onClick={() => navigate('/goals')}>
                Goals &amp; Planner
              </Button>
            </Space>
          </Card>

          {/* Current Streak & Reports Card */}
          <Card size="small" aria-label="Reading streak summary card">
            <Space orientation="vertical" size={6} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size={6}>
                  <Flame size={15} color="#D8C18A" aria-hidden="true" />
                  <Typography.Text strong>Reading Streak</Typography.Text>
                </Space>
                <Tag color="gold">Longest: {statsTotals?.longestStreak ?? 0} d</Tag>
              </div>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {statsTotals?.currentStreak ?? 0} day{(statsTotals?.currentStreak ?? 0) === 1 ? '' : 's'}
              </Typography.Title>
              <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                30-day active time: {statsTotals?.activeMinutes ?? 0} min
                {levelData ? ` • Lv.${levelData.level} (${levelData.totalXp} XP)` : ''}
              </Typography.Text>
              <Space wrap size="small">
                <Button
                  size="small"
                  icon={<BarChart3 size={13} aria-hidden="true" />}
                  onClick={() => navigate('/stats')}
                >
                  Reports &amp; Wrapped
                </Button>
                <Button
                  size="small"
                  icon={<Award size={13} aria-hidden="true" />}
                  onClick={() => navigate('/achievements')}
                >
                  Badges &amp; XP
                </Button>
              </Space>
            </Space>
          </Card>

          {/* Currently Reading Card */}
          <Card size="small" aria-label="Currently reading summary card">
            <Space orientation="vertical" size={6} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size={6}>
                  <BookOpenCheck size={15} color="#2D5140" aria-hidden="true" />
                  <Typography.Text strong>Currently Reading</Typography.Text>
                </Space>
                <Tag color="green">{activeCycles.length} active</Tag>
              </div>
              {leadCycle ? (
                <>
                  <Typography.Text strong ellipsis={{ tooltip: true }}>
                    {leadCycle.book?.title || leadCycle.editionSnapshot?.title || 'Active Book'}
                  </Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    {formatCycleProgress(leadCycle)}
                  </Typography.Text>
                </>
              ) : (
                <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                  No active reading cycle right now.
                </Typography.Text>
              )}
              <Button size="small" onClick={() => navigate('/read')}>
                {leadCycle ? 'Continue Reading' : 'Start a Book'}
              </Button>
            </Space>
          </Card>

          {/* Quick Timer Card */}
          <Card size="small" aria-label="Quick reading timer card">
            <Space orientation="vertical" size={6} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Space size={6}>
                  <Timer size={15} color="#2D5140" aria-hidden="true" />
                  <Typography.Text strong>Quick Timer</Typography.Text>
                </Space>
                {activeSession ? (
                  <Tag color={activeSession.status === 'active' ? 'green' : 'gold'}>
                    {activeSession.status === 'active' ? 'Running' : 'Paused'}
                  </Tag>
                ) : null}
              </div>

              {activeSession ? (
                <>
                  <Typography.Title level={4} style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                    {formatClock(elapsedSeconds)}
                  </Typography.Title>
                  <Space wrap size="small">
                    {activeSession.status === 'active' ? (
                      <Button
                        size="small"
                        icon={<Pause size={13} aria-hidden="true" />}
                        onClick={handlePause}
                        loading={pauseSessionMutation.isPending}
                      >
                        Pause Timer
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        type="primary"
                        icon={<Play size={13} aria-hidden="true" />}
                        onClick={handleResume}
                        loading={resumeSessionMutation.isPending}
                      >
                        Resume Timer
                      </Button>
                    )}
                    <Button size="small" onClick={() => navigate('/read')}>
                      Open Timer
                    </Button>
                  </Space>
                </>
              ) : leadCycle ? (
                <>
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Ready for {leadCycle.book?.title || 'your current book'}
                  </Typography.Text>
                  <Space wrap size="small">
                    <Button
                      size="small"
                      type="primary"
                      icon={<Play size={13} aria-hidden="true" />}
                      onClick={handleQuickStart}
                      loading={startSessionMutation.isPending}
                    >
                      Start Quick Timer
                    </Button>
                    <Button size="small" onClick={() => navigate('/read')}>
                      Full Timer
                    </Button>
                  </Space>
                </>
              ) : (
                <>
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Start an active book cycle to launch a quick reading timer.
                  </Typography.Text>
                  <Button size="small" onClick={() => navigate('/read')}>
                    Open Read Workspace
                  </Button>
                </>
              )}
            </Space>
          </Card>
        </div>

        {/* Compact Task Section — renders cleanly whenever tasks are available */}
        {Array.isArray(tasks) && tasks.length > 0 ? (
          <Card
            size="small"
            title="Today's Reading Tasks"
            aria-label="Compact task section"
            extra={
              <Button size="small" onClick={() => navigate('/tasks')}>
                Open Tasks
              </Button>
            }
          >
            <Space wrap size="small">
              {tasks.map((task) => {
                const label = task.ruleSnapshot?.title || task.title;
                const isDone = Boolean(task.completed || task.status === 'completed');
                const progressText =
                  task.progressLabel ||
                  (task.ruleSnapshot?.target !== undefined
                    ? `${task.progressValue ?? 0}/${task.ruleSnapshot.target}`
                    : '');
                return (
                  <Tag
                    key={task.id || label}
                    color={isDone ? 'green' : task.status === 'rest_day' ? 'gold' : 'default'}
                    icon={<CheckCircle2 size={12} aria-hidden="true" />}
                  >
                    {label}
                    {progressText ? ` (${progressText})` : ''}
                  </Tag>
                );
              })}
            </Space>
          </Card>
        ) : null}
      </Space>
    </section>
  );
}
