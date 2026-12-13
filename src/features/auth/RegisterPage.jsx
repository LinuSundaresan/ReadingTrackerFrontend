import { Alert, Button, Card, Form, Input, Space, Typography } from 'antd';
import { UserPlus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useRegisterMutation } from './useAuth.js';

export function RegisterPage() {
  useDocumentTitle('Create Account');
  const navigate = useNavigate();
  const registerMutation = useRegisterMutation();

  const handleFinish = async (values) => {
    try {
      await registerMutation.mutateAsync({
        email: values.email,
        username: values.username,
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch {
      // Error surfaced via registerMutation.error
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '16px auto' }}>
      <Card>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div>
            <Typography.Title level={2} style={{ marginBottom: '4px' }}>
              Create your Readora account
            </Typography.Title>
            <Typography.Text type="secondary">
              Start tracking your library with a private reader account.
            </Typography.Text>
          </div>

          {registerMutation.isError && (
            <Alert
              type="error"
              showIcon
              title={registerMutation.error?.message || 'Registration failed.'}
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

            <Form.Item
              label="Username"
              name="username"
              rules={[
                { required: true, message: 'Choose a username.' },
                { min: 3, message: 'Username must be at least 3 characters.' },
                { max: 30, message: 'Username must be at most 30 characters.' },
                {
                  pattern: /^[a-zA-Z0-9_.-]+$/,
                  message: 'Use only letters, numbers, underscores, hyphens, and dots.',
                },
              ]}
            >
              <Input autoComplete="username" placeholder="cozy_reader" />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: 'Enter a password.' },
                { min: 8, message: 'Password must be at least 8 characters.' },
              ]}
            >
              <Input.Password autoComplete="new-password" placeholder="At least 8 characters" />
            </Form.Item>

            <Form.Item
              label="Confirm password"
              name="confirmPassword"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Confirm your password.' },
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
              <Input.Password autoComplete="new-password" placeholder="Repeat password" />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              icon={<UserPlus size={16} aria-hidden="true" />}
              loading={registerMutation.isPending}
            >
              Create Account
            </Button>
          </Form>

          <Typography.Text>
            Already have an account? <Link to="/login">Sign in</Link>
          </Typography.Text>
        </Space>
      </Card>
    </div>
  );
}
