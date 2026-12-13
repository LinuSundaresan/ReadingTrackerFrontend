import { Alert, Button, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useBookEditionsQuery } from '../discover/useCatalogue.js';
import { formatDurationSeconds, PROGRESS_UNIT_OPTIONS } from './useReadingCycles.js';

function getDefaultUnitForEdition(edition) {
  if (edition?.format === 'audiobook') return 'audio_seconds';
  if (edition?.pageCount) return 'page';
  return 'percentage';
}

function getDefaultTotalForUnit(unit, edition) {
  if (unit === 'percentage') return 100;
  if (unit === 'page') return edition?.pageCount ?? null;
  if (unit === 'audio_seconds') return edition?.audioDurationSeconds ?? null;
  return null;
}

function StartCycleBody({ target, onClose, onSubmit, isPending }) {
  const bookId = target?.bookId || '';
  const editionsQuery = useBookEditionsQuery(bookId);
  const editions = useMemo(
    () => editionsQuery.data?.data?.editions || [],
    [editionsQuery.data],
  );

  const initialEdition = target?.edition || null;
  const [editionId, setEditionId] = useState(() => target?.selectedEditionId || '');
  const [unit, setUnit] = useState(() => getDefaultUnitForEdition(initialEdition));
  const [unitTouched, setUnitTouched] = useState(false);
  const [total, setTotal] = useState(() => getDefaultTotalForUnit(getDefaultUnitForEdition(initialEdition), initialEdition));
  const [totalTouched, setTotalTouched] = useState(false);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [formError, setFormError] = useState('');

  const selectedEdition =
    editions.find((e) => e.id === editionId) ||
    initialEdition ||
    editions[0] ||
    null;

  const effectiveEditionId = editionId || selectedEdition?.id || '';
  const effectiveUnit = unitTouched ? unit : getDefaultUnitForEdition(selectedEdition);
  const effectiveTotal = totalTouched
    ? total
    : getDefaultTotalForUnit(effectiveUnit, selectedEdition);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      ...(target?.userBookId ? { userBookId: target.userBookId } : { bookId }),
      ...(effectiveEditionId ? { editionId: effectiveEditionId } : {}),
      unit: effectiveUnit,
      currentPosition: Number(currentPosition ?? 0),
      ...(effectiveUnit === 'percentage'
        ? {}
        : {
            total:
              effectiveTotal === '' || effectiveTotal === null || effectiveTotal === undefined
                ? null
                : Number(effectiveTotal),
          }),
      ...(startedAt
        ? {
            startedAt:
              startedAt === new Date().toISOString().slice(0, 10)
                ? new Date().toISOString()
                : new Date(`${startedAt}T00:00:00.000Z`).toISOString(),
          }
        : {}),
      ...(target?.isReread !== undefined ? { isReread: Boolean(target.isReread) } : {}),
    };

    try {
      await onSubmit(payload);
    } catch (err) {
      setFormError(err?.message || 'Unable to start reading cycle.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <div>
          <Typography.Text strong>{target?.title || 'Book'}</Typography.Text>
          {target?.isReread ? (
            <Typography.Text type="secondary" style={{ display: 'block', fontSize: 'var(--text-xs)' }}>
              Starting a new re-read cycle — previous completed/abandoned cycles stay preserved in
              your history.
            </Typography.Text>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="cycle-edition-select"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Edition Snapshot
          </label>
          <Select
            id="cycle-edition-select"
            aria-label="Select edition snapshot"
            value={effectiveEditionId || undefined}
            placeholder={editionsQuery.isLoading ? 'Loading editions...' : 'Select edition'}
            onChange={(val) => {
              setEditionId(val);
              setUnitTouched(false);
              setTotalTouched(false);
            }}
            options={editions.map((ed) => {
              const lengthLabel =
                ed.format === 'audiobook'
                  ? ed.audioDurationSeconds
                    ? formatDurationSeconds(ed.audioDurationSeconds)
                    : 'duration unknown'
                  : ed.pageCount
                    ? `${ed.pageCount} pp`
                    : 'pages unknown';
              return {
                value: ed.id,
                label: `${ed.format || 'edition'} (${lengthLabel})${ed.isbn13 ? ` • ${ed.isbn13}` : ''}`,
              };
            })}
            style={{ width: '100%' }}
          />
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
              htmlFor="cycle-unit-select"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Progress Unit
            </label>
            <Select
              id="cycle-unit-select"
              aria-label="Progress unit"
              value={effectiveUnit}
              onChange={(val) => {
                setUnitTouched(true);
                setUnit(val);
                setTotalTouched(false);
              }}
              options={PROGRESS_UNIT_OPTIONS}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label
              htmlFor="cycle-start-pos"
              style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
            >
              Starting Position
            </label>
            <InputNumber
              id="cycle-start-pos"
              min={0}
              max={effectiveUnit === 'percentage' ? 100 : undefined}
              value={currentPosition}
              onChange={(val) => setCurrentPosition(val ?? 0)}
              style={{ width: '100%' }}
            />
          </div>

          {effectiveUnit !== 'percentage' ? (
            <div>
              <label
                htmlFor="cycle-total-input"
                style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
              >
                {effectiveUnit === 'audio_seconds'
                  ? 'Total Seconds (Optional)'
                  : 'Total Pages (Optional)'}
              </label>
              <InputNumber
                id="cycle-total-input"
                min={1}
                placeholder="Leave blank if unknown"
                value={effectiveTotal}
                onChange={(val) => {
                  setTotalTouched(true);
                  setTotal(val);
                }}
                style={{ width: '100%' }}
              />
            </div>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="cycle-start-date"
            style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}
          >
            Start Date
          </label>
          <Input
            id="cycle-start-date"
            type="date"
            value={startedAt}
            onChange={(e) => setStartedAt(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            {target?.isReread ? 'Start Re-Read Cycle' : 'Start Reading Cycle'}
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function StartCycleModal({ open, target = null, onClose, onSubmit, isPending = false }) {
  return (
    <Modal
      open={open}
      title={target?.isReread ? 'Start Re-Read Cycle' : 'Start Reading Cycle'}
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={540}
    >
      {open && target ? (
        <StartCycleBody
          key={`${target.userBookId || target.bookId}:${target.isReread ? 're' : 'new'}`}
          target={target}
          onClose={onClose}
          onSubmit={onSubmit}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
