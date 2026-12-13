import { Group, Rect, Text } from 'react-konva';
import { ROOM_THEME_PALETTES } from '../store/themePalettes.js';

export function Bookcase({
  bookcase,
  showBackPanel = false,
  themeKey = 'cozy_corner',
  paletteOverride = null,
}) {
  if (!bookcase) return null;
  const basePalette = ROOM_THEME_PALETTES[themeKey] || ROOM_THEME_PALETTES.cozy_corner;
  const palette = paletteOverride ? { ...basePalette, ...paletteOverride } : basePalette;

  return (
    <Group>
      {showBackPanel ? (
        <Rect
          x={bookcase.x + 8}
          y={bookcase.y + 48}
          width={bookcase.width - 16}
          height={bookcase.height - 48}
          cornerRadius={themeKey === 'minimalist' ? 6 : 18}
          fill={palette.wallAccent}
          stroke={palette.timber}
          strokeWidth={3}
        />
      ) : null}

      {/* Timber side stiles */}
      <Rect
        x={bookcase.x}
        y={bookcase.y + 110}
        width={18}
        height={bookcase.height - 110}
        fill={palette.timber}
        cornerRadius={4}
      />
      <Rect
        x={bookcase.x + bookcase.width - 18}
        y={bookcase.y + 110}
        width={18}
        height={bookcase.height - 110}
        fill={palette.timber}
        cornerRadius={4}
      />
      <Text
        x={bookcase.x + 28}
        y={bookcase.y + 62}
        width={bookcase.width - 56}
        text={bookcase.title || 'My Cozy Bookcase'}
        align="center"
        fontFamily="Georgia, 'Noto Serif Malayalam', serif"
        fontSize={bookcase.width < 600 ? 16 : 20}
        fontStyle="bold"
        fill={palette.textInk}
      />
    </Group>
  );
}
