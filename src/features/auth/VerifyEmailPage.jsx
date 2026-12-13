import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import { BadgeCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useVerifyEmailMutation } from './useAuth.js';

export function VerifyEmailPage() {
  useDocumentTitle('Verify Email');
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const verifyMutation = useVerifyEmailMutation();

  const handleFinish = async (values) => {
    try {
      await verifyMutation.mutateAsync({ token: values.token });
    } catch {
      // Handled via verifyMutation.error
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '16px auto' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              Verify email address
            </Typography.Title>
            <Typography.Text type="secondary">
              Submit your email verification token to confirm your address.
            </Typography.Text>
          </div>

          {verifyMutation.isError && (
            <Alert
              type="error"
              showIcon
              title={verifyMutation.error?.message || 'Verification failed.'}
            />
          )}

          {verifyMutation.isSuccess && (
            <Alert
              type="success"
              showIcon
              title="Email verified"
              description="Your email address has been verified."
            />
          )}

          <Form
            layout="vertical"
            initialValues={{ token: initialToken }}
            onFinish={handleFinish}
            requiredMark={false}
          >
            <Form.Item
              label="Verification token"
              name="token"
              rules={[{ required: true, message: 'Enter your verification token.' }]}
            >
              <Input placeholder="Paste verification token" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              icon={<BadgeCheck size={16} aria-hidden="true" />}
              loading={verifyMutation.isPending}
            >
              Verify Email
            </Button>
          </Form>

          <Link to="/">Return to account</Link>
        </Space>
      </Card>
    </div>
  );
}
