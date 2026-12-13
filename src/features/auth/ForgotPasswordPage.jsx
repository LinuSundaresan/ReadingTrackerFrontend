import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useForgotPasswordMutation } from './useAuth.js';

export function ForgotPasswordPage() {
  useDocumentTitle('Forgot Password');
  const forgotMutation = useForgotPasswordMutation();

  const handleFinish = async (values) => {
    try {
      await forgotMutation.mutateAsync({ email: values.email });
    } catch {
      // Handled via forgotMutation.error
    }
  };

  const mailBlocked = forgotMutation.data?.data?.mailDelivery?.blocked;

  return (
    <div style={{ maxWidth: '460px', margin: '16px auto' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              Reset your password
            </Typography.Title>
            <Typography.Text type="secondary">
              Enter your email address to request a password reset token.
            </Typography.Text>
          </div>

          {forgotMutation.isError && (
            <Alert
              type="error"
              showIcon
              title={forgotMutation.error?.message || 'Unable to process request.'}
            />
          )}

          {forgotMutation.isSuccess && (
            <Alert
              type={mailBlocked ? 'warning' : 'success'}
              showIcon
              title={
                mailBlocked
                  ? 'Mail delivery is currently blocked'
                  : 'Password reset request processed'
              }
              description={
                mailBlocked
                  ? forgotMutation.data.data.mailDelivery.message
                  : forgotMutation.data.data.message
              }
            />
          )}

          <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: 'Enter your email address.' },
                { type: 'email', message: 'Enter a valid email address.' },
              ]}
            >
              <Input autoComplete="email" placeholder="reader@example.com" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              icon={<Mail size={16} aria-hidden="true" />}
              loading={forgotMutation.isPending}
            >
              Send Reset Instructions
            </Button>
          </Form>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
            }}
          >
            <Link to="/reset-password">Have a reset token?</Link>
            <Link to="/login">Back to sign in</Link>
          </div>
        </Space>
      </Card>
    </div>
  );
}
