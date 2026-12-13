import { Alert, Button, Form, Input, InputNumber, Modal, Select, Space, Switch } from 'antd';
import { useState } from 'react';
import { getTimeZoneOptions } from '../onboarding/preferencesOptions.js';
import { useCreateEventMutation } from './useEvents.js';

const CATEGORY_OPTIONS = [
  { value: 'weekend_readathon', label: 'Weekend Readathon' },
  { value: 'thirty_day_challenge', label: '30-Day Challenge' },
  { value: 'malayalam_literature_month', label: 'Malayalam Literature Month' },
  { value: 'book_bingo', label: 'Book Bingo' },
  { value: 'genre_explorer', label: 'Genre Explorer' },
  { value: 'custom', label: 'Custom Challenge' },
];

const CRITERION_OPTIONS = [
  { value: 'minutes', label: 'Verified Reading Minutes' },
  { value: 'pages', label: 'Verified Pages Read' },
  { value: 'sessions', label: 'Completed Sessions' },
  { value: 'finished_books', label: 'Completed Books' },
  { value: 'languages_books', label: 'Books in Target Language' },
  { value: 'genres_explored', label: 'Distinct Genres Explored' },
  { value: 'bingo_lines', label: 'Book Bingo Lines (3x3)' },
];

const VISIBILITY_OPTIONS = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers Only' },
  { value: 'private', label: 'Private' },
];

function toLocalInputValue(date) {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

export function EventCreateModal({ open, onClose, presets = [], onCreated }) {
  const [form] = Form.useForm();
  const [selectedPreset, setSelectedPreset] = useState(null);
  const createMutation = useCreateEventMutation();

  const applyPreset = (presetKey) => {
    const found = presets.find((p) => p.key === presetKey);
    if (!found) return;
    setSelectedPreset(found);
    const now = new Date();
    const days = found.category === 'weekend_readathon' ? 2 : 30;
    const ends = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

    form.setFieldsValue({
      title: found.title,
      description: found.description,
      category: found.category,
      criterionType: found.criterionType,
      targetValue: found.targetValue,
      languageFilter: found.languageFilter || '',
      startsAtLocal: toLocalInputValue(now),
      endsAtLocal: toLocalInputValue(ends),
      xpAmount: found.reward?.xpAmount ?? 50,
      coinAmount: found.reward?.coinAmount ?? 25,
      certificateTitle: found.reward?.certificateTitle ?? '',
    });
  };

  const handleFinish = async (values) => {
    const startsIso = new Date(values.startsAtLocal).toISOString();
    const endsIso = new Date(values.endsAtLocal).toISOString();

    const matchingBingoSquares =
      values.criterionType === 'bingo_lines'
        ? selectedPreset?.bingoSquares?.length
          ? selectedPreset.bingoSquares
          : presets.find((p) => p.category === 'book_bingo')?.bingoSquares || []
        : [];

    const payload = {
      title: values.title,
      description: values.description || null,
      category: values.category,
      visibility: values.visibility,
      timezone: values.timezone || 'UTC',
      startsAt: startsIso,
      endsAt: endsIso,
      allowLateJoin: Boolean(values.allowLateJoin),
      countPreJoinActivity: Boolean(values.countPreJoinActivity),
      metricCriteria: {
        criterionType: values.criterionType,
        targetValue: Number(values.targetValue),
        languageFilter: values.languageFilter?.trim() || null,
        genreFilters: [],
        bingoSquares: matchingBingoSquares,
      },
      capacity: values.capacity ? Number(values.capacity) : null,
      leaderboardEnabled: Boolean(values.leaderboardEnabled),
      reminderEnabled: true,
      reward: {
        xpAmount: Number(values.xpAmount ?? 50),
        coinAmount: Number(values.coinAmount ?? 25),
        certificateTitle: values.certificateTitle?.trim() || null,
      },
    };

    try {
      const res = await createMutation.mutateAsync(payload);
      form.resetFields();
      setSelectedPreset(null);
      onCreated?.(res.data?.event);
      onClose();
    } catch {
      // surfaced cleanly via createMutation.error
    }
  };

  const now = new Date();
  const defaultEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return (
    <Modal
      open={open}
      title="Create Reading Event or Challenge"
      onCancel={onClose}
      footer={null}
      destroyOnHidden
      width={660}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {createMutation.isError ? (
          <Alert
            type="error"
            showIcon
            title={createMutation.error?.code || 'Unable to create event'}
            description={createMutation.error?.message}
          />
        ) : null}

        {presets.length > 0 ? (
          <div>
            <span style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Quick Templates
            </span>
            <Space wrap size="small">
              {presets.map((preset) => (
                <Button key={preset.key} size="small" onClick={() => applyPreset(preset.key)}>
                  {preset.title}
                </Button>
              ))}
            </Space>
          </div>
        ) : null}

        <Form
          form={form}
          layout="vertical"
          onFinish={handleFinish}
          requiredMark={false}
          initialValues={{
            category: 'weekend_readathon',
            visibility: 'public',
            timezone: 'UTC',
            startsAtLocal: toLocalInputValue(now),
            endsAtLocal: toLocalInputValue(defaultEnd),
            criterionType: 'minutes',
            targetValue: 60,
            allowLateJoin: true,
            countPreJoinActivity: false,
            leaderboardEnabled: true,
            xpAmount: 60,
            coinAmount: 25,
          }}
        >
          <Form.Item
            label="Event title"
            name="title"
            rules={[{ required: true, message: 'Enter an event title.' }]}
          >
            <Input placeholder="e.g., Cozy Weekend Readathon" maxLength={140} />
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea rows={2} placeholder="Describe challenge goals and guidelines..." maxLength={2000} />
          </Form.Item>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Category" name="category">
              <Select aria-label="Category" options={CATEGORY_OPTIONS} />
            </Form.Item>

            <Form.Item label="Visibility" name="visibility">
              <Select aria-label="Visibility" options={VISIBILITY_OPTIONS} />
            </Form.Item>

            <Form.Item label="Time zone" name="timezone">
              <Select aria-label="Time zone" showSearch options={getTimeZoneOptions('UTC')} />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Starts at" name="startsAtLocal" rules={[{ required: true }]}>
              <Input type="datetime-local" aria-label="Starts at" />
            </Form.Item>
            <Form.Item label="Ends at" name="endsAtLocal" rules={[{ required: true }]}>
              <Input type="datetime-local" aria-label="Ends at" />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Metric criterion" name="criterionType">
              <Select aria-label="Metric criterion" options={CRITERION_OPTIONS} />
            </Form.Item>

            <Form.Item label="Target goal" name="targetValue" rules={[{ required: true }]}>
              <InputNumber min={1} max={100000} style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item label="Language filter (optional)" name="languageFilter">
              <Input placeholder="e.g., Malayalam" maxLength={60} />
            </Form.Item>

            <Form.Item label="Capacity limit (optional)" name="capacity">
              <InputNumber min={1} max={50000} placeholder="Unlimited" style={{ width: '100%' }} />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Allow late join" name="allowLateJoin" valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item
              label="Count pre-join activity"
              name="countPreJoinActivity"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item label="Enable leaderboard" name="leaderboardEnabled" valuePropName="checked">
              <Switch />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '12px',
            }}
          >
            <Form.Item label="Completion XP" name="xpAmount">
              <InputNumber min={0} max={500} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Leaf Coins reward" name="coinAmount">
              <InputNumber min={0} max={250} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label="Certificate title (optional)" name="certificateTitle">
              <Input placeholder="Custom finisher title" maxLength={140} />
            </Form.Item>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
            <Button onClick={onClose}>Cancel</Button>
            <Button type="primary" htmlType="submit" loading={createMutation.isPending}>
              Create Challenge
            </Button>
          </div>
        </Form>
      </Space>
    </Modal>
  );
}
