import { Alert, Button, Input, Modal, Select, Space, Tag, Typography } from 'antd';
import { Palette, Pencil, Plus, Settings } from 'lucide-react';
import { useState } from 'react';

function CreateRoomBody({ onClose, onSubmit, isPending }) {
  const [name, setName] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Enter a room name.');
      return;
    }
    try {
      await onSubmit({ name: name.trim(), visibility, roomTheme: 'cozy_corner' });
    } catch (err) {
      setFormError(err?.message || 'Unable to create virtual room.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}
        <div>
          <label htmlFor="new-room-name" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Room Name
          </label>
          <Input
            id="new-room-name"
            placeholder="e.g., Study Alcove or Malayalam Classics"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="new-room-vis" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Visibility
          </label>
          <Select
            id="new-room-vis"
            aria-label="Room visibility"
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: 'private', label: 'Private (Only You)' },
              { value: 'public', label: 'Public' },
            ]}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Create Room
          </Button>
        </div>
      </Space>
    </form>
  );
}

function RenameRoomBody({ library, onClose, onSubmit, isPending }) {
  const [name, setName] = useState(() => library?.name || '');
  const [visibility, setVisibility] = useState(() => library?.visibility || 'private');
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Room name cannot be empty.');
      return;
    }
    try {
      await onSubmit({
        id: library.id,
        expectedRevision: library.revision,
        name: name.trim(),
        visibility,
      });
    } catch (err) {
      setFormError(err?.message || 'Unable to update room settings.');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {formError ? <Alert type="error" showIcon title={formError} /> : null}
        <div>
          <label htmlFor="edit-room-name" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Room Name
          </label>
          <Input
            id="edit-room-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="edit-room-vis" style={{ display: 'block', fontWeight: 600, marginBottom: '4px' }}>
            Visibility
          </label>
          <Select
            id="edit-room-vis"
            aria-label="Edit room visibility"
            value={visibility}
            onChange={setVisibility}
            options={[
              { value: 'private', label: 'Private (Only You)' },
              { value: 'public', label: 'Public' },
            ]}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" htmlType="submit" loading={isPending}>
            Save Room Settings
          </Button>
        </div>
      </Space>
    </form>
  );
}

export function RoomSelectorBar({
  rooms = [],
  activeLibrary = null,
  isEditMode = false,
  showAmbiencePanel = false,
  onSelectRoom,
  onToggleEditMode,
  onToggleAmbiencePanel,
  onCreateRoom,
  onUpdateRoomMeta,
  isMutatingRoom = false,
}) {
  const [createOpen, setCreateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
      }}
    >
      <Space wrap align="center">
        <Typography.Text strong>Room:</Typography.Text>
        <Select
          aria-label="Select virtual library room"
          size="small"
          style={{ minWidth: '200px' }}
          value={activeLibrary?.id || rooms[0]?.id || undefined}
          onChange={(roomId) => onSelectRoom?.(roomId)}
          options={rooms.map((r) => ({
            value: r.id,
            label: `${r.name} (${r.visibility})`,
          }))}
        />
        {activeLibrary ? (
          <Tag color={activeLibrary.visibility === 'private' ? 'default' : 'green'}>
            rev {activeLibrary.revision}
          </Tag>
        ) : null}
        <Button
          size="small"
          icon={<Plus size={14} aria-hidden="true" />}
          onClick={() => setCreateOpen(true)}
        >
          New Room
        </Button>
        {activeLibrary ? (
          <Button
            size="small"
            icon={<Settings size={14} aria-hidden="true" />}
            onClick={() => setSettingsOpen(true)}
          >
            Room Settings
          </Button>
        ) : null}
      </Space>

      <Space wrap>
        <Button
          size="small"
          type={showAmbiencePanel ? 'primary' : 'default'}
          icon={<Palette size={14} aria-hidden="true" />}
          onClick={onToggleAmbiencePanel}
        >
          Theme & Decor
        </Button>
        <Button
          size="small"
          type={isEditMode ? 'primary' : 'default'}
          icon={<Pencil size={14} aria-hidden="true" />}
          onClick={onToggleEditMode}
        >
          {isEditMode ? 'Exit Edit Mode' : 'Edit Bookcase'}
        </Button>
      </Space>

      <Modal
        open={createOpen}
        title="Create Virtual Library Room"
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnHidden
        width={420}
      >
        {createOpen ? (
          <CreateRoomBody
            onClose={() => setCreateOpen(false)}
            onSubmit={async (payload) => {
              await onCreateRoom(payload);
              setCreateOpen(false);
            }}
            isPending={isMutatingRoom}
          />
        ) : null}
      </Modal>

      <Modal
        open={settingsOpen}
        title="Room Settings"
        onCancel={() => setSettingsOpen(false)}
        footer={null}
        destroyOnHidden
        width={420}
      >
        {settingsOpen && activeLibrary ? (
          <RenameRoomBody
            key={activeLibrary.id}
            library={activeLibrary}
            onClose={() => setSettingsOpen(false)}
            onSubmit={async (payload) => {
              await onUpdateRoomMeta(payload);
              setSettingsOpen(false);
            }}
            isPending={isMutatingRoom}
          />
        ) : null}
      </Modal>
    </div>
  );
}
