import { Alert, Button, Card, Input, Select, Slider, Space, Tag, Typography } from 'antd';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Layers,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useState } from 'react';
import { getShelfRef } from './layoutHelpers.js';

export function VirtualEditorToolbar({
  shelves = [],
  bookcases = [],
  placements = [],
  selectedPlacement = null,
  canUndo = false,
  canRedo = false,
  isDirty = false,
  isSaving = false,
  conflictError = null,
  editorFeedback = null,
  onUndo,
  onRedo,
  onSave,
  onDiscard,
  onReloadLatest,
  onRetryOverwrite,
  onAddBookcase,
  onAddShelf,
  onRenameShelf,
  onRemoveShelf,
  onAutoArrange,
  onSelectPlacedBook,
  onChangeDisplayMode,
  onChangeTilt,
  onKeyboardMove,
  onRemovePlacement,
}) {
  const [selectedShelfRef, setSelectedShelfRef] = useState('');
  const [renameText, setRenameText] = useState('');

  const activeShelfRef =
    selectedShelfRef && shelves.some((s) => getShelfRef(s) === selectedShelfRef)
      ? selectedShelfRef
      : shelves[0]
        ? getShelfRef(shelves[0])
        : '';

  const activeShelf = shelves.find((s) => getShelfRef(s) === activeShelfRef) || null;

  return (
    <Card size="small" aria-label="Virtual library editor controls">
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        {conflictError ? (
          <Alert
            type="warning"
            showIcon
            title="Revision Conflict — Another Tab Changed This Room"
            description={conflictError}
            action={
              <Space wrap>
                <Button size="small" icon={<RefreshCw size={13} aria-hidden="true" />} onClick={onReloadLatest}>
                  Reload Latest
                </Button>
                <Button size="small" type="primary" onClick={onRetryOverwrite}>
                  Retry Save
                </Button>
              </Space>
            }
          />
        ) : null}

        {editorFeedback ? (
          <Alert
            type={editorFeedback.type || 'info'}
            showIcon
            title={editorFeedback.text}
          />
        ) : null}

        {/* Top History, Structure & Auto-Arrange Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <Space wrap size="small">
            <Button
              size="small"
              icon={<Undo2 size={14} aria-hidden="true" />}
              disabled={!canUndo}
              onClick={onUndo}
            >
              Undo
            </Button>
            <Button
              size="small"
              icon={<Redo2 size={14} aria-hidden="true" />}
              disabled={!canRedo}
              onClick={onRedo}
            >
              Redo
            </Button>
            <Button
              size="small"
              icon={<Plus size={14} aria-hidden="true" />}
              disabled={bookcases.length >= 2}
              onClick={onAddBookcase}
            >
              Add Bookcase
            </Button>
            <Button
              size="small"
              icon={<Layers size={14} aria-hidden="true" />}
              onClick={onAddShelf}
            >
              Add Shelf
            </Button>
            <Select
              size="small"
              aria-label="Auto arrange books"
              placeholder="Auto-Arrange..."
              value={null}
              style={{ minWidth: '150px' }}
              onChange={(criteria) => criteria && onAutoArrange(criteria)}
              options={[
                { value: 'author', label: 'Auto-Arrange: Author' },
                { value: 'title', label: 'Auto-Arrange: Title' },
                { value: 'genre', label: 'Auto-Arrange: Genre' },
                { value: 'colour', label: 'Auto-Arrange: Colour' },
              ]}
              prefix={<Sparkles size={13} aria-hidden="true" />}
            />
          </Space>

          <Space wrap size="small">
            {isDirty ? <Tag color="gold">Unsaved changes</Tag> : <Tag color="green">Saved</Tag>}
            <Button size="small" disabled={!isDirty || isSaving} onClick={onDiscard}>
              Discard
            </Button>
            <Button
              size="small"
              type="primary"
              icon={<Save size={14} aria-hidden="true" />}
              loading={isSaving}
              onClick={onSave}
            >
              Save Layout
            </Button>
          </Space>
        </div>

        {/* Shelf Management Controls */}
        {shelves.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
              Shelf:
            </Typography.Text>
            <Select
              size="small"
              aria-label="Target shelf to rename or remove"
              style={{ minWidth: '180px' }}
              value={activeShelfRef || undefined}
              onChange={(val) => {
                setSelectedShelfRef(val);
                const found = shelves.find((s) => getShelfRef(s) === val);
                setRenameText(found?.label || '');
              }}
              options={shelves.map((s) => ({
                value: getShelfRef(s),
                label: s.label,
              }))}
            />
            <Input
              size="small"
              aria-label="Rename selected shelf"
              placeholder={activeShelf?.label || 'New shelf label'}
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              style={{ width: '180px' }}
            />
            <Button
              size="small"
              disabled={!activeShelf || !renameText.trim()}
              onClick={() => {
                if (activeShelf && renameText.trim()) {
                  onRenameShelf(activeShelfRef, renameText.trim());
                  setRenameText('');
                }
              }}
            >
              Rename Shelf
            </Button>
            <Button
              size="small"
              danger
              icon={<Trash2 size={13} aria-hidden="true" />}
              disabled={shelves.length <= 1 || !activeShelf}
              onClick={() => activeShelf && onRemoveShelf(activeShelfRef)}
            >
              Remove Shelf
            </Button>
          </div>
        ) : null}

        {/* Keyboard-accessible Book Selection */}
        {placements.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <Typography.Text strong style={{ fontSize: 'var(--text-xs)' }}>
              Placed Book:
            </Typography.Text>
            <Select
              size="small"
              aria-label="Select placed book to edit"
              placeholder="Choose a book or click on canvas..."
              style={{ minWidth: '240px' }}
              value={selectedPlacement?.userBookId || undefined}
              onChange={(ubId) => onSelectPlacedBook?.(ubId)}
              options={placements.map((p) => ({
                value: p.userBookId,
                label: p.book?.title || 'Untitled',
              }))}
            />
          </div>
        ) : null}

        {/* Selected Book Placement & Keyboard Move Controls */}
        {selectedPlacement ? (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-sage-soft)',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
            aria-label="Selected book controls"
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <Typography.Text strong>
                Editing: {selectedPlacement.book?.title || 'Selected Book'}
              </Typography.Text>

              <Space wrap size="small">
                {[
                  { value: 'spine', label: 'Spine' },
                  { value: 'cover', label: 'Cover' },
                  { value: 'stack', label: 'Stack' },
                ].map((opt) => (
                  <Button
                    key={opt.value}
                    size="small"
                    type={selectedPlacement.displayMode === opt.value ? 'primary' : 'default'}
                    onClick={() => onChangeDisplayMode(selectedPlacement.userBookId, opt.value)}
                  >
                    {opt.label}
                  </Button>
                ))}
              </Space>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              {selectedPlacement.displayMode === 'spine' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '220px' }}>
                  <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                    Tilt ({selectedPlacement.tiltDegrees ?? 0}°):
                  </Typography.Text>
                  <Slider
                    min={-15}
                    max={15}
                    step={1}
                    value={selectedPlacement.tiltDegrees ?? 0}
                    onChange={(deg) => onChangeTilt(selectedPlacement.userBookId, deg)}
                    style={{ width: '110px' }}
                    aria-label="Book tilt angle"
                  />
                  <Button
                    size="small"
                    onClick={() => onChangeTilt(selectedPlacement.userBookId, -8)}
                  >
                    -8°
                  </Button>
                  <Button
                    size="small"
                    onClick={() => onChangeTilt(selectedPlacement.userBookId, 0)}
                  >
                    0°
                  </Button>
                </div>
              ) : null}

              <Space wrap size="small" aria-label="Keyboard placement move controls">
                <Button
                  size="small"
                  aria-label="Move book left"
                  icon={<ArrowLeft size={13} aria-hidden="true" />}
                  onClick={() => onKeyboardMove(selectedPlacement, 'left')}
                >
                  Left
                </Button>
                <Button
                  size="small"
                  aria-label="Move book right"
                  icon={<ArrowRight size={13} aria-hidden="true" />}
                  onClick={() => onKeyboardMove(selectedPlacement, 'right')}
                >
                  Right
                </Button>
                <Button
                  size="small"
                  aria-label="Move book up a shelf"
                  icon={<ArrowUp size={13} aria-hidden="true" />}
                  onClick={() => onKeyboardMove(selectedPlacement, 'shelf_up')}
                >
                  Shelf Up
                </Button>
                <Button
                  size="small"
                  aria-label="Move book down a shelf"
                  icon={<ArrowDown size={13} aria-hidden="true" />}
                  onClick={() => onKeyboardMove(selectedPlacement, 'shelf_down')}
                >
                  Shelf Down
                </Button>
                <Button
                  size="small"
                  danger
                  onClick={() => onRemovePlacement(selectedPlacement.userBookId)}
                >
                  Move to Tray
                </Button>
              </Space>
            </div>
          </div>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
            Tip: Drag any book to snap between shelves, or click/tap a book to edit Cover / Spine /
            Stack mode, tilt angle, and keyboard position.
          </Typography.Text>
        )}
      </Space>
    </Card>
  );
}
