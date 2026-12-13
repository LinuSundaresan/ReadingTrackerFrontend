import { Group, Rect, Text } from 'react-konva';
import { BookCover } from './BookCover.jsx';
import { BookSpine } from './BookSpine.jsx';
import { BookStack } from './BookStack.jsx';
import { computeShelfLayout } from './useVirtualLibrary.js';

export function Shelf({
  shelf,
  placements = [],
  lazyLoadCovers = true,
  isEditMode = false,
  selectedUserBookId = '',
  paletteOverride = null,
  onSelectBook,
  onDropBook,
}) {
  const positioned = computeShelfLayout(shelf, placements);

  return (
    <Group>
      {isEditMode ? (
        <Rect
          x={shelf.x + 8}
          y={shelf.baselineY - 156}
          width={shelf.width - 16}
          height={154}
          cornerRadius={6}
          stroke="#D8C18A"
          strokeWidth={1}
          dash={[6, 4]}
          opacity={0.45}
          listening={false}
        />
      ) : null}

      {/* Oak shelf plank */}
      <Rect
        x={shelf.x}
        y={shelf.baselineY}
        width={shelf.width}
        height={18}
        rx={4}
        fill={paletteOverride?.timber || '#8C6239'}
        stroke={paletteOverride?.timberDark || '#5E4023'}
        strokeWidth={1.5}
        shadowColor="rgba(38, 61, 48, 0.28)"
        shadowBlur={8}
        shadowOffsetY={4}
      />
      {/* Subtle highlight edge */}
      <Rect
        x={shelf.x + 4}
        y={shelf.baselineY + 2}
        width={shelf.width - 8}
        height={3}
        fill="#C69D6B"
        opacity={0.45}
      />

      <Text
        x={shelf.x + 12}
        y={shelf.baselineY + 22}
        text={shelf.label}
        fontFamily="system-ui, 'Noto Sans Malayalam', sans-serif"
        fontSize={12}
        fill="#F6F3EB"
        opacity={0.85}
      />

      {positioned.map(({ placement, x, y, width, height }) => {
        const key = placement.id || placement.userBookId;
        const isSelected = Boolean(isEditMode && selectedUserBookId === placement.userBookId);

        if (placement.displayMode === 'cover') {
          return (
            <BookCover
              key={key}
              placement={placement}
              x={x}
              y={y}
              width={width}
              height={height}
              lazyLoad={lazyLoadCovers}
              isEditMode={isEditMode}
              isSelected={isSelected}
              onSelect={() => onSelectBook?.(placement)}
              onDropBook={onDropBook}
            />
          );
        }
        if (placement.displayMode === 'stack') {
          return (
            <BookStack
              key={key}
              placement={placement}
              x={x}
              y={y}
              width={width}
              height={height}
              isEditMode={isEditMode}
              isSelected={isSelected}
              onSelect={() => onSelectBook?.(placement)}
              onDropBook={onDropBook}
            />
          );
        }
        return (
          <BookSpine
            key={key}
            placement={placement}
            x={x}
            y={y}
            width={width}
            height={height}
            isEditMode={isEditMode}
            isSelected={isSelected}
            onSelect={() => onSelectBook?.(placement)}
            onDropBook={onDropBook}
          />
        );
      })}
    </Group>
  );
}
