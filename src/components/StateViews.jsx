import { Alert, Button, Card, Space, Spin, Typography } from 'antd';
import { RefreshCw, WifiOff } from 'lucide-react';
import { CozyCornerBackdrop } from './CozyCornerBackdrop.jsx';

export function LoadingState({ message = 'Loading your reading space...' }) {
  return (
    <Card>
      <div
        role="status"
        aria-live="polite"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          padding: '32px 16px',
          textAlign: 'center',
        }}
      >
        <Spin size="large" />
        <Typography.Text type="secondary">{message}</Typography.Text>
      </div>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  showCozyCorner = true,
}) {
  return (
    <Card>
      <Space
        orientation="vertical"
        size="middle"
        style={{
          width: '100%',
          alignItems: 'center',
          textAlign: 'center',
          padding: '16px 8px',
        }}
      >
        {showCozyCorner && <CozyCornerBackdrop compact />}
        <div>
          <Typography.Title level={3} style={{ marginBottom: '6px' }}>
            {title}
          </Typography.Title>
          <Typography.Text type="secondary">{description}</Typography.Text>
        </div>
        {actionLabel && onAction && (
          <Button type="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
      </Space>
    </Card>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Please try refreshing or retrying the request.',
  onRetry,
}) {
  return (
    <Alert
      type="error"
      showIcon
      title={title}
      description={
        <Space orientation="vertical" size="small">
          <span>{description}</span>
          {onRetry && (
            <Button
              size="small"
              icon={<RefreshCw size={14} aria-hidden="true" />}
              onClick={onRetry}
            >
              Try again
            </Button>
          )}
        </Space>
      }
    />
  );
}

export function OfflineBanner({ isOnline, pendingCount = 0, conflictCount = 0, onOpenSync }) {
  if (isOnline && pendingCount === 0 && conflictCount === 0) return null;

  if (!isOnline) {
    return (
      <div role="status" aria-live="polite" style={{ marginBottom: '16px' }}>
        <Alert
          type="warning"
          showIcon
          icon={<WifiOff size={16} aria-hidden="true" />}
          title="You are currently offline"
          description={
            <Space wrap size="small">
              <span>
                Offline reading timers and virtual library layout edits are saved locally and queued
                {pendingCount > 0 ? ` (${pendingCount} pending)` : ''}.
              </span>
              {onOpenSync ? (
                <Button size="small" onClick={onOpenSync}>
                  Open Sync Queue
                </Button>
              ) : null}
            </Space>
          }
        />
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" style={{ marginBottom: '16px' }}>
      <Alert
        type={conflictCount > 0 ? 'error' : 'info'}
        showIcon
        title={
          conflictCount > 0
            ? `${conflictCount} layout conflict needs resolution`
            : `${pendingCount} offline operation(s) awaiting sync`
        }
        action={
          onOpenSync ? (
            <Button size="small" type="primary" onClick={onOpenSync}>
              Review Queue
            </Button>
          ) : null
        }
      />
    </div>
  );
}
