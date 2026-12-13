import { Button, Space, Tag, Typography } from 'antd';
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { useLogoutMutation, useMeQuery } from '../features/auth/useAuth.js';

export function AdminLayout() {
  const meQuery = useMeQuery();
  const logoutMutation = useLogoutMutation();
  const username = meQuery.data?.data?.user?.username || 'Admin';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-canvas)' }}>
      <header
        style={{
          background: 'var(--color-forest)',
          color: 'var(--text-on-forest)',
          padding: '12px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          borderBottom: '2px solid var(--color-brass)',
        }}
      >
        <Space wrap>
          <ShieldCheck size={20} color="#D8C18A" aria-hidden="true" />
          <Typography.Title level={4} style={{ margin: 0, color: '#F4EFE4' }}>
            Readora Admin &amp; Moderation Console
          </Typography.Title>
          <Tag color="gold">PRIVILEGED ADMIN</Tag>
        </Space>

        <Space wrap>
          <Typography.Text style={{ color: '#F4EFE4' }}>Signed in as {username}</Typography.Text>
          <Link to="/">
            <Button size="small" icon={<ArrowLeft size={14} aria-hidden="true" />}>
              Reader App
            </Button>
          </Link>
          <Button
            size="small"
            ghost
            icon={<LogOut size={14} aria-hidden="true" />}
            loading={logoutMutation.isPending}
            onClick={() => logoutMutation.mutate()}
          >
            Sign Out
          </Button>
        </Space>
      </header>

      <main
        id="admin-main-content"
        style={{
          flex: 1,
          padding: '20px',
          maxWidth: '1320px',
          width: '100%',
          margin: '0 auto',
          minWidth: 0,
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}
