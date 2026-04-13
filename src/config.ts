export const WIDTH = 800;
export const HEIGHT = 600;

export const GRID = {
  COLS: 10,
  ROWS: 8,
  TILE_W: 72,
  TILE_H: 36,
  ORIGIN_X: 400,
  ORIGIN_Y: 62,
} as const;

export const HUD_Y = 420;
export const HUD_H = HEIGHT - HUD_Y;

export const FONTS = {
  TITLE: '"Palatino Linotype", "Book Antiqua", Georgia, serif',
  UI: '"Trebuchet MS", Verdana, sans-serif',
  MONO: '"Courier New", monospace',
} as const;

export const PLAYER_STATS = { HP: 120, PA: 6, PM: 4 } as const;
export const ENEMY_STATS = {
  basic: { HP: 60, PA: 4, PM: 2, XP: 25, label: 'Raider' },
  range: { HP: 45, PA: 4, PM: 2, XP: 40, label: 'Seer' },
  tank: { HP: 120, PA: 3, PM: 1, XP: 60, label: 'Colossus' },
} as const;

export const COLORS = {
  BG: 0x06111a,
  BG_HEX: '#06111a',
  BG_ALT: 0x0d1a27,
  PANEL: 0x0d1723,
  PANEL_ALT: 0x142637,
  PANEL_EDGE: 0x2c556d,
  PANEL_SOFT: 0x1a3246,
  TILE_NORMAL: 0x132330,
  TILE_HOVER: 0x2a6e90,
  TILE_MOVE: 0x153861,
  TILE_SPELL: 0x5c2330,
  TILE_BLOCKED: 0x080d12,
  TILE_BORDER: 0x2b4557,
  TILE_BORDER_H: 0x86dbff,
  TILE_GLOW: 0x21415b,
  PLAYER: 0x76d6ff,
  PLAYER_CORE: 0xf6fbff,
  ENEMY_BASIC: 0xff6b6b,
  ENEMY_RANGE: 0xffa95e,
  ENEMY_TANK: 0xc38aff,
  ECHO: 0x7cf6ff,
  ECHO_ALT: 0xb784ff,
  GOLD: 0xffd980,
  CORAL: 0xff9170,
  MIST: 0xcfe9ff,
  SHADOW: 0x02050a,
  OBELISK: 0x27485f,
  OBELISK_GLOW: 0x8ed9ff,
  LOOT_HEAL: 0x69f0ae,
  LOOT_PA: 0xffd55f,
  LOOT_ECHO: 0xc69bff,
  HP_BG: 0x2a0f12,
  HP_FG: 0x6bf59d,
  HP_LOW: 0xff6e5c,
  PA_COLOR: 0xffda73,
  PM_COLOR: 0x6bcfff,
  HUD_BG: 0x0b1621,
  WHITE: 0xffffff,
  DMGTEXT: 0xffd780,
  HEALTEXT: 0x7effb3,
} as const;
