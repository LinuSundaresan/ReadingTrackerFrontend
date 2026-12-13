import { Alert, Button, Card, Select, Space, Switch, Tag, Typography } from 'antd';
import { Coins, Lock, Palette, Plus, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { setReducedMotionPreference } from '../../store/uiSlice.js';
import { useUpdatePreferencesMutation } from '../onboarding/usePreferences.js';
import {
  useLibraryThemesQuery,
  useStoreDecorationsQuery,
  useWalletBalanceQuery,
} from '../store/useStore.js';
import { DEFAULT_DECORATION_SLOTS } from '../store/themePalettes.js';

function createDecorKey(itemKey, decorations) {
  const existingKeys = new Set(decorations.map((d) => d.key));
  let counter = decorations.length + 1;
  while (existingKeys.has(`dec-${itemKey}-${counter}`)) {
    counter += 1;
  }
  return `dec-${itemKey}-${counter}`;
}

export function RoomAmbienceDecorPanel({
  library,
  decorations = [],
  onUpdateRoomMeta,
  onSaveDecorations,
  isMutating = false,
}) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const reducedMotionPref = useSelector((state) => state.ui.reducedMotion);
  const updatePrefsMutation = useUpdatePreferencesMutation();

  const themesQuery = useLibraryThemesQuery();
  const decorQuery = useStoreDecorationsQuery();
  const walletQuery = useWalletBalanceQuery();

  const themes = themesQuery.data?.data?.themes || [];
  const storeDecorations = decorQuery.data?.data?.decorations || [];
  const balance = walletQuery.data?.data?.balance ?? 0;

  const ambient = library?.ambientSettings || {};
  const lighting = ambient.lighting || 'warm';
  const weatherAnimation = ambient.weatherAnimation || 'none';
  const showPets = ambient.showPets !== false;
  const seasonalDecor = ambient.seasonalDecor !== false;
  const animationsEnabled = ambient.animationsEnabled !== false;

  const placedCountByType = new Map();
  for (const dec of decorations) {
    placedCountByType.set(dec.type, (placedCountByType.get(dec.type) || 0) + 1);
  }

  const updateAmbient = (patch) => {
    onUpdateRoomMeta({
      id: library.id,
      expectedRevision: library.revision,
      ambientSettings: {
        lighting,
        weatherAnimation,
        showPets,
        seasonalDecor,
        animationsEnabled,
        ...patch,
      },
    });
  };

  const handleToggleReducedMotion = (checked) => {
    const nextValue = checked ? 'reduce' : 'no-preference';
    dispatch(setReducedMotionPreference(nextValue));
    updatePrefsMutation.mutate({
      appearance: { reducedMotion: nextValue },
    });
  };

  const handlePlaceDecoration = (catalogItem) => {
    const slotIdx = decorations.length % DEFAULT_DECORATION_SLOTS.length;
    const slot = DEFAULT_DECORATION_SLOTS[slotIdx];
    const newDecor = {
      key: createDecorKey(catalogItem.key, decorations),
      type: catalogItem.key,
      x: Math.min(slot.x, (library.logicalWidth || 1200) - catalogItem.defaultWidth),
      y: Math.min(slot.y, (library.logicalHeight || 820) - catalogItem.defaultHeight),
      width: catalogItem.defaultWidth,
      height: catalogItem.defaultHeight,
      label: catalogItem.name,
    };
    onSaveDecorations([...decorations, newDecor]);
  };

  const handleRemoveLastOfType = (itemKey) => {
    const idx = [...decorations].reverse().findIndex((d) => d.type === itemKey);
    if (idx === -1) return;
    const removeAt = decorations.length - 1 - idx;
    const next = decorations.filter((_, i) => i !== removeAt);
    onSaveDecorations(next);
  };

  const ownedDecorations = storeDecorations.filter((item) => item.isOwned || item.isStarter);

  return (
    <Card
      size="small"
      data-testid="room-ambience-decor-panel"
      aria-label="Room theme, ambience, and decorations"
      style={{ borderRadius: 'var(--radius-md)' }}
    >
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <Space wrap>
            <Palette size={16} aria-hidden="true" />
            <Typography.Text strong>Room Theme, Ambience & Decor</Typography.Text>
            <Tag color="gold" icon={<Coins size={12} aria-hidden="true" />}>
              {balance} Leaf Coins
            </Tag>
          </Space>

          <Button
            size="small"
            type="primary"
            icon={<ShoppingBag size={13} aria-hidden="true" />}
            onClick={() => navigate('/store')}
          >
            Open Decor Store
          </Button>
        </div>

        {/* Themes */}
        <div>
          <Typography.Text strong style={{ display: 'block', marginBottom: '8px', fontSize: 'var(--text-xs)' }}>
            Library Theme
          </Typography.Text>
          <Space wrap>
            {themes.map((theme) => {
              const isActive = library?.roomTheme === theme.key;
              return (
                <Button
                  key={theme.key}
                  size="small"
                  type={isActive ? 'primary' : 'default'}
                  disabled={!theme.isOwned || isMutating}
                  icon={!theme.isOwned ? <Lock size={12} aria-hidden="true" /> : null}
                  onClick={() =>
                    onUpdateRoomMeta({
                      id: library.id,
                      expectedRevision: library.revision,
                      roomTheme: theme.key,
                    })
                  }
                >
                  {theme.name}
                  {!theme.isOwned ? ` (${theme.priceCoins} LC)` : ''}
                </Button>
              );
            })}
          </Space>
        </div>

        {/* Ambience Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            alignItems: 'center',
            paddingTop: '4px',
          }}
        >
          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Lighting:</Typography.Text>
            <Select
              size="small"
              aria-label="Room lighting preset"
              value={lighting}
              disabled={isMutating}
              onChange={(val) => updateAmbient({ lighting: val })}
              style={{ width: '130px' }}
              options={[
                { value: 'warm', label: 'Warm Glow' },
                { value: 'daylight', label: 'Daylight' },
                { value: 'candlelight', label: 'Candlelight' },
                { value: 'dim', label: 'Midnight Dim' },
              ]}
            />
          </Space>

          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Weather:</Typography.Text>
            <Select
              size="small"
              aria-label="Optional weather animation"
              value={weatherAnimation}
              disabled={isMutating}
              onChange={(val) => updateAmbient({ weatherAnimation: val })}
              style={{ width: '140px' }}
              options={[
                { value: 'none', label: 'None' },
                { value: 'rain', label: 'Monsoon Rain' },
                { value: 'fireflies', label: 'Fireflies' },
              ]}
            />
          </Space>

          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Animations:</Typography.Text>
            <Switch
              size="small"
              aria-label="Toggle room weather animations"
              checked={animationsEnabled}
              disabled={isMutating}
              onChange={(checked) => updateAmbient({ animationsEnabled: checked })}
            />
          </Space>

          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Pets:</Typography.Text>
            <Switch
              size="small"
              aria-label="Toggle library pets visibility"
              checked={showPets}
              disabled={isMutating}
              onChange={(checked) => updateAmbient({ showPets: checked })}
            />
          </Space>

          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Seasonal:</Typography.Text>
            <Switch
              size="small"
              aria-label="Toggle seasonal decorations visibility"
              checked={seasonalDecor}
              disabled={isMutating}
              onChange={(checked) => updateAmbient({ seasonalDecor: checked })}
            />
          </Space>

          <Space size="small">
            <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>Reduced Motion:</Typography.Text>
            <Switch
              size="small"
              aria-label="Toggle reduced motion preference"
              checked={reducedMotionPref === 'reduce'}
              onChange={handleToggleReducedMotion}
            />
          </Space>
        </div>

        {reducedMotionPref === 'reduce' && weatherAnimation !== 'none' ? (
          <Alert
            type="info"
            showIcon
            title="Weather animations are paused because Reduced Motion is enabled."
          />
        ) : null}

        {/* Owned Decorations */}
        <div>
          <Typography.Text strong style={{ display: 'block', marginBottom: '8px', fontSize: 'var(--text-xs)' }}>
            Owned Decorations in Inventory
          </Typography.Text>
          {ownedDecorations.length === 0 ? (
            <Typography.Text type="secondary" style={{ fontSize: 'var(--text-xs)' }}>
              Unlock plants, lamps, clocks, pets, and trophies in the Decor Store.
            </Typography.Text>
          ) : (
            <Space wrap size="small">
              {ownedDecorations.map((item) => {
                const placedCount = placedCountByType.get(item.key) || 0;
                const maxPlaceable = item.isStarter ? item.maxOwned : item.ownedQuantity;
                const canPlaceMore = placedCount < maxPlaceable;
                return (
                  <div
                    key={item.key}
                    data-testid={`room-decor-control-${item.key}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '4px 8px',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-plaster)',
                    }}
                  >
                    <Sparkles size={12} aria-hidden="true" />
                    <Typography.Text style={{ fontSize: 'var(--text-xs)' }}>
                      {item.name} ({placedCount}/{maxPlaceable})
                    </Typography.Text>
                    <Button
                      size="small"
                      aria-label={`Place ${item.name}`}
                      disabled={!canPlaceMore || isMutating}
                      icon={<Plus size={12} aria-hidden="true" />}
                      onClick={() => handlePlaceDecoration(item)}
                    >
                      Place
                    </Button>
                    {placedCount > 0 ? (
                      <Button
                        size="small"
                        danger
                        aria-label={`Remove ${item.name}`}
                        disabled={isMutating}
                        icon={<Trash2 size={12} aria-hidden="true" />}
                        onClick={() => handleRemoveLastOfType(item.key)}
                      />
                    ) : null}
                  </div>
                );
              })}
            </Space>
          )}
        </div>
      </Space>
    </Card>
  );
}
