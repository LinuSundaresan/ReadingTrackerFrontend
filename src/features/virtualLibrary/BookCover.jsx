import { Group, Image as KonvaImage, Rect, Text } from 'react-konva';
import useImage from 'use-image';
import { getBookColorPalette } from './useVirtualLibrary.js';

export function BookCover({
  placement,
  x,
  y,
  width,
  height,
  lazyLoad = true,
  isEditMode = false,
  isSelected = false,
  onSelect,
  onDropBook,
}) {
  const coverUrl = placement.edition?.cover?.url || null;
  const shouldAttempt = Boolean(lazyLoad && coverUrl);
  const [image, status] = useImage(shouldAttempt ? coverUrl : '', 'anonymous');

  const title = placement.book?.title || 'Untitled';
  const authorName = (placement.book?.authors || []).map((a) => a.name).join(', ');
  const palette = getBookColorPalette(placement.book?.id || placement.userBookId);
  const hasLoadedImage = Boolean(shouldAttempt && image && status === 'loaded');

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
      {hasLoadedImage ? (
        <KonvaImage
          image={image}
          x={0}
          y={0}
          width={width}
          height={height}
          cornerRadius={6}
          stroke={isSelected ? '#FFFFFF' : placement.isCurrentlyReading ? '#D8C18A' : '#263D30'}
          strokeWidth={isSelected ? 3.5 : placement.isCurrentlyReading ? 3 : 1}
          shadowColor="rgba(0,0,0,0.28)"
          shadowBlur={8}
          shadowOffsetY={3}
        />
      ) : (
        <Group>
          {/* Readora Cozy Corner procedural fallback cover */}
          <Rect
            x={0}
            y={0}
            width={width}
            height={height}
            cornerRadius={6}
            fill={palette.bg}
            stroke={isSelected ? '#FFFFFF' : palette.accent}
            strokeWidth={isSelected ? 3 : 2}
            shadowColor="rgba(0,0,0,0.28)"
            shadowBlur={8}
            shadowOffsetY={3}
          />
          <Rect x={10} y={14} width={28} height={3} fill={palette.accent} cornerRadius={2} />
          <Text
            x={10}
            y={28}
            width={width - 20}
            height={height - 62}
            text={title}
            fontFamily="Georgia, 'Noto Serif Malayalam', serif"
            fontSize={13}
            fontStyle="bold"
            fill={palette.text}
            ellipsis
          />
          {authorName ? (
            <Text
              x={10}
              y={height - 26}
              width={width - 20}
              text={authorName}
              fontFamily="system-ui, 'Noto Sans Malayalam', sans-serif"
              fontSize={10}
              fill={palette.accent}
              ellipsis
              wrap="none"
            />
          ) : null}
        </Group>
      )}

      {placement.isCurrentlyReading ? (
        <Group x={6} y={-8}>
          <Rect x={0} y={0} width={58} height={18} rx={4} fill="#D8C18A" />
          <Text
            x={4}
            y={4}
            width={50}
            text="Reading"
            align="center"
            fontFamily="system-ui, sans-serif"
            fontSize={10}
            fontStyle="bold"
            fill="#263D30"
          />
        </Group>
      ) : null}
    </Group>
  );
}
