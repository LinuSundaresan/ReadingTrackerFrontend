import { Alert, Button, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useBookEditionsQuery } from '../discover/useCatalogue.js';
import { formatDurationSeconds, PROGRESS_UNIT_OPTIONS } from './useReadingCycles.js';

function ProgressUpdateBody({ cycle, onClose, onSubmit, isPending }) {
  const editionsQuery = useBookEditionsQuery(cycle.bookId);
  const editions = useMemo(
    () => editionsQuery.data?.data?.editions || [],
    [editionsQuery.data],
  );

  const [editionId, setEditionId] = useState(() => cycle.editionId || '');
  const [unit, setUnit] = useState(() => cycle.unit || 'page');
  const [currentPosition, setCurrentPosition] = useState(() => cycle.currentPosition ?? 0);
  const [total, setTotal] = useState(() => cycle.total ?? null);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      id: cycle.id,
      unit,
      currentPosition: Number(currentPosition ?? 0),
      ...(unit === 'percentage'
        ? {}
        : {
            total: total === '' || total === null || total === undefined ? null : Number(total),
          }),
      ...(editionId && editionId !== cycle.editionId ? { editionId } : {}),
      ...(note.trim() ? { note: note.trim() } : {}),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setFormError(err?.message || 'Unable to update reading progress.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <Alert
          type="info"
          showIcon
          title="Audited Progress Correction"
          description="Manual progress adjustments are recorded in the cycle audit log and do not automatically add reading time or XP."
        />

        <Typography.Text strong>{cycle.book?.title || 'Book'}</Typography.Text>

        {editions.length > 0 ? (
          <div>
            <label
              htmlFor="progress-edition-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Edition
            </label>
            <Select
              id="progress-edition-select"
              aria-label="Cycle edition"
              value={editionId || undefined}
              onChange={(val) => {
                setEditionId(val);
                const matched = editions.find((ed) => ed.id === val);
                if (matched) {
                  if (unit === 'page') setTotal(matched.pageCount ?? null);
                  if (unit === 'audio_seconds') setTotal(matched.audioDurationSeconds ?? null);
                }
              }}
              options={editions.map((ed) => ({
                value: ed.id,
                label: `${ed.format || 'edition'}${ed.pageCount ? ` • ${ed.pageCount} pp` : ''}${
                  ed.audioDurationSeconds ? ` • ${formatDurationSeconds(ed.audioDurationSeconds)}` : ''
                }`,
              }))}
              style={{ width: '100%' }}
            />
          </div>
        ) : null}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label
              htmlFor="progress-unit-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Unit
            </label>
            <Select
              id="progress-unit-select"
              aria-label="Progress unit"
              value={unit}
              onChange={(nextUnit) => {
                setUnit(nextUnit);
                if (nextUnit === 'percentage') setTotal(100);
                else if (nextUnit === 'page') setTotal(cycle.edition?.pageCount ?? null);
                else if (nextUnit === 'audio_seconds') {
                  setTotal(cycle.edition?.audioDurationSeconds ?? null);
                }
              }}
              options={PROGRESS_UNIT_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="progress-position-input"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Current Position
            </label>
            <InputNumber
              id="progress-position-input"
              min={0}
              max={unit === 'percentage' ? 100 : undefined}
              value={currentPosition}
              onChange={(val) => setCurrentPosition(val ?? 0)}
              style={{ width: '100%' }}
            />
          </div>

          {unit !== 'percentage' ? (
            <div>
              <label
                htmlFor="progress-total-input"
                style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
              >
                {unit === 'audio_seconds' ? 'Total Seconds (Optional)' : 'Total Pages (Optional)'}
              </label>
              <InputNumber
                id="progress-total-input"
                min={1}
                placeholder="Unknown"
                value={total}
                onChange={(val) => setTotal(val)}
                style={{ width: '100%' }}
              />
            </div>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="progress-audit-note"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Correction Note (Optional)
          </label>
          <Input
            id="progress-audit-note"
            placeholder="e.g., Switched from paperback to audiobook, or corrected bookmark"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Save Progress
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function ProgressUpdateModal({ open, cycle = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title="Update Reading Progress"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={540}
    >
      {open && cycle ? (
        <ProgressUpdateBody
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
