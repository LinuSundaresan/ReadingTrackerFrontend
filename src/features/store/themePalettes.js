export const ROOM_THEME_PALETTES = {
  cozy_corner: {
    key: 'cozy_corner',
    name: 'Cozy Corner',
    wallBg: '#F6F3EB',
    wallAccent: '#2D5140',
    timber: '#734E2B',
    timberDark: '#55381D',
    trim: '#2D5140',
    textInk: '#F6F3EB',
    lampGlow: 'rgba(246, 201, 122, 0.28)',
    artworkPath: '/assets/virtual-library/theme-cozy-corner.svg',
  },
  minimalist: {
    key: 'minimalist',
    name: 'Minimalist Ash',
    wallBg: '#F8F7F4',
    wallAccent: '#E2DDD4',
    timber: '#B7A48C',
    timberDark: '#8F7D66',
    trim: '#3D4641',
    textInk: '#2B312E',
    lampGlow: 'rgba(255, 245, 224, 0.2)',
    artworkPath: '/assets/virtual-library/theme-minimalist.svg',
  },
  midnight: {
    key: 'midnight',
    name: 'Midnight Study',
    wallBg: '#16212C',
    wallAccent: '#1E2D3B',
    timber: '#5B4030',
    timberDark: '#3E291D',
    trim: '#D8B36C',
    textInk: '#F4EFE4',
    lampGlow: 'rgba(240, 188, 92, 0.32)',
    artworkPath: '/assets/virtual-library/theme-midnight.svg',
  },
  kerala_heritage: {
    key: 'kerala_heritage',
    name: 'Kerala Heritage',
    wallBg: '#F3EAD9',
    wallAccent: '#4B2C1B',
    timber: '#5E3219',
    timberDark: '#3F1F0E',
    trim: '#B87D28',
    textInk: '#FAF2E1',
    lampGlow: 'rgba(232, 168, 56, 0.3)',
    artworkPath: '/assets/virtual-library/theme-kerala-heritage.svg',
  },
};

export const DECORATION_ASSET_PATHS = {
  potted_fern: '/assets/virtual-library/potted-fern.svg',
  reading_lamp: '/assets/virtual-library/brass-lamp.svg',
  oak_bookends: '/assets/virtual-library/oak-bookends.svg',
  monstera_pot: '/assets/virtual-library/monstera-pot.svg',
  heritage_brass_lamp: '/assets/virtual-library/heritage-brass-lamp.svg',
  mantel_clock: '/assets/virtual-library/mantel-clock.svg',
  sleeping_cat: '/assets/virtual-library/sleeping-cat.svg',
  carved_bookcase: '/assets/virtual-library/carved-bookcase.svg',
  reader_trophy: '/assets/virtual-library/reader-trophy.svg',
  monsoon_window: '/assets/virtual-library/monsoon-window.svg',
};

export const DECORATION_CATEGORIES_BY_TYPE = {
  potted_fern: 'plant',
  reading_lamp: 'lamp',
  oak_bookends: 'bookcase',
  monstera_pot: 'plant',
  heritage_brass_lamp: 'lamp',
  mantel_clock: 'clock',
  sleeping_cat: 'pet',
  carved_bookcase: 'bookcase',
  reader_trophy: 'trophy',
  monsoon_window: 'seasonal',
};

export const LIGHTING_OVERLAYS = {
  warm: 'rgba(255, 214, 150, 0.06)',
  daylight: 'rgba(255, 255, 255, 0.03)',
  candlelight: 'rgba(224, 148, 58, 0.14)',
  dim: 'rgba(14, 24, 34, 0.26)',
};

export const DEFAULT_DECORATION_SLOTS = [
  { x: 24, y: 630 },
  { x: 1090, y: 626 },
  { x: 118, y: 632 },
  { x: 996, y: 632 },
  { x: 24, y: 120 },
  { x: 1074, y: 120 },
  { x: 956, y: 190 },
  { x: 162, y: 190 },
];
