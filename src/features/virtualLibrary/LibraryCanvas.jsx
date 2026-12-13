import { useEffect, useRef, useState } from 'react';
import { Group, Image as KonvaImage, Layer, Rect, Stage } from 'react-konva';
import { useSelector } from 'react-redux';
import useImage from 'use-image';
import {
  DECORATION_CATEGORIES_BY_TYPE,
  LIGHTING_OVERLAYS,
  ROOM_THEME_PALETTES,
} from '../store/themePalettes.js';
import { Bookcase } from './Bookcase.jsx';
import { Decoration } from './Decoration.jsx';
import { getPlacementShelfRef, getShelfRef } from './layoutHelpers.js';
import { Shelf } from './Shelf.jsx';

function resolveEffectiveReducedMotion(reducedMotionPref) {
  if (reducedMotionPref === 'reduce') return true;
  if (reducedMotionPref === 'no-preference') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  return false;
}

export function LibraryCanvas({
  library,
  bookcases = [],
  shelves = [],
  placements = [],
  decorations = null,
  decorCatalogMap = {},
  themeCatalogMap = {},
  isEditMode = false,
  selectedUserBookId = '',
  onSelectBook,
  onDropBook,
}) {
  const containerRef = useRef(null);
  const reducedMotionPref = useSelector((state) => state.ui.reducedMotion);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.max(280, Math.min(window.innerWidth - 48, 960)) : 960,
  );
  const [hasEnteredViewport, setHasEnteredViewport] = useState(
    () => typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function',
  );
  const [backdropImage, backdropStatus] = useImage(
    '/assets/virtual-library/cozy-bookcase-frame.svg',
  );

  const logicalWidth = library?.logicalWidth || 1200;
  const logicalHeight = library?.logicalHeight || 820;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const handleResize = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };

    let ro = null;
    if (typeof window !== 'undefined' && typeof window.ResizeObserver === 'function') {
      ro = new window.ResizeObserver(() => handleResize());
      ro.observe(el);
    } else if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
    }

    let io = null;
    if (typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function') {
      io = new window.IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            setHasEnteredViewport(true);
          }
        },
        { rootMargin: '120px' },
      );
      io.observe(el);
    }

    return () => {
      if (ro) ro.disconnect();
      else if (typeof window !== 'undefined') {
        window.removeEventListener('resize', handleResize);
      }
      if (io) io.disconnect();
    };
  }, []);

  const scale = Math.min(Math.max(containerWidth, 260) / logicalWidth, 1);
  const stageWidth = Math.max(260, Math.floor(logicalWidth * scale));
  const stageHeight = Math.round(logicalHeight * scale);

  const placementsByShelf = new Map();
  for (const p of placements) {
    const ref = getPlacementShelfRef(p);
    if (!placementsByShelf.has(ref)) {
      placementsByShelf.set(ref, []);
    }
    placementsByShelf.get(ref).push(p);
  }

  const themeKey = library?.roomTheme || 'cozy_corner';
  const basePalette = ROOM_THEME_PALETTES[themeKey] || ROOM_THEME_PALETTES.cozy_corner;
  const serverTheme = themeCatalogMap[themeKey];
  const isDefaultCozyPalette =
    themeKey === 'cozy_corner' &&
    (!serverTheme?.palette ||
      (String(serverTheme.palette.wallBg || '').toUpperCase() === '#F6F3EB' &&
        String(serverTheme.palette.timber || '').toUpperCase() === '#734E2B' &&
        String(serverTheme.palette.trim || '').toUpperCase() === '#2D5140' &&
        ['#E8E0CF', '#2D5140'].includes(String(serverTheme.palette.wallAccent || '').toUpperCase())));
  const palette =
    serverTheme?.palette && !isDefaultCozyPalette
      ? {
          ...basePalette,
          ...serverTheme.palette,
          name: serverTheme.name || basePalette.name,
        }
      : {
          ...basePalette,
          ...(serverTheme?.name ? { name: serverTheme.name } : {}),
        };
  const customShelfPalette =
    serverTheme?.palette && !isDefaultCozyPalette ? palette : null;
  const ambient = library?.ambientSettings || {};
  const lighting = ambient.lighting || 'warm';
  const weatherAnimation = ambient.weatherAnimation || 'none';
  const showPets = ambient.showPets !== false;
  const seasonalDecor = ambient.seasonalDecor !== false;
  const animationsEnabled = ambient.animationsEnabled !== false;
  const isReducedMotion = resolveEffectiveReducedMotion(reducedMotionPref);
  const isWeatherAnimating =
    animationsEnabled && !isReducedMotion && weatherAnimation !== 'none';

  const rawDecorations = decorations ?? library?.decorations ?? [];
  const visibleDecorations = rawDecorations.filter((dec) => {
    const category = DECORATION_CATEGORIES_BY_TYPE[dec.type] || decorCatalogMap[dec.type]?.category;
    if (category === 'pet' && !showPets) return false;
    if (category === 'seasonal' && !seasonalDecor) return false;
    return true;
  });

  const showMultipleBookcases = bookcases.length > 1;
  const useCozyBackdropSvg =
    themeKey === 'cozy_corner' &&
    isDefaultCozyPalette &&
    backdropImage &&
    backdropStatus === 'loaded' &&
    !showMultipleBookcases;

  return (
    <div
      ref={containerRef}
      role="region"
      data-testid="virtual-library-canvas"
      data-room-theme={themeKey}
      data-lighting={lighting}
      data-weather-mode={weatherAnimation}
      data-weather-active={String(isWeatherAnimating)}
      data-animations-enabled={String(animationsEnabled)}
      data-decoration-count={String(visibleDecorations.length)}
      aria-label={`${palette.name} interactive virtual bookcase canvas`}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        display: 'flex',
        justifyContent: 'center',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
        background: palette.wallBg,
        boxShadow: 'var(--shadow-soft)',
      }}
    >
      <div className="sr-only" data-testid="virtual-library-canvas-sr-summary">
        {`${palette.name} room canvas showing ${bookcases.length} bookcase(s), ${shelves.length} shelf/shelves, and ${placements.length} placed book(s). Use the Switch to Accessible List for keyboard actions button or the editor toolbar above for full keyboard navigation.`}
      </div>
      <div aria-hidden="true">
        <Stage width={stageWidth} height={stageHeight} scaleX={scale} scaleY={scale}>
        <Layer>
          {useCozyBackdropSvg ? (
            <KonvaImage
              image={backdropImage}
              x={0}
              y={0}
              width={logicalWidth}
              height={logicalHeight}
              listening={false}
            />
          ) : (
            <Group listening={false}>
              <Rect x={0} y={0} width={logicalWidth} height={logicalHeight} fill={palette.wallBg} />
              <Rect
                x={0}
                y={logicalHeight - 96}
                width={logicalWidth}
                height={96}
                fill={palette.floor || palette.timberDark}
                opacity={palette.floor ? 0.85 : 0.18}
              />
              {!showMultipleBookcases ? (
                <Rect
                  x={120}
                  y={40}
                  width={960}
                  height={700}
                  cornerRadius={themeKey === 'minimalist' ? 12 : 160}
                  fill={palette.wallAccent}
                  stroke={palette.trim}
                  strokeWidth={themeKey === 'kerala_heritage' ? 6 : 2}
                />
              ) : null}
              {themeKey === 'midnight' ? (
                <Group>
                  <Rect
                    x={64}
                    y={54}
                    width={44}
                    height={44}
                    cornerRadius={22}
                    fill="#F0D998"
                    opacity={0.85}
                  />
                  <Rect
                    x={78}
                    y={52}
                    width={36}
                    height={36}
                    cornerRadius={18}
                    fill={palette.wallBg}
                  />
                </Group>
              ) : null}
            </Group>
          )}

          {bookcases.map((bc) => (
            <Bookcase
              key={bc.id || bc.clientKey}
              bookcase={bc}
              themeKey={themeKey}
              paletteOverride={palette}
              showBackPanel={showMultipleBookcases || bc.x !== 130 || !useCozyBackdropSvg}
            />
          ))}

          {shelves.map((shelf) => {
            const shelfRef = getShelfRef(shelf);
            return (
              <Shelf
                key={shelfRef}
                shelf={shelf}
                placements={placementsByShelf.get(shelfRef) || []}
                lazyLoadCovers={hasEnteredViewport}
                isEditMode={isEditMode}
                selectedUserBookId={selectedUserBookId}
                paletteOverride={customShelfPalette}
                onSelectBook={onSelectBook}
                onDropBook={onDropBook}
              />
            );
          })}

          {visibleDecorations.map((dec) => (
            <Decoration
              key={dec.key}
              decoration={dec}
              assetUrlOverride={dec.assetPath || decorCatalogMap[dec.type]?.assetPath || ''}
            />
          ))}
        </Layer>
        </Stage>
      </div>

      {/* Non-blocking lighting tint overlay */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: LIGHTING_OVERLAYS[lighting] || 'transparent',
          zIndex: 1,
        }}
      />

      {/* Optional ambient weather animation layer (disabled under reduced motion or toggle off) */}
      {isWeatherAnimating ? (
        <div
          aria-hidden="true"
          data-testid="room-weather-animation-layer"
          className={`readora-weather-overlay ${
            weatherAnimation === 'rain' ? 'readora-weather-rain' : 'readora-weather-fireflies'
          }`}
        />
      ) : null}
    </div>
  );
}
