import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import { KeyRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useResetPasswordMutation } from './useAuth.js';

export function ResetPasswordPage() {
  useDocumentTitle('Set New Password');
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const resetMutation = useResetPasswordMutation();

  const handleFinish = async (values) => {
    try {
      await resetMutation.mutateAsync({
        token: values.token,
        password: values.password,
      });
    } catch {
      // Handled via resetMutation.error
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '16px auto' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              Set a new password
            </Typography.Title>
            <Typography.Text type="secondary">
              Enter your reset token and choose a new password.
            </Typography.Text>
          </div>

          {resetMutation.isError && (
            <Alert
              type="error"
              showIcon
              title={resetMutation.error?.message || 'Unable to reset password.'}
            />
          )}

          {resetMutation.isSuccess && (
            <Alert
              type="success"
              showIcon
              title="Password updated"
              description="Your password has been reset and previous sessions were revoked. You can now sign in."
            />
          )}

          <Form
            layout="vertical"
            initialValues={{ token: initialToken }}
            onFinish={handleFinish}
            requiredMark={false}
          >
            <Form.Item
              label="Reset token"
              name="token"
              rules={[{ required: true, message: 'Enter your password reset token.' }]}
            >
              <Input placeholder="Paste reset token" />
            </Form.Item>

            <Form.Item
              label="New password"
              name="password"
              rules={[
                { required: true, message: 'Enter a new password.' },
                { min: 8, message: 'Password must be at least 8 characters.' },
              ]}
            >
              <Input.Password autoComplete="new-password" placeholder="At least 8 characters" />
            </Form.Item>

            <Form.Item
              label="Confirm new password"
              name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Confirm your new password.' },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('password') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error('Passwords do not match.'));
                  },
                }),
              ]}
            >
              <Input.Password autoComplete="new-password" placeholder="Repeat new password" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              icon={<KeyRound size={16} aria-hidden="true" />}
              loading={resetMutation.isPending}
            >
              Update Password
            </Button>
          </Form>

          <Link to="/login">Back to sign in</Link>
        </Space>
      </Card>
    </div>
  );
}
