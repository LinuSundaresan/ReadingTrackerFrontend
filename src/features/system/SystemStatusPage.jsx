import { Alert, Button, Card, Descriptions, Space, Typography } from 'antd';
import { RefreshCw } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useHealthQuery, useReadinessQuery } from './useSystemStatus.js';

export function SystemStatusPage() {
  useDocumentTitle('System Status');

  const healthQuery = useHealthQuery();
  const readinessQuery = useReadinessQuery();

  const handleRefresh = () => {
    healthQuery.refetch();
    readinessQuery.refetch();
  };

  const healthState = healthQuery.isLoading
    ? 'loading'
    : healthQuery.isError
      ? 'unhealthy'
      : 'healthy';

  const readinessState = readinessQuery.isLoading
    ? 'loading'
    : readinessQuery.isError
      ? 'unhealthy'
      : 'healthy';

  const healthLabel =
    healthState === 'loading'
      ? 'Checking API...'
      : healthState === 'healthy'
        ? 'API Online'
        : 'API Unreachable';

  const readinessLabel =
    readinessState === 'loading'
      ? 'Checking Database...'
      : readinessState === 'healthy'
        ? 'Database Ready'
        : 'Dependency Outage';

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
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
            System Foundation Status
          </Typography.Title>
          <Typography.Text type="secondary">
            Live verification of the Express API and MongoDB readiness endpoints.
          </Typography.Text>
        </div>

        <Button
          type="primary"
          icon={<RefreshCw size={16} aria-hidden="true" />}
          onClick={handleRefresh}
          loading={healthQuery.isFetching || readinessQuery.isFetching}
        >
          Refresh Checks
        </Button>
      </div>

      <Card
        title="API Liveness (/api/v1/health)"
        extra={<StatusBadge state={healthState} label={healthLabel} />}
      >
        {healthQuery.isError ? (
          <Alert
            type="error"
            showIcon
            title="Liveness check failed"
            description={healthQuery.error?.message || 'Unable to reach /api/v1/health'}
          />
        ) : (
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Status">
              {healthQuery.data?.data?.status ?? 'Checking...'}
            </Descriptions.Item>
            <Descriptions.Item label="Service">
              {healthQuery.data?.data?.service ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Timestamp (UTC)">
              {healthQuery.data?.data?.timestamp ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Request ID">
              {healthQuery.data?.meta?.requestId ?? '—'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Card>

      <Card
        title="Database Readiness (/api/v1/ready)"
        extra={<StatusBadge state={readinessState} label={readinessLabel} />}
      >
        {readinessQuery.isError ? (
          <Alert
            type="error"
            showIcon
            title={readinessQuery.error?.code || 'Readiness check failed'}
            description={
              readinessQuery.error?.message || 'Unable to verify MongoDB readiness.'
            }
          />
        ) : (
          <Descriptions column={1} size="small">
            <Descriptions.Item label="Status">
              {readinessQuery.data?.data?.status ?? 'Checking...'}
            </Descriptions.Item>
            <Descriptions.Item label="MongoDB">
              {readinessQuery.data?.data?.checks?.database ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Timestamp (UTC)">
              {readinessQuery.data?.data?.timestamp ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Request ID">
              {readinessQuery.data?.meta?.requestId ?? '—'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Card>
    </Space>
  );
}
