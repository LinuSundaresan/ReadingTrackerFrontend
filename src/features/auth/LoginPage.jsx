import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import { LogIn } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useLoginMutation } from './useAuth.js';

export function LoginPage() {
  useDocumentTitle('Sign In');
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLoginMutation();

  const redirectTo = location.state?.from || '/';

  const handleFinish = async (values) => {
    try {
      await loginMutation.mutateAsync({
        identifier: values.identifier,
        password: values.password,
      });
      navigate(redirectTo, { replace: true });
    } catch {
      // Error surfaced via loginMutation.error
    }
  };

  return (
    <div style={{ maxWidth: '440px', margin: '16px auto' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              Sign in to Readora
            </Typography.Title>
            <Typography.Text type="secondary">
              Access your personal reading tracker and account settings.
            </Typography.Text>
          </div>

          {loginMutation.isError && (
            <Alert
              type="error"
              showIcon
              title={loginMutation.error?.message || 'Unable to sign in.'}
            />
          )}

          <Form layout="vertical" onFinish={handleFinish} requiredMark={false}>
            <Form.Item
              label="Email or username"
              name="identifier"
              rules={[{ required: true, message: 'Enter your email or username.' }]}
            >
              <Input autoComplete="username" placeholder="reader@example.com or reader_one" />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[{ required: true, message: 'Enter your password.' }]}
            >
              <Input.Password autoComplete="current-password" placeholder="••••••••" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              icon={<LogIn size={16} aria-hidden="true" />}
              loading={loginMutation.isPending}
            >
              Sign In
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
            <Link to="/forgot-password">Forgot password?</Link>
            <Link to="/register">Create an account</Link>
          </div>
        </Space>
      </Card>
    </div>
  );
}
