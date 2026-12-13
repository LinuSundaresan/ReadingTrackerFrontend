import { Alert, Button, Checkbox, Input, Modal, Space, Typography } from 'antd';
import { useState } from 'react';

function LoanCheckoutBody({ libraryItem = null, onClose, onSubmit, isPending = false }) {
  const [borrowerAlias, setBorrowerAlias] = useState('');
  const [borrowerContact, setBorrowerContact] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!libraryItem?.id) {
      setFormError('No physical copy selected.');
      return;
    }
    if (!borrowerAlias.trim()) {
      setFormError('Enter the borrower display name or alias.');
      return;
    }

    try {
      await onSubmit({
        libraryItemId: libraryItem.id,
        borrowerAlias: borrowerAlias.trim(),
        borrowerContact: borrowerContact.trim() || null,
        dueDate: dueDate ? new Date(`${dueDate}T23:59:59.000Z`).toISOString() : null,
        reminderEnabled,
        notes: notes.trim() || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to check out this copy.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon message={formError} /> : null}

        {libraryItem ? (
          <Typography.Text type="secondary">
            Lending <strong>{libraryItem.book?.title || 'Book'}</strong>
            {libraryItem.copyLabel ? ` — ${libraryItem.copyLabel}` : ''}
          </Typography.Text>
        ) : null}

        <div>
          <label
            htmlFor="loan-borrower-alias"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Borrower Name / Alias
          </label>
          <Input
            id="loan-borrower-alias"
            placeholder="e.g., Meera"
            value={borrowerAlias}
            onChange={(e) => setBorrowerAlias(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="loan-borrower-contact"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Private Contact (Owner-Only, Hidden in Lists)
          </label>
          <Input
            id="loan-borrower-contact"
            placeholder="Optional phone or email (stored privately)"
            value={borrowerContact}
            onChange={(e) => setBorrowerContact(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="loan-due-date"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Due Date
          </label>
          <Input
            id="loan-due-date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>

        <Checkbox
          checked={reminderEnabled}
          onChange={(e) => setReminderEnabled(e.target.checked)}
        >
          Enable overdue reminder indicator
        </Checkbox>

        <div>
          <label
            htmlFor="loan-notes"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Loan Notes
          </label>
          <Input.TextArea
            id="loan-notes"
            rows={2}
            placeholder="Condition notes or pickup details..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Confirm Checkout
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function LoanCheckoutModal({
  open,
  libraryItem = null,
  onClose,
  onSubmit,
  isPending = false,
}) {
  return (
    <Modal
      open={open}
      title="Check Out Physical Copy"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={480}
    >
      {open ? (
        <LoanCheckoutBody
          key={libraryItem?.id || 'checkout'}
          libraryItem={libraryItem}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
