import { Group, Image as KonvaImage, Rect } from 'react-konva';
import useImage from 'use-image';
import { DECORATION_ASSET_PATHS } from '../store/themePalettes.js';

export function Decoration({ decoration, assetUrlOverride = '' }) {
  const assetUrl =
    assetUrlOverride || decoration?.assetPath || DECORATION_ASSET_PATHS[decoration?.type] || '';
  const crossOrigin = /^https?:\/\//i.test(assetUrl) ? 'anonymous' : undefined;
  const [image, status] = useImage(assetUrl, crossOrigin);

  if (!decoration) return null;

  if (image && status === 'loaded') {
    return (
      <KonvaImage
        image={image}
        x={decoration.x}
        y={decoration.y}
        width={decoration.width}
        height={decoration.height}
        listening={false}
      />
    );
  }

  return (
    <Group x={decoration.x} y={decoration.y} listening={false}>
      <Rect
        x={8}
        y={decoration.height - 28}
        width={decoration.width - 16}
        height={24}
        cornerRadius={4}
        fill={
          decoration.type === 'reading_lamp' || decoration.type === 'heritage_brass_lamp'
            ? '#D8C18A'
            : '#8C6239'
        }
      />
    </Group>
  );
}
