import {
  Alert,
  Button,
  Card,
  Input,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Tag,
  Typography,
} from 'antd';
import {
  ArrowLeft,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Eye,
  HandHelping,
  PackagePlus,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookCoverArt } from '../../components/BookCoverArt.jsx';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateViews.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { CopyFormModal } from './CopyFormModal.jsx';
import { LoanCheckoutModal } from './LoanCheckoutModal.jsx';
import {
  CONDITION_LABELS,
  CONDITION_OPTIONS,
  OWNERSHIP_LABELS,
  OWNERSHIP_OPTIONS,
  useCreateLibraryItemMutation,
  useCreateLoanMutation,
  useDeleteLibraryItemMutation,
  useLibraryItemsQuery,
  useLoanDetailQuery,
  useLoansQuery,
  useReturnLoanMutation,
  useUpdateLibraryItemMutation,
} from './usePhysicalLibrary.js';

function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

function LoanPrivateContactReveal({ loan }) {
  const [expanded, setExpanded] = useState(false);
  const detailQuery = useLoanDetailQuery(loan.id, { enabled: expanded });

  if (!loan.hasPrivateContact) {
    return (
      <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
        No private contact saved
      </Typography.Text>
    );
  }

  return (
    <Space wrap size="small">
      <Button
        size="small"
        icon={<Eye size={13} aria-hidden="true" />}
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? 'Hide Contact' : 'View Contact'}
      </Button>
      {expanded ? (
        <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
          {detailQuery.isLoading
            ? 'Loading contact...'
            : detailQuery.data?.data?.loan?.borrowerContact || 'Unavailable'}
        </Typography.Text>
      ) : null}
    </Space>
  );
}

export function PhysicalLibraryPage() {
  useDocumentTitle('Physical Library & Loans — Readora');

  const [activeTab, setActiveTab] = useState('inventory');
  const [searchInput, setSearchInput] = useState('');
  const [ownershipFilter, setOwnershipFilter] = useState('');
  const [conditionFilter, setConditionFilter] = useState('');
  const [onLoanFilter, setOnLoanFilter] = useState('');
  const [itemsPage, setItemsPage] = useState(1);

  const [loanStatusFilter, setLoanStatusFilter] = useState('');
  const [loansPage, setLoansPage] = useState(1);

  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [editingCopy, setEditingCopy] = useState(null);
  const [checkoutItem, setCheckoutItem] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const itemsQuery = useLibraryItemsQuery({
    q: searchInput.trim(),
    ownershipType: ownershipFilter,
    condition: conditionFilter,
    onLoan: onLoanFilter,
    page: itemsPage,
    limit: 12,
  });

  const loansQuery = useLoansQuery({
    status: loanStatusFilter,
    page: loansPage,
    limit: 12,
  });

  const createItemMutation = useCreateLibraryItemMutation();
  const updateItemMutation = useUpdateLibraryItemMutation();
  const deleteItemMutation = useDeleteLibraryItemMutation();
  const createLoanMutation = useCreateLoanMutation();
  const returnLoanMutation = useReturnLoanMutation();

  const items = itemsQuery.data?.data?.items || [];
  const summary = itemsQuery.data?.data?.summary || {
    counts: {
      totalCopies: 0,
      owned: 0,
      borrowed: 0,
      wishlist: 0,
      activeLoans: 0,
      overdueLoans: 0,
    },
    spendByCurrency: [],
  };
  const itemsPagination = itemsQuery.data?.meta?.pagination || {
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  };

  const loans = loansQuery.data?.data?.loans || [];
  const loansPagination = loansQuery.data?.meta?.pagination || {
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  };

  const handleSaveCopy = async (payload) => {
    if (editingCopy) {
      await updateItemMutation.mutateAsync({ id: editingCopy.id, ...payload });
      setFeedback({ type: 'success', text: 'Physical copy updated.' });
    } else {
      await createItemMutation.mutateAsync(payload);
      setFeedback({ type: 'success', text: 'Physical copy added to inventory.' });
    }
    setCopyModalOpen(false);
    setEditingCopy(null);
  };

  const handleDeleteCopy = async (itemId) => {
    setFeedback(null);
    try {
      await deleteItemMutation.mutateAsync(itemId);
      setFeedback({ type: 'success', text: 'Physical copy removed.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to delete physical copy.' });
    }
  };

  const handleCheckout = async (payload) => {
    await createLoanMutation.mutateAsync(payload);
    setFeedback({ type: 'success', text: `Checked out copy to ${payload.borrowerAlias}.` });
    setCheckoutItem(null);
  };

  const handleReturnLoan = async (loanId) => {
    setFeedback(null);
    try {
      await returnLoanMutation.mutateAsync(loanId);
      setFeedback({
        type: 'success',
        text: 'Loan marked returned. Your reading status remains unchanged.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to mark loan returned.' });
    }
  };

  return (
    <section aria-labelledby="physical-library-heading">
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
            <Link
              to="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: 'var(--text-sm)',
                marginBottom: '6px',
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Back to My Library
            </Link>
            <Typography.Title level={1} id="physical-library-heading" style={{ margin: 0 }}>
              Physical Library &amp; Lending
            </Typography.Title>
            <Typography.Paragraph type="secondary" style={{ marginTop: '4px', marginBottom: 0 }}>
              Track individual physical copies, shelf locations, purchase spend by currency, and
              private loans.
            </Typography.Paragraph>
          </div>

          <Space wrap>
            <Button
              type="primary"
              icon={<PackagePlus size={16} aria-hidden="true" />}
              onClick={() => {
                setEditingCopy(null);
                setCopyModalOpen(true);
              }}
            >
              Add Physical Copy
            </Button>
          </Space>
        </div>

        {feedback ? (
          <Alert
            type={feedback.type}
            showIcon
            closable
            onClose={() => setFeedback(null)}
            message={feedback.text}
          />
        ) : null}

        {/* Collection Summary & Spend by Currency */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
          }}
          aria-label="Physical collection summary"
        >
          <Card size="small">
            <Typography.Text type="secondary">Total Copies</Typography.Text>
            <Typography.Title level={3} style={{ margin: '4px 0 0' }}>
              {summary.counts.totalCopies}
            </Typography.Title>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Owned / Borrowed / Wishlist</Typography.Text>
            <Typography.Title level={4} style={{ margin: '4px 0 0' }}>
              {summary.counts.owned} / {summary.counts.borrowed} / {summary.counts.wishlist}
            </Typography.Title>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Active / Overdue Loans</Typography.Text>
            <Typography.Title level={4} style={{ margin: '4px 0 0' }}>
              {summary.counts.activeLoans}{' '}
              <Typography.Text
                type={summary.counts.overdueLoans > 0 ? 'danger' : 'secondary'}
                style={{ fontSize: 'var(--text-sm)' }}
              >
                ({summary.counts.overdueLoans} overdue)
              </Typography.Text>
            </Typography.Title>
          </Card>
          <Card size="small">
            <Typography.Text type="secondary">Spend by Currency</Typography.Text>
            <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {summary.spendByCurrency.length > 0 ? (
                summary.spendByCurrency.map((entry) => (
                  <Typography.Text key={entry.currency} strong>
                    {entry.currency} {Number(entry.totalSpend).toFixed(2)}{' '}
                    <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
                      ({entry.itemCount} {entry.itemCount === 1 ? 'copy' : 'copies'})
                    </Typography.Text>
                  </Typography.Text>
                ))
              ) : (
                <Typography.Text type="secondary">No spend recorded</Typography.Text>
              )}
            </div>
          </Card>
        </div>

        {/* Section Switch */}
        <Space wrap aria-label="Physical library sections">
          <Button
            type={activeTab === 'inventory' ? 'primary' : 'default'}
            aria-pressed={activeTab === 'inventory'}
            icon={<BookOpen size={15} aria-hidden="true" />}
            onClick={() => setActiveTab('inventory')}
          >
            Copies Inventory ({summary.counts.totalCopies})
          </Button>
          <Button
            type={activeTab === 'loans' ? 'primary' : 'default'}
            aria-pressed={activeTab === 'loans'}
            icon={<CalendarClock size={15} aria-hidden="true" />}
            onClick={() => setActiveTab('loans')}
          >
            Loans Ledger ({summary.counts.activeLoans} active)
          </Button>
        </Space>

        {activeTab === 'inventory' ? (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            {/* Inventory Filters */}
            <Card size="small">
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '12px',
                  alignItems: 'center',
                }}
              >
                <Input
                  aria-label="Search physical inventory"
                  prefix={<Search size={14} aria-hidden="true" />}
                  placeholder="Search title, label, seller, shelf, or barcode..."
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setItemsPage(1);
                  }}
                  allowClear
                />

                <Select
                  aria-label="Filter by ownership"
                  placeholder="All ownership types"
                  allowClear
                  value={ownershipFilter || undefined}
                  onChange={(val) => {
                    setOwnershipFilter(val || '');
                    setItemsPage(1);
                  }}
                  options={OWNERSHIP_OPTIONS}
                />

                <Select
                  aria-label="Filter by condition"
                  placeholder="All conditions"
                  allowClear
                  value={conditionFilter || undefined}
                  onChange={(val) => {
                    setConditionFilter(val || '');
                    setItemsPage(1);
                  }}
                  options={CONDITION_OPTIONS}
                />

                <Select
                  aria-label="Filter by loan availability"
                  placeholder="All availability"
                  allowClear
                  value={onLoanFilter || undefined}
                  onChange={(val) => {
                    setOnLoanFilter(val || '');
                    setItemsPage(1);
                  }}
                  options={[
                    { value: 'false', label: 'Available' },
                    { value: 'true', label: 'Currently On Loan' },
                  ]}
                />
              </div>
            </Card>

            {itemsQuery.isLoading ? (
              <LoadingState message="Loading physical copies..." />
            ) : itemsQuery.isError ? (
              <ErrorState
                message={itemsQuery.error?.message || 'Unable to load physical inventory.'}
                onRetry={() => itemsQuery.refetch()}
              />
            ) : items.length === 0 ? (
              <EmptyState
                title="No physical copies found"
                description="Add an owned, borrowed, or wishlist copy — or scan an ISBN barcode to track editions independently."
                action={
                  <Button
                    type="primary"
                    onClick={() => {
                      setEditingCopy(null);
                      setCopyModalOpen(true);
                    }}
                  >
                    Add Physical Copy
                  </Button>
                }
              />
            ) : (
              <>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                    gap: '16px',
                  }}
                >
                  {items.map((item) => {
                    const authorNames = (item.book?.authors || []).map((a) => a.name).join(', ');
                    const activeLoan = item.activeLoan;
                    return (
                      <Card
                        key={item.id}
                        size="small"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '12px' }}>
                          <BookCoverArt
                            cover={item.edition?.cover}
                            title={item.book?.title || 'Book'}
                            authorName={authorNames}
                            width={68}
                            height={102}
                          />

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <Typography.Title level={5} style={{ margin: 0 }}>
                              {item.book ? (
                                <Link to={`/books/${item.book.id}`}>{item.book.title}</Link>
                              ) : (
                                'Book Edition'
                              )}
                            </Typography.Title>
                            {authorNames ? (
                              <Typography.Text
                                type="secondary"
                                style={{ display: 'block', fontSize: 'var(--text-xs)' }}
                              >
                                {authorNames}
                              </Typography.Text>
                            ) : null}

                            <Space wrap size={[4, 4]} style={{ marginTop: '6px' }}>
                              <Tag color="blue">{OWNERSHIP_LABELS[item.ownershipType]}</Tag>
                              <Tag>{CONDITION_LABELS[item.condition]}</Tag>
                              {item.copyLabel ? <Tag color="purple">{item.copyLabel}</Tag> : null}
                              {activeLoan ? (
                                <Tag color={activeLoan.isOverdue ? 'red' : 'gold'}>
                                  {activeLoan.isOverdue ? 'Overdue' : 'On Loan'}:{' '}
                                  {activeLoan.borrowerAlias}
                                </Tag>
                              ) : (
                                <Tag color="green">Available</Tag>
                              )}
                            </Space>

                            <div
                              style={{
                                marginTop: '8px',
                                fontSize: 'var(--text-xs)',
                                color: 'var(--text-secondary)',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px',
                              }}
                            >
                              {item.physicalLocation ? (
                                <span>Location: {item.physicalLocation}</span>
                              ) : null}
                              {item.barcode ? <span>Barcode: {item.barcode}</span> : null}
                              {item.purchasePrice !== null && item.currency ? (
                                <span>
                                  Paid: {item.currency} {Number(item.purchasePrice).toFixed(2)}
                                  {item.seller ? ` • ${item.seller}` : ''}
                                </span>
                              ) : item.seller ? (
                                <span>Seller: {item.seller}</span>
                              ) : null}
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            marginTop: '12px',
                            paddingTop: '10px',
                            borderTop: '1px solid var(--border-subtle)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <Space wrap size="small">
                            {activeLoan ? (
                              <Button
                                size="small"
                                type="primary"
                                icon={<CheckCircle2 size={14} aria-hidden="true" />}
                                loading={returnLoanMutation.isPending}
                                onClick={() => handleReturnLoan(activeLoan.id)}
                              >
                                Mark Returned
                              </Button>
                            ) : (
                              <Button
                                size="small"
                                type="primary"
                                disabled={item.ownershipType === 'wishlist'}
                                icon={<HandHelping size={14} aria-hidden="true" />}
                                onClick={() => setCheckoutItem(item)}
                              >
                                Check Out
                              </Button>
                            )}
                          </Space>

                          <Space size="small">
                            <Button
                              size="small"
                              aria-label={`Edit ${item.copyLabel || item.book?.title || 'copy'}`}
                              icon={<Pencil size={13} aria-hidden="true" />}
                              onClick={() => {
                                setEditingCopy(item);
                                setCopyModalOpen(true);
                              }}
                            >
                              Edit
                            </Button>
                            <Popconfirm
                              title="Delete this physical copy?"
                              okText="Delete"
                              cancelText="Cancel"
                              onConfirm={() => handleDeleteCopy(item.id)}
                            >
                              <Button
                                size="small"
                                danger
                                aria-label={`Delete ${item.copyLabel || item.book?.title || 'copy'}`}
                                icon={<Trash2 size={13} aria-hidden="true" />}
                              />
                            </Popconfirm>
                          </Space>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                {itemsPagination.totalPages > 1 ? (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <Pagination
                      current={itemsPagination.page}
                      pageSize={itemsPagination.limit}
                      total={itemsPagination.total}
                      onChange={(nextPage) => setItemsPage(nextPage)}
                      showSizeChanger={false}
                    />
                  </div>
                ) : null}
              </>
            )}
          </Space>
        ) : (
          <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
            <Space wrap aria-label="Loan status filters">
              {[
                { value: '', label: 'All Loans' },
                { value: 'active', label: 'Active' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'returned', label: 'Returned' },
              ].map((opt) => (
                <Button
                  key={opt.value || 'all'}
                  size="small"
                  type={loanStatusFilter === opt.value ? 'primary' : 'default'}
                  onClick={() => {
                    setLoanStatusFilter(opt.value);
                    setLoansPage(1);
                  }}
                >
                  {opt.label}
                </Button>
              ))}
            </Space>

            {loansQuery.isLoading ? (
              <LoadingState message="Loading loan ledger..." />
            ) : loansQuery.isError ? (
              <ErrorState
                message={loansQuery.error?.message || 'Unable to load loans.'}
                onRetry={() => loansQuery.refetch()}
              />
            ) : loans.length === 0 ? (
              <EmptyState
                title="No loans matching this filter"
                description="Check out an owned or borrowed copy from your inventory to track borrowers and due dates."
              />
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {loans.map((loan) => (
                    <Card key={loan.id} size="small">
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
                          <Space wrap size="small">
                            <Typography.Text strong>
                              {loan.libraryItem?.book?.title || 'Book Copy'}
                            </Typography.Text>
                            {loan.libraryItem?.copyLabel ? (
                              <Tag color="purple">{loan.libraryItem.copyLabel}</Tag>
                            ) : null}
                            {loan.isActive ? (
                              <Tag color={loan.isOverdue ? 'red' : 'gold'}>
                                {loan.isOverdue ? 'Overdue' : 'Active Loan'}
                              </Tag>
                            ) : (
                              <Tag color="green">Returned</Tag>
                            )}
                          </Space>

                          <div
                            style={{
                              marginTop: '4px',
                              fontSize: 'var(--text-xs)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            Borrower: <strong>{loan.borrowerAlias}</strong> • Loaned:{' '}
                            {formatDate(loan.loanedAt)}
                            {loan.dueDate ? ` • Due: ${formatDate(loan.dueDate)}` : ''}
                            {loan.returnedAt ? ` • Returned: ${formatDate(loan.returnedAt)}` : ''}
                          </div>

                          <div style={{ marginTop: '6px' }}>
                            <LoanPrivateContactReveal loan={loan} />
                          </div>
                        </div>

                        {loan.isActive ? (
                          <Button
                            size="small"
                            type="primary"
                            icon={<CheckCircle2 size={14} aria-hidden="true" />}
                            loading={returnLoanMutation.isPending}
                            onClick={() => handleReturnLoan(loan.id)}
                          >
                            Mark Returned
                          </Button>
                        ) : null}
                      </div>
                    </Card>
                  ))}
                </div>

                {loansPagination.totalPages > 1 ? (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <Pagination
                      current={loansPagination.page}
                      pageSize={loansPagination.limit}
                      total={loansPagination.total}
                      onChange={(nextPage) => setLoansPage(nextPage)}
                      showSizeChanger={false}
                    />
                  </div>
                ) : null}
              </>
            )}
          </Space>
        )}
      </Space>

      <CopyFormModal
        open={copyModalOpen}
        editingItem={editingCopy}
        onClose={() => {
          setCopyModalOpen(false);
          setEditingCopy(null);
        }}
        onSubmit={handleSaveCopy}
        isPending={createItemMutation.isPending || updateItemMutation.isPending}
      />

      <LoanCheckoutModal
        open={Boolean(checkoutItem)}
        libraryItem={checkoutItem}
        onClose={() => setCheckoutItem(null)}
        onSubmit={handleCheckout}
        isPending={createLoanMutation.isPending}
      />
    </section>
  );
}
