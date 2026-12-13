import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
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
  BarChart3,
  FileSearch,
  GitMerge,
  Megaphone,
  Palette,
  Plus,
  ShieldAlert,
  Sliders,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useBookSearchQuery } from '../discover/useCatalogue.js';
import { ROOM_THEME_PALETTES } from '../store/themePalettes.js';
import {
  useAdminAuditLogsQuery,
  useAdminCampaignsQuery,
  useAdminCatalogsQuery,
  useAdminMetricsQuery,
  useAdminReportsQuery,
  useAdminUsersQuery,
  useApproveCampaignMutation,
  useCatalogueMergeMutation,
  useCreateAdminDecorationMutation,
  useCreateCampaignMutation,
  useDispatchCampaignMutation,
  useModerateTargetMutation,
  usePreviewCampaignMutation,
  useUpdateAdminAchievementMutation,
  useUpdateAdminDecorationMutation,
  useUpdateAdminEventMutation,
  useUpdateAdminRewardRuleMutation,
  useUpdateAdminTaskMutation,
  useUpdateAdminThemeMutation,
  useUpdateUserRestrictionMutation,
} from './useAdmin.js';

const DECORATION_ASSET_PRESETS = [
  { value: '/assets/virtual-library/potted-fern.svg', label: 'Cozy Fern SVG' },
  { value: '/assets/virtual-library/monstera-pot.svg', label: 'Terracotta Monstera SVG' },
  { value: '/assets/virtual-library/brass-lamp.svg', label: 'Classic Brass Lamp SVG' },
  { value: '/assets/virtual-library/heritage-brass-lamp.svg', label: 'Nilavilakku Brass Lamp SVG' },
  { value: '/assets/virtual-library/mantel-clock.svg', label: 'Mantel Clock SVG' },
  { value: '/assets/virtual-library/sleeping-cat.svg', label: 'Sleeping Cat SVG' },
  { value: '/assets/virtual-library/carved-bookcase.svg', label: 'Carved Bookcase SVG' },
  { value: '/assets/virtual-library/oak-bookends.svg', label: 'Oak Bookends SVG' },
  { value: '/assets/virtual-library/reader-trophy.svg', label: 'Reader Trophy SVG' },
  { value: '/assets/virtual-library/monsoon-window.svg', label: 'Monsoon Window SVG' },
];

const DECORATION_CATEGORY_OPTIONS = [
  { value: 'plant', label: 'Plant' },
  { value: 'lamp', label: 'Lamp' },
  { value: 'clock', label: 'Clock' },
  { value: 'pet', label: 'Pet' },
  { value: 'bookcase', label: 'Bookcase' },
  { value: 'trophy', label: 'Trophy' },
  { value: 'seasonal', label: 'Seasonal' },
];

export function AdminDashboardPage() {
  useDocumentTitle('Admin Console — Readora');

  const [activeTab, setActiveTab] = useState('metrics');
  const [userSearch, setUserSearch] = useState('');
  const [reportTypeFilter, setReportTypeFilter] = useState('all');
  const [bookSearchQ, setBookSearchQ] = useState('');
  const [sourceBookId, setSourceBookId] = useState('');
  const [targetBookId, setTargetBookId] = useState('');
  const [dryRunResult, setDryRunResult] = useState(null);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [decorOpen, setDecorOpen] = useState(false);
  const [editingTheme, setEditingTheme] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [campaignForm] = Form.useForm();
  const [decorForm] = Form.useForm();
  const [themeForm] = Form.useForm();
  const watchedAssetPath = Form.useWatch('assetPath', decorForm);
  const watchedRepeatable = Form.useWatch('repeatable', decorForm);
  const watchedThemePalette = Form.useWatch('palette', themeForm) || {};

  const metricsQuery = useAdminMetricsQuery();
  const usersQuery = useAdminUsersQuery({ q: userSearch });
  const reportsQuery = useAdminReportsQuery({ type: reportTypeFilter });
  const catalogsQuery = useAdminCatalogsQuery();
  const campaignsQuery = useAdminCampaignsQuery();
  const auditLogsQuery = useAdminAuditLogsQuery();
  const bookSearchQuery = useBookSearchQuery({ q: bookSearchQ, source: 'local', limit: 30 });

  const updateRestrictionMutation = useUpdateUserRestrictionMutation();
  const mergeMutation = useCatalogueMergeMutation();
  const moderateMutation = useModerateTargetMutation();
  const updateTaskMutation = useUpdateAdminTaskMutation();
  const updateAchievementMutation = useUpdateAdminAchievementMutation();
  const updateRewardRuleMutation = useUpdateAdminRewardRuleMutation();
  const updateThemeMutation = useUpdateAdminThemeMutation();
  const createDecorationMutation = useCreateAdminDecorationMutation();
  const updateDecorationMutation = useUpdateAdminDecorationMutation();
  const updateEventMutation = useUpdateAdminEventMutation();
  const createCampaignMutation = useCreateCampaignMutation();
  const previewCampaignMutation = usePreviewCampaignMutation();
  const approveCampaignMutation = useApproveCampaignMutation();
  const dispatchCampaignMutation = useDispatchCampaignMutation();

  const metrics = metricsQuery.data?.data?.metrics;
  const users = usersQuery.data?.data?.users || [];
  const reports = reportsQuery.data?.data?.reports || [];
  const catalogs = catalogsQuery.data?.data;
  const campaigns = campaignsQuery.data?.data?.campaigns || [];
  const auditLogs = auditLogsQuery.data?.data?.logs || [];
  const searchableBooks = bookSearchQuery.data?.data?.localItems || [];

  const handleDryRun = async () => {
    setFeedback(null);
    if (!sourceBookId || !targetBookId) {
      setFeedback({ type: 'error', text: 'Select both a source and target book.' });
      return;
    }
    try {
      const res = await mergeMutation.mutateAsync({ sourceBookId, targetBookId, dryRun: true });
      setDryRunResult(res.data);
      setFeedback({ type: 'info', text: 'Dry run completed cleanly with zero DB writes.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Dry run failed.' });
    }
  };

  const handleExecuteMerge = async () => {
    setFeedback(null);
    try {
      const res = await mergeMutation.mutateAsync({ sourceBookId, targetBookId, dryRun: false });
      setDryRunResult(res.data);
      setFeedback({ type: 'success', text: 'Catalogue books merged and references migrated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Catalogue merge failed.' });
    }
  };

  const overviewTab = metricsQuery.isLoading ? (
    <LoadingState message="Loading aggregate platform metrics..." />
  ) : metricsQuery.isError ? (
    <ErrorState title="Unable to load admin metrics" description={metricsQuery.error?.message} />
  ) : (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
        gap: '16px',
      }}
    >
      <Card size="small">
        <Statistic title="Total Users" value={metrics?.users?.total ?? 0} />
      </Card>
      <Card size="small">
        <Statistic
          title="Restricted / Suspended"
          value={(metrics?.users?.restricted ?? 0) + (metrics?.users?.suspended ?? 0)}
        />
      </Card>
      <Card size="small">
        <Statistic title="Active Works" value={metrics?.catalogue?.totalBooks ?? 0} />
      </Card>
      <Card size="small">
        <Statistic title="Open Reports" value={metrics?.moderation?.openReportsTotal ?? 0} />
      </Card>
      <Card size="small">
        <Statistic title="Completed Sessions" value={metrics?.community?.completedSessions ?? 0} />
      </Card>
      <Card size="small">
        <Statistic
          title="Outbox Dead-Letters"
          value={metrics?.notificationsOutbox?.deadLetter ?? 0}
        />
      </Card>
    </div>
  );

  const reportsTab = (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Select
        aria-label="Filter reports by type"
        value={reportTypeFilter}
        onChange={setReportTypeFilter}
        style={{ width: '220px', maxWidth: '100%' }}
        options={[
          { value: 'all', label: 'All Report Types' },
          { value: 'review', label: 'Reviews' },
          { value: 'post', label: 'Posts' },
          { value: 'comment', label: 'Comments' },
          { value: 'message', label: 'Direct Messages' },
        ]}
      />
      <Table
        rowKey="reportId"
        size="small"
        scroll={{ x: true }}
        dataSource={reports}
        pagination={false}
        columns={[
          { title: 'Type', dataIndex: 'targetType', render: (v) => <Tag>{v}</Tag> },
          { title: 'Reason', dataIndex: 'reason' },
          { title: 'Snippet', dataIndex: 'snippet', ellipsis: true },
          {
            title: 'Target Status',
            dataIndex: 'targetStatus',
            render: (st) => <Tag color={st === 'hidden' ? 'red' : 'green'}>{st}</Tag>,
          },
          {
            title: 'Action',
            render: (_, row) => (
              <Space size="small">
                <Button
                  size="small"
                  danger
                  disabled={row.targetStatus === 'hidden'}
                  onClick={async () => {
                    await moderateMutation.mutateAsync({
                      targetType: row.targetType,
                      targetId: row.targetId,
                      action: 'hide',
                      reason: row.reason,
                    });
                    setFeedback({ type: 'warning', text: `Hid ${row.targetType} ${row.targetId}` });
                  }}
                >
                  Hide Content
                </Button>
                <Button
                  size="small"
                  disabled={row.targetStatus === 'active'}
                  onClick={async () => {
                    await moderateMutation.mutateAsync({
                      targetType: row.targetType,
                      targetId: row.targetId,
                      action: 'restore',
                    });
                    setFeedback({ type: 'success', text: `Restored ${row.targetType}` });
                  }}
                >
                  Restore
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Space>
  );

  const usersTab = (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Input
        aria-label="Search users"
        placeholder="Search by username or email..."
        value={userSearch}
        onChange={(e) => setUserSearch(e.target.value)}
        style={{ maxWidth: '340px' }}
      />
      <Table
        rowKey="id"
        size="small"
        scroll={{ x: true }}
        dataSource={users}
        pagination={false}
        columns={[
          { title: 'Username', dataIndex: 'username' },
          { title: 'Role', dataIndex: 'role', render: (r) => <Tag color={r === 'admin' ? 'gold' : 'blue'}>{r}</Tag> },
          {
            title: 'Status',
            render: (_, u) => {
              const st = u.accountRestriction?.status || 'active';
              return <Tag color={st === 'active' ? 'green' : st === 'restricted' ? 'orange' : 'red'}>{st}</Tag>;
            },
          },
          {
            title: 'Restrictions (Role changes stay privileged CLI-only)',
            render: (_, u) => (
              <Space wrap size="small">
                <Button
                  size="small"
                  disabled={u.role === 'admin'}
                  onClick={() =>
                    updateRestrictionMutation.mutate({
                      userId: u.id,
                      status: 'restricted',
                      reason: 'Admin posting restriction',
                    })
                  }
                >
                  Restrict
                </Button>
                <Button
                  size="small"
                  danger
                  disabled={u.role === 'admin'}
                  onClick={() =>
                    updateRestrictionMutation.mutate({
                      userId: u.id,
                      status: 'suspended',
                      reason: 'Admin suspension',
                    })
                  }
                >
                  Suspend
                </Button>
                <Button
                  size="small"
                  onClick={() =>
                    updateRestrictionMutation.mutate({
                      userId: u.id,
                      status: 'active',
                    })
                  }
                >
                  Activate
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Space>
  );

  const catalogueMergeTab = (
    <Card title="Catalogue Merge with Reference Migration & Dry Run">
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Input
          aria-label="Filter catalogue books for merge"
          placeholder="Filter books by title..."
          value={bookSearchQ}
          onChange={(e) => setBookSearchQ(e.target.value)}
          style={{ maxWidth: '360px' }}
        />
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label htmlFor="merge-source-book" style={{ display: 'block', fontWeight: 600 }}>
              Source Duplicate Book
            </label>
            <Select
              id="merge-source-book"
              aria-label="Source book"
              showSearch
              filterOption={false}
              value={sourceBookId || undefined}
              onChange={(v) => {
                setSourceBookId(v);
                setDryRunResult(null);
              }}
              options={searchableBooks.map((b) => ({ value: b.id, label: `${b.title} (${b.id.slice(-5)})` }))}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label htmlFor="merge-target-book" style={{ display: 'block', fontWeight: 600 }}>
              Target Canonical Book
            </label>
            <Select
              id="merge-target-book"
              aria-label="Target book"
              showSearch
              filterOption={false}
              value={targetBookId || undefined}
              onChange={(v) => {
                setTargetBookId(v);
                setDryRunResult(null);
              }}
              options={searchableBooks.map((b) => ({ value: b.id, label: `${b.title} (${b.id.slice(-5)})` }))}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        <Space wrap>
          <Button onClick={handleDryRun} loading={mergeMutation.isPending}>
            Preview Dry Run
          </Button>
          <Button
            type="primary"
            danger
            disabled={!dryRunResult || dryRunResult.merged}
            loading={mergeMutation.isPending}
            onClick={handleExecuteMerge}
          >
            Execute Merge
          </Button>
        </Space>

        {dryRunResult ? (
          <Card size="small" data-testid="merge-impact-card">
            <Typography.Text strong>
              {dryRunResult.dryRun ? 'Dry-Run Impact Preview (Non-Destructive)' : 'Completed Merge Summary'}
            </Typography.Text>
            <pre style={{ marginTop: '8px', overflowX: 'auto', fontSize: 'var(--text-xs)' }}>
              {JSON.stringify(dryRunResult.counts, null, 2)}
            </pre>
          </Card>
        ) : null}
      </Space>
    </Card>
  );

  const rulesTab = (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <Card size="small" title="Task Templates (Typed Criteria Only)">
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          dataSource={catalogs?.tasks || []}
          columns={[
            { title: 'Key', dataIndex: 'key' },
            { title: 'Title', dataIndex: 'title' },
            { title: 'Criterion', dataIndex: 'criterionType' },
            { title: 'XP', dataIndex: 'rewardXp' },
            {
              title: 'Active',
              render: (_, t) => (
                <Switch
                  checked={Boolean(t.active)}
                  onChange={(checked) => updateTaskMutation.mutate({ id: t.id, active: checked })}
                />
              ),
            },
          ]}
        />
      </Card>

      <Card size="small" title="Achievements, Reward Rules, Themes & Events">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Typography.Text strong>Reward Rules ({catalogs?.rewardRules?.length || 0})</Typography.Text>
          {(catalogs?.rewardRules || []).map((r) => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>
                {r.title} ({r.coins} Leaf Coins)
              </span>
              <Switch
                checked={Boolean(r.active)}
                onChange={(checked) => updateRewardRuleMutation.mutate({ id: r.id, active: checked })}
              />
            </div>
          ))}

          <Typography.Text strong>Library Themes ({catalogs?.themes?.length || 0})</Typography.Text>
          {(catalogs?.themes || []).map((t) => (
            <div
              key={t.id}
              data-testid={`admin-theme-${t.key}`}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                padding: '6px 0',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <Space size="small" wrap>
                <span style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                  {[t.palette?.wallBg, t.palette?.wallAccent, t.palette?.timber, t.palette?.trim]
                    .filter(Boolean)
                    .map((hex, i) => (
                      <span
                        key={`${t.key}-sw-${i}`}
                        style={{
                          width: '14px',
                          height: '14px',
                          borderRadius: '3px',
                          background: hex,
                          border: '1px solid var(--color-border)',
                          display: 'inline-block',
                        }}
                      />
                    ))}
                </span>
                <span>
                  <strong>{t.name}</strong> ({t.priceCoins} coins)
                </span>
              </Space>
              <Space size="small">
                <Button
                  size="small"
                  icon={<Palette size={13} aria-hidden="true" />}
                  data-testid={`customize-theme-${t.key}`}
                  onClick={() => {
                    setEditingTheme(t);
                    themeForm.setFieldsValue({
                      name: t.name,
                      description: t.description,
                      priceCoins: t.priceCoins,
                      palette: { ...(t.palette || {}) },
                    });
                  }}
                >
                  Customize Colors
                </Button>
                <Switch
                  aria-label={`Toggle ${t.name} active`}
                  checked={Boolean(t.active)}
                  onChange={(checked) => updateThemeMutation.mutate({ id: t.id, active: checked })}
                />
              </Space>
            </div>
          ))}

          <Card
            size="small"
            title={`Decorations Catalog (${catalogs?.decorations?.length || 0})`}
            extra={
              <Button
                size="small"
                type="primary"
                icon={<Plus size={14} aria-hidden="true" />}
                onClick={() => setDecorOpen(true)}
              >
                Add Decoration
              </Button>
            }
          >
            <Space orientation="vertical" size="small" style={{ width: '100%' }}>
              {(catalogs?.decorations || []).map((d) => (
                <div
                  key={d.id}
                  data-testid={`admin-decor-${d.key}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '8px',
                    padding: '6px 0',
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <Space size="small" wrap>
                    <img
                      src={d.assetPath}
                      alt={d.name}
                      style={{
                        width: '32px',
                        height: '32px',
                        objectFit: 'contain',
                        background: 'var(--color-plaster)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '2px',
                      }}
                    />
                    <span>
                      <strong>{d.name}</strong> ({d.key})
                    </span>
                    <Tag>{d.category}</Tag>
                    <Tag color={d.isStarter ? 'green' : 'gold'}>
                      {d.isStarter ? 'Starter Free' : `${d.priceCoins} LC`}
                    </Tag>
                    <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {d.repeatable ? `Repeatable (max ${d.maxOwned})` : 'Unique'}
                    </Typography.Text>
                  </Space>
                  <Switch
                    aria-label={`Toggle ${d.name} active`}
                    checked={Boolean(d.active)}
                    onChange={(checked) =>
                      updateDecorationMutation.mutate({ id: d.id, active: checked })
                    }
                  />
                </div>
              ))}
            </Space>
          </Card>

          <Typography.Text strong>Achievements ({catalogs?.achievements?.length || 0})</Typography.Text>
          {(catalogs?.achievements || []).slice(0, 8).map((a) => (
            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>{a.title}</span>
              <Switch
                checked={Boolean(a.active)}
                onChange={(checked) => updateAchievementMutation.mutate({ id: a.id, active: checked })}
              />
            </div>
          ))}

          <Typography.Text strong>Events ({catalogs?.events?.length || 0})</Typography.Text>
          {(catalogs?.events || []).slice(0, 8).map((ev) => (
            <div key={ev.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <span>
                {ev.title} ({ev.status})
              </span>
              <Button
                size="small"
                danger
                disabled={ev.status === 'cancelled'}
                onClick={() => updateEventMutation.mutate({ id: ev.id, status: 'cancelled' })}
              >
                Cancel Event
              </Button>
            </div>
          ))}
        </Space>
      </Card>
    </Space>
  );

  const campaignsTab = (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <Typography.Text type="secondary">
          Notification campaigns require explicit Preview and Approval before Dispatch.
        </Typography.Text>
        <Button type="primary" onClick={() => setCampaignOpen(true)}>
          New Campaign Draft
        </Button>
      </div>

      <Table
        rowKey="id"
        size="small"
        scroll={{ x: true }}
        pagination={false}
        dataSource={campaigns}
        columns={[
          { title: 'Title', dataIndex: 'title' },
          { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={s === 'dispatched' ? 'green' : s === 'approved' ? 'blue' : 'gold'}>{s}</Tag> },
          { title: 'Estimated Recipients', dataIndex: 'estimatedRecipientsCount' },
          { title: 'Dispatched', dataIndex: 'dispatchedCount' },
          {
            title: 'Workflow',
            render: (_, c) => (
              <Space wrap size="small">
                <Button
                  size="small"
                  disabled={c.status === 'dispatched'}
                  onClick={() => previewCampaignMutation.mutate(c.id)}
                >
                  Preview
                </Button>
                <Button
                  size="small"
                  disabled={c.status === 'approved' || c.status === 'dispatched'}
                  onClick={() => approveCampaignMutation.mutate(c.id)}
                >
                  Approve
                </Button>
                <Button
                  size="small"
                  type="primary"
                  disabled={c.status !== 'approved'}
                  onClick={() => dispatchCampaignMutation.mutate(c.id)}
                >
                  Dispatch
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </Space>
  );

  const auditTab = (
    <Table
      rowKey="id"
      size="small"
      scroll={{ x: true }}
      pagination={false}
      dataSource={auditLogs}
      columns={[
        { title: 'Actor', dataIndex: 'actorUsername' },
        { title: 'Action', dataIndex: 'action', render: (a) => <Tag>{a}</Tag> },
        { title: 'Target', render: (_, l) => `${l.targetType}:${l.targetId}` },
        { title: 'Summary', dataIndex: 'summary' },
        { title: 'Time', dataIndex: 'createdAt', render: (d) => (d ? new Date(d).toLocaleString() : '') },
      ]}
    />
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
      {feedback ? <Alert type={feedback.type} showIcon title={feedback.text} /> : null}

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'metrics',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <BarChart3 size={14} aria-hidden="true" />
                Overview Metrics
              </span>
            ),
            children: overviewTab,
          },
          {
            key: 'reports',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <ShieldAlert size={14} aria-hidden="true" />
                Reports &amp; Moderation
              </span>
            ),
            children: reportsTab,
          },
          {
            key: 'users',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Users size={14} aria-hidden="true" />
                Users &amp; Restrictions
              </span>
            ),
            children: usersTab,
          },
          {
            key: 'merge',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <GitMerge size={14} aria-hidden="true" />
                Catalogue Merge
              </span>
            ),
            children: catalogueMergeTab,
          },
          {
            key: 'rules',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Sliders size={14} aria-hidden="true" />
                Rules, Themes &amp; Events
              </span>
            ),
            children: rulesTab,
          },
          {
            key: 'campaigns',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Megaphone size={14} aria-hidden="true" />
                Campaigns
              </span>
            ),
            children: campaignsTab,
          },
          {
            key: 'audit',
            label: (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <FileSearch size={14} aria-hidden="true" />
                Audit Log
              </span>
            ),
            children: auditTab,
          },
        ]}
      />

      <Modal
        open={campaignOpen}
        title="Create Notification Campaign Draft"
        onCancel={() => setCampaignOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={campaignForm}
          layout="vertical"
          initialValues={{ category: 'system', scope: 'all_active' }}
          onFinish={async (vals) => {
            await createCampaignMutation.mutateAsync({
              title: vals.title,
              body: vals.body,
              category: vals.category,
              actionUrl: vals.actionUrl || null,
              targetAudience: { scope: vals.scope, language: null },
            });
            campaignForm.resetFields();
            setCampaignOpen(false);
          }}
        >
          <Form.Item label="Campaign Title" name="title" rules={[{ required: true }]}>
            <Input maxLength={140} />
          </Form.Item>
          <Form.Item label="Message Body" name="body" rules={[{ required: true }]}>
            <Input.TextArea rows={3} maxLength={1000} />
          </Form.Item>
          <Form.Item label="Category" name="category">
            <Select
              options={[
                { value: 'system', label: 'System' },
                { value: 'event', label: 'Event' },
                { value: 'club', label: 'Club' },
              ]}
            />
          </Form.Item>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setCampaignOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createCampaignMutation.isPending}>
              Save Draft
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        open={decorOpen}
        title="Add Store Decoration"
        onCancel={() => setDecorOpen(false)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={decorForm}
          layout="vertical"
          initialValues={{
            category: 'bookcase',
            priceCoins: 25,
            repeatable: false,
            maxOwned: 1,
            defaultWidth: 72,
            defaultHeight: 72,
            assetPath: '/assets/virtual-library/oak-bookends.svg',
            active: true,
          }}
          onFinish={async (vals) => {
            setFeedback(null);
            try {
              await createDecorationMutation.mutateAsync({
                key: String(vals.key || '').trim().toLowerCase(),
                name: vals.name,
                category: vals.category,
                description: vals.description,
                priceCoins: Number(vals.priceCoins ?? 0),
                repeatable: Boolean(vals.repeatable),
                maxOwned: vals.repeatable ? Number(vals.maxOwned || 1) : 1,
                defaultWidth: Number(vals.defaultWidth || 72),
                defaultHeight: Number(vals.defaultHeight || 72),
                assetPath: vals.assetPath,
                active: vals.active !== false,
              });
              decorForm.resetFields();
              setDecorOpen(false);
              setFeedback({ type: 'success', text: `Decoration "${vals.name}" added to Store.` });
            } catch (err) {
              setFeedback({
                type: 'error',
                text: err?.message || 'Unable to add decoration item.',
              });
            }
          }}
        >
          <Form.Item
            label="Unique Key"
            name="key"
            rules={[
              { required: true, message: 'Key is required.' },
              {
                pattern: /^[a-z0-9_]{3,80}$/i,
                message: 'Use 3–80 letters, numbers, or underscores.',
              },
            ]}
          >
            <Input placeholder="vintage_brass_globe" maxLength={80} />
          </Form.Item>
          <Form.Item label="Display Name" name="name" rules={[{ required: true }]}>
            <Input placeholder="Vintage Brass Globe" maxLength={120} />
          </Form.Item>
          <Form.Item label="Category" name="category" rules={[{ required: true }]}>
            <Select options={DECORATION_CATEGORY_OPTIONS} />
          </Form.Item>
          <Form.Item label="Description" name="description" rules={[{ required: true }]}>
            <Input.TextArea rows={2} maxLength={400} />
          </Form.Item>
          <Space wrap style={{ width: '100%' }}>
            <Form.Item label="Price (Leaf Coins)" name="priceCoins" rules={[{ required: true }]}>
              <InputNumber min={0} max={10000} />
            </Form.Item>
            <Form.Item label="Width (px)" name="defaultWidth" rules={[{ required: true }]}>
              <InputNumber min={16} max={240} />
            </Form.Item>
            <Form.Item label="Height (px)" name="defaultHeight" rules={[{ required: true }]}>
              <InputNumber min={16} max={240} />
            </Form.Item>
          </Space>
          <Space wrap align="center" style={{ marginBottom: '12px' }}>
            <Form.Item label="Repeatable" name="repeatable" valuePropName="checked" style={{ marginBottom: 0 }}>
              <Switch />
            </Form.Item>
            {watchedRepeatable ? (
              <Form.Item label="Max Owned" name="maxOwned" style={{ marginBottom: 0 }}>
                <InputNumber min={1} max={20} />
              </Form.Item>
            ) : null}
            <Form.Item label="Active in Store" name="active" valuePropName="checked" style={{ marginBottom: 0 }}>
              <Switch />
            </Form.Item>
          </Space>
          <Form.Item label="Artwork Preset (Optional)">
            <Select
              placeholder="Choose a Cozy Corner SVG preset"
              value={watchedAssetPath}
              options={DECORATION_ASSET_PRESETS}
              onChange={(val) => decorForm.setFieldValue('assetPath', val)}
            />
          </Form.Item>
          <Form.Item
            label="Asset Path (/assets/... or https://...)"
            name="assetPath"
            rules={[{ required: true, message: 'Asset path is required.' }]}
          >
            <Input placeholder="/assets/virtual-library/oak-bookends.svg" maxLength={500} />
          </Form.Item>
          {watchedAssetPath ? (
            <div
              style={{
                background: 'var(--color-plaster)',
                border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-sm)',
                padding: '8px',
                textAlign: 'center',
                marginBottom: '12px',
              }}
            >
              <img
                src={watchedAssetPath}
                alt="Decoration preview"
                style={{ maxHeight: '64px', objectFit: 'contain' }}
              />
            </div>
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={() => setDecorOpen(false)}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createDecorationMutation.isPending}>
              Create Decoration
            </Button>
          </div>
        </Form>
      </Modal>

      <Modal
        open={Boolean(editingTheme)}
        title={`Customize Theme Colors${editingTheme ? `: ${editingTheme.name}` : ''}`}
        onCancel={() => setEditingTheme(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          form={themeForm}
          layout="vertical"
          onFinish={async (vals) => {
            if (!editingTheme) return;
            setFeedback(null);
            try {
              await updateThemeMutation.mutateAsync({
                id: editingTheme.id,
                name: vals.name,
                description: vals.description,
                priceCoins: Number(vals.priceCoins ?? 0),
                palette: vals.palette,
              });
              setEditingTheme(null);
              setFeedback({
                type: 'success',
                text: `Theme "${vals.name}" colors updated.`,
              });
            } catch (err) {
              setFeedback({
                type: 'error',
                text: err?.message || 'Unable to update theme colors.',
              });
            }
          }}
        >
          <div
            style={{
              background: watchedThemePalette.wallBg || '#F6F3EB',
              border: `2px solid ${watchedThemePalette.trim || '#2D5140'}`,
              borderRadius: 'var(--radius-md)',
              padding: '12px',
              marginBottom: '12px',
            }}
          >
            <div
              style={{
                background: watchedThemePalette.wallAccent || '#E8E0CF',
                borderLeft: `6px solid ${watchedThemePalette.timber || '#734E2B'}`,
                borderRight: `6px solid ${watchedThemePalette.timberDark || '#55381D'}`,
                borderBottom: `8px solid ${watchedThemePalette.floor || '#DFD4BE'}`,
                padding: '10px',
                borderRadius: 'var(--radius-sm)',
                color: watchedThemePalette.textInk || '#263D30',
                fontWeight: 600,
                textAlign: 'center',
              }}
            >
              Live Theme Palette Preview
            </div>
          </div>

          <Form.Item label="Theme Name" name="name" rules={[{ required: true }]}>
            <Input maxLength={120} />
          </Form.Item>
          <Form.Item label="Price (Leaf Coins)" name="priceCoins" rules={[{ required: true }]}>
            <InputNumber min={0} max={10000} />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '8px',
            }}
          >
            {[
              ['wallBg', 'Wall Background'],
              ['wallAccent', 'Arch / Wall Accent'],
              ['timber', 'Timber Frame'],
              ['timberDark', 'Timber Shadow'],
              ['trim', 'Trim Accent'],
              ['floor', 'Floor Color'],
              ['textInk', 'Title Text Ink'],
            ].map(([fieldKey, label]) => (
              <Form.Item
                key={fieldKey}
                label={label}
                name={['palette', fieldKey]}
                rules={[
                  { required: true, message: 'Hex color required.' },
                  { pattern: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i, message: 'Use #RRGGBB hex.' },
                ]}
                style={{ marginBottom: '8px' }}
              >
                <Input
                  placeholder="#F6F3EB"
                  prefix={
                    <input
                      type="color"
                      aria-label={`${label} color picker`}
                      value={
                        /^#[0-9a-f]{6}$/i.test(watchedThemePalette[fieldKey] || '')
                          ? watchedThemePalette[fieldKey]
                          : '#2D5140'
                      }
                      onChange={(e) =>
                        themeForm.setFieldValue(['palette', fieldKey], e.target.value.toUpperCase())
                      }
                      style={{
                        width: '20px',
                        height: '20px',
                        padding: 0,
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                      }}
                    />
                  }
                />
              </Form.Item>
            ))}

            <Form.Item
              label="Lamp Glow (Hex or RGBA)"
              name={['palette', 'lampGlow']}
              rules={[{ required: true, message: 'Lamp glow color required.' }]}
              style={{ marginBottom: '8px' }}
            >
              <Input placeholder="rgba(246, 201, 122, 0.28)" maxLength={64} />
            </Form.Item>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
            <Button
              onClick={() => {
                const preset = editingTheme ? ROOM_THEME_PALETTES[editingTheme.key] : null;
                if (preset) {
                  themeForm.setFieldValue('palette', {
                    wallBg: preset.wallBg,
                    wallAccent: preset.wallAccent,
                    timber: preset.timber,
                    timberDark: preset.timberDark,
                    trim: preset.trim,
                    floor: preset.floor || '#DFD4BE',
                    textInk: preset.textInk,
                    lampGlow: preset.lampGlow,
                  });
                }
              }}
            >
              Reset Preset Colors
            </Button>
            <Space>
              <Button onClick={() => setEditingTheme(null)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={updateThemeMutation.isPending}>
                Save Theme Colors
              </Button>
            </Space>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
