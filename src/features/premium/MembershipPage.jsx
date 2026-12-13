import { Alert, Button, Card, Space, Tag, Typography } from 'antd';
import { CheckCircle2, Crown, ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import {
  useBillingMeQuery,
  useCancelSubscriptionMutation,
  useRefundSubscriptionMutation,
  useSandboxCheckoutMutation,
} from '../ai/useAiAndPremium.js';

export function MembershipPage() {
  useDocumentTitle('Readora Studio & Tiers — Readora');

  const billingQuery = useBillingMeQuery();
  const checkoutMutation = useSandboxCheckoutMutation();
  const cancelMutation = useCancelSubscriptionMutation();
  const refundMutation = useRefundSubscriptionMutation();
  const [feedback, setFeedback] = useState(null);

  if (billingQuery.isLoading) {
    return <LoadingState message="Loading tier and entitlement details..." />;
  }

  if (billingQuery.isError) {
    return (
      <ErrorState
        title="Unable to load membership details"
        description={billingQuery.error?.message}
        onRetry={() => billingQuery.refetch()}
      />
    );
  }

  const data = billingQuery.data?.data;
  const entitlement = data?.entitlement || {};
  const isPremium = Boolean(data?.isPremium);
  const freeCaps = data?.freeTierCapabilities || [];
  const premiumCaps = data?.premiumCapabilities || [];
  const billingStatus = data?.billingStatus || {};

  const handleCheckout = async (planKey) => {
    setFeedback(null);
    try {
      const idempotencyKey = `sbx_${planKey}_${Date.now()}`;
      await checkoutMutation.mutateAsync({ planKey, idempotencyKey });
      setFeedback({ type: 'success', text: `Sandbox ${planKey} activated with zero live charges.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Sandbox upgrade failed.' });
    }
  };

  const handleCancel = async () => {
    setFeedback(null);
    try {
      await cancelMutation.mutateAsync({ immediate: true });
      setFeedback({ type: 'info', text: 'Sandbox subscription cancelled cleanly.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to cancel subscription.' });
    }
  };

  const handleRefund = async () => {
    setFeedback(null);
    try {
      await refundMutation.mutateAsync({ reason: 'Sandbox refund check' });
      setFeedback({ type: 'warning', text: 'Sandbox subscription refunded; premium access revoked.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to process sandbox refund.' });
    }
  };

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <Typography.Title level={2} style={{ marginBottom: '4px' }}>
            <Crown size={20} style={{ marginRight: '8px' }} aria-hidden="true" />
            Readora Free &amp; Studio Membership
          </Typography.Title>
          <Typography.Text type="secondary">
            Core reading timer, shelves, basic statistics, achievements, and community features stay
            free. Readora Studio unlocks optional AI and Studio themes/insights server-side.
          </Typography.Text>
        </div>
        <Tag color={isPremium ? 'gold' : 'green'}>
          Current Tier: {isPremium ? 'Premium (Studio)' : 'Free'}
        </Tag>
      </div>

      {feedback ? <Alert type={feedback.type} showIcon title={feedback.text} /> : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '16px',
        }}
      >
        <Card title="Free Reader Tier (Included Always)" size="small">
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            {freeCaps.map((cap) => (
              <div key={cap} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <CheckCircle2 size={15} color="#2D5140" aria-hidden="true" />
                <span>{cap}</span>
              </div>
            ))}
          </Space>
        </Card>

        <Card
          title="Readora Studio (Server-Enforced Premium)"
          size="small"
          extra={
            <Link to="/assistant">
              <Button size="small">Open AI Companion</Button>
            </Link>
          }
        >
          <Space orientation="vertical" size="small" style={{ width: '100%' }}>
            {premiumCaps.map((cap) => (
              <div key={cap} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <Crown size={15} color="#B87D28" aria-hidden="true" />
                <span>{cap}</span>
              </div>
            ))}
          </Space>
        </Card>
      </div>

      <Card size="small" title="Entitlement & Payment Sandbox State">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <Space wrap>
            <Tag>Status: {entitlement.status || 'inactive'}</Tag>
            <Tag>Plan: {entitlement.planKey || 'free'}</Tag>
            <Tag>Provider: {billingStatus.provider || 'none'}</Tag>
            <Tag color="blue">Live Charges Disabled</Tag>
          </Space>

          {!billingStatus.sandboxEnabled ? (
            <Alert
              type="info"
              showIcon
              icon={<ShieldAlert size={16} aria-hidden="true" />}
              title="Monetization Sandbox Not Enabled"
              description="No payment provider or live charge flow is enabled without explicit approval and sandbox credentials. Server-side entitlement checks remain active and block unentitled premium access."
            />
          ) : (
            <Space wrap>
              {!isPremium ? (
                <>
                  <Button
                    type="primary"
                    loading={checkoutMutation.isPending}
                    onClick={() => handleCheckout('premium_monthly')}
                  >
                    Activate Sandbox Monthly
                  </Button>
                  <Button
                    loading={checkoutMutation.isPending}
                    onClick={() => handleCheckout('premium_yearly')}
                  >
                    Activate Sandbox Annual
                  </Button>
                </>
              ) : (
                <>
                  <Button loading={cancelMutation.isPending} onClick={handleCancel}>
                    Cancel Sandbox Subscription
                  </Button>
                  <Button danger loading={refundMutation.isPending} onClick={handleRefund}>
                    Refund Sandbox Charge
                  </Button>
                </>
              )}
            </Space>
          )}
        </Space>
      </Card>
    </Space>
  );
}
