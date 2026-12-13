import {
  Alert,
  Button,
  Card,
  Pagination,
  Segmented,
  Space,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import {
  Award,
  CheckCircle2,
  Coins,
  Library,
  ListChecks,
  Lock,
  Palette,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import {
  useInventoryMeQuery,
  useLibraryThemesQuery,
  usePurchaseStoreItemMutation,
  useStoreDecorationsQuery,
  useWalletBalanceQuery,
  useWalletTransactionsQuery,
} from './useStore.js';

const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'plant', label: 'Plants' },
  { value: 'lamp', label: 'Lamps' },
  { value: 'clock', label: 'Clocks' },
  { value: 'pet', label: 'Pets' },
  { value: 'bookcase', label: 'Bookcases' },
  { value: 'trophy', label: 'Trophies' },
  { value: 'seasonal', label: 'Seasonal' },
];

export function StorePage() {
  useDocumentTitle('Decor Store & Leaf Coins — Readora');
  const navigate = useNavigate();

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [txnPage, setTxnPage] = useState(1);
  const [feedback, setFeedback] = useState(null);
  const [purchasingKey, setPurchasingKey] = useState('');

  const walletQuery = useWalletBalanceQuery();
  const themesQuery = useLibraryThemesQuery();
  const decorationsQuery = useStoreDecorationsQuery();
  const inventoryQuery = useInventoryMeQuery();
  const transactionsQuery = useWalletTransactionsQuery({ page: txnPage, limit: 12 });
  const purchaseMutation = usePurchaseStoreItemMutation();

  const isLoading =
    walletQuery.isLoading || themesQuery.isLoading || decorationsQuery.isLoading;

  if (isLoading) {
    return <LoadingState message="Loading Decor Store and Leaf Coin wallet..." />;
  }

  const firstError = walletQuery.error || themesQuery.error || decorationsQuery.error;
  if (firstError) {
    return (
      <ErrorState
        title="Unable to load Decor Store"
        description={firstError.message}
        onRetry={() => {
          walletQuery.refetch();
          themesQuery.refetch();
          decorationsQuery.refetch();
        }}
      />
    );
  }

  const wallet = walletQuery.data?.data || {
    balance: 0,
    lifetimeEarned: 0,
    lifetimeSpent: 0,
    rewardRules: [],
    policyNote: '',
  };
  const themes = themesQuery.data?.data?.themes || [];
  const decorations = decorationsQuery.data?.data?.decorations || [];
  const inventoryItems = inventoryQuery.data?.data?.items || [];
  const transactions = transactionsQuery.data?.data?.transactions || [];
  const txnPagination = transactionsQuery.data?.meta?.pagination || {
    total: 0,
    page: 1,
    limit: 12,
  };

  const filteredDecorations =
    categoryFilter === 'all'
      ? decorations
      : decorations.filter((item) => item.category === categoryFilter);

  const handlePurchase = async ({ itemType, itemKey, name }) => {
    setFeedback(null);
    setPurchasingKey(`${itemType}:${itemKey}`);
    try {
      const res = await purchaseMutation.mutateAsync({
        itemType,
        itemKey,
        quantity: 1,
      });
      setFeedback({
        type: 'success',
        text: `${name} unlocked! Balance is now ${res?.data?.wallet?.balance ?? wallet.balance} Leaf Coins.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || `Unable to unlock ${name}.`,
      });
    } finally {
      setPurchasingKey('');
    }
  };

  const ledgerColumns = [
    {
      title: 'Entry',
      dataIndex: 'summary',
      key: 'summary',
      render: (val, row) => (
        <div>
          <Typography.Text strong>{val}</Typography.Text>
          <div>
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
              {row.sourceType}
              {row.createdAt ? ` · ${new Date(row.createdAt).toLocaleString()}` : ''}
            </Typography.Text>
          </div>
        </div>
      ),
    },
    {
      title: 'Coins',
      dataIndex: 'amount',
      key: 'amount',
      width: 110,
      render: (amt) => (
        <Tag color={amt >= 0 ? 'green' : 'gold'}>
          {amt >= 0 ? `+${amt}` : amt}
        </Tag>
      ),
    },
    {
      title: 'Balance After',
      dataIndex: 'balanceAfter',
      key: 'balanceAfter',
      width: 115,
      render: (bal) => <Typography.Text>{bal} LC</Typography.Text>,
    },
  ];

  const tabItems = [
    {
      key: 'themes',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Palette size={14} aria-hidden="true" />
          Themes ({themes.length})
        </span>
      ),
      children: (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '16px',
          }}
        >
          {themes.map((theme) => {
            const busy = purchasingKey === `theme:${theme.key}`;
            const canAfford = wallet.balance >= theme.priceCoins;
            return (
              <Card
                key={theme.key}
                size="small"
                data-testid={`store-theme-${theme.key}`}
                style={{
                  borderRadius: 'var(--radius-md)',
                  borderColor: theme.isOwned ? 'var(--color-forest)' : 'var(--color-border)',
                }}
              >
                <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                  <div
                    style={{
                      background: theme.palette?.wallBg || '#F6F3EB',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px',
                      border: '1px solid var(--color-border)',
                      textAlign: 'center',
                    }}
                  >
                    <img
                      src={theme.artworkPath}
                      alt={`${theme.name} theme preview`}
                      style={{ width: '100%', height: '124px', objectFit: 'contain' }}
                    />
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Typography.Text strong>{theme.name}</Typography.Text>
                    {theme.isStarter ? (
                      <Tag color="green">Starter Free</Tag>
                    ) : theme.isPremiumOnly && theme.isOwned ? (
                      <Tag color="gold" icon={<CheckCircle2 size={12} aria-hidden="true" />}>
                        Studio Active
                      </Tag>
                    ) : theme.isPremiumOnly ? (
                      <Tag color="purple">Studio Premium</Tag>
                    ) : theme.isOwned ? (
                      <Tag color="green" icon={<CheckCircle2 size={12} aria-hidden="true" />}>
                        Owned
                      </Tag>
                    ) : (
                      <Tag color="gold">{theme.priceCoins} Leaf Coins</Tag>
                    )}
                  </div>
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    {theme.description}
                  </Typography.Text>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
                    {theme.isOwned ? (
                      <Button
                        size="small"
                        icon={<Library size={13} aria-hidden="true" />}
                        onClick={() => navigate('/')}
                      >
                        Apply in Library
                      </Button>
                    ) : theme.isPremiumOnly ? (
                      <Button
                        size="small"
                        type="primary"
                        icon={<Lock size={13} aria-hidden="true" />}
                        onClick={() => navigate('/premium')}
                      >
                        Included in Readora Studio
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        type="primary"
                        loading={busy}
                        disabled={!canAfford}
                        icon={
                          canAfford ? (
                            <ShoppingBag size={13} aria-hidden="true" />
                          ) : (
                            <Lock size={13} aria-hidden="true" />
                          )
                        }
                        onClick={() =>
                          handlePurchase({
                            itemType: 'theme',
                            itemKey: theme.key,
                            name: theme.name,
                          })
                        }
                      >
                        {canAfford
                          ? `Unlock (${theme.priceCoins} LC)`
                          : `Need ${theme.priceCoins - wallet.balance} more LC`}
                      </Button>
                    )}
                  </div>
                </Space>
              </Card>
            );
          })}
        </div>
      ),
    },
    {
      key: 'decorations',
      label: (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          <Sparkles size={14} aria-hidden="true" />
          Decorations ({decorations.length})
        </span>
      ),
      children: (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
            <Segmented
              size="small"
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={CATEGORY_OPTIONS}
              aria-label="Filter decorations by category"
            />
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
              gap: '16px',
            }}
          >
            {filteredDecorations.map((item) => {
              const busy = purchasingKey === `decoration:${item.key}`;
              const canAfford = wallet.balance >= item.priceCoins;
              return (
                <Card
                  key={item.key}
                  size="small"
                  data-testid={`store-decor-${item.key}`}
                  style={{
                    borderRadius: 'var(--radius-md)',
                    borderColor: item.isOwned ? 'var(--color-forest)' : 'var(--color-border)',
                  }}
                >
                  <Space orientation="vertical" size="small" style={{ width: '100%' }}>
                    <div
                      style={{
                        background: 'var(--color-plaster)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '10px',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: '108px',
                      }}
                    >
                      <img
                        src={item.assetPath}
                        alt={item.name}
                        style={{ maxHeight: '88px', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <Typography.Text strong>{item.name}</Typography.Text>
                      <Space size={4}>
                        <Tag>{item.category}</Tag>
                        {item.isStarter ? (
                          <Tag color="green">Starter Free</Tag>
                        ) : (
                          <Tag color="gold">{item.priceCoins} LC</Tag>
                        )}
                      </Space>
                    </div>
                    <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                      {item.description}
                    </Typography.Text>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        paddingTop: '4px',
                      }}
                    >
                      <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                        Owned: {item.ownedQuantity} / {item.maxOwned}
                      </Typography.Text>
                      {item.isStarter || !item.canPurchaseMore ? (
                        <Button
                          size="small"
                          onClick={() => navigate('/')}
                        >
                          Place in Room
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          type="primary"
                          loading={busy}
                          disabled={!canAfford}
                          onClick={() =>
                            handlePurchase({
                              itemType: 'decoration',
                              itemKey: item.key,
                              name: item.name,
                            })
                          }
                        >
                          {canAfford
                            ? item.isOwned
                              ? `Buy Another (${item.priceCoins} LC)`
                              : `Unlock (${item.priceCoins} LC)`
                            : `Need ${item.priceCoins - wallet.balance} LC`}
                        </Button>
                      )}
                    </div>
                  </Space>
                </Card>
              );
            })}
          </div>
        </Space>
      ),
    },
    {
      key: 'inventory',
      label: `My Inventory (${inventoryItems.length})`,
      children:
        inventoryItems.length === 0 ? (
          <EmptyState
            showCozyCorner={false}
            title="No inventory items yet"
            description="Starter Cozy Corner items appear here automatically."
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {inventoryItems.map((entry) => (
              <Card key={entry.id} size="small">
                <Space orientation="vertical" size={4} style={{ width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                    <Typography.Text strong>
                      {entry.item?.name || entry.itemKey}
                    </Typography.Text>
                    <Tag color="green">×{entry.quantity}</Tag>
                  </div>
                  <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
                    Type: {entry.itemType} · Source: {entry.acquiredVia}
                  </Typography.Text>
                </Space>
              </Card>
            ))}
          </div>
        ),
    },
    {
      key: 'ledger',
      label: 'Coin Ledger',
      children: (
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          {transactions.length === 0 ? (
            <EmptyState
              showCozyCorner={false}
              title="No Leaf Coin transactions yet"
              description="Complete reading tasks or unlock canonical milestones to earn Leaf Coins."
            />
          ) : (
            <>
              <Table
                size="small"
                rowKey="id"
                columns={ledgerColumns}
                dataSource={transactions}
                pagination={false}
                scroll={{ x: 480 }}
              />
              {txnPagination.total > txnPagination.limit ? (
                <Pagination
                  current={txnPage}
                  pageSize={txnPagination.limit}
                  total={txnPagination.total}
                  onChange={setTxnPage}
                  size="small"
                />
              ) : null}
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <Typography.Title level={2} style={{ margin: 0 }}>
            Decor Store & Leaf Coins
          </Typography.Title>
          <Typography.Text type="secondary">
            Personalize your virtual study with original themes, plants, lamps, pets, and seasonal
            touches. Core reading always stays free.
          </Typography.Text>
        </div>

        <Space wrap>
          <Button
            icon={<Library size={15} aria-hidden="true" />}
            onClick={() => navigate('/')}
          >
            Virtual Library
          </Button>
          <Button
            icon={<ListChecks size={15} aria-hidden="true" />}
            onClick={() => navigate('/tasks')}
          >
            Earn via Tasks
          </Button>
          <Button
            icon={<Award size={15} aria-hidden="true" />}
            onClick={() => navigate('/achievements')}
          >
            Milestones
          </Button>
        </Space>
      </div>

      {feedback ? (
        <Alert
          type={feedback.type}
          showIcon
          title={feedback.text}
          closable
          onClose={() => setFeedback(null)}
        />
      ) : null}

      <Card style={{ borderRadius: 'var(--radius-lg)' }}>
        <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '12px',
            }}
          >
            <Statistic
              title="Leaf Coin Balance"
              value={wallet.balance}
              suffix="LC"
              prefix={<Coins size={16} aria-hidden="true" />}
            />
            <Statistic title="Lifetime Earned" value={wallet.lifetimeEarned} suffix="LC" />
            <Statistic title="Lifetime Spent" value={wallet.lifetimeSpent} suffix="LC" />
          </div>

          <Alert
            type="info"
            showIcon
            title="Server-Validated Reading Currency"
            description={
              wallet.policyNote ||
              'Leaf Coins are earned strictly through verified reading tasks and milestones. Separate from XP, with zero real-money conversion.'
            }
          />
        </Space>
      </Card>

      <Card style={{ borderRadius: 'var(--radius-lg)' }}>
        <Tabs items={tabItems} />
      </Card>
    </Space>
  );
}
