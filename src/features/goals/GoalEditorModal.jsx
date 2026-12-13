import { Alert, Checkbox, Input, InputNumber, Modal, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { GOAL_METRIC_LABELS, GOAL_PERIOD_LABELS, WEEKDAY_OPTIONS } from './useGoals.js';

function GoalEditorBody({ initialGoal, defaultTimezone, onSubmit, onCancel, isPending }) {
  const [title, setTitle] = useState(() => initialGoal?.title || '');
  const [metric, setMetric] = useState(() => initialGoal?.metric || 'minutes');
  const [period, setPeriod] = useState(() => initialGoal?.period || 'daily');
  const [target, setTarget] = useState(() => initialGoal?.target || 20);
  const [scheduleDays, setScheduleDays] = useState(
    () => initialGoal?.scheduleDays || [0, 1, 2, 3, 4, 5, 6],
  );
  const [timezone, setTimezone] = useState(() => initialGoal?.timezone || defaultTimezone || 'UTC');
  const [customStartDate, setCustomStartDate] = useState(
    () => initialGoal?.customStartDate || '',
  );
  const [customEndDate, setCustomEndDate] = useState(() => initialGoal?.customEndDate || '');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!title.trim()) {
      setFormError('Enter a goal title.');
      return;
    }
    if (!target || target < 1) {
      setFormError('Target must be at least 1.');
      return;
    }
    if (!scheduleDays.length) {
      setFormError('Select at least one reading day.');
      return;
    }
    if (period === 'custom' && (!customStartDate || !customEndDate || customStartDate > customEndDate)) {
      setFormError('Custom periods require a valid start and end date.');
      return;
    }

    try {
      await onSubmit(
        initialGoal
          ? {
              title: title.trim(),
              target: Number(target),
              scheduleDays,
              timezone: timezone.trim() || 'UTC',
              ...(period === 'custom' ? { customStartDate, customEndDate } : {}),
              ...(note.trim() ? { note: note.trim() } : {}),
            }
          : {
              title: title.trim(),
              metric,
              period,
              target: Number(target),
              scheduleDays,
              timezone: timezone.trim() || 'UTC',
              ...(period === 'custom' ? { customStartDate, customEndDate } : {}),
            },
      );
    } catch (err) {
      setFormError(err?.message || 'Unable to save goal.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}

        <div>
          <label htmlFor="goal-title-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Goal Title
          </label>
          <Input
            id="goal-title-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Weekly Pages Challenge"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="goal-metric-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Metric
            </label>
            <Select
              id="goal-metric-select"
              aria-label="Goal metric"
              disabled={Boolean(initialGoal)}
              value={metric}
              onChange={setMetric}
              style={{ width: '100%' }}
              options={Object.entries(GOAL_METRIC_LABELS).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </div>

          <div>
            <label htmlFor="goal-period-select" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Period
            </label>
            <Select
              id="goal-period-select"
              aria-label="Goal period"
              disabled={Boolean(initialGoal)}
              value={period}
              onChange={setPeriod}
              style={{ width: '100%' }}
              options={Object.entries(GOAL_PERIOD_LABELS).map(([value, label]) => ({
                value,
                label,
              }))}
            />
          </div>
        </div>

        {period === 'custom' ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <div>
              <label htmlFor="goal-start-date" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                Start Date
              </label>
              <Input
                id="goal-start-date"
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="goal-end-date" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
                End Date
              </label>
              <Input
                id="goal-end-date"
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label htmlFor="goal-target-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Target ({GOAL_METRIC_LABELS[metric]})
            </label>
            <InputNumber
              id="goal-target-input"
              min={1}
              max={100000}
              value={target}
              onChange={(val) => setTarget(val ?? 1)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label htmlFor="goal-tz-input" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              IANA Time Zone
            </label>
            <Input
              id="goal-tz-input"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            />
          </div>
        </div>

        <div>
          <Typography.Text strong style={{ display: 'block', marginBottom: '6px' }}>
            Scheduled Reading Days
          </Typography.Text>
          <Checkbox.Group
            options={WEEKDAY_OPTIONS}
            value={scheduleDays}
            onChange={(vals) => setScheduleDays(vals)}
          />
        </div>

        {initialGoal ? (
          <div>
            <label htmlFor="goal-edit-note" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
              Change Note (optional)
            </label>
            <Input
              id="goal-edit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reason for adjusting target (concluded periods stay preserved)"
            />
          </div>
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <button type="button" className="ant-btn ant-btn-default" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="submit"
            className="ant-btn ant-btn-primary"
            disabled={isPending}
          >
            {initialGoal ? 'Save Goal Changes' : 'Create Goal'}
          </button>
        </div>
      </Space>
    </form>
  );
}

export function GoalEditorModal({
  open,
  initialGoal = null,
  defaultTimezone = 'UTC',
  onSubmit,
  onCancel,
  isPending = false,
}) {
  return (
    <Modal
      open={open}
      title={initialGoal ? 'Edit Reading Goal' : 'Create Reading Goal'}
      onCancel={onCancel}
      footer={null}
      destroyOnHidden
      width={560}
    >
      {open ? (
        <GoalEditorBody
          key={initialGoal?.id || 'new-goal'}
          initialGoal={initialGoal}
          defaultTimezone={defaultTimezone}
          onSubmit={onSubmit}
          onCancel={onCancel}
          isPending={isPending}
        />
      ) : null}
    </Modal>
  );
}
