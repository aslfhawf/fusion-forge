// Shared constants for Fusion Forge: canvas size, forge palette, timings and layout sizes.

export const WIDTH = 1280;
export const HEIGHT = 720;

export const PUZZLE_TIME = 25;
export const MAX_LIVES = 3;
export const MAX_COMBO = 5;
export const OVERLAY_TIME = 2.2;
export const DISTRACTOR_COUNT = 3;

export const COLOR = {
  bgTop: '#18120e',
  bgBottom: '#070605',
  ember: '#ff8a2b',
  emberHot: '#ffd08a',
  emberDeep: '#c84a0c',
  parchment: '#f3e2c0',
  parchmentShade: '#dfc391',
  parchmentEdge: '#8a673c',
  ink: '#2a1c0e',
  inkSoft: '#75552f',
  steel: '#241d19',
  steelLight: '#3a2d25',
  cream: '#f7e9cc',
  muted: '#a58c76',
  green: '#63e08d',
  red: '#ff5c4a',
};

export const FONTS = {
  ui: '"Trebuchet MS", "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: '"Consolas", "Courier New", monospace',
};

export const uiFont = (size, weight = 600, italic = false) =>
  `${italic ? 'italic ' : ''}${weight} ${size}px ${FONTS.ui}`;
export const serifFont = (size, weight = 700, italic = false) =>
  `${italic ? 'italic ' : ''}${weight} ${size}px ${FONTS.serif}`;
export const monoFont = (size, weight = 600) => `${weight} ${size}px ${FONTS.mono}`;

export const LAYOUT = {
  hudHeight: 88,
  cardY: 112,
  cardW: 360,
  cardH: 146,
  slotY: 300,
  slotH: 76,
  timerY: 428,
  poolY: 496,
  poolTileW: 64,
  poolTileH: 86,
  poolGap: 11,
};
