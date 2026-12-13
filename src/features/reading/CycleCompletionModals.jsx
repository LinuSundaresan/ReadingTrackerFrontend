import { Alert, Button, Checkbox, Input, Modal, Space, Typography } from 'antd';
import { useState } from 'react';

function FinishCycleBody({ cycle, onClose, onSubmit, isPending }) {
  const [endedAt, setEndedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [setToTotal, setSetToTotal] = useState(true);
  const [completionNote, setCompletionNote] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await onSubmit({
        id: cycle.id,
        endedAt: endedAt
          ? endedAt === new Date().toISOString().slice(0, 10)
            ? new Date().toISOString()
            : new Date(`${endedAt}T23:59:59.000Z`).toISOString()
          : undefined,
        setToTotal,
        completionNote: completionNote.trim() || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to complete reading cycle.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <Typography.Text>
          Mark <strong>{cycle.book?.title || 'Book'}</strong> (Cycle #{cycle.cycleNumber}) as{' '}
          <strong>Completed</strong>.
        </Typography.Text>

        <div>
          <label
            htmlFor="finish-cycle-date"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Completion Date
          </label>
          <Input
            id="finish-cycle-date"
            type="date"
            value={endedAt}
            onChange={(e) => setEndedAt(e.target.value)}
          />
        </div>

        <Checkbox checked={setToTotal} onChange={(e) => setSetToTotal(e.target.checked)}>
          Set final progress to 100% / edition total when known
        </Checkbox>

        <div>
          <label
            htmlFor="finish-cycle-note"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Completion Reflection (Optional)
          </label>
          <Input.TextArea
            id="finish-cycle-note"
            rows={2}
            placeholder="Closing thoughts on this read-through..."
            value={completionNote}
            onChange={(e) => setCompletionNote(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Complete Cycle
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function FinishCycleModal({ open, cycle = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title="Finish Reading Cycle"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={460}
    >
      {open && cycle ? (
        <FinishCycleBody
          key={cycle.id}
          cycle={cycle}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}

function AbandonCycleBody({ cycle, onClose, onSubmit, isPending }) {
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await onSubmit({
        id: cycle.id,
        reason: reason.trim() || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to abandon reading cycle.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <Typography.Text>
          Mark <strong>{cycle.book?.title || 'Book'}</strong> (Cycle #{cycle.cycleNumber}) as{' '}
          <strong>Abandoned (DNF)</strong>. Cycle progress so far remains preserved in history.
        </Typography.Text>

        <div>
          <label
            htmlFor="abandon-cycle-reason"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Reason (Optional)
          </label>
          <Input.TextArea
            id="abandon-cycle-reason"
            rows={2}
            placeholder="Optional note on why you stopped..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button danger type="primary" htmlType="submit" loading={isPending}>
            Abandon Cycle
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function AbandonCycleModal({ open, cycle = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title="Abandon Reading Cycle"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={460}
    >
      {open && cycle ? (
        <AbandonCycleBody
          key={cycle.id}
          cycle={cycle}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
