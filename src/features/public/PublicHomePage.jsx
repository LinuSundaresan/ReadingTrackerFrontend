import { Button, Card, Space, Tag, Typography } from 'antd';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Calendar,
  Compass,
  Crown,
  Headphones,
  Layers,
  Lock,
  Package,
  Palette,
  Quote,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Target,
  Timer,
  Users,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CozyCornerBackdrop } from '../../components/CozyCornerBackdrop.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useAuthStatus } from '../auth/useAuth.js';

const FEATURE_CATEGORIES = [
  { key: 'all', label: 'All Features (12)' },
  { key: 'library', label: 'Library & 2D Rooms' },
  { key: 'reading', label: 'Timer & Journal' },
  { key: 'analytics', label: 'Stats & Rewards' },
  { key: 'community', label: 'Discovery & Clubs' },
  { key: 'platform', label: 'Offline, AI & Mobile' },
];

const FEATURE_CATALOG = [
  {
    key: 'shelves-inventory',
    category: 'library',
    title: 'Personal Shelves & CSV Import',
    route: '/',
    badge: 'Library',
    icon: BookMarked,
    summary:
      'Organize every title across reading statuses (want to read, reading, completed, paused, DNF), custom shelves, tags, and favourites.',
    highlights: [
      'Preview and import your existing Goodreads library in seconds',
      'Export your shelves anytime or hide books while keeping reading history',
      'Switch smoothly between cover grids and compact reading lists',
    ],
  },
  {
    key: 'virtual-library',
    category: 'library',
    title: '2D Cozy Corner Virtual Bookcases',
    route: '/',
    badge: '2D Studio',
    icon: Layers,
    summary:
      'Arrange your books inside cozy, interactive 2D library rooms as spines, full covers, or horizontal stacks with subtle tilt.',
    highlights: [
      'Drag, snap, or use keyboard controls to arrange books across shelves',
      'Create multiple rooms with undo/redo, auto-arrange, and an unshelved tray',
      'Customize bookcases and shelves to mirror your real-world corners',
    ],
  },
  {
    key: 'physical-loans',
    category: 'library',
    title: 'Physical Copies & Lending Tracker',
    route: '/library/physical',
    badge: 'Inventory',
    icon: Package,
    summary:
      'Catalog individual physical copies with condition, shelf location, purchase price by currency, barcode scan, and friend loans.',
    highlights: [
      'Track who borrowed which copy with due dates and overdue filters',
      'Keep private borrower contact notes visible only to you',
      'Loaning or returning a copy never alters your personal reading status',
    ],
  },
  {
    key: 'cycles-timer',
    category: 'reading',
    title: 'Reading Cycles & Focus Timer',
    route: '/read',
    badge: 'Focus Timer',
    icon: Timer,
    summary:
      'Log print, percentage, audiobook, and unknown-length reads alongside a live stopwatch, Pomodoro timer, and soothing ambient soundscapes.',
    highlights: [
      'Pause, resume, and switch tabs without losing a second of reading time',
      'Rain, fireplace, cafe, and forest ambience with one-click mute',
      'Track full re-read histories and log missed sessions manually',
    ],
  },
  {
    key: 'journal-quotes',
    category: 'reading',
    title: 'Reading Journal & Quote Cards',
    route: '/journal',
    badge: 'Journal',
    icon: Quote,
    summary:
      'Keep private reflections, chapter notes, and favourite short excerpts, then turn memorable lines into shareable quote cards.',
    highlights: [
      'Notes and quotes stay private by default until you decide to share',
      'Generate crisp quote cards across 4 curated Cozy Corner palettes',
      'Search by book, tag, or chapter and export your journal anytime',
    ],
  },
  {
    key: 'stats-wrapped',
    category: 'analytics',
    title: 'Reading Stats, Heatmaps & Wrapped',
    route: '/stats',
    badge: 'Reports',
    icon: BarChart3,
    summary:
      'Visualize daily reading minutes, year-round heatmaps, reading speed, completion trends, and your annual Reading Wrapped summary.',
    highlights: [
      'Compare genres, languages, authors, and print vs. audio habits',
      'Audiobook listening stays separate so your reading pace stays accurate',
      'Shareable Reading Wrapped hides private notes, prices, and loans',
    ],
  },
  {
    key: 'goals-planner',
    category: 'analytics',
    title: 'Goals & Gentle Smart Planner',
    route: '/goals',
    badge: 'Planner',
    icon: Target,
    summary:
      'Set daily, weekly, monthly, yearly, or custom goals by minutes, pages, books, or sessions with a reading plan that adapts kindly.',
    highlights: [
      'Splits remaining pages evenly across your chosen reading days',
      'Missed a day? Review and approve a revised pace with zero guilt',
      'Adjust or pause goals without rewriting past milestones',
    ],
  },
  {
    key: 'tasks-xp-store',
    category: 'analytics',
    title: 'Habits, Badges & Decor Store',
    route: '/store',
    badge: 'Rewards',
    icon: ShoppingBag,
    summary:
      'Complete daily, weekly, and monthly reading habits to level up, earn milestone badges, and collect Leaf Coins for room decor.',
    highlights: [
      'Unlock Cozy Corner, Minimalist, Midnight, and Kerala Heritage themes',
      'Decorate shelves with plants, brass lamps, pets, clocks, and trophies',
      'Toggle gentle rain, fireflies, and calm animations to suit your mood',
    ],
  },
  {
    key: 'discovery-reviews',
    category: 'community',
    title: 'Book Discovery, Passport & Reviews',
    route: '/discover',
    badge: 'Discovery',
    icon: Compass,
    summary:
      'Search titles by ISBN, author, or mood, explore Malayalam and regional works, spin unread roulette, and read spoiler-safe reviews.',
    highlights: [
      'Reading Passport maps completed books by verified author countries',
      'Mood filters, explainable picks, and unread-shelf roulette for next reads',
      'Star ratings with hidden-by-default spoiler shields',
    ],
  },
  {
    key: 'social-clubs-events',
    category: 'community',
    title: 'Community, Book Clubs & Silent Rooms',
    route: '/community',
    badge: 'Community',
    icon: Users,
    summary:
      'Follow fellow readers, visit public bookcases, join seasonal readathons, discuss chapters spoiler-free, and read together in quiet rooms.',
    highlights: [
      'Live silent reading rooms to share quiet focus alongside other readers',
      'Chapter-level spoiler walls in book clubs and opt-in buddy reads',
      'Full control over profile visibility, follow requests, mutes, and blocks',
    ],
  },
  {
    key: 'pwa-security-ai',
    category: 'platform',
    title: 'Offline Reading & AI Companion',
    route: '/assistant',
    badge: 'Offline & AI',
    icon: WifiOff,
    summary:
      'Keep timing reading sessions and organizing your shelves even without internet, plus an optional AI companion grounded in your own notes.',
    highlights: [
      'Offline sessions and room edits sync automatically once you reconnect',
      'Opt-in AI planner and book discussions with strict spoiler limits',
      'Export your complete reading archive or delete your account anytime',
    ],
  },
  {
    key: 'mobile-companion',
    category: 'platform',
    title: 'Mobile Companion & Barcode Scanner',
    route: '/discover',
    badge: 'Mobile',
    icon: Smartphone,
    summary:
      'Carry your shelves, reading timer, and bookcase on the go with camera ISBN scanning and seamless sync with your web library.',
    highlights: [
      'Scan physical book barcodes or look up ISBNs in seconds',
      'Background-safe reading timer with automatic offline sync',
      'Gentle goal and club reminders respecting your quiet hours',
    ],
  },
];

const ROOM_PALETTE_PREVIEWS = [
  {
    key: 'cozy_corner',
    name: 'Cozy Corner',
    vibe: 'Warm plaster, sage archways & oak shelving',
    wall: '#EFEADD',
    accent: '#BBC2B8',
    timber: '#8C6239',
    ink: '#263D30',
    gold: '#D8C18A',
  },
  {
    key: 'minimalist',
    name: 'Minimalist Linen',
    vibe: 'Crisp gallery paper, birch frames & quiet contrast',
    wall: '#F5F4F0',
    accent: '#DCE2DD',
    timber: '#A68B6B',
    ink: '#1F2F27',
    gold: '#C9B37E',
  },
  {
    key: 'midnight',
    name: 'Midnight Study',
    vibe: 'Deep forest dusk, brass lamplight & evening calm',
    wall: '#1A2620',
    accent: '#2B3E34',
    timber: '#6F4E31',
    ink: '#F4EFE4',
    gold: '#D8C18A',
  },
  {
    key: 'kerala_heritage',
    name: 'Kerala Heritage',
    vibe: 'Teak woodwork, laterite warmth & nilavilakku brass',
    wall: '#F2E8D8',
    accent: '#C9B290',
    timber: '#6E4023',
    ink: '#2E2318',
    gold: '#D4A84F',
  },
];

const READER_PROMISES = [
  {
    label: 'Private by Default',
    detail: 'Your reading notes, shelves, purchase prices, and friend loans stay private unless you choose to share them.',
  },
  {
    label: 'Calm & Accessible',
    detail: 'Warm ivory and forest palettes, Evening Study dark mode, Malayalam typography, and reduced-motion support.',
  },
  {
    label: 'Built for Real Reading',
    detail: 'Tracks re-reads, audiobooks, unknown page counts, and missed days kindly without breaking your streak unfairly.',
  },
  {
    label: 'Offline Ready',
    detail: 'Time your reading and tidy your virtual bookshelves in airplane mode and sync cleanly when you are back online.',
  },
];

/**
 * Public home page introducing all reader features of Readora.
 */
export function PublicHomePage() {
  useDocumentTitle('Readora — Your Cozy Reading Sanctuary');
  const navigate = useNavigate();
  const authStatus = useAuthStatus();
  const isAuthenticated = authStatus === 'authenticated';

  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedRoomKey, setSelectedRoomKey] = useState('cozy_corner');

  const visibleFeatures =
    activeCategory === 'all'
      ? FEATURE_CATALOG
      : FEATURE_CATALOG.filter((item) => item.category === activeCategory);

  const selectedRoom =
    ROOM_PALETTE_PREVIEWS.find((room) => room.key === selectedRoomKey) || ROOM_PALETTE_PREVIEWS[0];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {/* Hero Section */}
      <Card
        style={{
          background:
            'linear-gradient(135deg, var(--surface-card) 0%, var(--color-plaster) 100%)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '24px',
          }}
        >
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <Space wrap size={[6, 6]} style={{ marginBottom: '10px' }}>
              <Tag color="green">Personal Reading Sanctuary</Tag>
              <Tag color="gold">Interactive 2D Bookcases</Tag>
              <Tag>Private by Default</Tag>
            </Space>

            <Typography.Title
              level={1}
              style={{
                marginBottom: '10px',
                fontSize: 'clamp(1.75rem, 3vw, 2.4rem)',
                lineHeight: 1.2,
              }}
            >
              A calm home for your books, reading habits, and cozy library rooms.
            </Typography.Title>

            <Typography.Paragraph
              style={{
                fontSize: '15px',
                color: 'var(--text-secondary)',
                marginBottom: '16px',
                maxWidth: '600px',
              }}
            >
              Track every book you own and read, design custom 2D bookcase rooms, time your reading
              sessions with gentle ambience, and connect with book clubs—without noise or clutter.
            </Typography.Paragraph>

            <Space wrap size="small">
              {isAuthenticated ? (
                <Button
                  type="primary"
                  size="large"
                  icon={<BookOpen size={16} aria-hidden="true" />}
                  onClick={() => navigate('/')}
                >
                  Open My Library
                </Button>
              ) : (
                <>
                  <Button
                    type="primary"
                    size="large"
                    icon={<Sparkles size={16} aria-hidden="true" />}
                    onClick={() => navigate('/register')}
                  >
                    Create Free Account
                  </Button>
                  <Button size="large" onClick={() => navigate('/login')}>
                    Sign In
                  </Button>
                </>
              )}
              <Button
                size="large"
                icon={<ArrowRight size={16} aria-hidden="true" />}
                href="#features"
              >
                Explore All Features
              </Button>
            </Space>
          </div>

          <div
            style={{
              flex: '0 1 360px',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CozyCornerBackdrop />
            <Typography.Text type="secondary" style={{ fontSize: '12px', textAlign: 'center' }}>
              Switch anytime between warm daylight and calm evening study themes.
            </Typography.Text>
          </div>
        </div>
      </Card>

      {/* Interactive Room Theme Preview */}
      <Card aria-label="Interactive Cozy Corner theme preview">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <Space size={6} style={{ marginBottom: '6px' }}>
              <Palette size={16} color="var(--color-forest)" aria-hidden="true" />
              <Typography.Text strong>Interactive Room Studio Preview</Typography.Text>
            </Space>
            <Typography.Title level={3} style={{ marginBottom: '6px' }}>
              {selectedRoom.name}
            </Typography.Title>
            <Typography.Paragraph style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>
              {selectedRoom.vibe}. Earn Leaf Coins from daily reading habits and milestones to
              unlock new room themes, plants, brass lamps, and cozy pets.
            </Typography.Paragraph>

            <Space wrap size="small" role="group" aria-label="Select room theme preview">
              {ROOM_PALETTE_PREVIEWS.map((room) => (
                <Button
                  key={room.key}
                  size="small"
                  type={selectedRoomKey === room.key ? 'primary' : 'default'}
                  onClick={() => setSelectedRoomKey(room.key)}
                >
                  {room.name}
                </Button>
              ))}
            </Space>
          </div>

          <div
            data-testid="public-room-preview"
            style={{
              flex: '1 1 280px',
              minWidth: 0,
              background: selectedRoom.wall,
              color: selectedRoom.ink,
              border: `2px solid ${selectedRoom.timber}`,
              borderRadius: '14px',
              padding: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span className="readora-serif" style={{ fontWeight: 700, color: selectedRoom.ink }}>
                {selectedRoom.name} Palette
              </span>
              <span
                style={{
                  fontSize: '12px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: selectedRoom.accent,
                  color: selectedRoom.ink,
                }}
              >
                Custom Room
              </span>
            </div>

            <div
              style={{
                background: selectedRoom.accent,
                borderRadius: '8px',
                padding: '10px 12px 0',
                borderBottom: `6px solid ${selectedRoom.timber}`,
                display: 'flex',
                alignItems: 'flex-end',
                gap: '8px',
                height: '88px',
              }}
              aria-hidden="true"
            >
              <div
                style={{
                  width: '18px',
                  height: '58px',
                  borderRadius: '3px 3px 0 0',
                  background: '#2D5140',
                }}
              />
              <div
                style={{
                  width: '14px',
                  height: '46px',
                  borderRadius: '3px 3px 0 0',
                  background: selectedRoom.gold,
                }}
              />
              <div
                style={{
                  width: '20px',
                  height: '64px',
                  borderRadius: '3px 3px 0 0',
                  background: selectedRoom.timber,
                }}
              />
              <div
                style={{
                  width: '16px',
                  height: '52px',
                  borderRadius: '3px 3px 0 0',
                  background: '#F6F3EB',
                  border: `1px solid ${selectedRoom.timber}`,
                }}
              />
              <div
                style={{
                  marginLeft: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '10px',
                    borderRadius: '2px',
                    background: '#2D5140',
                  }}
                />
                <div
                  style={{
                    width: '52px',
                    height: '11px',
                    borderRadius: '2px',
                    background: selectedRoom.gold,
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
              {[
                { label: 'Wall', color: selectedRoom.wall },
                { label: 'Arch', color: selectedRoom.accent },
                { label: 'Timber', color: selectedRoom.timber },
                { label: 'Brass', color: selectedRoom.gold },
              ].map((swatch) => (
                <span
                  key={swatch.label}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '12px',
                    color: selectedRoom.ink,
                  }}
                >
                  <span
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '3px',
                      background: swatch.color,
                      border: `1px solid ${selectedRoom.ink}`,
                    }}
                  />
                  {swatch.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Filterable All-Features Explorer */}
      <section id="features" aria-label="All Readora features">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <Typography.Title level={2} style={{ marginBottom: '4px' }}>
                Everything Inside Readora
              </Typography.Title>
              <Typography.Text type="secondary">
                Explore every tool crafted for your shelves, focus sessions, stats, and reading
                circle.
              </Typography.Text>
            </div>

            <Space wrap size="small" role="group" aria-label="Filter features by category">
              {FEATURE_CATEGORIES.map((category) => (
                <Button
                  key={category.key}
                  size="small"
                  type={activeCategory === category.key ? 'primary' : 'default'}
                  onClick={() => setActiveCategory(category.key)}
                >
                  {category.label}
                </Button>
              ))}
            </Space>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
              gap: '14px',
            }}
          >
            {visibleFeatures.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.key}
                  size="small"
                  data-testid={`feature-card-${feature.key}`}
                  style={{ height: '100%' }}
                >
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <Space size={8}>
                        <span
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '8px',
                            background: 'var(--color-sage-soft)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--color-forest)',
                          }}
                        >
                          <Icon size={17} aria-hidden="true" />
                        </span>
                        <Typography.Title level={4} style={{ margin: 0, fontSize: '16px' }}>
                          {feature.title}
                        </Typography.Title>
                      </Space>
                      <Tag color="green">{feature.badge}</Tag>
                    </div>

                    <Typography.Paragraph style={{ marginBottom: '4px', fontSize: '14px' }}>
                      {feature.summary}
                    </Typography.Paragraph>

                    <ul
                      style={{
                        margin: 0,
                        paddingLeft: '18px',
                        color: 'var(--text-secondary)',
                        fontSize: '13px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      {feature.highlights.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>

                    {isAuthenticated ? (
                      <div style={{ paddingTop: '4px' }}>
                        <Link
                          to={feature.route}
                          style={{ color: 'var(--color-forest)', fontWeight: 600 }}
                        >
                          Open workspace →
                        </Link>
                      </div>
                    ) : null}
                  </Space>
                </Card>
              );
            })}
          </div>
        </Space>
      </section>

      {/* Reader Promise & Getting Started Section */}
      <Card aria-label="Why readers choose Readora">
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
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
                Designed for Quiet, Intentional Reading
              </Typography.Title>
              <Typography.Text type="secondary">
                Core reading tools, shelves, timers, stats, and clubs stay free—at your own pace.
              </Typography.Text>
            </div>
            <Space wrap>
              <Tag icon={<ShieldCheck size={12} aria-hidden="true" />} color="green">
                Ad-Free Experience
              </Tag>
              <Tag icon={<Lock size={12} aria-hidden="true" />} color="gold">
                Your Data Stays Yours
              </Tag>
            </Space>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
              gap: '12px',
            }}
          >
            {READER_PROMISES.map((item) => (
              <div
                key={item.label}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid var(--color-border)',
                  background: 'var(--color-plaster)',
                }}
              >
                <Typography.Text strong style={{ display: 'block', marginBottom: '4px' }}>
                  {item.label}
                </Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: '13px' }}>
                  {item.detail}
                </Typography.Text>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              paddingTop: '6px',
              borderTop: '1px solid var(--color-border)',
            }}
          >
            <Space wrap size="small">
              <Tag icon={<BookOpenCheck size={12} aria-hidden="true" />}>
                Library, Discover, Read, Community &amp; Profile
              </Tag>
              <Tag icon={<Headphones size={12} aria-hidden="true" />}>
                Ambient Soundscapes &amp; Quiet Rooms
              </Tag>
              <Tag icon={<Calendar size={12} aria-hidden="true" />}>
                Seasonal Readathons
              </Tag>
              <Tag icon={<Award size={12} aria-hidden="true" />}>
                Badges &amp; Leaf Coins
              </Tag>
              <Tag icon={<Crown size={12} aria-hidden="true" />}>
                Optional Readora Studio
              </Tag>
            </Space>

            <Space wrap>
              {isAuthenticated ? (
                <Button type="primary" onClick={() => navigate('/')}>
                  Return to Library
                </Button>
              ) : (
                <>
                  <Button onClick={() => navigate('/login')}>Sign In</Button>
                  <Button type="primary" onClick={() => navigate('/register')}>
                    Start Your Library Free
                  </Button>
                </>
              )}
            </Space>
          </div>
        </Space>
      </Card>
    </Space>
  );
}
