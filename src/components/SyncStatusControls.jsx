import { Alert, Badge, Button, Card, Drawer, Space, Tag, Typography } from 'antd';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useDispatch, useSelector } from 'react-redux';
import { useMeQuery } from '../features/auth/useAuth.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { getLastOfflineAuthHint } from '../services/offlineDb.js';
import {
  discardSyncOperation,
  resolveLayoutConflict,
  retrySyncOperation,
  syncPendingOperations,
} from '../services/offlineSync.js';
import { setSyncDrawerOpen } from '../store/syncSlice.js';

function getOpLabel(op) {
  if (op.type === 'session_offline_sync') {
    const secs = op.meta?.activeSeconds ?? 0;
    const mins = Math.max(1, Math.round(secs / 60));
    return `Reading Session: ${op.meta?.title || 'Book'} (${mins}m)`;
  }
  if (op.type === 'layout_save') {
    return `Virtual Library Layout: ${op.meta?.roomName || op.meta?.title || 'Room'}`;
  }
  return op.type;
}

export function SyncStatusControls() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const isOnline = useOnlineStatus();
  const meQuery = useMeQuery();
  const userId = meQuery.data?.data?.user?.id || getLastOfflineAuthHint()?.id || null;

  const { operations, isSyncing, lastSyncedAt, drawerOpen } = useSelector((state) => state.sync);
  const pendingCount = operations.filter((o) => o.status === 'pending' || o.status === 'syncing').length;
  const conflictCount = operations.filter((o) => o.status === 'conflict').length;
  const failedCount = operations.filter((o) => o.status === 'failed').length;
  const attentionCount = pendingCount + conflictCount + failedCount;

  let badgeLabel = 'Synced';
  let statusIcon = <Cloud size={15} aria-hidden="true" />;
  if (!isOnline) {
    badgeLabel = attentionCount > 0 ? `Offline (${attentionCount})` : 'Offline';
    statusIcon = <CloudOff size={15} color="#D8C18A" aria-hidden="true" />;
  } else if (conflictCount > 0) {
    badgeLabel = `Conflict (${conflictCount})`;
    statusIcon = <AlertTriangle size={15} color="#F2B880" aria-hidden="true" />;
  } else if (isSyncing) {
    badgeLabel = 'Syncing...';
    statusIcon = <RefreshCw size={15} aria-hidden="true" />;
  } else if (pendingCount > 0 || failedCount > 0) {
    badgeLabel = `Pending (${pendingCount + failedCount})`;
  }

  return (
    <>
      <Badge count={attentionCount} size="small">
        <Button
          size="small"
          ghost
          aria-label={`Offline and sync status: ${badgeLabel}`}
          icon={statusIcon}
          onClick={() => dispatch(setSyncDrawerOpen(true))}
          style={{ color: 'var(--text-on-forest)', borderColor: 'rgba(244,239,228,0.28)' }}
        >
          {badgeLabel}
        </Button>
      </Badge>

      <Drawer
        title="Offline Mode & Sync Queue"
        open={drawerOpen}
        onClose={() => dispatch(setSyncDrawerOpen(false))}
        size="default"
      >
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Alert
            type={!isOnline ? 'warning' : conflictCount > 0 ? 'error' : 'success'}
            showIcon
            title={!isOnline ? 'Offline Mode Active' : isSyncing ? 'Synchronizing...' : 'Connected & Ready'}
            description={
              !isOnline
                ? 'Reading timers and virtual library layout edits are saved locally using timestamps and stable operation IDs.'
                : lastSyncedAt
                  ? `Last synced at ${new Date(lastSyncedAt).toLocaleTimeString()}. Private API responses stay excluded from shared service worker cache.`
                  : 'Queued reading sessions and layout drafts reconcile idempotently on reconnect.'
            }
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <Typography.Text strong>Queued Operations ({operations.length})</Typography.Text>
            <Button
              type="primary"
              size="small"
              icon={<RefreshCw size={14} aria-hidden="true" />}
              disabled={!isOnline || isSyncing || !userId || operations.length === 0}
              loading={isSyncing}
              onClick={() => syncPendingOperations({ userId, dispatch, queryClient, includeFailed: true })}
            >
              Sync Now
            </Button>
          </div>

          {operations.length === 0 ? (
            <Typography.Text type="secondary">
              No pending offline operations. Everything is up to date.
            </Typography.Text>
          ) : (
            operations.map((op) => (
              <Card key={op.opId} size="small">
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                    <Typography.Text strong>{getOpLabel(op)}</Typography.Text>
                    <Tag
                      color={
                        op.status === 'conflict'
                          ? 'red'
                          : op.status === 'failed'
                            ? 'orange'
                            : op.status === 'syncing'
                              ? 'blue'
                              : 'gold'
                      }
                    >
                      {op.status}
                    </Tag>
                  </div>

                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Operation ID: <code>{op.opId}</code>
                  </Typography.Text>

                  {op.lastError ? (
                    <Typography.Text type="danger" style={{ fontSize: 'var(--text-xs)' }}>
                      {op.lastError}
                    </Typography.Text>
                  ) : null}

                  {op.status === 'conflict' && op.type === 'layout_save' ? (
                    <Space wrap size="small">
                      <Button
                        size="small"
                        type="primary"
                        disabled={!isOnline}
                        onClick={() =>
                          resolveLayoutConflict({
                            opId: op.opId,
                            userId,
                            resolution: 'overwrite',
                            dispatch,
                            queryClient,
                          })
                        }
                      >
                        Apply Draft at Server v{op.meta?.serverRevision ?? 'Latest'}
                      </Button>
                      <Button
                        size="small"
                        onClick={() =>
                          resolveLayoutConflict({
                            opId: op.opId,
                            userId,
                            resolution: 'discard',
                            dispatch,
                            queryClient,
                          })
                        }
                      >
                        Discard Draft &amp; Reload
                      </Button>
                    </Space>
                  ) : (
                    <Space wrap size="small">
                      <Button
                        size="small"
                        disabled={!isOnline || op.status === 'syncing'}
                        onClick={() =>
                          retrySyncOperation({ opId: op.opId, userId, dispatch, queryClient })
                        }
                      >
                        Retry
                      </Button>
                      <Button
                        size="small"
                        danger
                        icon={<Trash2 size={13} aria-hidden="true" />}
                        onClick={() =>
                          discardSyncOperation({ opId: op.opId, userId, dispatch, queryClient })
                        }
                      >
                        Discard
                      </Button>
                    </Space>
                  )}
                </Space>
              </Card>
            ))
          )}
        </Space>
      </Drawer>
    </>
  );
}
