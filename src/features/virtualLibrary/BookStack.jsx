import { Group, Rect, Text } from 'react-konva';
import { getBookColorPalette } from './useVirtualLibrary.js';

export function BookStack({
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

  return (
    <Group
      x={x}
      y={y}
      draggable={isEditMode}
      onClick={onSelect}
      onTap={onSelect}
      onDragEnd={(e) => {
        if (!isEditMode) return;
        const dropX = e.target.x();
        const dropY = e.target.y();
        e.target.position({ x, y });
        onDropBook?.(placement, dropX + width / 2, dropY + height / 2);
      }}
    >
      {/* Horizontal book resting flat on shelf baseline or stacked atop another */}
      <Rect
        x={0}
        y={0}
        width={width}
        height={height}
        cornerRadius={4}
        fill={palette.bg}
        stroke={isSelected ? '#FFFFFF' : placement.isCurrentlyReading ? '#D8C18A' : '#1E3127'}
        strokeWidth={isSelected ? 3 : placement.isCurrentlyReading ? 2.5 : 1}
        shadowColor="rgba(0,0,0,0.22)"
        shadowBlur={5}
        shadowOffsetY={2}
      />
      {/* Cream page edge */}
      <Rect x={6} y={height - 10} width={width - 14} height={6} fill="#F6F3EB" cornerRadius={2} />
      <Text
        x={10}
        y={9}
        width={width - 20}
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
