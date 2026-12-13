import { Group, Rect, Text } from 'react-konva';
import { getBookColorPalette } from './useVirtualLibrary.js';

export function BookSpine({
  placement,
  x,
  y,
  width,
  height,
  isEditMode = false,
  isSelected = false,
  onSelect,
  onDropBook,
}) {
  const title = placement.book?.title || 'Untitled';
  const palette = getBookColorPalette(placement.book?.id || placement.userBookId);
  const tilt = Number(placement.tiltDegrees || 0);

  return (
    <Group
      x={x + width / 2}
      y={y + height}
      offsetX={width / 2}
      offsetY={height}
      rotation={tilt}
      draggable={isEditMode}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        if (!isEditMode) return;
        const dropCenterX = e.target.x();
        const dropCenterY = e.target.y() - height / 2;
        e.target.position({ x: x + width / 2, y: y + height });
        onDropBook?.(placement, dropCenterX, dropCenterY);
      }}
    >
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        cornerRadius={4}
        fill={palette.bg}
        stroke={isSelected ? '#FFFFFF' : placement.isCurrentlyReading ? '#D8C18A' : '#1E3127'}
        strokeWidth={isSelected ? 3 : placement.isCurrentlyReading ? 2.5 : 1}
        shadowColor="rgba(0,0,0,0.25)"
        shadowBlur={6}
        shadowOffsetY={2}
      />
      {/* Top & bottom gold bands */}
      <Rect x={4} y={10} width={width - 8} height={3} fill={palette.accent} opacity={0.85} />
      <Rect x={4} y={height - 14} width={width - 8} height={3} fill={palette.accent} opacity={0.85} />

      {/* Currently reading gold bookmark ribbon */}
      {placement.isCurrentlyReading ? (
        <Rect x={width - 14} y={-6} width={8} height={24} fill="#D8C18A" cornerRadius={2} />
      ) : null}

      <Text
        x={width / 2 + 7}
        y={height - 20}
        width={height - 40}
        rotation={-90}
        text={title}
        fontFamily="system-ui, 'Noto Sans Malayalam', sans-serif"
        fontSize={12}
        fontStyle="bold"
        fill={palette.text}
        ellipsis
        wrap="none"
      />
    </Group>
  );
}
