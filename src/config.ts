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
  basic: { HP: 60, PA: 4, PM: 2, XP: 25, label: 'Assault Drone' },
  range: { HP: 45, PA: 4, PM: 2, XP: 40, label: 'Targeting Unit' },
  tank:  { HP: 120, PA: 3, PM: 1, XP: 60, label: 'Siege Mech' },
} as const;

export const COLORS = {
  // Backgrounds
  BG:          0x050808,
  BG_HEX:      '#050808',
  BG_ALT:      0x0a0f0d,
  // Panels
  PANEL:       0x0b1512,
  PANEL_ALT:   0x101e1a,
  PANEL_EDGE:  0x1e4a32,
  PANEL_SOFT:  0x142a20,
  // Tiles
  TILE_NORMAL: 0x091410,
  TILE_HOVER:  0x183a24,
  TILE_MOVE:   0x0c2a1c,
  TILE_SPELL:  0x281408,
  TILE_BLOCKED:0x06090a,
  TILE_BORDER: 0x1a3228,
  TILE_BORDER_H:0x44ffaa,
  TILE_GLOW:   0x112a1e,
  // Characters
  PLAYER:      0x3ef5cc,   // electric teal — Sentinel
  PLAYER_CORE: 0xdffff8,
  ENEMY_BASIC: 0xff8c2a,   // assault orange
  ENEMY_RANGE: 0xff4466,   // targeting red
  ENEMY_TANK:  0x8866ff,   // siege purple
  // Echo / Protocol
  ECHO:        0x00ff88,   // stored-protocol green
  ECHO_ALT:    0x55ddff,   // signal cyan
  // Accents
  GOLD:        0xffbb30,   // warning amber
  CORAL:       0xff6644,
  MIST:        0xaaffd4,
  SHADOW:      0x010302,
  // Server towers (obstacle props)
  OBELISK:     0x152e22,
  OBELISK_GLOW:0x44ffaa,
  // Loot
  LOOT_HEAL:   0x00e87a,   // energy cell green
  LOOT_PA:     0xffcc00,   // power core amber
  LOOT_ECHO:   0x44ccff,   // circuit chip blue
  // HP bar
  HP_BG:       0x091a0f,
  HP_FG:       0x00e87a,
  HP_LOW:      0xff4422,
  // Resource dots
  PA_COLOR:    0xffcc00,   // Power Units — amber
  PM_COLOR:    0x44ddff,   // Movement    — cyan
  // HUD
  HUD_BG:      0x080d0c,
  WHITE:       0xffffff,
  DMGTEXT:     0xff9940,
  HEALTEXT:    0x00ff88,
} as const;
