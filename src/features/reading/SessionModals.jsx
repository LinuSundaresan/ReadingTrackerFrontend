import { Alert, Button, Checkbox, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { PROGRESS_UNIT_OPTIONS } from './useReadingCycles.js';
import { MOOD_OPTIONS, generateIdempotencyKey } from './useReadingSessions.js';

function toLocalDateTimeInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function FinishSessionBody({ session, onClose, onSubmit, isPending }) {
  const cycle = session.cycle;
  const [idempotencyKey] = useState(() => generateIdempotencyKey());
  const [unit, setUnit] = useState(() => cycle?.unit || 'page');
  const [endPosition, setEndPosition] = useState(() => cycle?.currentPosition ?? 0);
  const [total, setTotal] = useState(() => cycle?.total ?? null);
  const [markCycleCompleted, setMarkCycleCompleted] = useState(false);
  const [mood, setMood] = useState('focused');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await onSubmit({
        id: session.id,
        idempotencyKey,
        expectedVersion: session.version,
        endPosition: Number(endPosition ?? 0),
        unit,
        ...(unit === 'percentage'
          ? {}
          : { total: total === '' || total === null || total === undefined ? null : Number(total) }),
        markCycleCompleted,
        mood,
        note: note.trim() || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to finish reading session.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <Typography.Text>
          Finishing session for <strong>{session.book?.title || 'Book'}</strong>. Progress updates
          atomically alongside session logs and attributes page delta to today&apos;s finish date.
        </Typography.Text>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="finish-sess-unit"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Progress Unit
            </label>
            <Select
              id="finish-sess-unit"
              aria-label="Finish progress unit"
              value={unit}
              onChange={(val) => {
                setUnit(val);
                if (val === 'percentage') setTotal(100);
              }}
              options={PROGRESS_UNIT_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="finish-sess-pos"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Where You Stopped
            </label>
            <InputNumber
              id="finish-sess-pos"
              min={0}
              max={unit === 'percentage' ? 100 : undefined}
              value={endPosition}
              onChange={(val) => setEndPosition(val ?? 0)}
              style={{ width: '100%' }}
            />
          </div>

          {unit !== 'percentage' ? (
            <div>
              <label
                htmlFor="finish-sess-total"
                style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
              >
                Total (Optional)
              </label>
              <InputNumber
                id="finish-sess-total"
                min={1}
                placeholder="Unknown"
                value={total}
                onChange={(val) => setTotal(val)}
                style={{ width: '100%' }}
              />
            </div>
          ) : null}
        </div>

        <Checkbox
          checked={markCycleCompleted}
          onChange={(e) => setMarkCycleCompleted(e.target.checked)}
        >
          Also mark this reading cycle as Completed
        </Checkbox>

        <div>
          <label
            htmlFor="finish-sess-mood"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Session Mood
          </label>
          <Select
            id="finish-sess-mood"
            aria-label="Session mood"
            value={mood}
            onChange={setMood}
            options={MOOD_OPTIONS}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label
            htmlFor="finish-sess-note"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Session Note (Optional)
          </label>
          <Input.TextArea
            id="finish-sess-note"
            rows={2}
            placeholder="Quick takeaway or thoughts from this session..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Keep Reading</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Save &amp; Finish Session
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function FinishSessionModal({ open, session = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title="Finish Reading Session"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={520}
    >
      {open && session ? (
        <FinishSessionBody
          key={session.id}
          session={session}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}

function ManualSessionBody({ activeCycles = [], onClose, onSubmit, isPending }) {
  const defaultTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' : 'UTC';
  const now = new Date();
  const thirtyMinAgo = new Date(now.getTime() - 30 * 60 * 1000);

  const [cycleId, setCycleId] = useState(() => activeCycles[0]?.id || '');
  const [startedAt, setStartedAt] = useState(() => toLocalDateTimeInput(thirtyMinAgo.toISOString()));
  const [endedAt, setEndedAt] = useState(() => toLocalDateTimeInput(now.toISOString()));
  const [timezone, setTimezone] = useState(defaultTz);
  const [endPosition, setEndPosition] = useState(null);
  const [mood, setMood] = useState('focused');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!cycleId) {
      setFormError('Select an active reading cycle first.');
      return;
    }

    try {
      await onSubmit({
        cycleId,
        startedAt: new Date(startedAt).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        timezone: timezone.trim() || 'UTC',
        ...(endPosition !== null && endPosition !== '' ? { endPosition: Number(endPosition) } : {}),
        mood,
        note: note.trim() || null,
        reason: reason.trim() || null,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to log manual reading session.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <div>
          <label
            htmlFor="manual-sess-cycle"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Reading Cycle
          </label>
          <Select
            id="manual-sess-cycle"
            aria-label="Manual session cycle"
            value={cycleId || undefined}
            placeholder="Select an active cycle"
            onChange={setCycleId}
            options={activeCycles.map((c) => ({
              value: c.id,
              label: `${c.book?.title || 'Book'} (Cycle #${c.cycleNumber})`,
            }))}
            style={{ width: '100%' }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="manual-sess-start"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Started At
            </label>
            <Input
              id="manual-sess-start"
              type="datetime-local"
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="manual-sess-end"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Ended At
            </label>
            <Input
              id="manual-sess-end"
              type="datetime-local"
              value={endedAt}
              onChange={(e) => setEndedAt(e.target.value)}
            />
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="manual-sess-tz"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              IANA Time Zone
            </label>
            <Input
              id="manual-sess-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="manual-sess-pos"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              End Position (Optional)
            </label>
            <InputNumber
              id="manual-sess-pos"
              min={0}
              value={endPosition}
              onChange={setEndPosition}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="manual-sess-mood"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Mood
            </label>
            <Select
              id="manual-sess-mood"
              aria-label="Manual session mood"
              value={mood}
              onChange={setMood}
              options={MOOD_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="manual-sess-note"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Note / Audit Reason
          </label>
          <Input
            id="manual-sess-note"
            placeholder="Offline train ride reading..."
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setReason(e.target.value);
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Log Manual Session
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function ManualSessionModal({
  open,
  activeCycles = [],
  onClose,
  onSubmit,
  isPending = false,
}) {
  return (
    <Modal
      open={open}
      title="Log Manual Reading Session"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={540}
    >
      {open ? (
        <ManualSessionBody
          key="manual-session"
          activeCycles={activeCycles}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}

function EditSessionBody({ session, onClose, onSubmit, isPending }) {
  const [startedAt, setStartedAt] = useState(() => toLocalDateTimeInput(session.startedAt));
  const [endedAt, setEndedAt] = useState(() => toLocalDateTimeInput(session.endedAt));
  const [mood, setMood] = useState(() => session.mood || 'neutral');
  const [note, setNote] = useState(() => session.note || '');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await onSubmit({
        id: session.id,
        expectedVersion: session.version,
        startedAt: new Date(startedAt).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        mood,
        note: note.trim() || null,
        reason: reason.trim() || 'Edited session metadata',
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to update session.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="edit-sess-start"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Started At
            </label>
            <Input
              id="edit-sess-start"
              type="datetime-local"
              value={startedAt}
              onChange={(e) => setStartedAt(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="edit-sess-end"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Ended At
            </label>
            <Input
              id="edit-sess-end"
              type="datetime-local"
              value={endedAt}
              onChange={(e) => setEndedAt(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="edit-sess-mood"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Mood
          </label>
          <Select
            id="edit-sess-mood"
            aria-label="Edit session mood"
            value={mood}
            onChange={setMood}
            options={MOOD_OPTIONS}
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label
            htmlFor="edit-sess-note"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Note
          </label>
          <Input
            id="edit-sess-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor="edit-sess-reason"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Audit Reason
          </label>
          <Input
            id="edit-sess-reason"
            placeholder="Why was this session adjusted?"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Save Audit Update
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function EditSessionModal({ open, session = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title="Edit Reading Session"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={500}
    >
      {open && session ? (
        <EditSessionBody
          key={session.id}
          session={session}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
