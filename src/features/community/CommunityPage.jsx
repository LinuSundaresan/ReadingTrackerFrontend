import { Button, Space, Tabs, Typography } from 'antd';
import { BookOpen, Calendar, Headphones, Shield, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useMeQuery } from '../auth/useAuth.js';
import { CommunityFeedSection } from '../social/CommunityFeedSection.jsx';
import { ReadersDirectorySection } from '../social/ReadersDirectorySection.jsx';

export function CommunityPage() {
  useDocumentTitle('Community & Activity Feed — Readora');
  const navigate = useNavigate();
  const meQuery = useMeQuery();
  const userId = meQuery.data?.data?.user?.id || null;
  const [activeTab, setActiveTab] = useState('feed');

  const items = [
    {
      key: 'feed',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <BookOpen size={14} aria-hidden="true" />
          Activity Feed
        </span>
      ),
      children: <CommunityFeedSection />,
    },
    {
      key: 'readers',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Users size={14} aria-hidden="true" />
          Readers &amp; Requests
        </span>
      ),
      children: <ReadersDirectorySection />,
    },
  ];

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
            Reading Community
          </Typography.Title>
          <Typography.Text type="secondary">
            Follow readers, share reflections, comment, react, and visit explicitly public virtual
            libraries.
          </Typography.Text>
        </div>

        <Space wrap>
          <Button icon={<Headphones size={15} aria-hidden="true" />} onClick={() => navigate('/clubs')}>
            Clubs &amp; Rooms
          </Button>
          <Button icon={<Calendar size={15} aria-hidden="true" />} onClick={() => navigate('/events')}>
            Events &amp; Challenges
          </Button>
          {userId ? (
            <Button onClick={() => navigate(`/users/${userId}/library`)}>
              My Public Library
            </Button>
          ) : null}
          <Button icon={<Shield size={15} aria-hidden="true" />} onClick={() => navigate('/profile')}>
            Privacy &amp; Activity Settings
          </Button>
        </Space>
      </div>

      <Tabs activeKey={activeTab} onChange={setActiveTab} items={items} />
    </Space>
  );
}
