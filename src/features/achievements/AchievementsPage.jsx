import {
  Alert,
  Button,
  Card,
  Pagination,
  Progress,
  Select,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Award,
  BarChart3,
  BookOpen,
  Compass,
  Feather,
  Flame,
  Library,
  ListChecks,
  Lock,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import {
  ENTRY_TYPE_LABELS,
  TIER_COLORS,
  useAchievementsMeQuery,
  useXpHistoryQuery,
} from './useAchievements.js';

function renderMilestoneIcon(iconKey, unlocked) {
  const color = unlocked ? '#2D5140' : '#8C8C8C';
  switch (iconKey) {
    case 'book':
      return <BookOpen size={18} color={color} aria-hidden="true" />;
    case 'flame':
      return <Flame size={18} color={unlocked ? '#D8C18A' : color} aria-hidden="true" />;
    case 'compass':
      return <Compass size={18} color={color} aria-hidden="true" />;
    case 'library':
      return <Library size={18} color={color} aria-hidden="true" />;
    case 'feather':
      return <Feather size={18} color={color} aria-hidden="true" />;
    case 'trophy':
      return <Trophy size={18} color={unlocked ? '#D8C18A' : color} aria-hidden="true" />;
    default:
      return <Award size={18} color={color} aria-hidden="true" />;
  }
}

export function AchievementsPage() {
  useDocumentTitle('XP, Achievements & Milestones');
  const navigate = useNavigate();

  const reducedMotionPref = useSelector((state) => state.ui.reducedMotion);
  const systemPrefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const isReducedMotion =
    reducedMotionPref === 'reduce' ||
    (reducedMotionPref === 'system' && systemPrefersReduced);

  const [categoryFilter, setCategoryFilter] = useState('');
  const [entryTypeFilter, setEntryTypeFilter] = useState('');
  const [xpPage, setXpPage] = useState(1);
  const [dismissedKeys, setDismissedKeys] = useState([]);

  const achievementsQuery = useAchievementsMeQuery();
  const xpQuery = useXpHistoryQuery({
    entryType: entryTypeFilter,
    page: xpPage,
    limit: 15,
  });

  const data = achievementsQuery.data?.data;
  const levelInfo = data?.level || {
    totalXp: 0,
    level: 1,
    title: 'Apprentice Reader',
    nextLevelMinXp: 500,
    xpToNextLevel: 500,
    progressPercent: 0,
    levels: [
      { level: 1, minXp: 0, title: 'Apprentice Reader' },
      { level: 2, minXp: 500, title: 'Story Seeker' },
      { level: 3, minXp: 1500, title: 'Shelf Curator' },
      { level: 4, minXp: 3000, title: 'Cozy Scholar' },
      { level: 5, minXp: 6000, title: 'Library Archivist' },
      { level: 6, minXp: 10000, title: 'Master Bibliophile' },
    ],
  };

  const allAchievements = data?.achievements || [];
  const filteredAchievements = categoryFilter
    ? allAchievements.filter((a) => a.category === categoryFilter)
    : allAchievements;

  const recentNotifications = (data?.recentNotifications || []).filter(
    (n) => !dismissedKeys.includes(n.achievementKey),
  );

  const xpData = xpQuery.data?.data;
  const transactions = xpData?.transactions || [];
  const xpSummary = xpData?.summary || { totalXp: levelInfo.totalXp, earnedXp: 0, compensatedXp: 0 };
  const xpPagination = xpQuery.data?.meta?.pagination || {
    page: 1,
    limit: 15,
    total: transactions.length,
  };

  const xpColumns = [
    {
      title: 'Date',
      key: 'date',
      render: (_, row) =>
        row.localDate ||
        (row.createdAt ? new Date(row.createdAt).toLocaleDateString() : '—'),
    },
    {
      title: 'Type',
      dataIndex: 'entryType',
      key: 'entryType',
      render: (val) => (
        <Tag color={val === 'compensation' ? 'red' : val === 'milestone' ? 'gold' : 'green'}>
          {ENTRY_TYPE_LABELS[val] || val}
        </Tag>
      ),
    },
    {
      title: 'XP',
      dataIndex: 'amount',
      key: 'amount',
      render: (amt) => (
        <Typography.Text strong style={{ color: amt >= 0 ? '#2D5140' : '#A65D57' }}>
          {amt >= 0 ? `+${amt}` : amt} XP
        </Typography.Text>
      ),
    },
    {
      title: 'Summary & Adjustment Reason',
      key: 'summary',
      render: (_, row) => (
        <div>
          <Typography.Text>{row.summary}</Typography.Text>
          {row.reason ? (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              {row.reason}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      title: 'Event Key',
      dataIndex: 'rewardEventKey',
      key: 'rewardEventKey',
      render: (val) => (
        <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
          {val}
        </Typography.Text>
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
              XP, Achievements &amp; Milestones
            </Typography.Title>
            <Typography.Text type="secondary" style={{ display: 'block', marginBottom: '10px' }}>
              Earn XP from verified reading sessions, finished books, tasks, and canonical
              milestones with a transparent immutable ledger.
            </Typography.Text>
            <Space wrap size="small">
              <Tag color="green">
                Level {levelInfo.level}: {levelInfo.title}
              </Tag>
              <Tag color="gold">{levelInfo.totalXp} Total XP</Tag>
              {isReducedMotion ? <Tag>Reduced Motion Active</Tag> : null}
            </Space>
          </div>

          <Space wrap size="small">
            <Button icon={<BookOpen size={14} aria-hidden="true" />} onClick={() => navigate('/')}>
              Home Library
            </Button>
            <Button
              icon={<ListChecks size={14} aria-hidden="true" />}
              onClick={() => navigate('/tasks')}
            >
              Reading Tasks
            </Button>
            <Button
              icon={<BarChart3 size={14} aria-hidden="true" />}
              onClick={() => navigate('/stats')}
            >
              Reports &amp; Wrapped
            </Button>
            <Button
              type="primary"
              icon={<ShoppingBag size={14} aria-hidden="true" />}
              onClick={() => navigate('/store')}
            >
              Decor Store
            </Button>
          </Space>
        </div>
      </Card>

      {achievementsQuery.isLoading ? (
        <LoadingState message="Calculating level progress and canonical milestones..." />
      ) : achievementsQuery.isError ? (
        <ErrorState
          title="Unable to load achievements"
          description={achievementsQuery.error?.message}
          onRetry={() => achievementsQuery.refetch()}
        />
      ) : (
        <>
          {recentNotifications.length > 0 ? (
            <Alert
              type="success"
              showIcon
              icon={<Sparkles size={16} aria-hidden="true" />}
              data-celebration-motion={isReducedMotion ? 'reduced' : 'animated'}
              style={{
                transition: isReducedMotion ? 'none' : 'transform 220ms ease, opacity 220ms ease',
              }}
              title={
                recentNotifications.some((n) => n.isNewlyUnlocked)
                  ? `Milestone Unlocked! Congratulations on "${recentNotifications[0].title}" (+${recentNotifications[0].xpReward} XP)`
                  : `Unlocked Milestones (${data.unlockedCount} of ${data.totalCount})`
              }
              description={
                <Space wrap size="small">
                  {recentNotifications.map((n) => (
                    <Tag key={n.achievementKey} color="gold">
                      {n.title} (+{n.xpReward} XP)
                    </Tag>
                  ))}
                </Space>
              }
              action={
                <Button
                  size="small"
                  onClick={() =>
                    setDismissedKeys((prev) => [
                      ...prev,
                      ...recentNotifications.map((n) => n.achievementKey),
                    ])
                  }
                >
                  Dismiss
                </Button>
              }
            />
          ) : null}

          <Card size="small" title="Level Progress & Thresholds (0 / 500 / 1500 / 3000 / 6000 / 10000 XP)">
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
                  gap: '12px',
                }}
              >
                <Card size="small">
                  <Statistic
                    title="Current Level"
                    value={levelInfo.level}
                    suffix={`/ ${levelInfo.levels.length} (${levelInfo.title})`}
                    prefix={<Trophy size={15} aria-hidden="true" />}
                  />
                </Card>
                <Card size="small">
                  <Statistic
                    title="Total Verified XP"
                    value={levelInfo.totalXp}
                    suffix="XP"
                    prefix={<Sparkles size={15} aria-hidden="true" />}
                  />
                </Card>
                <Card size="small">
                  <Statistic
                    title="Next Level Threshold"
                    value={levelInfo.nextLevelMinXp ?? levelInfo.currentLevelMinXp}
                    suffix={
                      levelInfo.nextLevelMinXp
                        ? `XP (${levelInfo.xpToNextLevel} XP left)`
                        : 'XP (Max Rank)'
                    }
                  />
                </Card>
                <Card size="small">
                  <Statistic
                    title="Badges Unlocked"
                    value={data.unlockedCount}
                    suffix={`/ ${data.totalCount}`}
                    prefix={<Award size={15} aria-hidden="true" />}
                  />
                </Card>
              </div>

              <div>
                <Progress
                  percent={levelInfo.progressPercent}
                  strokeColor="#2D5140"
                  aria-label="Level XP progress"
                />
                <Space wrap size="small" style={{ marginTop: '8px' }}>
                  {levelInfo.levels.map((lvl) => (
                    <Tag
                      key={lvl.level}
                      color={levelInfo.level >= lvl.level ? 'green' : 'default'}
                    >
                      Lv.{lvl.level} ({lvl.minXp} XP) — {lvl.title}
                    </Tag>
                  ))}
                </Space>
              </div>
            </Space>
          </Card>

          <Card>
            <Tabs
              defaultActiveKey="badges"
              items={[
                {
                  key: 'badges',
                  label: `Badge Gallery (${data.unlockedCount}/${data.totalCount})`,
                  children: (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <Space wrap size="small">
                        <Select
                          aria-label="Filter badge category"
                          value={categoryFilter}
                          onChange={setCategoryFilter}
                          style={{ width: 170 }}
                          options={[
                            { value: '', label: 'All Categories' },
                            { value: 'reading', label: 'Reading' },
                            { value: 'streaks', label: 'Streaks' },
                            { value: 'exploration', label: 'Exploration' },
                            { value: 'collection', label: 'Collection' },
                            { value: 'journal', label: 'Journal' },
                          ]}
                        />
                      </Space>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                          gap: '14px',
                        }}
                      >
                        {filteredAchievements.map((ach) => (
                          <Card
                            key={ach.key}
                            size="small"
                            aria-label={`Achievement badge: ${ach.title}`}
                            style={{
                              borderColor: ach.unlocked ? '#2D5140' : undefined,
                            }}
                            title={
                              <Space size="small">
                                {renderMilestoneIcon(ach.iconKey, ach.unlocked)}
                                <span>{ach.title}</span>
                              </Space>
                            }
                            extra={
                              ach.unlocked ? (
                                <Tag color="green">Unlocked</Tag>
                              ) : ach.status === 'revoked' ? (
                                <Tag color="red">Adjusted</Tag>
                              ) : (
                                <Tag icon={<Lock size={11} aria-hidden="true" />}>Locked</Tag>
                              )
                            }
                          >
                            <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                              <Typography.Text
                                type="secondary"
                                style={{ fontSize: 'var(--text-xs)' }}
                              >
                                {ach.description}
                              </Typography.Text>
                              <Space wrap size={[4, 4]}>
                                <Tag color={TIER_COLORS[ach.tier] || 'default'}>{ach.tier}</Tag>
                                <Tag color="gold">+{ach.xpReward} XP</Tag>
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
                                    {ach.currentValue} / {ach.threshold}
                                  </span>
                                  <span>{ach.percentComplete}%</span>
                                </div>
                                <Progress
                                  percent={Math.min(100, ach.percentComplete)}
                                  size="small"
                                  strokeColor={ach.unlocked ? '#2D5140' : '#84B097'}
                                />
                              </div>
                              {ach.unlocked && ach.unlockedAt ? (
                                <Typography.Text
                                  type="secondary"
                                  style={{ fontSize: 'var(--text-xs)' }}
                                >
                                  Unlocked on {new Date(ach.unlockedAt).toLocaleDateString()}
                                </Typography.Text>
                              ) : null}
                              {ach.revocationReason ? (
                                <Typography.Text
                                  type="danger"
                                  style={{ fontSize: 'var(--text-xs)' }}
                                >
                                  {ach.revocationReason}
                                </Typography.Text>
                              ) : null}
                            </Space>
                          </Card>
                        ))}
                      </div>
                    </Space>
                  ),
                },
                {
                  key: 'ledger',
                  label: `Immutable XP Ledger (${xpPagination.total})`,
                  children: (
                    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '10px',
                        }}
                      >
                        <Space wrap size="small">
                          <Tag color="green">Earned: +{xpSummary.earnedXp} XP</Tag>
                          <Tag color="red">Adjustments: -{xpSummary.compensatedXp} XP</Tag>
                          <Tag color="gold">Net Total: {xpSummary.totalXp} XP</Tag>
                        </Space>

                        <Select
                          aria-label="Filter XP entry type"
                          value={entryTypeFilter}
                          onChange={(val) => {
                            setEntryTypeFilter(val);
                            setXpPage(1);
                          }}
                          style={{ width: 190 }}
                          options={[
                            { value: '', label: 'All Ledger Entries' },
                            { value: 'session', label: 'Reading Sessions' },
                            { value: 'cycle_finish', label: 'Finished Books' },
                            { value: 'task', label: 'Task Rewards' },
                            { value: 'milestone', label: 'Milestone Badges' },
                            { value: 'compensation', label: 'Compensating Adjustments' },
                          ]}
                        />
                      </div>

                      {transactions.length === 0 ? (
                        <EmptyState
                          showCozyCorner={false}
                          title="No XP transactions recorded yet"
                          description="Complete a reading session, finish a book, or unlock a milestone to see ledger entries."
                        />
                      ) : (
                        <>
                          <Table
                            size="small"
                            rowKey="id"
                            dataSource={transactions}
                            columns={xpColumns}
                            pagination={false}
                            scroll={{ x: 'max-content' }}
                          />
                          <Pagination
                            size="small"
                            current={xpPagination.page}
                            pageSize={xpPagination.limit}
                            total={xpPagination.total}
                            onChange={(p) => setXpPage(p)}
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
